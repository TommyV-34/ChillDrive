import {Quaternion,Vector3} from 'three';
import {clamp,angle,worlds} from './drive.mjs?v=7b3f56962545';
import {descent,count,portal,track,spacing,wrap,stunt,highway,open} from './track.mjs?v=7b3f56962545';
import {cleanName,validColor} from './garage.mjs?v=7b3f56962545';

export const clock=()=>performance.timeOrigin+performance.now();
export const distance=(a,b)=>(descent?Math.abs(a-b):Math.min(wrap(a-b),wrap(b-a)))*spacing;
const axes=['x','y','z'];
export function nearest(p,eye){
 if(stunt||descent)return new Vector3().copy(p);
 const span=new Vector3().copy(portal);
 const delta=new Vector3().subVectors(eye,p);
 const copy=clamp(Math.round(delta.dot(span)/span.lengthSq()),-1,1);
 return new Vector3().copy(p).addScaledVector(span,copy);
}
export function snapshot(c,profile,seq,time,away){
 const v=c.body.linvel();
 return {vehicle:profile.vehicle??0,roadTime:c.roadTime??0,ghost:c.ghost??0,name:profile.name,color:profile.color,joinOrder:profile.joinOrder??0,seq,time,away,
  x:c.x,y:c.y,z:c.z,vx:v.x,vy:v.y,vz:v.z,q:c.q.toArray(),yaw:c.yaw,turn:c.turn,
  speed:c.speed,front:c.front,steer:c.steer,throttle:c.throttle,brake:c.brake,
  slip:c.slip,skid:c.skid,rpm:c.rpm,fall:!!(c.fall||c.crashed),resetId:c.resetId,index:c.index,world:c.world};
}
const limits={
 x:[-140,620],y:[-100,560],z:[-550,160],vx:[-100,100],vy:[-100,100],vz:[-100,100],
 yaw:[-7,7],turn:[-80,80],speed:[-100,100],front:[-1,1],steer:[-1,1],
 throttle:[0,1],brake:[0,1],slip:[-Math.PI,Math.PI],skid:[0,1],rpm:[0,8000],
 vehicle:[0,3],roadTime:[0,1e9],ghost:[0,2],seq:[0,2**40],joinOrder:[0,2**31],time:[0,1e13],world:[0,worlds.length-1],resetId:[0,2**40],index:[0,3999]
};
const passBounds={x:[-1700,1500],z:[-210,3100],y:[-100,620],index:[0,6387]};
const fields=Object.keys(limits);
export function valid(p){
 if(!p||typeof p!=='object'||Object.keys(p).length!==fields.length+5||
    !p.name||p.name!==cleanName(p.name)||!validColor(p.color)||
    typeof p.away!=='boolean'||typeof p.fall!=='boolean')return false;
 for(const key of fields){
  const n=p[key],range=descent&&passBounds[key]?passBounds[key]:open&&key==='x'?[-220,3820]:open&&key==='z'?[-320,2400]:stunt&&key==='x'?[-205,205]:stunt&&key==='z'?[-305,305]:highway&&key==='z'?[-8300,140]:highway&&key==='x'?[-280,280]:limits[key];
  if(!Number.isFinite(n)||n<range[0]||n>range[1])return false;
 }
 return (open?p.world===5:highway||p.world!==5)&&p.index<count&&[p.vehicle,p.index,p.world,p.seq,p.resetId,p.joinOrder].every(Number.isSafeInteger)&&
   Array.isArray(p.q)&&p.q.length===4&&p.q.every(Number.isFinite)&&Math.abs(Math.hypot(...p.q)-1)<.002;
}

