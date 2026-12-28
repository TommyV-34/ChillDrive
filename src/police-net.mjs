import R from '../vendor/rapier/rapier.mjs';
import {Vector3,Quaternion} from 'three';
import {allocate,policeShape} from './police.mjs?v=8ea934e8b0e3';
import {step} from './drive.mjs?v=8ea934e8b0e3';
import {clock} from './sync.mjs?v=8ea934e8b0e3';

// Shared owner, sequence and demand header. Positions are in 8 cm (Y: 2 cm).
const header=8,stride=18;
export function packPolice(law,key,seq){
 const list=law.units.slice(0,Math.min(law.limit,law.need));
 const bytes=new Uint8Array(header+list.length*stride),d=new DataView(bytes.buffer);
 d.setUint32(0,key);d.setUint16(4,seq);d.setUint8(6,law.level);d.setUint8(7,law.need);
 let i=header;
 for(const u of list){
  d.setUint8(i++,u.id+(u.heavy?32:0));d.setUint8(i++,u.serial);
  d.setUint16(i,Math.round((u.x+500)*12.5));i+=2;
  d.setInt16(i,Math.round(u.y*50));i+=2;
  d.setUint16(i,Math.round((u.z+500)*12.5));i+=2;
  for(const n of u.q.toArray()){d.setInt16(i,Math.round(n*32767));i+=2}
  d.setInt16(i,Math.round(u.speed*100));i+=2;
 }
 return bytes;
}
export function unpackPolice(bytes){
 if(bytes instanceof ArrayBuffer)bytes=new Uint8Array(bytes);
 if(!(bytes instanceof Uint8Array))return;
 const count=(bytes.length-header)/stride;
 if(!Number.isInteger(count)||count<0||count>20)return;
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const key=d.getUint32(0),seq=d.getUint16(4),level=d.getUint8(6),need=d.getUint8(7),list=[];
 const max=[3,1,3,6,12,20][level];
 if(!max||count>need||need!==0&&need!==max&&need!==Math.ceil(max/2))return;
 for(let j=0;j<count;j++){
  const i=header+j*stride,flags=d.getUint8(i);
  if((flags&31)!==j||flags>63)return;
  const x=d.getUint16(i+2)*.08-500,y=d.getInt16(i+4)*.02,z=d.getUint16(i+6)*.08-500;
  const q=new Quaternion(...[8,10,12,14].map(offset=>d.getInt16(i+offset)/32767));
  const speed=d.getInt16(i+16)/100;
  if(x< -220||x>3820||y< -125||y>560||z< -320||z>2400||Math.abs(speed)>120||Math.abs(q.length()-1)>.002)return;
  list.push({id:j,serial:d.getUint8(i+1),heavy:!!(flags&32),x,y,z,q:q.normalize(),speed,alert:level>0});
 }
 return {key,seq,level,need,list};
}

export function policeLink(room,c,peers){
 const channel=room.makeAction('police'),law=c.law,owners=new Map(),cars=new Map();
 const key=crypto.getRandomValues(new Uint32Array(1))[0];
 let seq=0,closed=false;
 const friendShape=new R.Cuboid(.91,.4,2.12);
 function remove(id){
  const car=cars.get(id);
  c.sim.removeRigidBody(car.body);cars.delete(id);
 }
 law.clearPeers=()=>{for(const id of cars.keys())remove(id);law.remote=[]};
 function update(){
  const now=performance.now();
  for(const [id,p] of owners)if(!peers.has(id)||now-p.time>850)owners.delete(id);
  const quota=allocate([{key,need:law.need,level:law.level},...owners.values()]);
  law.quota(quota.get(key)||0);
  if(law.mode==='off')return;
  const retain=new Set();
  for(const p of owners.values()){
   for(const a of p.list.slice(0,quota.get(p.key)||0)){
    const id=p.key+'-'+a.id;retain.add(id);
    let u=cars.get(id);
    if(u&&(u.serial!==a.serial||u.heavy!==a.heavy||u.pos.distanceTo(a)>24)){remove(id);u=null}
    if(!u){
     const body=c.sim.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(a.x,a.y+.49,a.z).setRotation(a.q));
     const collider=c.sim.createCollider(policeShape(a.heavy),body);
     u={...a,q:a.q.clone(),pos:new Vector3().copy(a),body,collider};
     cars.set(id,u);
    }
    if(u.goal!==a){
     u.goal=a;u.age=0;u.speed=a.speed;u.alert=a.alert;
     u.velocity=new Vector3(0,0,-a.speed).applyQuaternion(a.q);
    }
   }
  }
  for(const id of cars.keys())if(!retain.has(id))remove(id);
  law.remote=[...cars.values()].slice(0,20-law.units.length);
 }
 channel.onMessage((data,{peerId})=>{
  const old=owners.get(peerId),time=performance.now();
  if(closed||!peers.has(peerId)||old&&time-old.time<30)return;
  const packet=unpackPolice(data);
  if(!packet||packet.key===key)return;
  if(old){
   const delta=(packet.seq-old.seq)&65535;
   if(old.key!==packet.key||!delta||delta>=32768)return;
  }else if([...owners.values()].some(p=>p.key===packet.key))return;
  owners.set(peerId,{...packet,time});update();
 });
 // The owner resolves peer contacts against the existing car stream. No
 // client can send a force or a position correction for another driver's AI.
 const pos=new Vector3(),delta=new Vector3(),target=new Vector3();
 law.remoteStep=()=>{
  for(const u of cars.values()){
   const a=u.goal;
   u.age+=step;
   if(u.age<.16)u.pos.addScaledVector(u.velocity,step);
   target.copy(a).addScaledVector(u.velocity,Math.min(.16,u.age));
   delta.subVectors(target,u.pos).multiplyScalar(.095).clampLength(0,18*step);
   u.pos.add(delta);u.q.slerp(a.q,.095);
   u.x=u.pos.x;u.y=u.pos.y;u.z=u.pos.z;
   pos.copy(u.pos);pos.y+=.49;
   u.body.setNextKinematicTranslation(pos);u.body.setNextKinematicRotation(u.q);
  }
  const now=clock();
  for(const [id,p] of owners){
   const driver=peers.get(id)?.last;
   if(!driver||driver.away||driver.fall||!p.need||now-driver.t>275)continue;
   const dt=Math.max(0,now-driver.t)/1000;
   pos.set(driver.x+dt*driver.vx,driver.y+.49+dt*driver.vy,driver.z+dt*driver.vz);
   for(const u of law.units){
    if(pos.distanceToSquared(u)>36||now-u.bump<150)continue;
    const hit=u.collider.contactShape(friendShape,pos,driver.q,.035);
    if(!hit)continue;
    const closing=delta.copy(u.body.linvel()).sub({x:driver.vx,y:driver.vy,z:driver.vz}).dot(hit.normal1);
    if(closing<=0)continue;
    u.body.applyImpulseAtPoint(delta.copy(hit.normal1).multiplyScalar(-Math.min(35,closing)*840),hit.point1,true);
    u.bump=now;
   }
  }
 };
 let heartbeat=0;
 const timer=setInterval(()=>{
  update();
  // No position deltas for a disabled patrol. Keep its quota advertised.
  const every=!law.need?8:!law.level&&peers.size>=4?3:1;
  if(peers.size&&++heartbeat%every===0)channel.send(packPolice(law,key,++seq)).catch(()=>{});
 },1000/15);
 return {close(){
  closed=true;clearInterval(timer);law.clearPeers();law.remoteStep=law.clearPeers=null;law.quota(20);
 }};
}
