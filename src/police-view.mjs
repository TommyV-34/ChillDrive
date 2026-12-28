import * as T from 'three';
import {body} from './touring.mjs?v=cc18e6ea4e0c';
import {soft} from './model.mjs?v=cc18e6ea4e0c';

function lettering(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=124;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#111925';ctx.fillRect(0,0,512,124);
 ctx.font='italic 900 108px Arial';ctx.textAlign='center';ctx.fillStyle='#fff';
 ctx.fillText('POLİS',256,105);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return new T.MeshBasicMaterial({map:t,side:T.DoubleSide});
}
function coach(heavy){
 const g=body(heavy?'suv':'car',true),{color,position,mask}=g.attributes;
 const white=new T.Color(0xecefe8),ink=new T.Color(0x101622);
 for(let j=0;j<position.count;j++){
  if(!mask.getX(j))continue;
  const y=position.getY(j),z=position.getZ(j);
  const panel=y>.31&&y<(heavy?1.02:.91)&&Math.abs(z)<1.26;
  const stripe=y>.42&&y<.49;
  const c=panel!==stripe?white:ink;
  color.setXYZ(j,c.r,c.g,c.b);
 }
 return g;
}
export function policeView(scene,cam,c,audio){
 const law=c.law;
 const root=new T.Group();scene.add(root);
 const hull=new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.26,side:T.DoubleSide});
 const steel=new T.MeshStandardMaterial({color:0x202530,metalness:.68,roughness:.31});
 const text=lettering(),box=new T.BoxGeometry(),badge=new T.PlaneGeometry();
 const batches=[],pose=new T.Object3D(),part=new T.Object3D(),m=new T.Matrix4();
 function batch(g,material,count=20){
  const mesh=new T.InstancedMesh(g,material,count);
  mesh.frustumCulled=false;mesh.count=0;
  root.add(mesh);batches.push(mesh);return mesh;
 }
 const cars=[batch(coach(false),hull),batch(coach(true),hull)];
 for(const b of cars)b.castShadow=b.receiveShadow=true;
 const rail=batch(box,steel,360),labels=batch(badge,text,80);
 const lenses=batch(box,new T.MeshBasicMaterial(),120);
 const shade=batch(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:soft,transparent:true,color:0x0b0810,opacity:.92,depthWrite:false}));
 const flare=batch(badge,new T.MeshBasicMaterial({map:soft,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),40);
 const lights=Array.from({length:4},()=>new T.PointLight(0xffffff,0,13,1.8));
 root.add(...lights);
 const red=new T.Color(4.2,.024,.03),blue=new T.Color(.016,1.45,19),dark=new T.Color(.04,.045,.07),white=new T.Color(3,3,3);
 function add(batch,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
  part.position.set(x,y,z);part.rotation.set(rx,ry,rz);part.scale.set(w,h,d);part.updateMatrix();
  if(color)batch.setColorAt(batch.count,color);
  batch.setMatrixAt(batch.count++,m.multiplyMatrices(pose.matrix,part.matrix));
 }
 const hud=document.createElement('div');hud.id='dispatch';hud.hidden=true;
 hud.innerHTML='<div id="dispatchTitle"></div><div id="heat"><i></i><i></i><i></i><i></i><i></i></div><div id="radio"></div>';
 document.getElementById('hud').append(hud);
 const [caption,heat,radio]=hud.children;
 const look=new T.Vector3(),pos=new T.Vector3();
 function inView(p,eye){
  pos.copy(p);pos.y+=1;pos.project(eye);
  return pos.z<=1&&pos.z>=-1&&Math.abs(pos.x)<1.14&&Math.abs(pos.y)<1.14;
 };
 law.visible=p=>inView(p,cam)||!!law.mirror&&inView(p,law.mirror);
 return now=>{
  const hot=law.level>0,caught=law.phase==='caught',search=law.phase==='search';
  hud.hidden=law.mode==='off'||!hot&&!law.message;
  if(!hud.hidden){
   hud.className=caught?'caught':search?'search':'';
   caption.textContent=caught?'YAKALANDIN':search?'ARAMA  ·  '+Math.ceil(law.timer)+' sn':hot?'ARANMA  '+law.level:'KURTULDUN';
   heat.hidden=caught||!hot;
   Array.from(heat.children).forEach((e,i)=>e.className=i<law.level?'lit':'');
   radio.textContent=caught?'':law.message;
  }
  for(const b of batches)b.count=0;
  const fleet=law.mode==='off'?[]:[...law.units,...law.remote].filter(u=>u.y>-6).map(u=>({
   u,d:pos.copy(u).distanceTo(c),on:u.alert??hot
  })).sort((a,b)=>a.d-b.d).slice(0,20);
  for(const light of lights)light.intensity=0;
  const voices=[];
  for(const {u,d,on} of fleet){
   if(d>430)continue;
   const roof=u.heavy?1.762:1.46;
   pose.position.copy(u);pose.position.y+=.49;pose.quaternion.copy(u.q);pose.translateY(-.49);
   pose.scale.set(u.heavy?1.09:1,1,u.heavy?1.08:1);pose.updateMatrix();
   add(cars[+u.heavy],0,0,0,1,1,1);
   add(shade,0,.054,0,4.9,1,9);
   add(rail,0,roof,0,1.42,.076,.29);
   const pulse=(Math.floor(now*.008+u.id*1.3)%4);
   const sign=pulse<2?-1:1;
   for(const side of [-1,1]){
    const active=on&&side===sign,lit=active?(side===1?blue:red):dark;
    add(lenses,side*.365,roof+.082,0,.67,.106,.242,lit);
    if(active&&d<165){
     look.set(side*.365,roof+.13,0).applyMatrix4(pose.matrix);
     part.position.copy(look);part.quaternion.copy(cam.quaternion);
     part.scale.setScalar(pulse%2?1.5:2.3);part.updateMatrix();
     flare.setColorAt(flare.count,lit);flare.setMatrixAt(flare.count++,part.matrix);
    }
    if(d>90)continue;
    add(labels,side*.933,.661,.04,1.46,.34,1,null,0,side*Math.PI/2);
    add(rail,side*.49,.52,-2.26,.079,.62,.102);
    add(lenses,side*.49,.71,-2.33,.12,.08,.047,lit);
    add(lenses,side*.68,.59,-2.17,.31,.086,.04,white);
    if(u.heavy){
     add(rail,side*.69,roof+.017,.36,.052,.05,1.45);
     add(rail,side*.97,.228,.02,.147,.076,2.16);
    }
   }
   if(d<90){
    for(const y of [.34,.62])add(rail,0,y,-2.3,1.63,.067,.085);
    add(rail,.53,roof+.245,.59,.021,.55,.021,null,.3);
    add(labels,0,.71,2.215,.90,.207,1);
    add(labels,0,roof+.016,.36,1.06,.256,1,null,-Math.PI/2);
   }
   if(on&&voices.length<4&&d<180){
    const l=lights[voices.length];
    l.position.set(.46*sign,roof+.36,0).applyMatrix4(pose.matrix);
    l.color.setHex(sign===1?0x267fff:0xff1730);
    l.intensity=d<45?((pulse%2?44:96)*(sign===1?1.48:.72)):0;
    voices.push({d,speed:Math.abs(u.speed)});
   }
  }
  audio.sirens(voices);
  for(const b of batches){
   b.visible=b.count>0;b.instanceMatrix.needsUpdate=true;
   if(b.instanceColor)b.instanceColor.needsUpdate=true;
  }
 };
}
