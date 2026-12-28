import {CatmullRomCurve3,Vector3} from 'three';
import R from '../vendor/rapier/rapier.mjs';
import {createCar,drive,reset,step,angle} from './drive.mjs?v=7b3f56962545';
import {driftDefaults} from './settings.mjs?v=7b3f56962545';
import {scoring} from './score.mjs?v=7b3f56962545';
const layouts={
 liman:[16,[[0,0],[0,-110],[25,-165],[80,-180],[125,-150],[130,-95],[165,-55],[220,-65],[255,-110],[310,-120],[345,-75],[335,-15],[285,20],[225,10],[170,30],[140,80],[85,100],[25,70]]],
 bogaz:[14,[[0,0],[10,-90],[60,-140],[125,-125],[160,-70],[215,-45],[270,-75],[290,-140],[345,-185],[410,-165],[430,-100],[395,-45],[390,20],[340,70],[265,65],[205,35],[145,45],[100,95],[40,85]]],
 tepe:[12,[[0,0],[-5,-70],[30,-115],[80,-110],[105,-70],[145,-45],[185,-75],[180,-130],[205,-175],[255,-180],[285,-140],[275,-85],[305,-40],[300,15],[255,45],[205,25],[160,40],[130,80],[75,90],[20,60]]],
 koy:[14,[[0,0],[0,-130],[40,-190],[110,-195],[150,-140],[205,-110],[265,-135],[325,-190],[395,-175],[420,-110],[380,-60],[310,-45],[285,10],[310,70],[275,120],[200,120],[150,75],[90,60],[35,60]]]
};
export const titles=['Kızılkent · Liman','Boğaz · İskele','Hoshiyama · Tepe','Mavi Kıyı · Koy'];
export const factors=[1,.764,1,.665];
// Aim angle, steering feedback and handbrake thresholds for relaxed AI.
const relaxed=[[.62,1.55,.016,.13],[.608,1.65,.016,.14],[.70,1.95,.013,.18],[.585,1.43,.017,.105]];
const expert=[.8,2.5,.01,.25];
const wrap=(t,n)=>(t%n+n)%n;
export function circuit(id){
 const [width,points]=Object.values(layouts)[id];
 const curve=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),true,'centripetal');
 curve.arcLengthDivisions=3600;
 const L=curve.getLength(),n=Math.ceil(L/.65),pointsAt=curve.getSpacedPoints(n);
 function at(s,d=0){
  const t=wrap(s,L)/L*n,i=Math.min(n-1,t|0),f=t-i,a=pointsAt[i],b=pointsAt[i+1];
  const dx=(b.x-a.x)*n/L,dz=(b.z-a.z)*n/L;
  return {x:a.x+f*(b.x-a.x)-d*dz,y:0,z:a.z+f*(b.z-a.z)+d*dx,dx,dz,heading:Math.atan2(dx,-dz)};
 }
 const bend=s=>angle(at(s+4).heading-at(s-4).heading)/8;
 const ks=Array.from({length:n},(_,i)=>bend(i*L/n));
 const k=s=>ks[Math.floor(wrap(s,L)*n/L)%n];
 const limit=ks.map((_,i)=>{
  let v=44;
  for(let d=0;d<=60;d+=3)v=Math.min(v,Math.sqrt(14/Math.max(.0001,Math.abs(k(i*L/n+d)))+14*Math.max(0,d-8)));
  return v;
 });
 const walls=[],vertices=[],faces=[];
 for(const side of [-1,1]){
  const m=Math.ceil(L/3);
  for(let i=0;i<m;i++){
   const a=at(i*L/m,side*(width/2+6.49)),b=at((i+1)*L/m,side*(width/2+6.49));
   const dx=b.x-a.x,dz=b.z-a.z;
   const v=vertices.length/3;
   for(const p of [a,b])for(const d of [-.09,.09])for(const y of [0,1.1])
    vertices.push(p.x+Math.cos(p.heading)*d,y,p.z+Math.sin(p.heading)*d);
   faces.push(v,v+1,v+4,v+1,v+5,v+4,v+2,v+6,v+3,v+3,v+6,v+7,v+1,v+3,v+5,v+3,v+7,v+5);
   walls.push({x:(a.x+b.x)/2,z:(a.z+b.z)/2,yaw:-Math.atan2(dx,-dz),length:Math.hypot(dx,dz)+.03});
  }
 }
 const barrier=R.ColliderDesc.trimesh(Float32Array.from(vertices),Uint32Array.from(faces),R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.2).setRestitution(.08);
 return {id,L,n,at,k,limit,width,walls,barrier};
}
export function pilot(driver,level,personality=0){
 const {c,s,path}=driver,{at,k,L,n,limit}=path,v=Math.max(0,c.speed);
 const pt=at(s+6+v*.55),x=pt.x-c.x,z=pt.z-c.z;
 const kk=2*(x*Math.cos(c.course)+z*Math.sin(c.course))/Math.max(1,x*x+z*z);
 const sign=Math.sign(Math.abs(kk)<.006?k(s+24):kk);
 const [aim,gain,bend,angleLimit]=level?expert:relaxed[c.vehicle];
 // On the narrow ridge the heavier turbo car needs room to change direction.
 const ac=Math.min(c.vehicle===1&&path.width<=12?.8:Infinity,aim*(1+personality)),target=sign*ac*Math.min(1,Math.max(Math.abs(kk),.02)*28);
 const error=kk*v*.55+(target-c.slip)*gain-(c.turn-kk*v)*.22;
 const cap=limit[Math.floor(wrap(s,L)*n/L)%n];
 const pull=Math.abs(kk)>bend&&c.slip*sign<angleLimit&&v>11&&v<34;
 driver.pull=pull?driver.pull+1:0;
 return {up:v<cap,down:v>cap+4&&Math.abs(c.slip)<.28,right:error>.06,left:error<-.06,hand:pull&&driver.pull<=10};
}
export function entrant(path,vehicle,name,slot=0,car,level=1){
 const c=car||createCar(true,vehicle),{width,L,at,k}=path;
 c.drift=true;c.mode=1;
 c.sim.createCollider(path.barrier);
 const row={c,path,name,s:0,d:0,slot,pull:0,spin:0,off:0,stall:0,maxOff:0,points:0,top:0,longest:0,done:false};
 let previous=0,lost=0,spinning=false,frontier=0;
 function bank(points,total){if(row.done)return;row.top=Math.max(row.top,total);row.points+=points}
 const score=scoring(c,{map:'slides',vehicle},null,bank);
 const chain=row.chain=score.drift;
 row.spawn=(restart=false)=>{
  if(restart)Object.assign(row,{s:-Math.floor(slot/2)*5.45,d:0,pull:0,spin:0,off:0,stall:0,points:0,top:0,longest:0,done:false});
  if(restart)frontier=0;
  const p=at(row.s,restart?(slot%2?1:-1)*1.52:0);
  reset(c,true);
  const b=c.body.translation();b.x=c.x=p.x;b.z=c.z=p.z;
  c.body.setTranslation(b,true);c.q.setFromAxisAngle(new Vector3(0,1,0),-p.heading);c.body.setRotation(c.q,true);
  c.course=c.yaw=p.heading;previous=c.resetId;row.zone=false;chain.clear();lost=0;
 };
 row.spawn(true);
 row.move=(buttons,options=driftDefaults)=>{
  if(row.done)return;
  drive(c,buttons,options);
  if(previous!==c.resetId){row.spawn();return}
  const start=row.s;
  for(let j=0;j<2;j++){
   const p=at(row.s);
   row.s+=(c.x-p.x)*p.dx+(c.z-p.z)*p.dz;
  }
  const a=at(row.s),d=row.d=(c.z-a.z)*a.dx-(c.x-a.x)*a.dz;
  const velocity=(row.s-start)/step,curve=k(row.s);
  const outside=Math.abs(d)>width/2;
  const inZone=row.zone;
  row.zone=Math.abs(curve)>.013;row.edge=row.zone&&d*Math.sign(curve)<-width/2+1.65;
  if(outside)row.off+=step;
  row.maxOff=Math.max(row.maxOff,Math.abs(d));
  if(Math.abs(c.slip)>1.31&&!spinning)row.spin++;
  spinning=Math.abs(c.slip)>1.31;
  lost=c.speed<1?lost+step:0;row.stall=Math.max(row.stall,lost);
  if(outside||c.contactHit){chain.clear();c.contactHit=null}
  else if(row.s>frontier&&velocity>1&&c.speed>0&&Math.cos(c.course-a.heading)>.22){
   score.tick(step,(row.zone?1.5:1)*(row.edge?1.1:1)*factors[vehicle]);
   row.longest=Math.max(row.longest,chain.age);
  }else if(chain.remaining>0&&(chain.remaining-=step)<=0)chain.clear(true);
  if(chain.remaining>0){
   chain.elapsed+=step;
   if(chain.elapsed>=6-1e-8||inZone&&!row.zone)chain.deposit();
  }
  frontier=Math.max(frontier,row.s);
  if(row.s>=2*L){chain.clear(true);row.done=true}
 };
 return row;
}
