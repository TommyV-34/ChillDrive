import R from '../vendor/rapier/rapier.mjs';
import {Vector3,Quaternion} from 'three';
import {profiles} from './profiles.mjs?v=7b3f56962545';
import {grid} from './race.mjs?v=7b3f56962545';
const names=['Duru','Berk','Ece','Mert','Ela','Kuzey','Deniz'];
const colors=['#eb4534','#408bea','#ffbd2d','#1bd099','#db72fd','#ffdfe1','#2b3050'];
const up=new Vector3(0,1,0),side=new Vector3(1,0,0);
const diff=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
export function opponents(route,count,level,world){
 const wide=route.at(0).r.loop, lanes=wide?[2.4,5.5,8.3]:[-1.56,1.56];
 const bots=[];
 for(let slot=1;slot<=count;slot++){
  const p=grid(route,slot),vehicle=slot%4,spec=profiles[vehicle];
  const r={...p,slot,vehicle,spec,id:'bot'+slot,name:names[slot-1],color:colors[slot-1],yaw:p.heading,
   metres:-6.5*Math.floor(slot/2),time:0,next:1,out:false,speed:0,turn:0,brake:0,front:0,slip:0,park:true,
   q:new Quaternion().setFromAxisAngle(up,-p.heading),grounded:4,stuck:0,stops:0,
   wheels:[-1.39,1.39].flatMap(z=>[-.85,.85].map(x=>({x,z,spin:0,travel:0})))};
  if(world){
   r.b=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y+.49,p.z).setRotation(r.q));
   world.createCollider(R.ColliderDesc.roundCuboid(.86,.31,2.08,.06).setFriction(.14).setRestitution(.05),r.b);
  }
  bots.push(r);
 }
 function decide(r,player,traffic){
  const v=r.speed,at=r.metres;
  // Leave headroom below each car’s last gear, including the short-geared four.
  let cap=Math.min(r.spec.gears.at(-1)*.99,[60,71,81][level]*(1-.009*(r.slot%4)));
  // Drivers keep a cornering reserve, especially in the more powerful cars.
  const corner=1+.36*(r.spec.grip-1);
  let apex=0;
  for(let i=0;i<24+v*v/15;i+=9){
   const s=Math.min(route.length-6,at+i);
   const curve=diff(route.at(s+6).heading-route.at(s-6).heading)/12;
   if(i<=v*.52+6)apex+=curve;
   const bend=Math.abs(curve);
   cap=Math.min(cap,Math.sqrt([7.2,9.2,11.6][level]*corner/Math.max(.0001,bend)+Math.max(0,i-12)*15));
  }
  const threats=[];
  function consider(x,z,speed,width=1){
   const near=(x-r.x)*r.dx+(z-r.z)*r.dz;
   if(near< -9||near>Math.max(25,v*1.45))return;
   threats.push({near,lane:r.d+(z-r.z)*r.dx-(x-r.x)*r.dz,speed,width});
  }
  for(const o of bots)if(o!==r)consider(o.x,o.z,o.speed);
  if(player)consider(player.x,player.z,player.speed);
  for(const v of traffic)if(Math.abs(v.x-r.x)<135&&Math.abs(v.z-r.z)<135)consider(v.x,v.z,v.speed,v.width);
  let cost=Infinity;
  for(const lane of lanes){
   const line=(wide?5.5:0)+clip(apex*80,-1,1)*(wide?3:1.56);
   let penalty=Math.abs(lane-r.d)*.4+(lane===r.target?0:1.3)+Math.abs(lane-line)*(.55+level*.24);
   for(const a of threats)if(Math.abs(a.lane-lane)<a.width+1.1)
    penalty+=a.near<0?50:Math.max(0,32+v*.65-a.near);
   if(penalty<cost){cost=penalty;r.target=lane}
  }
  for(const a of threats)if(a.near>0&&Math.abs(a.lane-r.d)<a.width+1.05)
   cap=Math.min(cap,Math.max(0,a.speed+(.65*(a.near-6-v*.24))));
  if(r.stuck>1.5){r.target=lanes.at(-1)===r.target?lanes[0]:lanes.at(-1);cap=4}
  r.cap=cap;
 }
 let timer=0;
 function tick(dt,ms,player,traffic=[]){
  if(ms<0)return;
  timer-=dt;
  if(timer<=0){for(const r of bots)decide(r,player,traffic);timer=.085}
  for(const r of bots){
   const accel=[7.65,9.5,10.85][level]*(1+.26*(r.spec.P-1))/(1+.00054*r.speed*r.speed);
   r.brake=+(r.speed>r.cap+1);
   r.speed+=clip(r.cap-r.speed,-10.4*dt,accel*dt);
   if(r.speed<.5&&ms>1800){if(r.stuck<1.5&&r.stuck+dt>=1.5)r.stops++;r.stuck+=dt}else r.stuck=0;
   const dv=clip(r.target-r.d,-dt*3,dt*3)*Math.min(1,r.speed/7);
   r.d+=dv;r.metres+=Math.sqrt(Math.max(0,(dt*r.speed)**2-dv**2));
   if(!r.time&&r.metres>=route.length)r.time=Math.round(ms);
   while(route.gates[r.next]?.metres<=r.metres)r.next++;
   const p=route.at(r.metres,r.d);
   if(!wide&&p.s>=p.r.length-1){
    const over=Math.max(0,r.metres-route.length-24);
    p.x+=over*p.dx;p.z+=over*p.dz;
   }
   const yaw=p.heading+Math.atan2(dv,Math.max(dt*r.speed,.02));
   r.front=clip(diff(yaw-r.yaw)*2,-.32,.32);r.yaw+=diff(yaw-r.yaw)*dt*9;
   r.q.setFromAxisAngle(up,-r.yaw).multiply(new Quaternion().setFromAxisAngle(side,Math.atan(p.slope)));
   Object.assign(r,p);
   for(const w of r.wheels)w.spin+=r.speed*dt/.34;
   r.b?.setNextKinematicTranslation({x:r.x,y:r.y+.49,z:r.z});r.b?.setNextKinematicRotation(r.q);
  }
 }
 return {bots,tick,dispose(){for(const r of bots)if(r.b)world.removeRigidBody(r.b)}};
}
