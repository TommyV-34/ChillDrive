import {classic,startPose,roads,pose,half} from './maps/routes.mjs?v=2386f2d4c934';

function course(name,length,interval,at){
 const gates=[],count=Math.ceil(length/interval);
 for(let i=0;i<=count;i++){
  const metres=length*i/count,p=at(metres);
  gates.push({...p,metres,width:half(p.r,p.s)});
 }
 return {name,length,at,gates};
}
const ring=(s,d)=>pose(roads.halka,((classic?1240:startPose.s)+s)%roads.halka.length,d);
const trail=(s,d)=>!classic?pose(roads.gecit,s+25,d):s<1600?pose(roads.orman,roads.orman.length-1600+s,d):pose(roads.dag,s-1600,d);
export const courses=[
 course('Kısa',1500,125,classic?ring:(s,d)=>pose(roads.halka,5320+s,d)),course('Virajlı',classic?3200:roads.gecit.length-50,55,trail),
 course('Uzun',roads.halka.length,110,ring)
];
export function grid(route,slot){
 return route.at(-6.5*Math.floor(slot/2),(route.at(0).r.loop?4:0)+(slot%2?1:-1)*1.55);
}
const dot=(a,p)=>(p.x-a.x)*a.dx+(p.z-a.z)*a.dz;
export function run(route,slot,start){
 let last=grid(route,slot),resetId;
 const state={route,start,next:1,metres:0,time:0,spawn:last,
  step(c,now){
   if(state.time||now<start)return;
   const g=route.gates[state.next],prev=route.gates[state.next-1];
   const before=dot(g,last),after=dot(g,c);
   // Only an uninterrupted forward crossing counts, even after a reset.
   if(before<0&&after>=0&&resetId===c.resetId&&Math.hypot(last.x-c.x,last.z-c.z)<3){
    const t=-before/(after-before);
    const x=last.x+(c.x-last.x)*t-g.x,z=last.z+(c.z-last.z)*t-g.z;
    if(Math.abs(z*g.dx-x*g.dz)<=g.width&&Math.abs(last.y+(c.y-last.y)*t-g.y)<3.5){
     state.spawn=route.at(g.metres,g.r.loop?4:0);
     if(++state.next===route.gates.length){
      state.time=Math.max(1,Math.round(now-start));state.metres=route.length;
     }
    }
   }
   if(!state.time){
    const d=Math.hypot(g.x-c.x,g.z-c.z),a=Math.hypot(prev.x-c.x,prev.z-c.z);
    state.metres=prev.metres+(g.metres-prev.metres)*Math.min(.999,a/(d+a));
   }
   last={x:c.x,y:c.y,z:c.z};resetId=c.resetId;
  }
 };
 return state;
}
export function ranking(rows){
 return [...rows].sort((a,b)=>Number(a.out)-Number(b.out)||(a.time||Infinity)-(b.time||Infinity)||b.next-a.next||b.metres-a.metres);
}
