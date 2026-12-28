import {arena} from './arena.mjs?v=2386f2d4c934';
import {playStunts} from './stunt-games.mjs?v=2386f2d4c934';
import * as T from 'three';
import {pieces,props,pinProfile,raycast,clearSpawn} from './maps/stunt.mjs?v=2386f2d4c934';
import {soft} from './model.mjs?v=2386f2d4c934';
const V=T.Vector3,Y=new V(0,1,0),pi=Math.PI;
function surfaceMaterial(){
 const map=new T.TextureLoader().load('./assets/golden/concrete_wall_007_diff_1k.jpg');
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,1024);
 let seed=123;
 const random=()=>(seed=16807*seed%2147483647)/2147483647;
 for(let i=0;i<60;i++){
  const x=random()*1024,z=random()*1024,r=110+random()*690,a=random()*pi*2,b=a+.24+random()*1.4;
  ctx.strokeStyle='rgba(4,6,9,'+(.04+.26*random())+')';ctx.lineWidth=4;
  for(const k of [-1,0,1])for(const j of [-1,0,1])for(const d of [0,32]){
   ctx.beginPath();ctx.arc(x+k*1024,z+j*1024,r+d,a,b);ctx.stroke();
  }
 }
 const scuffs=new T.CanvasTexture(canvas);scuffs.wrapS=scuffs.wrapT=T.RepeatWrapping;scuffs.anisotropy=8;
 const mat=new T.MeshStandardMaterial({map,roughness:.62,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
  s.uniforms.marks={value:scuffs};
  s.vertexShader='attribute vec3 stripe; varying vec3 pattern,xyz;\n'+s.vertexShader.replace('#include <begin_vertex>',
   'pattern=stripe;xyz=position;\n#include <begin_vertex>');
  s.fragmentShader='uniform sampler2D marks;varying vec3 pattern,xyz;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 concrete=texture2D(map,vMapUv).rgb;
   float wear=texture2D(marks,vMapUv*.26).r;
   vec2 cell=abs(fract(vMapUv*1.6)-.5);
   float joint=smoothstep(.494,.5,max(cell.x,cell.y));
   float edge=min(pattern.x,pattern.y);
   float stripe=step(.51,fract(pattern.z*.31+edge*.29));
   vec3 paint=mix(vec3(1.45,.23,.018),vec3(.96,.99,1.),stripe);
   float pool=.24+.76*pow(abs(cos(xyz.z*.05236)*cos(xyz.x*.06283)),3.);
   float ice=(1.-smoothstep(53.,54.,length(xyz.xz-vec2(-6.,-240.))));
   vec3 base=mix(vec3(.65,.79,.98),vec3(.21,.68,.95),ice)*(.025+concrete*.56);
   base=mix(base,paint*(.38+concrete.r),1.-smoothstep(.49,.52,edge));
   diffuseColor.rgb=base*wear*wear*pool*(1.-.34*joint);
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=ice*.42;');
 };
 return mat;
}
function structure(scene){
 const mat=surfaceMaterial();
 const steel=[],lit=[],seats=[],amber=[];
 const obj=new T.Object3D(),put=(list,p,x,y,z,q=new T.Quaternion())=>{
  obj.position.copy(p);obj.scale.set(x,y,z);obj.quaternion.copy(q);obj.updateMatrix();list.push(obj.matrix.clone());
 };
 const bar=(list,a,b,w)=>{
  const d=b.clone().sub(a);
  put(list,a.clone().lerp(b,.5),w,d.length(),w,new T.Quaternion().setFromUnitVectors(Y,d.normalize()));
 };
 for(const {n,m,kind,vertices,faces} of pieces){
  if(kind==='wall'){
   const a=atEdge(0),b=atEdge(n);
   function atEdge(i){return new V().fromArray(vertices,i*3*(m+1))}
   for(let i=0;i<24;i++){
    const p=a.clone().lerp(b,i/24);bar(steel,p,p.clone().addScaledVector(Y,21),.13);
    if(i%4===0)bar(steel,p.clone().addScaledVector(Y,21),p.clone().addScaledVector(Y,96),.09);
   }
   for(let h=24;h<=96;h+=6)bar(steel,a.clone().addScaledVector(Y,h),b.clone().addScaledVector(Y,h),.042);
   for(let i=0;i<=10;i++)bar(steel,a.clone().addScaledVector(Y,3+i*1.8),b.clone().addScaledVector(Y,3+i*1.8),.045);
   continue;
  }
  const g=new T.BufferGeometry(),uv=[],pattern=[];
  const at=(i,j)=>new V().fromArray(vertices,3*(i*(m+1)+j));
  let dist=0;
  const rail=kind==='ring'||kind==='spiral'||kind==='jump'||kind==='landing';
  for(let i=0;i<=n;i++){
   if(i)dist+=at(i,0).distanceTo(at(i-1,0));
   const width=at(i,0).distanceTo(at(i,m));
   for(let j=0;j<=m;j++){
    uv.push(width*j/m/9,dist/9);
    pattern.push(rail?width*j/m:5,rail||kind==='bank'||kind==='bowl'?width*(1-j/m):5,dist);
   }
   if(!rail||!i)continue;
   const stride=kind==='ring'?4:kind==='spiral'?5:8;
   if(i%stride)continue;
   for(const j of [0,m]){
    const p=at(i,j),a=at(i-stride,j);
    const under=t=>{
     const point=at(t,j);
     const tangent=at(Math.min(n,t+1),j).sub(at(Math.max(0,t-1),j));
     return point.addScaledVector(tangent.cross(at(t,m).sub(at(t,0))).normalize(),1.1);
    };
    const b=under(i),d=under(i-stride);
    bar(steel,p,a,.22);bar(steel,b,d,.16);bar(steel,p,b,.105);bar(steel,p,d,.115);
    if(i%(stride*3)!==0)bar(i%(stride*6)===stride?lit:amber,p,a,.232);
    if(kind!=='ring'&&i%(stride*3)===0&&p.y>1)bar(steel,p,new V(p.x,0,p.z),.24);
   }
   bar(steel,underBeam(i,0),underBeam(i,m),.19);
   function underBeam(t,j){
    const p=at(t,j),d=p.clone().sub(at(t-stride,j));
    return p.addScaledVector(d.cross(at(t,m).sub(at(t,0))).normalize(),.46);
   }
  }
  g.setIndex(new T.BufferAttribute(faces,1));g.setAttribute('position',new T.BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('stripe',new T.Float32BufferAttribute(pattern,3));
  g.computeVertexNormals();
  const o=new T.Mesh(g,mat);o.receiveShadow=true;o.castShadow=kind!=='floor';scene.add(o);
 }
 const glow=new T.SpriteMaterial({map:soft,color:0xbcecff,transparent:true,opacity:.56,blending:T.AdditiveBlending,depthWrite:false});
 for(let side=0;side<4;side++){
  const n=side%2?6:4,rot=new T.Quaternion().setFromAxisAngle(Y,side*pi/2);
  const at=(x,y,z)=>new V(x,y,z-(side%2?200:300)).applyQuaternion(rot);
  for(let j=0;j<n*5;j++){
   const x=j*20+10-n*50;
   for(let t=0;t<13;t++)put(seats,at(x,3.5+t*.86,-t*1.4),19.4,.8,1.48,rot);
   put(steel,at(x,15,-10),20,.7,22,rot);
   put(steel,at(x,1.6,-.32),20,3.2,.62,rot);
   put(amber,at(x,2.2,.1),19.7,.18,.22,rot);
   put(lit,at(x,14.7,1.1),17,.1,.2,rot);
  }
  for(let j=0;j<n;j++){
   const x=j*100+50-n*50;
   for(const k of [-1,1])bar(steel,at(x+k*1.3,12,-4),at(x+k*1.3,39,-4),.4);
   for(let i=0;i<8;i++)bar(steel,at(x-1.3,13+3*i,-4),at(x+1.3,16+3*i,-4),.26);
   put(steel,at(x,39,-4),14,5,.8,rot);
   for(let i=-5;i<=5;i++)for(let r=-1;r<=1;r++)put(lit,at(x+i*1.21,39+r*1.36,-3.5),1.03,1.17,.28,rot);
   const p=at(x,39,-3),flare=new T.Sprite(glow);flare.position.copy(p);flare.scale.set(22,7,1);scene.add(flare);
  }
 }
 const metal=new T.MeshStandardMaterial({color:0x536679,metalness:.44,roughness:.46});
 for(const [list,material] of [[steel,metal],[seats,new T.MeshLambertMaterial({color:0x354464})],
  [lit,new T.MeshBasicMaterial({color:new T.Color(3.5,5,7)})],[amber,new T.MeshBasicMaterial({color:new T.Color(3,.41,.035)})]]){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,list.length);
  list.forEach((a,i)=>mesh.setMatrixAt(i,a));scene.add(mesh);
 }
}
function dynamic(scene,c){
 const models={};
 const pin=new T.LatheGeometry(pinProfile.map(([x,y])=>new T.Vector2(x,y)),24);
 const white=new T.MeshStandardMaterial({color:0xfff8e8}),red=new T.MeshStandardMaterial({color:0xe82818});
 const wood=new T.MeshStandardMaterial({color:0xd79049}),trim=new T.MeshStandardMaterial({color:0x3a271a});
 const box=new T.BoxGeometry();
 for(const kind of ['pin','drum','crate']){
  const obj=models[kind]=new T.Group();
  const part=(geo,mat,y=0)=>{const m=new T.Mesh(geo,mat);m.position.y=y;m.castShadow=true;obj.add(m);return m};
  if(kind==='pin'){
   part(pin,white);
   for(const y of [.36,.64])part(new T.CylinderGeometry(.35,.395,.17,24),red,y);
  }else if(kind==='drum'){
   part(new T.CylinderGeometry(.5,.5,1.4,20),red);
   for(const y of [-.38,.38])part(new T.CylinderGeometry(.51,.51,.1,20),white,y);
  }else{
   part(box,wood).scale.setScalar(1.28);
   for(const y of [-.51,.51])part(box,trim,y).scale.set(1.3,.08,1.3);
   for(const k of [-1,1]){
    const plank=part(box,trim);plank.scale.set(.084,1.45,1.3);plank.rotation.z=.82*k;
   }
  }
 }
 const objs=props.map(p=>{const o=models[p.kind].clone();scene.add(o);return o});
 return ()=>c.objects.forEach((b,i)=>{
  const o=objs[i];o.position.copy(b.translation());o.quaternion.copy(b.rotation());
 });
}
function chase(cam,c){
 const orientation=new T.Quaternion(),forward=new V(),up=new V(),right=new V();
 let resetId,flight=0;
 return (dt,scale,heading,reverse)=>{
  const a=c.resetId!==resetId?1:1-Math.exp(-dt*16);
  resetId=c.resetId;
  const velocity=new V().copy(c.body.linvel());
  const nose=new V(0,0,-1).applyQuaternion(c.q);
  const air=!c.grounded&&c.airTime>.04;
  flight+=((air?1:0)-flight)*(1-Math.exp(-dt*4));
  up.copy(air||!c.grounded&&c.airTime>.25?Y:c.normal);
  forward.copy(nose);
  if(velocity.lengthSq()>9){
   if(air)forward.copy(velocity).normalize();
   else if(c.speed>0)forward.lerp(velocity.normalize(),.52);
  }
  if(!air&&up.y>.88)forward.set(Math.sin(heading),0,-Math.cos(heading));
  if(air)forward.y=Math.min(.2,forward.y*.6);
  right.crossVectors(forward,up);
  if(right.lengthSq()<.0001)right.set(1,0,0).applyQuaternion(orientation);
  right.normalize();
  forward.crossVectors(up,right).normalize();
  orientation.slerp(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward.negate())),a);
  forward.set(0,0,-1).applyQuaternion(orientation);cam.up.copy(Y).applyQuaternion(orientation);
  if(reverse)forward.negate();
  const center=new V().copy(c.body.translation());
  const delta=forward.clone().multiplyScalar(-(7+flight*3)*scale).addScaledVector(cam.up,2.6+flight*1.3);
  const len=delta.length(),dir=delta.normalize(),hit=raycast(c,center,dir,len+.25);
  cam.position.copy(center).addScaledVector(dir,hit?Math.max(.15,hit.timeOfImpact-.29):len);
  cam.lookAt(center.addScaledVector(forward,3.6).addScaledVector(cam.up,.41-flight*1.16));
  return 56+Math.min(13,Math.abs(c.speed)*.18)+flight*4;
 };
}
export function stadium(scene,c,cam){
 scene.background=new T.Color(0x050c1c);scene.fog=new T.FogExp2(0x20344e,.00265);
 const key=new T.DirectionalLight(0xe3f4ff,2.2);
 key.castShadow=true;key.shadow.mapSize.set(1536,1536);
 Object.assign(key.shadow.camera,{near:1,far:170,right:51,left:-51,bottom:-51,top:51});
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.027;key.shadow.bias=-.00014;
 scene.add(key,key.target,new T.HemisphereLight(0xc5e2ff,0x48496a,1.14));
 structure(scene);
 let storage;
 try{storage=localStorage}catch{}
 c.arena=playStunts(c,storage);
 const refresh=dynamic(scene,c),show=arena(scene,c);
 return {camera:chase(cam,c),update(world,look){
  const id=look??4;
  scene.background.set([0xe19c62,0xaf6355,0x140c35,0x5abeee,0x050c1c][id]);
  scene.fog.color.set([0xe5bb7d,0xee9e94,0x312968,0xacdbef,0x20344e][id]);
  key.intensity=[3.6,2.7,1.26,4,2.2][id];key.color.set([0xffbc69,0xfa8d68,0x887aff,0xfffcdb,0xe3f4ff][id]);
  key.position.set(c.x-31,c.y+68,c.z-17);key.target.position.copy(c);refresh();show();
 },join(friend,rank){
  for(let d=5+rank*2;d<80;d+=4){
   const x=friend.x-d*Math.sin(friend.yaw),z=friend.z+d*Math.cos(friend.yaw);
   if(!clearSpawn(x,z))continue;
   const hit=raycast(c,new V(x,55,z),new V(0,-1,0),56);
   if(hit&&hit.timeOfImpact>54.98){
    c.checkpoint={x,z,y:0,heading:friend.yaw};return;
   }
  }
 }};
}
