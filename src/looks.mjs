import * as T from 'three';
import {regions} from './maps/regions.mjs?v=cc18e6ea4e0c';
import {changeWorld} from './drive.mjs?v=cc18e6ea4e0c';
import {roadPose,at} from './track.mjs?v=cc18e6ea4e0c';
import {scenery,ivory,steel,wood,amber} from './maps/scenery.mjs?v=cc18e6ea4e0c';

export function nextLook(c,direct){
 if(c.wave||c.open||c.slides)return;
 const prev=c.theme,base=c.traffic?5:0;
 let label;
 if(direct===undefined){
  c.theme=(prev===undefined?(c.traffic?1:0):(prev+1)%4);label=regions[c.theme].name;
 }else{
  const id=direct===-1?(c.legacy??c.world)+1:direct;
  c.legacy=id%6;c.theme=c.legacy===5&&!c.traffic?0:undefined;
  const target=c.theme===0?base:c.legacy;
  if(target===c.world&&prev===c.theme)return;
  changeWorld(c,target);
  label=['Dağ Gecesi','Karakalem','Neon','Su Altı','Kağıt Maket','Altın Saat'][c.legacy];
 }
 if(!c.wave){
  c.wave={x:c.x,y:c.y,z:c.z,from:c.world,age:0,speed:Math.abs(c.speed)};
  if(direct===undefined)c.world=base;
 }
 c.wave.prevTheme=prev;
 return label;
}
export function decorations(scene,car){
 const groups=[],dummy=new T.Object3D(),cube=new T.BoxGeometry(),tree=new T.ConeGeometry(1,1,9),crown=new T.IcosahedronGeometry(1,1),pole=new T.CylinderGeometry(1,1,1,9);
 for(let id=0;id<4;id++){
  const style=regions[id],g=new T.Group();groups.push(g);g.visible=false;scene.add(g);
  const kit=scenery(()=>0),{frame,out}=kit;
  const labels=[];
  function sector(s,d,x,y,z,yaw,i){
   const f=frame(x,y,z,yaw),col=[0xab4026,0xb14f2f,0xff2398,0x116bb4][id];
   const h=10+(i*53%11);
   f.box(style.rail,0,.7,0,.29,.37,10);
   if(i%2===0){
    f.post(wood,d*4,3,0,.34,9);
    for(let j=0;j<3;j++)f.form(id===2||id===3?'tree':'crown','stone',
     [j%2?0xcb4827:0xf19829,j%2?0x96466d:0x718438,0x193645,0x667842][id],
     d*4+Math.sin(i+j),5+j*2,j-1,id<2?3.8:1.55,id<2?2.8:7,id<2?3.6:1.5);
   }
   if(i%5===1){
    f.post(style.pole,0,3,0,.11,7);
    const q=f.pt(0,5,0);labels.push({...q,yaw:yaw+(d<0?Math.PI:0)});
   }
   if(i%3!==1)return;
   const height=id===3?h*.55:id===2?h*2:h;
   const u=d*18;
   f.box([0x89402d,0xe4b47e,0x24213f,0xf4e7cb][id],u,height*.5-4,0,13,height+8,16);
   for(let j=2;j<height;j+=3.5){
    f.box(id===2?0x62319e:0x25485d,u,j,0,13.22,1.44,16.21);
    for(let k=0;k<3;k++)f.form('cube',id===2?'light':'stone',id===2?(k%2?0x28deff:col):ivory,u-6.68*d,j,(k-1)*5,.2,1.7,.56);
   }
   f.box(col,u,height+.24,0,14,.47,17);
   if(id===0){f.post(steel,u,h+2,0,.6,4);f.post(wood,u,h+5,0,2.64,5)}
   if(id===1)f.form('tree','stone',0x933523,u,h+2,0,11,4.4,11);
   if(id===2)f.form('cube','light',i%2?col:0x22deff,u-7*d,height/2,0,.94,height,2.21);
  }
  if(car.park){
   for(const d of [-1,1])for(let i=0;i<49;i++)sector(0,d,209*d,0,i*12-292,0,i);
   for(const d of [-1,1])for(let i=0;i<34;i++)sector(0,d,i*12-196,0,-d*308,Math.PI/2,i);
  }else{
   // Each chunk is repositioned in the virtual track frame at its portal seam.
   const n=car.traffic?680:362;
   for(let j=0;j<n;j++)for(const d of [-1,1]){
    const s=car.traffic?j*12:j*16,a=at(Math.floor(s/2));
    if(a.tunnel)continue;
    const p=roadPose(s,d*(a.width+(car.traffic?2.4:2.2)));
    sector(s,d,p.x,p.y,p.z,-p.heading,j);
   }
  }
  const entries=new Map();
  for(const part of out.parts){
   const tile=Math.floor(part.x/300)+Math.floor(part.z/300)*100;
   const key=tile+part.m+part.g;
   if(!entries.has(key))entries.set(key,[]);
   entries.get(key).push(part);
  }
  const mat=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial();
  for(const parts of entries.values()){
   const a=parts[0],mesh=new T.InstancedMesh(({tree,crown,tube:pole,cube})[a.g],a.m==='light'?lit:mat,parts.length);
   for(const [i,p] of parts.entries()){
    dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.yaw;dummy.scale.set(p.w,p.t,p.l);dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(p.col));
   }
   g.add(mesh);
  }
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle=style.board;ctx.fillRect(0,0,512,128);
  ctx.strokeStyle=ctx.fillStyle='#ffefdf';ctx.lineWidth=5;ctx.strokeRect(4,4,504,120);
  ctx.font='bold 57px Arial';ctx.textAlign='center';ctx.fillText(style.name,256,84,482);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.InstancedMesh(new T.PlaneGeometry(5,1.25),new T.MeshBasicMaterial({map}),labels.length);
  labels.forEach((p,i)=>{dummy.position.copy(p);dummy.rotation.y=p.yaw;dummy.scale.setScalar(1);dummy.updateMatrix();sign.setMatrixAt(i,dummy.matrix)});
  g.add(sign);
 }
 return id=>{groups.forEach((g,i)=>g.visible=id===i)};
}
