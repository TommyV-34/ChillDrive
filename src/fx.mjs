import * as T from 'three';
import {soft} from './model.mjs?v=cc18e6ea4e0c';
export function tyres(scene){
 const max=1200, pos=new T.BufferAttribute(new Float32Array(max*18),3).setUsage(T.DynamicDrawUsage);
 const g=new T.BufferGeometry();g.setAttribute('position',pos);
 const marks=new T.Mesh(g,new T.MeshBasicMaterial({color:0x17131a,transparent:true,opacity:.53,depthWrite:false,side:T.DoubleSide}));
 marks.frustumCulled=false;scene.add(marks);
 const smoke=Array.from({length:74},()=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:soft,color:0xe4dada,depthWrite:false}));
  s.visible=false;scene.add(s);return s;
 });
 let last=null,cursor=0,puff=0,timer=0;
 function tick(c,dt){
  timer+=dt;
  const co=Math.cos(c.yaw),si=Math.sin(c.yaw);
  const intensity=c.trail??c.skid* Math.min(1,Math.abs(c.speed)/16);
  if(intensity>.06&&c.skid>.04&&Math.abs(c.speed)>3&&c.grounded===4){
   if(last&&Math.hypot(c.x-last.x,c.z-last.z,c.y-last.y)<.238)return;
   const wheels=c.wheels.slice(2).map(({contact:p})=>[-.116,.116].map(k=>
    c.park?new T.Vector3(k,.028,0).applyQuaternion(c.q).add(p).toArray():[p.x+co*k,p.y+.028,p.z+si*k]));
   if(last)for(let i=0;i<2;i++){
    const [a,b]=last.wheels[i],[d,e]=wheels[i];
    pos.array.set([...a,...b,...e,...e,...d,...a],cursor*18);cursor=(cursor+1)%max;pos.needsUpdate=true;
   }
   last={x:c.x,y:c.y,z:c.z,wheels};
   if(timer>.016+.061*(1-intensity)){
    timer=0;
    for(const [p] of wheels){
     const s=smoke[puff++%smoke.length];s.position.fromArray(p);s.position.y+=.36;
     s.visible=true;s.userData={age:0,side:Math.random()*1.4-.7,k:intensity};
    }
   }
  }else last=null;
 }
 function draw(c,dt){
  for(const s of smoke)if(s.visible){
   const {side,k}=s.userData,t=s.userData.age+=dt;
   s.visible=t<1.48;s.position.x+=side*dt;s.position.y+=dt*.94;
   s.scale.setScalar(.71+t*2.36);s.material.opacity=k*.34*Math.max(0,1-t);
  }
 }
 const bubble=document.createElement('canvas');bubble.width=bubble.height=64;
 const ink=bubble.getContext('2d');ink.strokeStyle='#9cefff';ink.lineWidth=3;
 ink.beginPath();ink.arc(32,32,26,0,Math.PI*2);ink.stroke();
 ink.strokeStyle='white';ink.lineWidth=6;ink.beginPath();ink.arc(32,32,20,3.6,4.6);ink.stroke();
 const ring=new T.CanvasTexture(bubble);
 const confetti=[0xff3451,0x31ceac,0xffbe26,0x7f55ff];
 function style(world){
  smoke.forEach((s,i)=>{
   if(!s.visible)return;
   const {age,side,k,dust}=s.userData;
   const m=s.material;
   const map=world===3?ring:world===4?null:soft;
   if(m.map!==map){m.map=map;m.needsUpdate=true}
   m.color.set(dust?0xbca58a:world===3?0xb8faff:world===4?confetti[i%4]:world===2?(i%2?0x28ffff:0xfe2690):0xe4dada);
   s.scale.setScalar(.71+age*2.36);m.rotation=0;
   if(world===3)s.scale.setScalar(.13+age*.32);
   if(world===4){s.scale.set(.084,.19,1);m.rotation=side*age*19}
   m.opacity=k*(world===3||world===4?.86:.45)*Math.max(0,1-age/1.48)**1.6;
  });
 }
 function dust(c,kick){
  for(let i=0;i<Math.ceil(kick*22);i++){
   const s=smoke[puff++%smoke.length];s.visible=true;
   s.position.set(i%2?1:-1,.22,Math.random()*3-1.5).applyQuaternion(c.q).add(c);
   s.userData={age:0,side:(i%2?1:-1)*Math.random()*4,k:kick,dust:true};
  }
 }
 return {tick,draw,style,dust,clear:(erase=false)=>{
  last=null;
  if(erase){
   pos.array.fill(0);pos.needsUpdate=true;cursor=0;
   for(const s of smoke)s.visible=false;
  }
 }};
}
