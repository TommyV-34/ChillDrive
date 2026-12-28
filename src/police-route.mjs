import {nodes,list,nearestRoad,pose,half,project} from './maps/routes.mjs?v=8ea934e8b0e3';
import {clamp,angle} from './drive.mjs?v=8ea934e8b0e3';

// Power and grip endpoints correspond to 25 m and 175 m.
export const levels=[
 null,
 {power:[98,108],grip:[98,104],kmh:215,bend:7,sight:190,search:10,call:'Tek ekip takipte'},
 {power:[106,126],grip:[103,115],kmh:260,bend:8,sight:225,search:16,call:'Öncü ekip, önüne geç'},
 {power:[114,146],grip:[108,125],kmh:300,bend:9,sight:260,search:26,call:'Destek geliyor, yanları tutun'},
 {power:[122,158],grip:[113,131],kmh:315,bend:10,sight:300,search:36,call:'İleride yolu kapatın'},
 {power:[130,170],grip:[118,138],kmh:330,bend:11,sight:340,search:50,call:'Ağır ekipler devrede'}
];
// Two directed links for each stretch between successive road junctions.
const joints=new Map(),adj=new Map(nodes.map(n=>[n,[]]));
for(const r of list){
 const row=r.joints.slice().sort((a,b)=>a.s-b.s);joints.set(r,row);
 for(let i=1;i<row.length+Number(r.loop);i++){
  const a=row[i-1],b=row[i%row.length],length=b.s-a.s+(i===row.length?r.length:0);
  adj.get(a.node).push({node:b.node,r,s:a.s,dir:1,length});
  adj.get(b.node).push({node:a.node,r,s:b.s,dir:-1,length});
 }
}
function ends(p){
 const {s,r}=p,out=[];
 for(const dir of [1,-1]){
  let length=Infinity,node;
  for(const j of joints.get(r)){
   let d=dir*(j.s-s);
   if(d<0&&r.loop)d+=r.length;
   if(d>=0&&d<length){node=j.node;length=d}
  }
  if(node)out.push({node,dir,length});
 }
 return out;
}
export function routesTo(goal){
 const dist=new Map(),next=new Map(),pending=new Set(nodes);
 for(const e of ends(goal)){
  dist.set(e.node,e.length);next.set(e.node,{r:goal.r,s:goal.s-e.dir*e.length,dir:-e.dir});
 }
 while(pending.size){
  let nearest,d=Infinity;
  for(const n of pending)if(dist.get(n)<d){nearest=n;d=dist.get(n)}
  if(!nearest)break;
  pending.delete(nearest);
  for(const link of adj.get(nearest)){
   const cost=d+link.length;
   if(cost>=(dist.get(link.node)??Infinity))continue;
   dist.set(link.node,cost);
   next.set(link.node,{r:link.r,s:link.s+link.dir*link.length,dir:-link.dir});
  }
 }
 return {goal,dist,next};
}
const turn=(dir,a)=>a.heading+(dir<0?Math.PI:0);
function plan(a,nav){
 const {goal,dist,next}=nav;
 let best=Infinity,dir=1,exit,remaining=Infinity;
 if(goal.r===a.r){
  let gap=goal.s-a.s;
  if(a.r.loop)gap-=Math.round(gap/a.r.length)*a.r.length;
  best=Math.abs(gap);dir=gap>=0?1:-1;
 }
 for(const e of ends(a)){
  const cost=e.length+dist.get(e.node);
  if(cost+.01<best){best=cost;dir=e.dir;exit=next.get(e.node);remaining=e.length}
 }
 return {dir,exit,remaining};
}
const vec=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export function control(unit,player,nav,level,team){
 const spec=levels[level],hot=!!spec;
 const u=unit,d=vec(u,player),a=nearestRoad(u.x,u.z),v=Math.abs(u.speed);
 u.near=a;
 const gain=clamp((d-25)/150);
 const ramp=([a,b])=>a+(b-a)*gain;
 u.tune.power=hot?ramp(spec.power):112+33*gain;
 u.tune.grip=hot?ramp(spec.grip):108+17*gain;
 const forward=Math.cos(u.yaw-a.heading)>=0?1:-1;
 let {dir,exit,remaining}=hot?plan(a,nav):{dir:forward,remaining:Infinity};
 const highway=a.r.loop,wide=half(a.r,a.s);
 const direct=hot&&d<55&&a.r===player.near.r;
 const targetDir=Math.cos(player.yaw-player.near.heading)>=0?1:-1;
 if(direct||hot&&a.r===player.near.r&&d<150&&u.speed<player.speed)dir=targetDir;
 // Do not cross the divided carriageway to turn around on the median.
 if(highway&&wide>11&&Math.sign(a.d)===forward&&dir!==forward&&!direct)dir=forward;
 let lane=dir*(highway?Math.min(wide-2,3+3.6*(u.id%3)):Math.min(wide-1.6,1.7));
 // A low-tier tail yields to a faster car coming from behind.
 const tail=level===1||level===2&&!u.pass;
 const ahead=tail&&a.r===player.near.r&&((u.x-player.x)*Math.sin(player.yaw)-(u.z-player.z)*Math.cos(player.yaw)>0);
 if(hot&&!ahead&&a.r===player.near.r&&Math.sign(player.near.d)===dir)lane=clamp(player.near.d,-wide+1.6,wide-1.6);
 if(ahead)lane=a.r.loop?targetDir*(Math.abs(player.near.d)<wide/2?wide-1.65:1.9):player.near.d>0?-wide+1.65:wide-1.65;
 const look=Math.max(6,v*.58);
 let aim=pose(a.r,a.s+dir*look,lane);
 let limit=hot?(highway?spec.kmh/3.6:wide<=4.6?32:30):highway?27:13;
 // Preview curvature and the angle of the next turn before the intersection.
 for(let j=0;j<Math.max(35,v*2.9);j+=10){
  const h=pose(a.r,a.s+dir*j),b=pose(a.r,a.s+dir*(j+12));
  const bend=Math.abs(angle(b.heading-h.heading))/12;
  limit=Math.min(limit,Math.sqrt((hot?spec.bend:6)/Math.max(.00001,bend)+Math.max(0,j-8)*14));
 }
 if(exit&&exit.r!==a.r){
  const bend=Math.abs(angle(turn(dir,a)-turn(exit.dir,pose(exit.r,exit.s))));
  if(bend>.3)limit=Math.min(limit,Math.sqrt(64+Math.max(0,remaining-9)*15));
  if(remaining<look+3){
   const side=exit.dir*Math.min(2,exit.r.width*.2);
   aim=pose(exit.r,exit.s+exit.dir*Math.max(5,look+3-remaining),side);
  }
 }
 if(ahead)limit=Math.min(limit,Math.max(7,player.speed*.56));
 if(direct&&!ahead){
  const role=u.pass?3:level<3?4:u.id%5,t=.1+.6*clamp(d/55),velocity=player.body.linvel();
  const x=Math.sin(player.yaw),z=-Math.cos(player.yaw);
  const along=(u.x-player.x)*x+(u.z-player.z)*z;
  let advance=[0,1,1,14,-13][role],side=[0,2.25,-2.25,0,0][role];
  if(role===3&&along<7)side=player.near.d*targetDir>wide*.5?-3.35:3.35;
  if(role===3&&along>9)limit=Math.min(limit,Math.max(3,player.speed-6));
  if(role===4){
   const cruise=Math.max(0,player.speed),gap=level===1?7+cruise*.48:level===2?12+u.id*11+cruise*.5:10+cruise*.24;
   // A following car leaves a braking margin even if the player stops.
   advance=-gap;
   if(along<=0){
    limit=Math.min(limit,Math.sqrt(Math.max(0,cruise*cruise+14*(-along-gap))));
    if(-along<gap+look)advance=along+look;
   }
  }
  if(role===1||role===2){
   if(along>-2.5&&along<3)side*=.58;
  }
  const goal={x:player.x+velocity.x*t+x*advance-z*side,z:player.z+velocity.z*t+z*advance+x*side};
  const p=project(a.r,goal.x,goal.z),edge=half(p.r,p.s)-1.25;
  aim=Math.abs(p.d)>edge?pose(p.r,p.s,clamp(p.d,-edge,edge)):goal;
  if(along>2&&role!==3&&player.speed>6){
   aim=pose(a.r,a.s+dir*look,lane);limit=Math.min(limit,player.speed*.7);
  }
  if(Math.abs(player.speed)<3)limit=Math.min(limit,Math.sqrt(13*Math.max(0,d-6)));
 }
 if(u.block){limit=0;aim=pose(a.r,a.s+forward*8,a.d)}
 for(const other of team){
  if(other===u)continue;
  const x=other.x-u.x,z=other.z-u.z,along=x*Math.sin(u.yaw)-z*Math.cos(u.yaw);
  if(along>0&&along<7+v*.55&&Math.abs(x*Math.cos(u.yaw)+z*Math.sin(u.yaw))<2.2)
   limit=Math.min(limit,Math.sqrt(Math.max(0,other.speed)**2+Math.max(0,along-6)*12));
 }
 const err=angle(Math.atan2(aim.x-u.x,u.z-aim.z)-u.course)-.16*u.turn-.28*u.slip;
 if(Math.abs(err)>.56)limit=Math.min(limit,8);
 if(!u.block&&v<1.1&&limit>2&&u.reverse<=0)u.stuck++;else u.stuck=0;
 if(u.stuck>=12){u.reverse=15;u.stuck=0}
 if(u.reverse>0){
  u.reverse--;
  return {down:true,up:false,left:err>0,right:err<=0,hand:false};
 }
 return {up:!u.block&&u.speed<limit,down:u.speed>limit+1.1,
  left:!u.block&&err<-.014,right:!u.block&&err>.014,hand:false};
}
