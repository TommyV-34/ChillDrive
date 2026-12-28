import R from '../vendor/rapier/rapier.mjs';
import {Vector3 as V,Quaternion} from 'three';
import {interact,advanceTraffic,resetTraffic,updateWrecks,shiftTraffic,clearLane} from './traffic.mjs?v=7b3f56962545';
import {spawn,buildPark,restore,wheelRay,airControl,slippery,clearSpawn} from './maps/stunt.mjs?v=7b3f56962545';
import {restoreOpen,openStep} from './maps/atlas.mjs?v=7b3f56962545';
import {gripAt} from './maps/routes.mjs?v=7b3f56962545';
import {descent,open,stunt,highway,track,sample,start,count,wrap,grade,portal,point,at} from './track.mjs?v=7b3f56962545';
import {profiles} from './profiles.mjs?v=7b3f56962545';
await R.init();
export const step = 1/240;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
export const damp=(a,b,rate,dt=step)=>a+(b-a)*(1-Math.exp(-rate*dt));
export const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
export const defaults={power:100,grip:100,drift:100,steering:100,recovery:100,counter:100,spinAssist:100,smooth:100,camera:100,blur:100};
const standard={grip:1,power:1,spring:1,damp:1,air:1,bounce:0,boost:0};
export const worlds=[
 {...standard,name:"Dağ gecesi",paper:0,grip:1,pitch:1,filter:1850,noise:1},
 {...standard,name:"Karakalem",paper:1,grip:.92,pitch:0.79,filter:750,noise:1.55},
 {...standard,name:'Neon',paper:0,grip:1.07,power:1.1,boost:6000,pitch:1.08,filter:3100,noise:1.3},
 {...standard,name:'Su altı',paper:0,grip:.95,power:.92,air:.45,pitch:.68,filter:380,noise:.65},
 {...standard,name:'Kağıt maket',paper:0,grip:1,spring:.6,damp:.35,bounce:.4,pitch:1.19,filter:2650,noise:.8},
 {...standard,name:'Altın Saat',paper:0,pitch:1,filter:1850,noise:1}
];
export function handling(c){
 const to=worlds[c.world];
 if(!c.wave||c.wave.age>=.5)return to;
 const from=worlds[c.wave.from],mix=c.wave.age*2,values={};
 for(const key in standard)values[key]=from[key]+(to[key]-from[key])*mix;
 return values;
}
const mass=1340, inertia=2160, height=.49, spring=45500;
const steeringGain=1.2, steeringLimit=.76*steeringGain;
const radius=.344, up=new V(0,1,0);
// A recessed collision surface catches the road lip between the 25 discrete
// supports. Extend both ends through the portal so the body never hits a seam.
let roadShape,walls;
function roadFloor(sim){
 if(!roadShape||roadShape.map!==track){
  const vertices=[],indices=[];
  for(let i=-3;i<=count+3;i++){
   const edge=at(i).width+.43,j=vertices.length/3;
   vertices.push(...point(i,-edge,-.06),...point(i,edge,-.06));
   if(j)indices.push(j-2,j-1,j,j,j-1,j+1);
  }
  roadShape=R.ColliderDesc.trimesh(Float32Array.from(vertices),Uint32Array.from(indices)).setFriction(.35);
  roadShape.map=track;
  const sides=[],faces=[];
  for(let i=-3;i<=count+3;i++){
   const a=at(i);
   for(const side of [-1,1]){
    if(!a.guard&&!a.tunnel&&side===a.cliff)continue;
    const j=sides.length/3,hi=highway?16:a.tunnel||side!==a.cliff?9:1.15;
    // Flare the free ends of guard rails away from the drivable shoulder.
    for(const k of [i,i+1]){
     const open=j=>!at(j).guard&&!at(j).tunnel&&side===at(j).cliff;
     const flare=open(k)||open(k-1)?1.55:open(k+1)||open(k-2)?.75:0;
     for(const h of [-.5,hi])sides.push(...point(k,side*(at(k).width+(highway?0:.37)+flare),h));
    }
    faces.push(j,j+1,j+2,j+1,j+3,j+2);
   }
  }
  if(descent)for(const i of [-2,count+1]){
   const j=sides.length/3;
   for(const h of [-1,3])for(const d of [-10,10])sides.push(...point(i,d,h));
   faces.push(j,j+1,j+2,j+1,j+3,j+2);
  }
  walls=R.ColliderDesc.trimesh(Float32Array.from(sides),Uint32Array.from(faces)).setFriction(.18);
 }
 sim.createCollider(walls);
 return sim.createCollider(roadShape);
}
export function createCar(flat=false,vehicle=0){
 const spec=profiles[vehicle]??profiles[0];
 const sim=new R.World({x:0,y:-9.81,z:0});
 sim.timestep=step;
 const park=stunt&&!flat,objects=park&&!open?buildPark(sim):null;
 const body=sim.createRigidBody(R.RigidBodyDesc.dynamic().setCanSleep(false).setCcdEnabled(true));
 sim.createCollider(R.ColliderDesc.roundCuboid(.88,.31,2.13,.06)
  .setMassProperties(spec.mass,new V(),new V(2130*spec.scale,inertia*spec.I,650*spec.scale),new Quaternion())
  .setFriction(.15).setFrictionCombineRule(R.CoefficientCombineRule.Min)
  .setRestitution(.05).setRestitutionCombineRule(R.CoefficientCombineRule.Max),body);
 const wheels=[-1.39,1.39].flatMap(z=>[-.85,.85].map(x=>({x,z,spin:0,load:0})));
 const c={vehicle,spec,open:open&&!flat,park,objects,checkpoint:spawn,roadTime:0,seed:16287,traffic:highway&&!flat,drift:false,flat,sim,body,floor:flat||park?null:roadFloor(sim),wheels,index:flat?0:start,safe:flat?0:start,time:0,world:0,wave:null,q:new Quaternion()};
 reset(c,true);
 return c;
}
function roadContact(c,p,v){
 const b=c.body;
 if(c.fall){
  c.crashed+=step;
  if(c.crashed>=1.5-1e-8)reset(c);
  return;
 }
 const hit=sample(p,c.index);
 if(!descent&&(hit.index<0||hit.index>=count)){
  const sign=hit.index<0?1:-1;
  c.shift=new V().copy(portal).multiplyScalar(sign);
  b.setTranslation(new V().copy(p).add(c.shift),true);
  if(c.traffic)shiftTraffic(c,c.shift);
  c.x+=c.shift.x;c.y+=c.shift.y;c.z+=c.shift.z;
  if(c.wave){c.wave.x+=c.shift.x;c.wave.y+=c.shift.y;c.wave.z+=c.shift.z}
  c.safeHistory.length=0;
 }
 c.index=wrap(hit.index);c.offset=hit.offset;
 const a=track[c.index],side=Math.sign(hit.offset);
 const edge=hit.width+.37;
 if(a.safe&&Math.abs(hit.offset)<2.85&&c.grounded===4&&Math.cos(c.course-a.heading)>.87){
  if(c.safeHistory.at(-1)!==c.index)c.safeHistory.push(c.index);
  if(c.safeHistory.length>7)c.safe=c.safeHistory.shift();
 }
 if((!a.tunnel&&!a.guard&&side===a.cliff&&Math.abs(hit.offset)>edge)||(!highway&&p.y<hit.y-2.5)){
  c.floor.setEnabled(false);
  c.fall={x:a.x-a.dz*a.width*side,y:a.y,z:a.z+a.dx*a.width*side,dx:a.dx,dz:a.dz};
 }
}
export function reset(c,initial=false,direction=1,offset=0){
 if(c.open)restoreOpen(c,initial);
 else if(c.park)restore(c);
 if(c.traffic){
  resetTraffic(c);
  if(!offset&&!c.flat)offset=initial?8.42:clearLane({...c,index:c.safe});
 }
 c.trapped=null;c.stuck=0;c.onSide=0;
 c.contactHit=null;c.impact=0;c.impactRate=0;c.shiftAge=1;c.landed=0;
 c.motion={pitch:0,roll:0,lift:0,dp:0,dr:0,dy:0};
 c.floor?.setEnabled(true);
 c.parked=!c.flat&&initial;c.index=c.safe;c.fall=null;c.safeHistory=[];c.crashed=0;c.tipped=0;c.airTime=0;c.boost=0;c.onStrip=false;c.resetId=(c.resetId||0)+1;
 const a=c.park?c.checkpoint:c.flat?{x:0,y:0,z:0,heading:0}:track[c.index];
 const heading=a.heading+(direction<0?Math.PI:0);
 const b=c.body;
 const x=offset?a.x-a.dz*offset:a.x,z=offset?a.z+a.dx*offset:a.z;
 b.setTranslation(new V(x,a.y+height,z),true);
 c.q.setFromAxisAngle(up,-heading).multiply(new Quaternion().setFromAxisAngle(new V(1,0,0),c.flat||c.park?0:-direction*Math.atan(a.grade??grade)));
 if(c.open)c.q.premultiply(new Quaternion().setFromUnitVectors(up,c.normal));
 b.setRotation(c.q,true);
 const launch=initial||c.flat||c.park&&!c.open?0:35/3.6;
 b.setLinvel(new V(0,0,-launch).applyQuaternion(c.q),true);b.setAngvel(new V(),true);
 for(const w of c.wheels)Object.assign(w,{spin:0,load:c.spec.mass*9.81/4,travel:0});
 Object.assign(c,{x,z,y:a.y,course:heading,yaw:heading,speed:launch,
  mode:+c.drift,hb:0,loose:0,slip:0,turn:0,steer:0,dir:0,press:0,throttle:0,brake:0,slide:0,offset,
  pressure:0,arc:0,front:0,rpm:c.spec.idle,gear:1,skid:0,reverseTime:0});
}
export function changeWorld(c,next=(c.world+1)%(c.traffic?worlds.length:5)){
 if(c.open||next===5&&!c.traffic||c.wave||next===c.world||!worlds[next])return false;
 c.wave={x:c.x,y:c.y,z:c.z,from:c.world,age:0,speed:Math.abs(c.speed)};
 c.world=next;
 return true;
}
const motorGears=[0,14,25,37,49,62,78];
function transmission(c,speed,blend){
 if(!c.traffic&&!c.park)return 1;
 const gears=c.spec?.gears??motorGears,lo=gears[c.gear-1],hi=gears[c.gear];
 const t=clamp((speed-lo)/(hi-lo)),curve=1.02+.11*Math.sin(Math.PI*t)-.105*t*t;
 const sh=.13*(c.spec?.shift??1),gain=c.shiftAge<sh?.12:c.shiftAge<sh+.21?1.16:1;
 return 1+(curve*gain-1)*(1-blend)*clamp(1-Math.abs(c.steer)*15);
}
function suspension(c,v0,v){
 const t=c.motion,dx=(v.x-v0.x)/step,dz=(v.z-v0.z)/step;
 const si=Math.sin(c.yaw),co=Math.cos(c.yaw),soft=(c.world===4?1.5:1)*(c.spec?.body??1);
 const spring=(x,rate,w,z,target)=>rate+step*(w*w*(target-x)-2*z*w*rate);
 t.dp=spring(t.pitch,t.dp,10.5,.38,clamp(dx*si-dz*co,-16,16)*.0052*soft);
 t.dr=spring(t.roll,t.dr,9.5,.42,clamp(dx*co+dz*si,-14,14)*.0068*soft);
 t.dy=spring(t.lift,t.dy,11,.36,0);
 t.pitch+=step*t.dp;t.roll+=step*t.dr;t.lift=clamp(t.lift+step*t.dy,-.11,.07);
}
// Smooth lateral force curve, signed and normalized by available grip.
export function tyre(alpha,front=false){
 const phase=1.49*Math.atan(10.2*alpha);
 return Math.sin(front?clamp(phase,-Math.PI/2,Math.PI/2):phase);
}
function surface(c,p){
 if(c.flat)return {depth:height-p.y,normal:up};
 const a=sample(p,c.index);
 if(c.fall||Math.abs(a.offset)>a.width+.43)return {depth:-1,normal:up,outside:true};
 const normal=new V(a.dx*a.slope,1,a.dz*a.slope).normalize();
 return {depth:height-(p.y-a.y)*normal.y,normal};
}
const underside=[-2.1,-1.05,0,1.05,2.1].flatMap(z=>
 [-.88,-.44,0,.44,.88].map(x=>new V(x,-.37,z)));
