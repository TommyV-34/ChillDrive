import {highwayFlow,mix32} from './flow.mjs?v=2386f2d4c934';
import R from '../vendor/rapier/rapier.mjs';
import {Vector3 as V,Quaternion,Euler} from 'three';
import {track,grade,length,roadPose,portal} from './track.mjs?v=2386f2d4c934';
export const lanes=[-6,-2,2,6];
export const sizes={car:[1.85,4.4,1.48],van:[2.08,5.6,2.32],bus:[2.46,11,3.24],truck:[2.5,13,3.68]};
const mod=(x,n)=>((x%n)+n)%n;
const clamp=x=>Math.max(0,Math.min(1,x));
const streams=[{count:210,speed:-83/3.6},{count:175,speed:-74/3.6}];
export function distanceAlong(c){
 const a=track[c.index];
 return 2*c.index+(c.x-a.x)*a.dx+(c.z-a.z)*a.dz;
}
export function traffic(seed,time,s,back=50,ahead=600,opposite=true){
 const list=[];
 const base=seed%157;
 highwayFlow(seed,time,s,back,ahead,sizes,list);
 for(let row=4;opposite&&row<6;row++){
  const {count,speed}=streams[row-4],period=length/count,shift=base+row*17+speed*time;
  const start=Math.ceil((s-back-shift-7)/period),end=(s+ahead-shift+7)/period;
  for(let j=start;j<=end;j++){
   const id=row*1000+mod(j,count),rand=mix32(seed+id*319);
   const pos=j*period+shift+((rand%13)-6);
   const delta=pos-s;
   if(delta < -back||delta>ahead)continue;
   const signal=0,sideSpeed=0,x=-15-(row-4)*8-4*(rand%2);
   const variant=(rand>>>6)%12;
   const kind=variant===0?'truck':variant===1?'bus':variant<4?'van':'car';
   const [width,extent,height]=sizes[kind];
   list.push({id,x,delta,pos,speed,sideSpeed,signal,kind,width,extent,height,rand});
  }
 }
 return list;
}
export function clearLane(c){
 const s=2*c.index;
 const cars=traffic(c.seed,c.roadTime,s,65,65,false);
 let best=2,gap=-1,nearest=Infinity;
 for(const x of lanes){
  let room=65;
  for(const v of cars)if(Math.abs(v.x-x)<3)room=Math.min(room,Math.abs(v.delta)-v.extent/2);
  const distance=Math.abs(x-c.offset);
  // Prefer the closest lane with clearance for both ends of the car.
  if(room>=8 ? distance<nearest||(distance===nearest&&room>gap) : gap<8&&room>gap){
   gap=room;best=x;nearest=room>=8?distance:Infinity;
  }
 }
 return best;
}
export const masses={car:840,van:1400,bus:8500,truck:12400};
const yaw=new Euler(0,0,0,'YXZ'),span=new V(),delta=new V();
export function resetTraffic(c){
 Object.assign(c,{ghost:0,combo:0,comboTime:0,events:[],
  nearby:new Map(),stuck:0,drivers:new Map(),decision:0});
 c.fleet??=new Map();c.foreign??=new Map();
 for(const o of c.fleet.values())c.sim.removeRigidBody(o.b);
 c.fleet.clear();c.foreign.clear();
 c.absent=new Set();
 if(!c.flat)for(const v of traffic(c.seed,c.roadTime,2*c.safe,42,42,true))c.absent.add(v.id);
}
function pass(c,v){
 c.combo=c.comboTime>0?c.combo+1:1;c.comboTime=3;
 c.events.push({type:'pass',horn:v.rand%4===0});
}
function shape(v){
 return R.ColliderDesc.roundCuboid(v.width*.5-.09,v.height*.5-.09,v.extent*.5-.09,.09);
}
export function spawn(c,v,p,q){
 const b=c.sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y,p.z).setRotation(q).setCcdEnabled(true));
 const m=masses[v.kind],w=v.width**2,h=v.height**2,l=v.extent**2;
 const center=new V(0,-v.height*(v.kind==='car'?.13:.18),0);
 const inertia=new V(h+l,w+l,w+h).multiplyScalar(m/12);
 const col=c.sim.createCollider(shape(v).setMassProperties(m,center,inertia,new Quaternion()).setFriction(.48).setRestitution(.08),b);
 const o={b,col,v};
 c.fleet.set(v.id,o);return o;
}
export function promote(o){
 const {b,velocity}=o;
 b.setBodyType(R.RigidBodyType.Dynamic,true);
 b.setLinvel(velocity,true);
 b.setLinearDamping(.055);b.setAngularDamping(.55);
 o.dynamic=true;
}
// Four high bits of the wreck id carry the fade phase.
export function retired(c,o,dt){
 const v=o.b.linvel();
 o.still=v.x*v.x+v.y*v.y+v.z*v.z<.64?(o.still||0)+dt:0;
 if(o.still<10){o.fade=0;return false}
 const pos=o.b.translation();
 if(c.body.collider(0).contactCollider(o.col,.08)||c.roadUsers?.().some(p=>p!==c&&(p.x-pos.x)**2+(p.z-pos.z)**2<(o.v.extent/2+2.4)**2)){
  o.fade=0;return false;
 }
 o.fade=(o.fade||0)+dt;
 return o.fade>=1;
}
// A box can balance indefinitely on a flat nose or roof. A restoring
// torque acts only on overturned traffic, never the player's chassis.
const vertical=new V(0,1,0),axis=new V(),local=new V(),rotation=new Quaternion();
export function settle(o,dt){
 const b=o.b;
 rotation.copy(b.rotation());
 axis.copy(vertical).applyQuaternion(rotation);
 if(axis.y<.45)o.righting=true;
 if(!o.righting)return;
 if(axis.y>.985){o.righting=false;return}
 const tilt=Math.acos(Math.min(1,Math.max(-1,axis.y)));
 axis.cross(vertical);
 if(axis.lengthSq()<.0001)axis.set(0,0,1).applyQuaternion(rotation);
 axis.normalize();
 const spin=b.angvel(),rate=axis.dot(spin);
 local.copy(axis).applyQuaternion(rotation.invert());
 const I=b.principalInertia();
 const inertia=I.x*local.x**2+I.y*local.y**2+I.z*local.z**2;
 const a=Math.max(-42,Math.min(42,13*(Math.min(4.1,5.6*tilt)-rate)));
 b.applyTorqueImpulse(axis.multiplyScalar(inertia*a*dt),true);
}
// Test separation against the next fixed step, before Rapier solves the impact.
// This lets the contact solver see the finite mass on the first touching step.
export function closing(col,other,v,w,dt){
 const hit=col.contactCollider(other,.54);
 if(!hit)return false;
 return hit.distance<=Math.max(0,(v.x-w.x)*hit.normal1.x+(v.y-w.y)*hit.normal1.y+(v.z-w.z)*hit.normal1.z)*dt+.002;
}
// Free-flow traffic stays on its deterministic schedule. Only drivers reacting to
// an obstacle keep an independent longitudinal position and lane reservation.
export function localCars(c,s,back,ahead,opposite){
 const rows=traffic(c.seed,c.roadTime,s,back,ahead,opposite).filter(v=>!c.drivers.has(v.id)&&!c.absent.has(v.id));
 for(const v of c.drivers.values()){
  const delta=mod(v.pos-s+length/2,length)-length/2;
  if(delta>=-back&&delta<=ahead)rows.push({...v,delta,pos:s+delta});
 }
 return rows;
}
function plan(c,s,speed){
 const rows=localCars(c,s,168,142,false).filter(v=>!c.fleet.get(v.id)?.dynamic&&!c.foreign.has(v.id));
 const obstacles=[{x:c.offset,delta:0,speed:Math.max(0,speed),extent:4.8,width:2.05}];
 const a=track[c.index];
 for(const p of c.roadUsers?.()||[])if(p!==c&&p.speed<16){
  const x=p.x-c.x,z=p.z-c.z;
  obstacles.push({x:c.offset-x*a.dz+z*a.dx,delta:x*a.dx+z*a.dz,speed:Math.max(0,p.speed),extent:4.8,width:2.05});
 }
 for(const o of c.fleet.values())if(o.dynamic||o.remote){
  const p=o.b.translation(),v=o.b.linvel(),x=p.x-c.x,z=p.z-c.z;
  const along=x*a.dx+z*a.dz;
  obstacles.push({x:c.offset-x*a.dz+z*a.dx,delta:along,speed:Math.max(0,v.x*a.dx+v.z*a.dz),
   width:o.v.width+.9,extent:o.v.extent});
 }
 rows.sort((a,b)=>b.delta-a.delta);
 for(const v of rows){
  const active=c.drivers.has(v.id);
  let goal=v.cruise??v.speed,limit=goal,blocking=false;
  for(const w of (active?obstacles.concat(rows):obstacles)){
   if(w.delta<=v.delta||w.delta-v.delta>124)continue;
   const gap=w.delta-v.delta-(v.extent+w.extent)*.5;
   const spacing=(v.width+w.width)*.5+.35;
   if(Math.min(Math.abs(w.x-v.x),Math.abs(w.x-(v.lane??v.x)))>spacing)continue;
   if(!active&&w.speed>=goal)continue;
   if(!active&&w.speed>16&&gap>5)continue;
   // Brake early enough to keep a three metre standing gap, even in a queue.
   const safe=Math.sqrt(Math.max(0,w.speed*w.speed+14*(gap-3-v.speed*.19)));
   if(safe<limit){limit=safe;blocking=true}
  }
  if(!active&&!blocking)continue;
  if(!active){
   v.schedule=v.pos-v.speed*c.roadTime;v.cruise=v.speed;v.lane=lanes.reduce((x,y)=>Math.abs(v.x-y)<Math.abs(v.x-x)?y:x);
   v.wait=0;
  }
  if(blocking&&Math.abs(v.lane-v.x)<.25&&v.wait<=0&&v.delta<40){
   for(const lane of [v.lane-4,v.lane+4]){
    if(Math.abs(lane)>6)continue;
    const clear=w=>{
     if(v.id===w.id)return true;
     if(Math.min(Math.abs(lane-w.x),Math.abs(lane-(w.lane??w.x)),Math.abs(lane-w.x-(w.sideSpeed||0)))>2.95)return true;
     const d=w.delta-v.delta;
     return Math.abs(d)>(v.extent+w.extent)/2+8+Math.max(0,Math.sign(d)*(v.speed-w.speed))*2.4;
    };
    if(rows.every(clear)&&obstacles.every(clear)){
     v.lane=lane;v.wait=2.2;break;
    }
   }
  }
  v.accel=Math.max(-11,Math.min(3.8,(limit-v.speed)*4));
  v.braking=v.accel<-.45;
  c.drivers.set(v.id,v);obstacles.push(v);
 }
}
export function advanceTraffic(c,dt){
 const s=distanceAlong(c),a=track[c.index],v=c.body.linvel();
 if((c.decision-=dt)<=0){
  if(c.absent.size){
   const nearby=new Set(traffic(c.seed,c.roadTime,s,350,650,true).map(v=>v.id));
   for(const id of c.absent)if(!nearby.has(id))c.absent.delete(id);
  }
  c.decision=.05;
  const speed=v.x*a.dx+v.z*a.dz;
  if(speed<16||c.drivers.size||c.impact>0||c.roadUsers||[...c.fleet.values()].some(o=>o.dynamic))plan(c,s,speed);
 }
 for(const [id,d] of c.drivers){
  const gap=mod(d.pos-s+length/2,length)-length/2;
  // Don't restore a scheduled vehicle at a different spot in the player's view.
  const scheduled=mod(d.schedule+d.cruise*c.roadTime-s+length/2,length)-length/2;
  if((gap< -330||gap>620)&&(scheduled< -330||scheduled>620)||c.fleet.get(id)?.dynamic||c.foreign.has(id)){
   c.drivers.delete(id);continue;
  }
  if(gap< -330||gap>620)d.accel=Math.min(3.8,(d.cruise-d.speed)*4);
  d.speed=Math.max(0,d.speed+d.accel*dt);d.pos=s+gap+d.speed*dt;
  const dx=d.lane-d.x;
  d.sideSpeed=Math.sign(dx)*Math.min(3.1,Math.sqrt(Math.abs(dx)*11),Math.max(1.4,d.speed*.32),Math.abs(dx)/dt);
  d.x+=d.sideSpeed*dt;d.wait-=dt;
  d.signal=Math.abs(dx)>.09?Math.sign(dx):0;
 }
}
export function interact(c,dt){
 c.comboTime=Math.max(0,c.comboTime-dt);
 const s=distanceAlong(c),a=track[c.index],vel=c.body.linvel();
 const speed=vel.x*a.dx+vel.z*a.dz;
 const seen=new Map(),active=[],kinematic=[];
 for(const v of localCars(c,s,40,40,false)){
  let o=c.fleet.get(v.id);
  if(o?.dynamic)continue;
  const remote=c.foreign.get(v.id);
  if(remote)continue;
  const p=roadPose(v.pos,v.x,v.height/2+.015);
  const q=new Quaternion().setFromEuler(yaw.set(-Math.atan(grade),-p.heading-v.sideSpeed/Math.max(4,v.speed),0));
  // Never sweep a kinematic hull across a gap in simulation time.
  if(o&&(o.remote||delta.copy(o.b.translation()).distanceToSquared(p)>1)){
   c.sim.removeRigidBody(o.b);c.fleet.delete(v.id);o=null;
  }
  if(!o)o=spawn(c,v,p,q);
  o.v=v;o.remote=false;o.tick=c.roadTime;
  o.velocity=new V(Math.sin(p.heading)*v.speed+Math.cos(p.heading)*v.sideSpeed,-grade*v.speed,
   -Math.cos(p.heading)*v.speed+Math.sin(p.heading)*v.sideSpeed);
  o.b.setNextKinematicTranslation(p);o.b.setNextKinematicRotation(q);
  kinematic.push(o);
  const prev=c.nearby.get(v.id),relative=speed-v.speed;
  seen.set(v.id,v);
  const dx=Math.abs(c.offset-v.x),gap=dx-.94-v.width*.5;
  if(prev&&prev.delta>=0&&v.delta<0&&relative>=25/3.6&&
     gap>0&&gap<1)pass(c,v);
 }
 c.nearby=seen;
 for(const [id,o] of c.fleet){
  if(o.dynamic){
   settle(o,dt);
   if(!retired(c,o,dt)&&delta.copy(o.b.translation()).distanceToSquared(c)<330**2){active.push(o);continue}
   c.absent.add(id);
  }else if(o.tick===c.roadTime||o.remote&&c.foreign.has(id))continue;
  c.sim.removeRigidBody(o.b);c.fleet.delete(id);
 }
 for(const o of kinematic){
  if(active.length>=8&&Math.abs(o.v.delta)>=11)break;
  if(Math.abs(o.v.delta)<11&&closing(c.body.collider(0),o.col,vel,o.velocity,dt)||
    active.some(d=>closing(d.col,o.col,d.b.linvel(),o.velocity,dt))){
   promote(o);active.push(o);
  }
 }
}
export function shiftTraffic(c,shift){
 for(const {b} of c.fleet.values())b.setTranslation(delta.copy(b.translation()).add(shift),true);
}
// Only vehicles knocked off their scheduled paths need snapshots.
export function wrecks(c){
 const data=[];
 for(const [id,o] of c.fleet)if(o.dynamic){
  const p=o.b.translation(),q=o.b.rotation(),v=o.b.linvel();
  data.push([id+(Math.floor((o.fade||0)*15)<<12),o.v.kind,p.x,p.y,p.z,q.x,q.y,q.z,q.w,v.x,v.y,v.z]);
 }
 return data;
}
export function receiveWrecks(c,packet,peer,now){
 if(!Array.isArray(packet)||packet.length>8)return;
 for(const a of packet){
  if(!Array.isArray(a)||a.length!==12)continue;
  const [code,kind,x,y,z,...r]=a;
  if(!Number.isInteger(code)||code<0||code>65535)continue;
  const id=code&4095,fade=(code>>>12)/15;
  if(!Number.isInteger(id)||id<0||id>3049||typeof kind!=='string'||!Object.hasOwn(sizes,kind)||
     ![x,y,z,...r].every(Number.isFinite)||(c.open?x< -220||x>3820||z< -320||z>2400:Math.abs(x)>450||z< -8500||z>200)||y< -120||y>300||
     Math.abs(Math.hypot(...r.slice(0,4))-1)>.005||r.slice(4).some(n=>Math.abs(n)>130))continue;
  const o=c.fleet.get(id);
  if(o?.dynamic)continue;
  const p=new V(x,y,z);
  if(!c.open){span.copy(portal);
  p.addScaledVector(span,Math.round(delta.copy(c).sub(p).dot(span)/span.lengthSq()));}
  c.foreign.set(id,{id,kind,p,fade,q:new Quaternion(...r.slice(0,4)),v:new V(...r.slice(4)),now,peer});
 }
}
export function updateWrecks(c,now){
 for(const [id,d] of c.foreign){
  if(now-d.now>600){
   c.foreign.delete(id);c.absent?.add(id);
   const old=c.fleet.get(id);
   if(old?.remote&&!old.dynamic){c.sim.removeRigidBody(old.b);c.fleet.delete(id)}
   continue;
  }
  const p=d.p.clone().addScaledVector(d.v,Math.min(.15,(now-d.now)*.001));
  const [width,extent,height]=sizes[d.kind];
  const v={id,kind:d.kind,width,extent,height,rand:mix32(c.seed+id*319)};
  let o=c.fleet.get(id);
  if(!o)o=spawn(c,v,p,d.q);
  if(o.dynamic)continue;
  if(c.parked||delta.copy(o.b.translation()).distanceToSquared(p)>1){o.b.setTranslation(p,true);o.b.setRotation(d.q,true)}
  o.b.setNextKinematicTranslation(p);o.b.setNextKinematicRotation(d.q);
  o.fade=d.fade;o.remote=true;o.tick=c.roadTime;
 }
}
export function visibleCars(c){
 const s=distanceAlong(c);
 const cars=localCars(c,s,310,600,true).filter(v=>{
  const o=c.fleet.get(v.id);
  return !o?.dynamic&&!o?.remote;
 });
 for(const o of c.fleet.values())if(o.dynamic||o.remote){
  const p=o.b.translation();
  cars.push({...o.v,fade:o.fade,delta:delta.copy(p).distanceTo(c),p,q:o.b.rotation(),signal:0});
 }
 return cars;
}
