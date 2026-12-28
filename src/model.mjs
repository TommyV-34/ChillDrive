import {customize} from './custom-car.mjs?v=8ea934e8b0e3';
import {damage,carDent} from './damage.mjs?v=8ea934e8b0e3';
import {track,grade} from './track.mjs?v=8ea934e8b0e3';
import {reflective} from './surfaces.mjs?v=8ea934e8b0e3';
import * as T from 'three';
import {download} from './transfers.mjs?v=8ea934e8b0e3';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'));
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export const soft=texture(128,128,ctx=>{
 const g=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [r,a] of [[0,1],[.29,.64],[.58,.235],[.8,.045],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
});
function reflections(){
 const env=texture(1024,512,ctx=>{
  const gradient=ctx.createLinearGradient(0,0,0,512);
  for(const [at,color] of [[0,'#688cbf'],[.28,'#dcdcfb'],[.431,'#ffb19a'],[.5,'#fff1d3'],[.515,'#25273a'],[.61,'#645664'],[1,'#272938']])
   gradient.addColorStop(at,color);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,512);
  ctx.fillStyle='#272630';
  for(let i=0;i<320;i++){
   const x=i*3.2,h=18+Math.sin(i*.064)*16+Math.random()*34;
   ctx.beginPath();ctx.moveTo(x-15,265);ctx.lineTo(x,251-h);ctx.lineTo(x+15,265);ctx.fill();
  }
  ctx.fillStyle='#fffcea';ctx.fillRect(196,202,108,12);
 });
 env.mapping=T.EquirectangularReflectionMapping;return env;
}
export const pigments=Array.from({length:6},()=>new T.Color());
const models=new Map();
let environment;
export async function loadCar(scene,url,slot=0){
 if(!models.has(url))models.set(url,download([url],'Araç indiriliyor')
  .then(async ([file])=>new GLTFLoader().parseAsync(await file.arrayBuffer(),new URL('.',location.href).href))
  .catch(err=>{models.delete(url);throw err}));
 const root=(await models.get(url)).scene.clone(true);
 const copies=new Map();
 root.name='Coupe';
 const body=root.getObjectByName('Body'),tail=root.getObjectByName('Body_Tail');
 const brake=root.getObjectByName('Body_Brake');
 const wheels=['FL','FR','RL','RR'].map(id=>root.getObjectByName('Wheel_'+id));
 if(!body||!tail||wheels.some(w=>!w))throw Error('GLB parça adlarını kontrol edin.');
 const env=environment??=reflections(),mats=new Set();
 root.traverse(obj=>{
  if(!obj.isMesh)return;
  obj.castShadow=!slot;
  if(obj.material.name==='Glass'&&!obj.geometry.userData.matched){
   const {position,normal}=obj.geometry.attributes;
   // The mirrored rear pane has split vertices on the vehicle centreline.
   for(let i=0;i<position.count;i++)if(position.getZ(i)>.3&&Math.abs(position.getX(i))<.0001){
    const y=normal.getY(i),z=normal.getZ(i),length=Math.hypot(y,z);
    if(length>.5)normal.setXYZ(i,0,y/length,z/length);
   }
   normal.needsUpdate=true;obj.geometry.userData.matched=true;
  }
  if(!copies.has(obj.material))copies.set(obj.material,obj.material.clone());
  obj.material=copies.get(obj.material);
  obj.material.envMap=env;mats.add(obj.material);
 });
 for(const m of mats){
  if(m.name==='Glacier'||m.name==='Glass')reflective(m,m.name==='Glass'?'1.26':'1.04');
 }
 const paint=[...mats].find(m=>m.name==='Glacier');
 const base=paint.color.clone(),selected=base.clone();
 const original=paint.onBeforeCompile;
 // The offscreen alpha stores the paint slot, leaving drawing luminance untouched.
 paint.onBeforeCompile=function(s,r){
  original.call(this,s,r);
  s.uniforms.paintId={value:2+slot};
  s.fragmentShader='uniform float paintId;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
   '#include <opaque_fragment>\ngl_FragColor.a=paintId;');
 };
 paint.customProgramCacheKey=()=> 'paint';
 const folded=[];
 root.traverse(mesh=>{
  if(!mesh.isMesh||!['Glacier','Glass','Rubber'].includes(mesh.material.name))return;
  const mat=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide,roughness:1,
   color:{Glacier:0xf95129,Glass:0x264660,Rubber:0x41374a}[mesh.material.name]});
  mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    float pulp=fract(sin(dot(gl_FragCoord.xy,vec2(23.7,13.55)))*523.32);
    diffuseColor.rgb*=.84+.27*pulp;
   `);
  };
  folded.push([mesh,mesh.material,mat]);
 });
 const dent=carDent();
 root.userData.dent=dent;
 damage(paint,dent);
 for(const [,m,card] of folded)if(m===paint)damage(card,dent);
 // Angular average of the rim bands, in the wheel's own spinning plane.
 const rings=texture(128,128,ctx=>{
  for(let r=64;r>=1;r--){
   ctx.fillStyle=r>60?'#aaa6a1':r>53?'#4b5056':r>19?(r%5?'#65686b':'#797e83'):r>12?'#282733':'#b7b5ac';
   ctx.beginPath();ctx.arc(64,64,r,0,Math.PI*2);ctx.fill();
  }
 });
 const radial=new T.MeshBasicMaterial({map:rings,opacity:0,transparent:true,side:T.DoubleSide,depthWrite:false});
 const disk=new T.CircleGeometry(.263,48).rotateY(Math.PI/2);
 for(const [i,w] of wheels.entries()){
  const cover=new T.Mesh(disk,radial);cover.position.x=i%2?.184:-.184;w.add(cover);
 }
 const plate=new T.Mesh(new T.PlaneGeometry(.508,.125),new T.MeshBasicMaterial({map:texture(512,128,ctx=>{
  ctx.fillStyle='#efe2bf';ctx.fillRect(0,0,512,128);
  ctx.fillStyle='#161928';ctx.font='bold 100px Arial';ctx.textAlign='center';ctx.fillText(url.split('/').pop().split('.')[0].toUpperCase().split('').join(' '),256,101,462);
 })}));
 plate.position.set(0,.486,2.34);body.add(plate);
 const glow=[];
 for(const s of [-1,1]){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:soft,color:0xff1212,blending:T.AdditiveBlending,depthWrite:false}));
  sprite.position.set(s*.588,.755,2.43);sprite.scale.set(1.28,.54,1);body.add(sprite);glow.push(sprite);
 }
 const shading=new T.Mesh(new T.PlaneGeometry(4.05,8.16),new T.MeshBasicMaterial({map:soft,color:0x03000a,transparent:true,opacity:.96,depthWrite:false}));
 shading.rotation.x=-Math.PI/2;shading.position.y=.057;root.add(shading);
 const beams=[];
 if(slot)for(const side of [-1,1]){
  const beam=new T.Mesh(new T.PlaneGeometry(3.7,9),new T.MeshBasicMaterial({
   map:soft,color:0xffefdd,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  beam.position.set(side*.91,.08,-5.3);root.add(beam);beams.push(beam);
 }
 const lamps=slot?[]:[-1,1].map(s=>{
  const l=new T.SpotLight(0xffeed4,0,95,.71,.99,1.12);
  l.position.set(s*.62,.698,-2.39);
  root.add(l,l.target);return l;
 });
 const red=new T.Mesh(new T.PlaneGeometry(3.55,3.6),new T.MeshBasicMaterial({
  map:soft,color:0xff1010,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 red.rotation.x=-Math.PI/2;red.position.set(0,.052,2.92);root.add(red);
 scene.add(root);
 // Screen-door transparency preserves the depth and paint ID in the drawing pass.
 const fade={value:1};
 {
  for(const mat of new Set([...mats,plate.material,...folded.map(row=>row[2])])){
   const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
   mat.customProgramCacheKey=()=>key+'-peer';
   mat.onBeforeCompile=function(s,r){
    compile.call(this,s,r);s.uniforms.coverage=fade;
    s.fragmentShader='uniform float coverage;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',
     '#include <clipping_planes_fragment>\nif(coverage<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>coverage)discard;');
   };
  }
 }
 const kit=customize(root,body,wheels,plate,folded,paint,soft,fade,url);
 // The stock wheel is narrower than 20 pixels in the low chase view.
 // Keep the custom rims intact. Pack the four stock wheels in one draw.
 const wheelMap=texture(128,128,g=>{
  g.fillStyle='#191b20';g.fillRect(0,0,128,128);
  g.translate(64,64);g.strokeStyle='#b0afaa';g.lineWidth=4;
  g.beginPath();g.arc(0,0,45,0,Math.PI*2);g.stroke();
  for(let j=0;j<10;j++){
   g.rotate(Math.PI/5);g.beginPath();g.moveTo(0,0);g.lineTo(44,4);g.stroke();
  }
 });
 const simpleGeo=new T.CylinderGeometry(.344,.344,.306,28);
 simpleGeo.clearGroups();
 const uv=simpleGeo.attributes.uv;
 for(let j=0;j<58;j++)uv.setXY(j,0,0);
 simpleGeo.rotateZ(Math.PI/2);
 const simple=new T.InstancedMesh(simpleGeo,new T.MeshLambertMaterial({map:wheelMap}),4);
 simple.frustumCulled=false;simple.visible=false;root.add(simple);
 const rim=wheels[0].children.find(m=>/Forged|Alloy/.test(m.name));
 function color(hex){
  selected.set(hex);paint.color.copy(selected);
  pigments[slot].copy(selected).convertLinearToSRGB();
  for(const [,m,card] of folded)if(m===paint)card.color.copy(selected);
 }
 function update(c,n,world){
  fade.value=c.ghost>0&&!slot ? .46 : (c.opacity??1);
  dent.set(c.dent);
  radial.opacity=.85*T.MathUtils.smoothstep(Math.abs(c.speed),6,26)*fade.value;
  shading.material.opacity=.96*fade.value;
  shading.scale.setScalar(world===5?1.19:1);
  paint.color.copy(world===1?base:selected);
  paint.emissive.copy(selected).multiplyScalar(world===1?0:.125);
  for(const [mesh,normal,paper] of folded)mesh.material=world===4?paper:world===5&&mesh.userData.sunlit?mesh.userData.sunlit:normal;
  root.position.set(c.x,c.y,c.z);root.rotation.y=-c.yaw;
  if(c.park){root.quaternion.copy(c.q);root.position.y+=.49;root.translateY(-.49)}
  body.quaternion.copy(root.quaternion).invert().multiply(c.q);
  body.position.set(0,-.49,0).applyQuaternion(body.quaternion);body.position.y+=.49;
  simple.visible=c.detail<.5&&!!rim?.visible&&fade.value===1;
  if(simple.visible)simple.material.color.copy(rim.material.color);
  wheels.forEach((w,i)=>{
   const tyre=c.wheels[i];
   w.position.set(tyre.x,.344+(c.floatTime>0?-.16:tyre.travel)-.49,tyre.z).applyQuaternion(body.quaternion);
   w.position.y+=.49;
   w.rotation.set(tyre.spin,i<2?-c.front:0,0,'YXZ');
   w.quaternion.premultiply(body.quaternion);
   w.visible=!simple.visible;
   if(simple.visible){w.updateMatrix();simple.setMatrixAt(i,w.matrix)}
  });
  if(simple.visible)simple.instanceMatrix.needsUpdate=true;
  if(c.motion){
   // Apply the residual movement only to the shell, after placing the tyres.
   let {pitch,roll,lift,dr}=c.motion;
   if(c.vehicle===3&&Math.abs(c.speed)<1.5&&c.throttle<.2){
    const phase=performance.now()*.071;
    const idle=(1-Math.abs(c.speed)/1.5)*(1-5*c.throttle);
    roll+=idle*(.0027*Math.sin(phase)+.0014*Math.sin(phase*.68));
    lift+=idle*.0022*Math.sin(phase*1.32);
   }else if(c.vehicle===2){
    // Shorten the return stroke without advancing the physical suspension.
    roll*=.82;
    if(roll*dr<0)roll=Math.sign(roll)*Math.max(0,Math.abs(roll)-.043*Math.abs(dr));
   }else if(c.vehicle===1){
    lift-=.035*T.MathUtils.smoothstep(c.speed,33,66);
   }
   body.rotateX(pitch);body.rotateZ(roll);
   body.position.y+=lift;
  }
  const a=c.park?{x:c.x,y:c.y,z:c.z,dx:0,dz:0}:track[c.index];
  const normal=new T.Vector3(a.dx*grade,1,a.dz*grade).normalize().applyAxisAngle(new T.Vector3(0,1,0),c.yaw);
  shading.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
  red.quaternion.copy(shading.quaternion);
  const ground=a.y-grade*((c.x-a.x)*a.dx+(c.z-a.z)*a.dz)-c.y;
  shading.position.y=ground+.047;
  red.position.y=ground+.063-red.position.z*normal.z/normal.y;
  shading.visible=red.visible=!c.fall&&(!c.park||!!c.grounded);
  kit.update(shading);
  if(brake)brake.material.emissiveIntensity=.025+5.9*c.brake;
  tail.material.emissiveIntensity=.9+2.4*c.brake;
  glow.forEach(s=>s.material.opacity=(.14+.36*c.brake)*fade.value);
  red.material.opacity=c.brake*.58*fade.value;
  for(const beam of beams){
   beam.visible=shading.visible;beam.quaternion.copy(shading.quaternion);
   beam.position.y=ground+.082-beam.position.z*normal.z/normal.y;
   beam.material.opacity=n*.62*fade.value;
  }
  lamps.forEach((l,i)=>{
   l.intensity=world===5?(c.rain?145:0):3+n*153;
   l.target.position.set((i?2:-2)-6*c.front+Math.sin(c.slip)*11,-2.34,-29);
  });
  for(const m of mats)m.envMapIntensity=(m.name==='Glass'?.21:1.04)*(1-.89*n);
 }
 return Object.assign(update,{root,color,custom:kit.apply});
}
