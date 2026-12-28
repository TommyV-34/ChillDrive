import {CatmullRomCurve3,Vector3 as V,Quaternion,Euler} from 'three';
import {roads,project,pose,half} from './maps/routes.mjs?v=cc18e6ea4e0c';
import {mix32} from './flow.mjs?v=cc18e6ea4e0c';
import {spawn,settle,retired,closing,promote,sizes,updateWrecks} from './traffic.mjs?v=cc18e6ea4e0c';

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
  const count=main?88:36;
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
}
export function beginFlow(c){
 if(c.flowSeed!==c.seed)init(c);
 c.absent=new Set();c.foreign=new Map();
 for(const v of c.cars){
  sampleFlow(v,c.roadTime);v.bypass=v.delay=0;v.braking=false;
  if(Math.hypot(v.x-c.checkpoint.x,v.z-c.checkpoint.z)<42)c.absent.add(v.id);
 }
}
function poseOf(v){
 const p=new V(v.x,v.y+v.height/2+.015,v.z);
 const q=new Quaternion().setFromEuler(new Euler(Math.atan(v.grade),-v.heading,0,'YXZ'));
 return {p,q};
}
export function updateCars(c,dt){
 if(c.flowSeed!==c.seed)beginFlow(c);
 if(c.foreign.size)updateWrecks(c,performance.now());
 const slow=c.roadUsers?.()||[c];
 for(const o of c.fleet.values())if(o.dynamic||o.remote)slow.push({...o.b.translation(),speed:0});
 for(const v of c.cars){
  // Always sample the shared clock, including the first frame after loading.
  // During play a discontinuity must not bring a previously culled car into view.
  const far=(c.x-v.x)**2+(c.z-v.z)**2>410**2;
  sampleFlow(v,c.roadTime);
  const id=v.id,o=c.fleet.get(id);
  const d2=(c.x-v.x)**2+(c.z-v.z)**2;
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
  for(const p of slow){
   if(p.speed>v.speed-1.4)continue;
   const x=p.x-v.x,z=p.z-v.z,gap=x*v.dx+z*v.dz,lateral=z*v.dx-x*v.dz;
   if(gap< -30||gap>90)continue;
   // Aim for the free lane relative to the player, even if a scheduled
   // lane change crosses the centre of the pair during the pass.
   const occupied=v.lateral+lateral;
   if(v.ring?(occupied<.5||occupied>8.8):Math.abs(lateral)>2.6)continue;
   const shift=v.ring?(occupied<4.45?6.55:2.4)-v.lateral:(v.lateral<4?3.65:-3.65);
   lag=6*ease((90-gap)/60)*ease((gap+30)/22);
   avoid=shift*ease((90-gap)/55)*ease((gap+30)/20);
  }
  // Brake gently before changing lanes and regain the timetable gradually.
  const difference=Math.max(-dt*2.6,Math.min(dt*4,lag-v.delay));
  v.delay+=difference;v.braking=difference>dt*.25;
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
}
export function cityCars(c){
 const rows=[];
 if(c.spawnCars)for(const v of c.cars){
  const o=c.fleet.get(v.id);
  if(o?.dynamic||o?.remote){const p=o.b.translation();rows.push({...v,fade:o.fade,p,q:o.b.rotation(),delta:Math.hypot(p.x-c.x,p.z-c.z)});continue}
  if(c.absent.has(v.id))continue;
  const delta=Math.hypot(v.x-c.x,v.z-c.z);
  if(delta<400)rows.push({...v,...poseOf(v),delta});
 }
 for(const v of c.parkedCars||[]){
  v.delta=Math.hypot(v.p.x-c.x,v.p.z-c.z);
  if(v.delta<340)rows.push(v);
 }
 return rows;
}
