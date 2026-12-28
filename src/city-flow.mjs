import {CatmullRomCurve3,Vector3 as V,Quaternion,Euler} from 'three';
import {addRoutes,streetSample} from './streets.mjs?v=8ea934e8b0e3';
import {classic,roads,project,pose,half,junction} from './maps/routes.mjs?v=8ea934e8b0e3';
import {mix32} from './flow.mjs?v=8ea934e8b0e3';
import {spawn,settle,retired,closing,promote,sizes,updateWrecks} from './traffic.mjs?v=8ea934e8b0e3';

const wrap=(x,l)=>(x%l+l)%l;
const ring=roads.halka,street=roads.bulvar||roads.cadde;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
// A continuous circuit down the avenue and back via the west coast.
// Resample by arc length so that a junction never changes the car's speed.
function circuit(){
 const pts=[];
 function point(r,s){const {x,y,z}=pose(r,s);pts.push(new V(x,y,z))}
 const at=p=>project(ring,p.x,p.z).s,north=at(street.pts[0]),south=at(street.pts.at(-1));
 for(let s=13;s<street.length-11;s+=6)point(street,s);
 for(let s=south+13;s<ring.length+north-11;s+=6)point(ring,s);
 const curve=new CatmullRomCurve3(pts,true);
 curve.arcLengthDivisions=pts.length*5;
 const length=curve.getLength(),n=Math.ceil(length/3);
 const path=curve.getSpacedPoints(n);
 for(let i=0;i<=n;i++){
  const a=path[(i+n-1)%n],b=path[(i+1)%n],l=Math.hypot(b.x-a.x,b.z-a.z);
  path[i].dx=(b.x-a.x)/l;path[i].dz=(b.z-a.z)/l;
 }
 return {n,length,path};
}
let route;
export function sampleFlow(v,time){
 if(v.line)return streetSample(v,time);
 const t=time*.27+v.rand%37;
 const s=wrap(v.start+v.dir*(v.rate*time+5*Math.sin(t)),v.length);
 v.speed=v.rate+1.35*Math.cos(t);
 const u=s/v.length*v.n,i=Math.floor(u),a=v.path[i],b=v.path[i+1];
 const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
 // Interpolate the offset normal too. Using a constant chord normal makes
 // the outside lane jump sideways at every vertex of a tight turn.
 const tx=a.dx+(u-i)*(b.dx-a.dx),tz=a.dz+(u-i)*(b.dz-a.dz),scale=v.dir/Math.sqrt(tx*tx+tz*tz);
 v.dx=tx*scale;v.dz=tz*scale;v.grade=v.dir*(b.y-a.y)/l;
 const phase=wrap(time+v.rand,41)-20;
 const lane=v.lane,move=v.canPass?1-2*lane:0;
 const fraction=ease((6-Math.abs(phase))/2.8);
 v.signal=(phase>=-7&&phase< -3.2||phase>2.2&&phase<6)?(phase<0?move:-move):0;
 const side=lane+move*fraction;
 const space=v.ring?Math.min(4.15,(half(ring,s)-1.6)/2):3.35;
 v.lateral=v.ring?2.4+space*side:2.8;
 v.x=a.x+dx*(u-i)-v.dz*v.lateral;
 v.z=a.z+dz*(u-i)+v.dx*v.lateral;
 v.y=a.y+(b.y-a.y)*(u-i);
 v.heading=Math.atan2(v.dx,-v.dz);
}
function init(c){
 route??=circuit();
 c.flowSeed=c.seed;c.cars=[];
 for(const main of [true,false])for(const dir of [-1,1]){
  const count=classic?(main?88:36):main?38:45;
  const {length,n,path}=main?{length:ring.length,n:ring.n,path:ring.pts}:route;
  for(let i=0;i<count;i++){
   const id=c.cars.length,rand=mix32(c.seed+id*353);
   const kind=!main?'car':rand%16===2?'truck':rand%13===3?'bus':rand%5===1?'van':'car';
   const [width,extent,height]=sizes[kind];
   const start=(i+.25+(rand%100)*.004+.95*Math.sin(i*Math.PI*2*7/count)+dir*.16)*length/count;
   c.cars.push({id,dir,width,extent,height,kind,rand,start,length,n,path,ring:main,
    rate:main?25:14,lane:rand%2,canPass:main&&rand%5===1,bypass:0});
  }
 }
 if(!classic)addRoutes(c);
}
export function beginFlow(c){
 if(c.flowSeed!==c.seed)init(c);
 c.absent=new Set();c.foreign=new Map();c.flowDue=null;
 for(const v of c.cars){
  sampleFlow(v,c.roadTime);v.bypass=v.delay=v.lead=v.next=0;v.braking=false;
  if(Math.hypot(v.x-c.checkpoint.x,v.z-c.checkpoint.z)<42)c.absent.add(v.id);
 }
}
function poseOf(v){
 const p=new V(v.x,v.y+v.height/2+.015,v.z);
 const q=new Quaternion().setFromEuler(new Euler(Math.atan(v.grade),-v.heading-(v.slide||0),0,'YXZ'));
 return {p,q};
}
export function updateCars(c,dt){
 if(c.flowSeed!==c.seed)beginFlow(c);
 if(c.foreign.size)updateWrecks(c,performance.now());
 const slow=c.roadUsers?.()||[c];
 const users=slow.slice();
 const now=c.roadTime;
 // Nearby crossings get priority over a turning vehicle. Sample neighbours
 // on the same clock on all clients, including when nobody is driving there.
 // Reuse the exact ordered list between wakeups. A backwards clock
 // adjustment invalidates it, just as a respawn resets all deadlines.
 let due=c.flowDue;
 if(!due||now<c.flowLast||now>=c.flowWake){
  due=c.flowDue=[];c.flowWake=Infinity;
  for(const v of c.cars){
   if(v.next>now&&v.next-now<.35)c.flowWake=Math.min(c.flowWake,v.next);
   else due.push(v);
  }
 }
 c.flowLast=now;
 const crossings=[];
 if(!classic)for(const v of due){
  if((v.line&&(v.signal||v.stop||v.braking)||v.ring)&&Math.abs(c.x-v.x)<245&&Math.abs(c.z-v.z)<245)crossings.push(v);
 }
 for(const o of c.fleet.values())if(o.dynamic||o.remote)slow.push({...o.b.translation(),speed:0});
 let count=0;
 for(const v of due){
  const far=(c.x-v.x)**2+(c.z-v.z)**2>410**2;
  sampleFlow(v,now+(v.lead||0));
  const id=v.id,o=c.fleet.get(id);
  const d2=(c.x-v.x)**2+(c.z-v.z)**2;
  if(!classic&&d2>453**2&&!o&&!v.bypass&&!v.delay){
   c.absent.delete(id);v.next=now+.32;c.flowWake=Math.min(c.flowWake,v.next);continue;
  }
  due[count++]=v;
  if(c.foreign.has(id))continue;
  if(o?.dynamic){
   settle(o,dt);
   if(retired(c,o,dt)||new V().copy(o.b.translation()).distanceToSquared(c)>420**2){
    c.sim.removeRigidBody(o.b);c.fleet.delete(id);c.absent.add(id);
   }
   continue;
  }
  if(!c.parked&&far&&d2<350**2&&!o)c.absent.add(id);
  if(c.absent.has(id)){
   if(d2>420**2)c.absent.delete(id);
   else continue;
  }
  if(d2>200**2&&!v.bypass&&!v.delay){
   if(o){c.sim.removeRigidBody(o.b);c.fleet.delete(id)}
   continue;
  }
  let avoid=0,lag=0;
  if(v.line&&v.line.region<=1){
   // Queue behind slowing traffic on the same approach.
   for(const a of crossings){
    if(a===v||!a.line||a.dx*v.dx+a.dz*v.dz<.92)continue;
    const x=a.x-v.x,z=a.z-v.z,gap=x*v.dx+z*v.dz;
    if(gap<=0||gap>16||Math.abs(v.dx*z-v.dz*x)>1.7)continue;
    lag=Math.max(lag,Math.min(15,a.extent+v.extent+1.75-gap));
   }
  }
  if(v.line&&v.signal&&v.speed>0){
   for(const b of crossings){
    if(b.id>=id||Math.abs(b.x-v.x)>37||Math.abs(b.z-v.z)>37)continue;
    const x=b.x-v.x,z=b.z-v.z,f=x*v.dx+z*v.dz;
    if(f>5&&f<23&&Math.abs(x*b.dz-z*b.dx)<14&&x*b.dx+z*b.dz<1){
     lag=Math.max(lag,Math.min(7,f-4));break;
    }
   }
  }
  if(v.model===10&&v.line?.region===2){
   const run=users.some(p=>p.speed>15&&(v.x-p.x)**2+(v.z-p.z)**2<52**2);
   v.lead=Math.max(0,Math.min(3,v.lead+dt*(run?.38:-.08)));
  }
  for(const p of slow){
   if(p.speed>v.speed-1.4)continue;
   const x=p.x-v.x,z=p.z-v.z,gap=x*v.dx+z*v.dz,lateral=z*v.dx-x*v.dz;
   if(gap< -30||gap>90)continue;
   // Aim for the free lane relative to the player, even if a scheduled
   // lane change crosses the centre of the pair during the pass.
   const occupied=v.lateral+lateral;
   if(v.ring?(occupied<.5||occupied>8.8):Math.abs(lateral)>2.6)continue;
   const shift=v.line?0:v.ring?(occupied<4.45?6.55:2.4)-v.lateral:(v.lateral<4?3.65:-3.65);
   lag=Math.max(lag,6*ease((90-gap)/60)*ease((gap+30)/22));
   avoid=shift*ease((90-gap)/55)*ease((gap+30)/20);
  }
  // Brake gently before changing lanes and regain the timetable gradually.
  const difference=Math.max(-dt*2.6,Math.min(dt*4,lag-v.delay));
  v.delay+=difference;v.braking=v.stop||difference>dt*.25;
  v.speed-=difference/dt;v.x-=v.dx*v.delay;v.z-=v.dz*v.delay;
  v.bypass+=Math.max(-dt*3.5,Math.min(dt*3.5,avoid-v.bypass));
  if(Math.abs(avoid-v.bypass)>.25)v.signal=Math.sign(avoid-v.bypass);
  v.x-=v.dz*v.bypass;v.z+=v.dx*v.bypass;
  if(d2>72**2){
   if(o){c.sim.removeRigidBody(o.b);c.fleet.delete(id)}
   continue;
  }
  const {p,q}=poseOf(v);
  // After a suspended tab resumes there is no continuous path to sweep.
  if(o&&p.distanceToSquared(o.b.translation())>1){
   c.sim.removeRigidBody(o.b);c.fleet.delete(id);
  }
  const car=c.fleet.get(id)||spawn(c,v,p,q);
  car.velocity=new V(v.dx,v.grade,v.dz).multiplyScalar(v.speed);
  if(c.parked){car.b.setTranslation(p,true);car.b.setRotation(q,true)}
  car.b.setNextKinematicTranslation(p);car.b.setNextKinematicRotation(q);
  if(closing(c.body.collider(0),car.col,c.body.linvel(),car.velocity,dt))promote(car);
 }
 due.length=count;
}
export function cityCars(c){
 const rows=[],range=c.detail<.5?165:c.detail<1?260:400;
 if(c.spawnCars)for(const v of c.cars){
  const o=c.fleet.get(v.id);
  if(o?.dynamic||o?.remote){const p=o.b.translation();rows.push({...v,fade:o.fade,p,q:o.b.rotation(),delta:Math.hypot(p.x-c.x,p.z-c.z)});continue}
  if(c.absent.has(v.id))continue;
  if(Math.abs(v.x-c.x)>400||Math.abs(v.z-c.z)>400)continue;
  const delta=Math.hypot(v.x-c.x,v.z-c.z);
  if(delta<range)rows.push({...v,...poseOf(v),delta,fade:clamp((delta-315)/85)});
 }
 for(const v of c.parkedCars||[]){
  v.delta=Math.hypot(v.p.x-c.x,v.p.z-c.z);
  if(v.delta<Math.min(340,range))rows.push(v);
 }
 for(const v of parkedHills){
  const delta=Math.hypot(v.p.x-c.x,v.p.z-c.z);
  if(delta<245)rows.push({...v,delta,fade:clamp((delta-185)/60)});
 }
 return rows;
}
const parkedHills=[];
if(!classic)for(const r of [roads.yokus,roads.kule,roads.cinar])for(let i=42;i<r.length-16;i+=17){
 if(junction(r,i,12)||mix32(i)%5<2)continue;
 const side=i%2?1:-1,a=pose(r,i,side*(half(r,i)+1.16));
 parkedHills.push({id:6000+parkedHills.length,kind:'car',rand:mix32(i),height:1.48,extent:4.4,width:1.85,
  p:new V(a.x,a.y+.73,a.z),q:new Quaternion().setFromEuler(new Euler(side*Math.atan(a.slope),-a.heading+(side<0?Math.PI:0),0,'YXZ'))});
}