function supportBody(c,center,vel,omega){
 const arm=new V(),point=new V(),velocity=new V(),impulse=new V();
 for(const local of underside){
  arm.copy(local).applyQuaternion(c.q);
  point.copy(center).add(arm);
  const {depth,normal}=surface(c,point);
  // Wheel depth is measured from ride height. The floor touches at zero clearance.
  const d=depth-height;
  if(d<=0||d>1.2)continue;
  velocity.crossVectors(omega,arm).add(vel);
  const vn=velocity.dot(normal),load=clamp(70000*d-5000*vn,0,40000);
  if(!load)continue;
  velocity.addScaledVector(normal,-vn);
  const friction=-.35*load/Math.max(.6,velocity.length());
  impulse.copy(normal).multiplyScalar(load).addScaledVector(velocity,friction);
  c.body.applyImpulseAtPoint(impulse.multiplyScalar(step),point,true);
 }
}
function roadNormal(c){
 if(c.flat)return up;
 const a=track[c.index];
 return new V(a.dx*(a.grade??grade),1,a.dz*(a.grade??grade)).normalize();
}
export function forces(c,k,o){
 const {body:b,q,spec}=c;
 const scale=spec?.scale??1,kg=spec?.mass??mass,yawI=inertia*(spec?.I??1);
 const card=c.vehicle===2,boran=c.vehicle===3;
 // Normal ve drift modunun ayri ayari: gecis c.mode ile yumusak.
 const of=n=>{const x=spec?.[n]??1;return x+((spec?.slide?.[n]??x)-x)*c.mode};
 const center=new V().copy(b.translation()),vel=new V().copy(b.linvel());
 const omega=new V().copy(b.angvel()),speed=vel.length();
 const axis=new V(0,0,-1).applyQuaternion(q);
 const forward=vel.dot(axis);
 const assist=clamp(forward/6);
 const dir=+k.right-k.left;
 c.press=dir&&dir===c.dir?c.press+step:0;
 c.dir=dir;
 const m=c.mode,over=clamp((speed-15)/10);
 const sa=Math.abs(c.slip),deg=sa*180/Math.PI,kmh=speed*3.6;
 const blend=clamp((deg-4)/7),slidePower=m*Math.max(blend*blend*(3-2*blend),+!!k.hand,clamp((Math.abs(c.steer)-.08)/.2));
 const fast=(c.traffic||c.park)?1-slidePower:0;
 const hs=(c.traffic||c.park)?clamp((speed-25)/15)*(1-m):0;
 const u=clamp(c.press/((.8-.35*m)*(1+((spec?.turnin??1)-1)*(1-m))));
 const target=dir*(.35+.65*u*u*(3-2*u));
 // With less lock at speed, keep short lane-change taps effective. Take
 // up the initial input faster and ease out small corrections on release.
 const rate=dir?11.8+20*hs*(1-u):14-10*hs*clamp(2-2*Math.abs(c.steer));
 c.steer=damp(c.steer,target,rate*100/o.smooth/of('smooth'));
 const thr=c.throttle=damp(c.throttle,+(k.up&&!k.down),k.up?7*(1-m)+4*m:12*(1-m)+3*m);
 c.brake=damp(c.brake,+k.down,14);
 c.reverseTime=k.down&&forward<.35?c.reverseTime+step:0;
 const reverse=c.reverseTime>.38;
 if(spec?.lag){
  const pressure=thr*clamp((c.rpm-2600)/2200);
  c.pressure=damp(c.pressure,pressure,pressure>c.pressure?3.2:6);
 }
 const power=spec?of('P')*(1-spec.lag*(1-c.pressure)):1;
 const sl=clamp((sa-.14)/.16);
 c.hb=k.hand?1:Math.max(0,c.hb-step/.7);
 c.loose=Math.max(sl,k.hand?1:0,c.loose-step/(k.up?1.4:.35));
 const hold=clamp(c.loose*1.6);
 const excess=clamp((speed-11)/6);
 const steering=Math.abs(c.steer);
 const kick=m*clamp((c.press-.05)/.2)*thr*steering;
 const traction=(1-(.45*(1-.5*hs)+.2*m)*(1-hold)*(1-kick)*Math.min(1,steering*1.4))*(1-.3*hold*excess)
  *(1-slidePower*(1-hold)*(.35+.65*clamp((speed-22)/12)));
 const tail=boran?(1-m)*(1-.8*clamp((speed-36)/22)):0;
 const catchRear=tail*clamp((deg-6)/9);
 const loose=1-(spec?.tail??0)*(1-m)*thr*steering*(1-clamp((speed-30)/28));
 const rearGrip=loose*(1+tail*clamp((deg-10)/9)*1.5)*(1+.65*(1-m)*(1-hold)*(1-kick))*(1-.35*c.hb)*(1-.35*m*(.4+.6*thr));
 const frontGrip=1+.35*(1-.5*(1-m)*over)*steering*(1-hold);
 const lock=steeringGain*(.208+.055*Math.exp(-12*c.slip*c.slip)+.28/(1+speed*speed/140))*o.steering/100*of('steering');
 const cap=1.48*9.81*.7*2.78/Math.max(30,speed*speed)+.12;
 const lk=lock+(Math.min(lock,cap)-lock)*hs;
 const correction=assist*(o.counter*.01)*((.92-.08*m-.2*m*thr*(1-steering))*c.slip*(.95+.77*c.slip**2)+c.turn*.09);
 // Limit combined steering and countersteer to keep the front tyres responsive on reversal.
 c.front=clamp(c.steer*lk-correction,-steeringLimit,steeringLimit);
 const h=handling(c),aero=1+((spec?.aero??1)-1)*clamp((speed-22)/33)*(1-m),grip=of('grip')*aero*o.grip*.01*h.grip*(1-.35*c.impact)*(c.rain?.9:1);
 const vertical=c.park?up.clone().applyQuaternion(q):up;
 const normals=c.park?new V():null;
 // Keep launch gearing separate from the top-gear drag balance.
 const launchMap=c.vehicle===1?.884:card?.93:1;
 const gearForce=transmission(c,speed,slidePower)*(1+(launchMap-1)*clamp((82-speed)/24)*(1-m));
 let contact=0,overhang=false;
 for(const w of c.wheels){
  const front=w.z<0;
  const p=new V(w.x,0,w.z).applyQuaternion(q).add(center);
  const {depth,normal:n,outside}=c.park?wheelRay(c,p,vertical):surface(c,p);
  if(outside)overhang=true;
  w.travel=clamp(depth,-.14,.13);
  const hubVel=omega.clone().cross(p.clone().sub(center)).add(vel);
  const vn=hubVel.dot(n);
  w.load=depth<-.14?0:scale*clamp(mass*9.81/4+spring*h.spring*depth+
   250000*Math.max(0,depth-.03)-(vn<0?4200:5200)*h.damp*vn,0,45000);
  if(w.load===0)continue;
  contact++;
  if(c.park)normals.add(n);
  p.addScaledVector(c.park?vertical:n,depth-height);w.contact=p;
  const f=axis.clone().projectOnPlane(n).normalize().applyAxisAngle(n,front?-c.front:0);
  const r=f.clone().cross(n);
  const pointV=omega.clone().cross(p.clone().sub(center)).add(vel);
  const vx=pointV.dot(f),vy=pointV.dot(r);
  w.alpha=Math.atan2(-vy,Math.sqrt(2.25+vx*vx));
  const peak=(1+tail*.09*(1-steering)*(1-hold))*(c.open?1.48*gripAt(p.x,p.z):c.park&&slippery(p.x,p.z)?.86:1.48)*grip*w.load*Math.pow(3300/Math.max(500,w.load/scale),.1);
  let drive=front?0:scale*power*h.power*traction*gearForce*(1-.6*(1-fast)*(1-(spec&&!card&&!boran?.78*c.arc:0))*clamp((speed-26)/16))*(reverse?-2500*clamp(1+forward/9):c.throttle*o.power*.01*6100/(1+speed*speed/(2100+((spec?.D??9000)-2100)*fast)));
  const lateral=tyre(w.alpha,front);
  if(!front&&drive>0&&hs>0){
   const room=1-hs*(1-Math.sqrt(Math.max(.05,1-(.9*Math.abs(lateral))**2)));
   drive=Math.min(drive,room*peak);
  }
  const brake=reverse?0:scale*1.25*(spec?.brake??1)*c.brake*(front?5650:3380);
  const limit=!reverse&&c.brake>.05?(front?1-.35*steering:.6-.25*steering)*Math.min(1,spec?.brake??1):.97;
  let fx=clamp(drive-(brake+scale*92)*Math.tanh(vx*3),-limit*peak,Math.min(1.12,.97*(spec?.hook??1))*peak);
  const utilization=clamp(Math.min(1,Math.abs(fx)/peak)*(front?1:o.drift*of('drift')*.0134*(1-.63*catchRear)),0,.985);
  let fy=peak*lateral*Math.sqrt(1-utilization**2)*(front?frontGrip:rearGrip);
  if(k.hand&&!front){
   const scale=-peak*.74/Math.max(.75,Math.hypot(vx,vy));
   fx=vx*scale;fy=vy*scale;
  }else w.spin-=vx*(1+Math.max(0,drive/peak-.65)*.55)*step/radius;
  w.fx=fx;w.fy=fy;
  const impulse=n.clone().multiplyScalar(w.load).addScaledVector(f,fx);
  b.applyImpulseAtPoint(impulse.multiplyScalar(step),p,true);
  // Raise only the lateral force. Preserve the wheel contact point for tyre marks.
  b.applyImpulseAtPoint(r.multiplyScalar(fy*step),p.clone().addScaledVector(n,height*.9),true);
 }
 if(!c.fall){
  if(c.park){
   if(contact)c.normal.copy(normals).normalize();
   else airControl(c,k,vel,omega,axis,axis.clone().cross(vertical));
  }
  if(c.traffic&&contact===0){
   const vertical=up.clone().applyQuaternion(q).cross(roadNormal(c));
   // Quarter only the levelling spring. Drag opposes rotation, even in free flight.
   const roll=vertical.multiplyScalar(9000*(1-.75*c.impact)).addScaledVector(omega,-11000*(1-.7*c.impact));
   roll.y=-omega.y*3000*(1-.7*c.impact)-c.steer*1300;
   b.applyTorqueImpulse(roll.multiplyScalar(step),true);
  }
  if(contact===0){
   c.airTime+=step;
   if(!c.park&&h.air!==1)b.applyImpulse(new V(0,kg*9.81*(1-h.air)*step,0),true);
  }else if(contact>=2){
   if(c.airTime>.09&&vel.y< -1.6){
    const kick=-vel.y*(c.world===4?1.5:1);
    c.motion.dy-=.34*kick;c.motion.dp-=.16*kick;
    c.landed=.26;
   }
   if(!c.park&&c.airTime>.35&&vel.y<0&&h.bounce>0){
    const lift=Math.min(3.2,-vel.y*h.bounce);
    b.applyImpulse(new V(0,kg*(lift-b.linvel().y),0),true);
   }
   c.airTime=0;
  }
  const onStrip=!c.park&&!c.flat&&c.index%80>=50&&c.index%80<54;
  if(onStrip&&!c.onStrip&&h.boost>0&&contact)c.boost=1;
  c.onStrip=onStrip;
  if(c.boost>0){
   b.applyImpulse(axis.clone().multiplyScalar(h.boost*Math.min(step,c.boost)),true);
   c.boost=Math.max(0,c.boost-step);
  }
  if(!c.park)supportBody(c,center,vel,omega);
  if(!overhang&&(!c.park||contact)){
   const lean=up.clone().applyQuaternion(q).cross(c.park?c.normal:roadNormal(c)).dot(axis);
   const rate=omega.dot(axis),ex=Math.sign(lean)*Math.max(0,Math.abs(lean)-.07);
   const torque=ex*90000*(contact?1:.25)*(1-.75*c.impact)-rate*9000*clamp(Math.abs(lean)/.07)*(1-.7*c.impact);
   b.applyTorqueImpulse(axis.clone().multiplyScalar(torque*step),true);
  }
 }
 if(m>.01&&contact>0){
  if(forward>2){
   const into=c.slip*(Math.sign(c.steer)||1);
   // Match the steering transient under the firmer compression damping.
   const swing=(1+.006*(1-sl))*c.steer*clamp(speed/12)*clamp(1-into/(.3+.65*thr),-1,1)*(.9+.1*thr);
   b.applyTorqueImpulse(vertical.clone().multiplyScalar(-yawI*3*m*swing*contact/4*step),true);
   const pull=kg*8*m*(.9+.1*thr)*Math.sin(clamp(c.slip*1.6,-1.2,1.2))*clamp(speed/16)*contact/4;
   b.applyImpulse(vel.clone().cross(vertical).normalize().multiplyScalar(pull*step),true);
  }
  if(!c.park&&!c.flat&&!c.fall){
   const a=track[c.index],gap=a.width-Math.abs(c.offset)-.9;
   if(gap<2){
    const inward=new V(a.dz,0,-a.dx).multiplyScalar(Math.sign(c.offset));
    if(inward.dot(vel)<=.5)b.applyImpulse(inward.multiplyScalar(kg*m*9*clamp(1-gap/2)*contact/4*step),true);
   }
  }
 }
 // Ease the yaw damper as the body rotates back towards its direction of travel.
 const unwind=hold*c.throttle*clamp(-c.turn*c.slip*4);
 const damping=(spec?.calm??0)*(1-m)*clamp((speed-30)/25)+(boran?m*clamp((deg-46)/5)*.8:0)+tail*(2.4*clamp((deg-8)/10)+1.6*(1-thr))+1.16*o.spinAssist*.01*(1-.5*unwind)*(k.hand?1:1+1.2*c.brake)+(1-thr)*o.recovery*.012*(1-.6*m);
 if(c.fall&&c.world===3)b.applyImpulse(new V(0,kg*(6.7-vel.y*1.25)*step,0),true);
 b.applyTorqueImpulse(vertical.clone().multiplyScalar(-omega.dot(vertical)*yawI*damping*contact*.25*step*(1-.7*c.impact)),true);
 const cornerDrag=(250*(1-hs)*(1-m)*clamp((speed-22)/10)+420*m*over)*u*steering;
 const aim=c.drift&&k.up&&!k.hand&&!k.down&&contact>=3?
  thr*clamp((deg-14)/8)*clamp((62-deg)/12)*clamp((kmh-55)/20)*clamp((210-kmh)/25)*(1-clamp((c.press-.9)/.5)*clamp((125-kmh)/25)):0;
 const arc=spec?(c.arc=damp(c.arc,aim,aim>c.arc?4:5)):0;
 if(arc&&contact>=3&&forward>0)b.applyImpulse(vel.clone().normalize().multiplyScalar(kg*9.81*(card?.32:.25)*arc*step),true);
 const drag=scale*((1.58+((spec?.d??1)-1.58)*fast)*speed+(180+(400*excess+1200*over)*(1-.3*m))*sa**2*(1-(card?.9:.85)*arc)+cornerDrag*(1-arc*clamp((kmh-65)/10)));
 if(!c.park||contact)b.applyImpulse(vel.multiplyScalar(-drag*step),true);
 c.grounded=contact;
}
export function drive(c,k,o){
 c.mode=damp(c.mode,c.drift?1:0,6);
 if(c.wave&&(c.wave.age+=step)>2.6)c.wave=null;
 if(c.traffic){
  c.roadTime+=step;
  if(c.crashed>0){
   if((c.crashed+=step)>=1.5){c.safe=c.index;reset(c)}
   return;
  }
  if(c.foreign.size)updateWrecks(c,performance.now());
  if(!c.flat)advanceTraffic(c,step);
  if(!c.flat&&(!c.parked||k.up||k.down))interact(c,step);
 }
 if(c.open){
  if(c.crashed){if((c.crashed+=step)>=1.5)reset(c);return}
  openStep(c,step);
 }
 if(c.parked&&!(k.up||k.down))return;
 c.parked=false;
 if(c.open)c.law?.tick();
 c.impact=Math.max(0,c.impact-step*c.impactRate);
 c.landed=Math.max(0,c.landed-step);c.shiftAge+=step;
 const v0=c.body.linvel();
 forces(c,k,o);
 const pre=c.body.linvel();
 c.sim.step();
 const b=c.body,p=b.translation(),v=b.linvel();
 suspension(c,v0,v);
 const dv=Math.hypot(v.x-pre.x,v.y-pre.y+9.81*step,v.z-pre.z);
 if(dv>.06&&dv/6>c.impact){
  c.impact=Math.min(1,dv/6);c.impactRate=c.impact/1.2;
  if(dv>.35)c.contactHit={x:v.x-pre.x,y:v.y-pre.y+9.81*step,z:v.z-pre.z};
  if(c.open&&dv>2)c.law?.impact(dv);
 }
 c.x=p.x;c.y=p.y-height;c.z=p.z;
 c.q.copy(b.rotation());
 const axis=new V(0,0,-1).applyQuaternion(c.q);
 c.yaw=Math.atan2(axis.x,-axis.z);
 const localUp=c.park?up.clone().applyQuaternion(c.q):up;
 c.turn=-localUp.dot(b.angvel());
 const speed=c.park?Math.hypot(v.x,v.y,v.z):Math.hypot(v.x,v.z), forward=c.park?axis.dot(v):axis.x*v.x+axis.z*v.z;
 c.speed=forward<-.1?-speed:speed;
 c.course=speed>.2?Math.atan2(v.x,-v.z):c.yaw;
 if(c.speed<0)c.course=angle(c.course+Math.PI);
 c.slip=c.park?(speed>.2?Math.atan2(-axis.clone().cross(localUp).dot(v)*(c.speed<0?-1:1),Math.abs(forward)):0):angle(c.yaw-c.course);
 c.slide=clamp(Math.abs(c.slip)*1.7)*clamp(speed/8);
 c.skid=c.grounded?clamp((Math.abs(c.slip)-.092)*2.44+Number(k.hand)*.8)*clamp(speed/7):0;
 const falling=c.fall;
 if(!c.park&&!c.flat)roadContact(c,p,v);
 if(falling)return;
 if(c.park){
  if(!c.open&&c.grounded===4&&localUp.y>.985&&c.normal.y>.9999&&Math.abs(c.y)<.07&&Math.abs(c.slip)<.2&&Math.abs(c.turn)<.35&&clearSpawn(c.x,c.z)){
   if(Math.abs(c.speed)>6&&(!c.lastFree||Math.hypot(c.lastFree.x-c.x,c.lastFree.z-c.z)>16))c.lastFree=c.checkpoint;
   if(Math.abs(c.speed)>1)c.checkpoint={x:c.x,y:0,z:c.z,heading:c.yaw};
  }
  c.tipped=localUp.y<0&&c.grounded===0&&Math.abs(v.y)<1?c.tipped+step:0;
  c.onSide=localUp.y<.12&&Math.abs(v.y)<2&&speed<8?c.onSide+step:0;
  if(c.onSide>4.5){reset(c);return}
  if(c.open){
   if(c.tipped>=2-1e-8)c.crashed=step;
  }else if(c.tipped>=2-1e-8||c.y< -12||Math.abs(c.x)>201||Math.abs(c.z)>301){reset(c);return}
 }else if(!c.fall){
  const alignment=up.clone().applyQuaternion(c.q).dot(roadNormal(c));
  c.tipped=alignment<(c.traffic?0:.5)?c.tipped+step:0;
  if(c.traffic){
   c.stuck=speed<.9&&k.up&&!k.down&&!k.hand?c.stuck+step:0;
   if(c.tipped>=.5||c.stuck>=3)c.crashed=step;
  }else if(c.tipped>=.5-1e-8){reset(c);return}
 }
 // Only recover a sustained attempt to move within the same two metres.
 // Do not count parking, deliberate braking, flight, or a police arrest.
 if(!c.flat&&!c.fall&&!c.crashed&&!c.race&&!c.slides){
  const t=c.trapped;
  if(!t||(c.x-t.x)**2+(c.z-t.z)**2>4||c.law?.phase==='caught'){
   c.trapped={x:c.x,z:c.z,age:0,power:0};
  }else{
   t.age+=step;
   if(k.up&&!k.down&&!k.hand)t.power+=step;
   // A stationary driver beyond the road edge can be boxed in by
   // guardrails or buildings. Keep legitimate stops and braking intact.
   if(c.open&&!c.police&&t.age>=2&&t.power>1.5&&k.up&&!k.hand&&Math.abs(c.speed)<2&&
      Math.abs(v.y)<1&&c.near.dist>c.near.r.width/2-.8){
    reset(c);return;
   }
   if(t.age>8&&t.power>3.5&&k.up&&!k.hand&&Math.abs(c.speed)<3&&Math.abs(v.y)<2){
    if(c.traffic)c.safe=c.index;
    if(c.park&&!c.open){
     const repeat=c.lastTrap&&Math.hypot(c.lastTrap.x-c.x,c.lastTrap.z-c.z)<16;
     c.lastTrap={x:c.x,z:c.z};
     if(repeat)c.checkpoint=spawn;
     else if(Math.hypot(c.checkpoint.x-c.x,c.checkpoint.z-c.z)<6)c.checkpoint=c.lastFree||spawn;
    }
    reset(c);return;
   }
   if(t.age>10)c.trapped=null;
  }
 }
 const {gears:ratios,limit,idle}=c.spec,lastGear=c.gear;
 if(speed>ratios[c.gear]*.985&&c.gear<6)c.gear++;
 if(speed<ratios[c.gear-1]*.79&&c.gear>1)c.gear--;
 if(lastGear!==c.gear)c.shiftAge=0;
 let revs=Math.max(idle,speed/ratios[c.gear]*limit)+c.throttle*(350+1150*c.slide);
 // Keep the engine note loaded through a powered bend. Never carry revs
 // across a shift, lift, impact or handbrake input.
 if((c.traffic||c.park)&&k.up&&!k.down&&!k.hand&&k.left!==k.right&&
    c.speed>25&&c.shiftAge>.5&&!c.impact&&c.grounded>=2){
  const reserve=480*clamp((speed-25)/15)*(1-c.mode);
  revs+=clamp(c.rpm-revs,0,reserve);
 }
 const ceiling=c.gear===ratios.length-1?limit*.96:limit;
 c.rpm=Math.min(ceiling,damp(c.rpm,clamp(revs,idle,ceiling),9));
 if(speed>.25&&!c.fall){
  c.time+=step;
 }
}