// All clock values are milliseconds. Keep local physics outside the receive path.
export class Stream{
 constructor(live=false){this.live=live;this.probes=[]}
 // Symmetric round-trip probes remove the sender clock offset. Favour short
 // round trips, then slew the estimate to avoid jumps on asymmetric links.
 sync(sent,remote,now){
  if(!(now>sent&&now-sent<1000)||!this.last)return;
  const offset=(sent+now)*.5-remote;
  if(Math.abs(offset-(this.received-this.last.time))>1100)return;
  this.probes.push({dt:now-sent,offset});
  if(this.probes.length>20)this.probes.shift();
  const samples=this.probes.slice().sort((a,b)=>a.dt-b.dt).slice(0,5).sort((a,b)=>a.offset-b.offset);
  this.estimate=samples[Math.floor(samples.length/2)].offset;
 }
 history=[];lags=[];tokens=5;lastTime=0;correction=new Vector3();
 accept(data,now){
  this.tokens=Math.min(5,this.tokens+Math.max(0,now-this.lastTime)*.025);
  this.lastTime=now;
  if(this.tokens<1)return false;
  this.tokens--;
  const old=this.last;
  if(!valid(data)||old&&(data.seq<=old.seq||data.time<=old.time||data.resetId<old.resetId))return false;
  const lag=now-data.time;
  // Monotonic deque of candidates for the trailing 10 s minimum.
  while(this.lags.length&&this.lags[0].now<now-10000)this.lags.shift();
  while(this.lags.length&&this.lags.at(-1).lag>=lag)this.lags.pop();
  this.lags.push({now,lag});
  const best=this.lags[0].lag;
  const desired=this.live?(this.estimate??(Math.abs(best)<250?0:best)):best;
  const delta=desired-this.offset;
  this.offset=!old||Math.abs(delta)>250?desired:this.offset+clamp(delta,-2,2);
  const t=data.time+this.offset;
  if(now-t>3000)return false;
  // Keep both ends of every interpolation interval in the same clock domain.
  for(const item of this.history)item.t=item.time+this.offset;
  const p={...data,t,q:new Quaternion().fromArray(data.q).normalize()};
  if(old&&(old.resetId!==p.resetId||t-old.t>600||nearest(old,p).distanceTo(p)>12)){
   this.history.length=0;this.previous=null;this.correction.setScalar(0);
  }
  this.last=p;this.received=now;
  this.history.push(p);
  if(this.history.length>16)this.history.shift();
  return true;
 }
 sample(now,eye){
  const h=this.history,end=this.last;
  if(!end)return null;
  const t=now-(this.live?0:100);
  let j=h.length-1;
  while(j>0&&h[j].t>t)j--;
  const a=h[j],b=h[j+1],p={...a,q:a.q.clone()};
  const age=t-end.t;
  // Leave one packet of grace during fade-out for the live clock. A lost
  // packet plus late delivery otherwise causes a one-frame hard stop.
  const horizon=this.live?300:250;
  p.opacity=clamp(1-(age-250)/320);
  if(b){
   const dt=(b.t-a.t)/1000,u=clamp((t-a.t)/(b.t-a.t)),v=1-u;
   const origin=nearest(a,b);
   for(const k of axes)p[k]=origin[k]*v*v*(1+2*u)+b[k]*u*u*(3-2*u)
     +dt*u*v*(v*a['v'+k]-u*b['v'+k]);
   p.q.slerp(b.q,u);p.yaw+=angle(b.yaw-a.yaw)*u;
   for(const k of ['speed','front','brake','throttle','skid','rpm','slip'])p[k]+=(b[k]-a[k])*u;
  }else{
   const dt=a.away?0:clamp(age,0,horizon)/1000;
   for(const k of axes)p[k]+=a['v'+k]*dt;
   p.yaw+=a.turn*dt;
   const dq=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-a.turn*dt);
   if(stunt)p.q.multiply(dq);else p.q.premultiply(dq);
  }
  // Blend prediction errors only, without low-pass filtering steady motion.
  const last=this.previous,dt=last?(now-last.now)/1000:0;
  if(last&&dt>0&&dt<.1&&last.age<horizon){
   if(last.seq!==end.seq&&last.age>0){
    const predicted=nearest(last,p);
    for(const k of axes)predicted[k]+=last['v'+k]*dt;
    this.correction.subVectors(predicted,p).clampLength(0,2);
   }
   this.correction.multiplyScalar(Math.exp(-dt*22));
   for(const k of axes)p[k]+=this.correction[k];
  }else this.correction.setScalar(0);
  Object.assign(p,nearest(p,eye));
  if(end.away)p.opacity=0;
  if(this.back)p.opacity*=clamp((now-this.back)/350);
  this.previous={...p,seq:end.seq,age,now};
  return p;
 }
}

export function rendezvous(friend){
 if(stunt)return {friend};
 const a=track[friend.index];
 const direction=Math.cos(friend.yaw-a.heading)<0?-1:1;
 // Place in the centre, clear of edges even on a hairpin.
 return {index:wrap(friend.index-4*direction),direction};
}
