import {CatmullRomCurve3,Vector3} from 'three';
import {roads,pose} from './maps/routes.mjs?v=8ea934e8b0e3';
import {mix32} from './flow.mjs?v=8ea934e8b0e3';
import {sizes} from './traffic.mjs?v=8ea934e8b0e3';

export const districts=[
 {traffic:3,police:3,spacing:95,pace:17,alarm:44,call:1.22,cars:[0,1,2,3,7,7,8,5]},
 {traffic:2,police:2,spacing:150,pace:10,alarm:36,call:1,cars:[7,5,5,7,4,9]},
 {traffic:1,police:1,spacing:460,pace:24,alarm:29,call:.92,cars:[10,10,10,3]},
 {traffic:1,police:1,spacing:393,pace:11,alarm:14,call:.58,cars:[16,4,15,3,6]}
];
// Each leg ends at a numbered junction along the road. The reverse lane
// uses the same itinerary in reverse order, not the same centre line.
const runs=[
 [0,'cadde5:0:2 kule:2:1 yokus:1:2 sanayi:2:0 halka:0:1'],
 [0,'cadde8:0:2 halka:4:2'],
 [1,'avrupa:0:2 kule:3:0'],
 [1,'avrupa:1:3 halka:5:6 anadolu:2:0 halka:13:14 avrupa:0:1'],
 [1,'yokus:0:1 kule:1:3 avrupa:2:1'],
 [2,'ekspres:0:4 halka:8:6'],
 [2,'gecit:0:1 halka:9:8 ekspres:4:2'],
 [2,'ekspres:0:1 neon1:0:1 neon2:1:0 ekspres:3:4 halka:8:6'],
 [3,'kiyi:0:1 halka:12:10'],
 [3,'koy:0:2 halka:8:11'],
 [3,'bag:0:1 cinar:1:0 anadolu:1:0 halka:13:11 koy:0:1'],
 [1,'cinar:0:2 halka:7:6 anadolu:2:1']
];
const wrap=(s,n)=>((s%n)+n)%n;
let cache;
function timetable(region,route,dir){
 const knots=[],stops=[],config=districts[region];
 const legs=route.split(' ');
 if(dir<0)legs.reverse();
 for(const leg of legs){
  const [key,a,b]=leg.split(':'),r=roads[key],js=[...r.joints].sort((a,b)=>a.s-b.s);
  const s=js[dir>0?a:b].s,end=js[dir>0?b:a].s,sign=Math.sign(end-s);
  const d=sign*(r.loop?10.3:r.width*.23);
  const cut=r.loop?14:9,span=Math.abs(end-s)-cut*2,n=Math.ceil(span/5);
  for(let i=0;i<=n;i++){
   const p=pose(r,s+sign*(cut+span*i/n),d);
   knots.push(new Vector3(p.x,p.y,p.z));
  }
  stops.push(knots.length-1);
 }
 const curve=new CatmullRomCurve3(knots,true);
 curve.arcLengthDivisions=knots.length*3;
 const arc=curve.getLengths(),length=curve.getLength(),n=Math.ceil(length/2);
 const path=curve.getSpacedPoints(n),duration=[],turn=[];
 let seconds=0;
 for(let i=0;i<n;i++){
  const a=path[i],b=path[i+1],prev=path[(i+n-1)%n];
  const dx=b.x-prev.x,dz=b.z-prev.z,l=Math.hypot(dx,dz);
  a.dx=dx/l;a.dz=dz/l;
  const dt=length/n/config.pace;
  duration.push(dt);turn.push(0);
 }
 path[n]=path[0];
 for(const index of stops){
  const k=Math.round(arc[index*3]/length*n);
  const prev=path[wrap(k-4,n)],next=path[wrap(k+12,n)];
  const side=Math.sign(prev.dx*next.dz-prev.dz*next.dx);
  for(let j=-22;j<=18;j++){
   const i=wrap(j+k,n);
   turn[i]=j<8?side:0;
   duration[i]=Math.max(duration[i],length/n/Math.min(9+Math.max(0,j-9),Math.sqrt(6+Math.abs(j+3)*18)));
  }
  duration[wrap(k-3,n)]+=region===0?6.8:region===1?4:1.35;
 }
 const frames=[];
 for(let i=0;i<n;i++){
  const a=path[i],b=path[i+1],speed=(length/n)/duration[i];
  const count=Math.max(1,Math.round((seconds+duration[i])*20)-frames.length);
  for(let j=0;j<count;j++){
   const f=speed<2?Math.min(1,j/6):j/count;
   frames.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f,
    dx:a.dx+(b.dx-a.dx)*f,dz:a.dz+(b.dz-a.dz)*f,grade:(b.y-a.y)*n/length,
    signal:turn[i],speed:speed<2?(j<6?6:0):speed,brake:duration[wrap(i+2,n)]>duration[i]||speed<2});
  }
  seconds+=duration[i];
 }
 return {frames,region,dir,length};
}
export function addRoutes(c){
 cache??=runs.flatMap(([region,route])=>[1,-1].map(dir=>timetable(region,route,dir)));
 for(const line of cache){
  const cfg=districts[line.region],count=Math.ceil(line.length/cfg.spacing);
  for(let i=0;i<count;i++){
   const id=c.cars.length,rand=mix32(c.seed+id*353),model=cfg.cars[rand%cfg.cars.length];
   const kind=model===9?'bus':[5,8,16].includes(model)?'van':'car';
   const [width,extent,height]=model===15?[.87,2.28,1.23]:sizes[kind];
   const offset=(i+(rand%101)/310)*line.frames.length/count;
   c.cars.push({id,kind,width,extent,height,model,rand,line,offset,dir:line.dir,lateral:2,bypass:0,delay:0});
  }
 }
}
export function streetSample(v,time){
 const {frames,region}=v.line;
 const phase=wrap(time*20+v.offset,frames.length),i=Math.floor(phase),f=phase-i,a=frames[i],b=frames[(i+1)%frames.length];
 v.x=a.x+(b.x-a.x)*f;v.y=a.y+(b.y-a.y)*f;v.z=a.z+(b.z-a.z)*f;
 v.dx=a.dx+(b.dx-a.dx)*f;v.dz=a.dz+(b.dz-a.dz)*f;v.grade=a.grade;
 v.heading=Math.atan2(v.dx,-v.dz);v.speed=a.speed;v.signal=a.signal;v.stop=a.brake;
 v.slide=region===2&&v.model===10&&v.speed>17?Math.max(-.46,Math.min(.46,10*(a.dx*frames[(i+13)%frames.length].dz-a.dz*frames[(i+13)%frames.length].dx))):0;
}
