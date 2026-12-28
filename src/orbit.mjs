import * as T from 'three';
import R from '../vendor/rapier/rapier.mjs';
import {read,write,listen} from './garage.mjs?v=8ea934e8b0e3';

export function orbit(canvas){
 let held=false,yaw=0,pitch=0,released=-Infinity,from=0,up=0,lastX,lastY;
 const cfg=read('chill.ui.ayar',{}),rad=Math.PI/180;
 let weight=0;
 let target=T.MathUtils.clamp(Number(read('chill.zoom',1))||1,.62,1.85),zoom=target;
 listen('ayar',({ad,deger})=>cfg[ad]=deger);
 function release(){
  if(!held)return;
  held=false;released=performance.now();from=yaw;up=pitch;
  if(document.pointerLockElement===canvas)document.exitPointerLock();
 }
 const allowed=()=>ui.durum()==='oyun'&&document.getElementById('entry')?.hidden!==false;
 addEventListener('contextmenu',e=>{if(allowed())e.preventDefault()});
 addEventListener('mousedown',e=>{
  if(e.button!==2||!allowed())return;
  e.preventDefault();held=true;lastX=e.clientX;lastY=e.clientY;
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
 });
 document.addEventListener('pointerlockchange',()=>{
  if(!held&&document.pointerLockElement===canvas)document.exitPointerLock();
 });
 addEventListener('mousemove',e=>{
  if(!held)return;
  const locked=document.pointerLockElement===canvas,s=(cfg.hassas??100)*.000036;
  const x=locked?e.movementX:e.clientX-lastX,y=locked?e.movementY:e.clientY-lastY;
  lastX=e.clientX;lastY=e.clientY;
  yaw=Math.atan2(Math.sin(yaw+x*s),Math.cos(yaw+x*s));
  pitch=T.MathUtils.clamp(pitch+y*s*(cfg.ters==='Açık'?-1:1),-5*rad,55*rad);
 });
 addEventListener('mouseup',e=>{if(e.button===2)release()});
 addEventListener('blur',release);
 addEventListener('wheel',e=>{
  if(!allowed())return;
  e.preventDefault();target=T.MathUtils.clamp(target*Math.exp(.105*Math.sign(e.deltaY)),.62,1.85);
  write('chill.zoom',target);
 },{passive:false});
 const origin=new T.Vector3(),dir=new T.Vector3();
 return {
  update(c,now,dt,reverse){
   if(!allowed())release();
   zoom=T.MathUtils.damp(zoom,target,10,dt);
   if(!held){
    if(Math.abs(c.speed)<.45){released=now;from=yaw;up=pitch}
    const fade=1-T.MathUtils.smoothstep(now-released,800,1400);
    yaw=from*fade;pitch=up*fade;
   }
   weight=reverse?0:T.MathUtils.damp(weight,held||yaw||pitch?1:0,14,dt);
   if(weight<.001)weight=0;
   return reverse?0:yaw;
  },
  get moving(){return held||Math.abs(yaw)+Math.abs(pitch)>.00001||Math.abs(zoom-target)>.001},
  place(c,cam,angle,reverse,tunnel){
   if(c.fall||reverse)return;
   origin.set(c.x,c.y+.85,c.z);
   const focus=cam.getWorldDirection(new T.Vector3()).multiplyScalar(cam.position.distanceTo(origin)).add(cam.position);
   if(weight){
    const r=origin.distanceTo(cam.position)*zoom;
    cam.position.lerp(new T.Vector3(c.x-Math.sin(angle)*r*Math.cos(pitch),origin.y+r*Math.sin(pitch),c.z+Math.cos(angle)*r*Math.cos(pitch)),weight);
   }else if(zoom!==1)cam.position.sub(origin).multiplyScalar(zoom).add(origin);
   else if(!c.open)return;
   tunnel?.(c,cam.position);
   dir.subVectors(cam.position,origin);
   const len=dir.length();dir.normalize();
   const hit=c.sim.castRay(new R.Ray(origin,dir),len+.28,true,R.QueryFilterFlags.ONLY_FIXED);
   if(hit)cam.position.copy(origin).addScaledVector(dir,Math.max(.1,hit.timeOfImpact-.34));
   if(weight||hit)cam.lookAt(focus.lerp(origin,hit?1:weight));
  }
 };
}
