import {Vector3,Quaternion,MathUtils} from 'three';
import R from '../vendor/rapier/rapier.mjs';
import {angle,clamp,step} from './drive.mjs?v=8ea934e8b0e3';

// Springs at the same fixed cadence as input. They only move
// the view. A kick starts with velocity, never a discontinuous camera pose.
function spring(w,damping=1){
 let x=0,v=0;
 const decay=Math.exp(-w*step);
 return {
  kick(peak){v=peak*w*Math.E},
  clear(){x=v=0},
  tick(target=0,rate=w){
   if(damping===1){
    const delta=x-target,r=v+rate*delta,fall=rate===w?decay:Math.exp(-rate*step);
    x=target+(delta+step*r)*fall;
    v=(v-step*rate*r)*fall;
    return x;
   }
   v+=step*(w*w*(target-x)-2*w*damping*v);
   x+=v*step;return x;
  }
 };
}
// Exact critically damped angular spring, with a comfort limit on abrupt reversals.
export function courseCamera(c){
 const w=4.5,decay=Math.exp(-w*step),limit=MathUtils.degToRad(99.9);
 let yaw=c.course,rate=0,id=c.resetId;
 return ()=>{
  if(id!==c.resetId){id=c.resetId;yaw=c.course;rate=0}
  const error=angle(c.course+(c.drift?.34*c.slip:0)-yaw);
  const next=(rate-step*w*(rate-w*error))*decay;
  const v=clamp(next,rate-limit*step,rate+limit*step);
  yaw+=(rate+v)*.5*step;rate=v;
  return yaw;
 };
}
export function feedback(c,online,slowEnabled,emit){
 const boom=spring(10),bend=spring(1.4),sink=spring(17,.65);
 const axes=['x','y','z'],kick=axes.map(()=>spring(19)),tilt=spring(19);
 const recoil=new Vector3(),local=new Vector3(),origin=new Vector3(),dir=new Vector3();
 const sensors=[-1,1].map(side=>({side,near:false}));
 let id,accel,speed,back=0,lean=0,roll=0,drop=0,air=0,down=0,slow=0;
 let scan=0,cool=0,prior=0;
 function clear(){
  id=c.resetId;speed=c.speed;accel=0;air=down=slow=cool=prior=0;
  back=lean=roll=drop=0;recoil.setScalar(0);
  for(const obj of [boom,bend,sink,...kick,tilt])obj.clear();
  c.dent=null;c.wounds=new Map();c.trail=0;c.floatTime=0;
  for(const s of sensors)s.near=false;
 }
 clear();
 function accent(){
  if(!online&&slowEnabled()&&!slow)slow=.5;
 }
 function contact(hit){
  const impulse=new Vector3(hit.x,hit.y,hit.z),k=clamp(impulse.length()/12);
  if(cool>0&&k<=prior+.1)return;
  prior=k;cool=.16;
  const inverse=c.q.clone().invert(),center=new Vector3().copy(c.body.translation());
  const hint=impulse.clone().normalize().negate();
  let at,other,best=-1;
  const own=c.body.collider(0);
  c.sim.contactPairsWith(own,col=>c.sim.contactPair(own,col,m=>{
   for(let j=0;j<m.numSolverContacts();j++){
    const p=new Vector3().copy(m.solverContactPoint(j)),score=p.clone().sub(center).dot(hint);
    if(score>best){best=score;at=p;other=col}
   }
  }));
  if(!at)at=center.clone().addScaledVector(hint.clone().applyQuaternion(inverse).multiply(new Vector3(1,.36,2.24)).applyQuaternion(c.q),1);
  const point=at.clone().sub(center).applyQuaternion(inverse);point.y+=.49;
  c.dent={point,k};
  if(other)for(const [key,o] of c.fleet||[]){
   if(o.col.handle!==other.handle)continue;
   const p=at.clone().sub(o.b.translation()).applyQuaternion(new Quaternion().copy(o.b.rotation()).invert());
   p.y+=o.v.height/2;c.wounds.set(key,{point:p,k});break;
  }
  axes.forEach((axis,i)=>kick[i].kick(.2*k*hint[axis]));
  tilt.kick(Math.sign(point.x||1)*k*MathUtils.degToRad(1));
  emit({type:'impact',k,at,hint});
  slow=0;
 }
 function sense(){
  // Include actual traffic bodies and roadside props, exclude our own hull.
  origin.copy(c.body.translation());origin.y+=.12;
  for(const sensor of sensors){
   dir.set(sensor.side,0,0).applyQuaternion(c.q);
   const hit=c.sim.castRay(new R.Ray(origin,dir),3.94,true,undefined,undefined,undefined,c.body);
   if(hit&&!sensor.near&&hit.timeOfImpact>1.02)
    emit({type:'rush',k:clamp((Math.abs(c.speed)-8)/61)*(1-.17*(hit.timeOfImpact-1))});
   sensor.near=!!hit;
  }
 }
 return {
  scale(dt){
   if(online||!slowEnabled()||id!==c.resetId)slow=0;
   const used=Math.min(slow,dt);slow-=used;
   return dt-.6*used;
  },
  tick(){
   if(id!==c.resetId)clear();
   const v=Math.abs(c.speed),acc=(v-Math.abs(speed))/step;
   speed=c.speed;cool-=step;
   if(c.shiftAge>=.45||acc< -14||c.contactHit)accel=acc;
   if(c.contactHit){contact(c.contactHit);c.contactHit=null}
   const g=c.turn*v/9.81;
   const target=c.drift||c.park&&!c.open?0:Math.sign(g)*clamp((Math.abs(g)-.3)/.9)*clamp((v-22)/28);
   // A separate release time keeps the view centred between long bends.
   lean=bend.tick(target,target===0?3.4:1.4);
   const airborne=!c.grounded&&!c.parked&&!c.fall;
   if(airborne){
    const vy=c.body.linvel().y;
    down=Math.max(down,-vy);air+=step;
    if(air>1.5&&air-step<=1.5)accent();
   }else{
    if(air>.09&&down>2.5){
     const k=clamp((down-2.5)/9.5);
     sink.kick(-.39*k);emit({type:'land',k,kick:down});
    }
    air=down=0;
   }
   c.floatTime=air;
   if(++scan%4===0&&v>9&&c.grounded)sense();
   const smoke=c.grounded?clamp(Math.max(c.skid,(Math.abs(c.slip)-.07)*2.1))*clamp(v/16):0;
   c.trail+=(smoke-c.trail)*(1-Math.exp(-step*(smoke>c.trail?14:3.1)));
   back=clamp(boom.tick(clamp(accel*.106,-.5,.9)),-.5,.9);
   drop=clamp(sink.tick(),-.39,.16);
   roll=clamp(tilt.tick(),-Math.PI/180,Math.PI/180);
   axes.forEach((a,i)=>recoil[a]=kick[i].tick());recoil.clampLength(0,.2);
  },
  camera(cam,reverse=false){
   if(c.fall)return;
   const k=reverse?0:lean*Math.min(1,1.18*cam.aspect*Math.tan(cam.fov*Math.PI/360));
   cam.position.add(local.set(.35*k,drop,back).applyQuaternion(cam.quaternion)).add(recoil);
   cam.rotateY(-MathUtils.degToRad(2.5)*k);cam.rotateZ(roll);
  }
 };
}
