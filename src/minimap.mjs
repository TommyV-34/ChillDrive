import {announcement,regions,zone} from './maps/regions.mjs?v=2386f2d4c934';
import {classic,list,district} from './maps/routes.mjs?v=2386f2d4c934';
export function mapHUD(){
 const radar=document.createElement('canvas'),name=document.createElement('div');
 radar.width=radar.height=360;radar.id='radar';name.id='district';
 document.getElementById('hud').append(radar,name);
 const ctx=radar.getContext('2d');
 const paths=[],announce=announcement(name);
 for(const r of list){
  let prev,z=-1;
  for(let i=0;i<=r.n;i+=1){
   const a=r.pts[i],id=classic?0:zone(a);
   if(z!==id){
    const path=new Path2D();if(prev)path.moveTo(prev.x,prev.z);
    paths.push({path,r,id});z=id;
   }
   paths.at(-1).path.lineTo(a.x,a.z);prev=a;
  }
 }
 // Rasterize the static double stroke once. Icons, the active route and
 // the search circle still use the current transform every HUD update.
 const map=document.createElement('canvas'),scale=.8;
 map.width=3680;map.height=2360;
 const ink=map.getContext('2d');ink.scale(scale,scale);ink.translate(160,120);
 for(const mode of [0,1])paths.forEach(({path:p,r,id})=>{
  const i=r.id;
  ink.lineWidth=(i===0?19:10)+(mode?0:6);
  ink.strokeStyle=!mode?'#09171e':!classic?regions[id].map:i===0?'#ffae65':i===7?'#b07954':'#c6d3cf';
  ink.stroke(p);
 });
 let last='',until=0,paint=-100;
 return (c,peers,now)=>{
  const area=district(c.near.r,c.near.s);
  if(!classic)until=announce(c,now);
  else if(last!==area){last=area;name.textContent=area;until=now+2000}
  const law=c.law,search=law?.phase==='search',zoom=search?.38:.54;
  name.style.opacity=now<until&&!c.race&&!law?.level?'1':'0';
  if(now-paint<40)return;paint=now;
  ctx.fillStyle='#13212a';ctx.fillRect(0,0,360,360);
  ctx.save();ctx.translate(180,180);ctx.rotate(-c.yaw);ctx.scale(zoom,zoom);ctx.translate(-c.x,-c.z);
  ctx.drawImage(map,-160,-120,map.width/scale,map.height/scale);
  if(c.race&&!c.race.time){
   const {route,next}=c.race;
   if(!route.path){
    route.path=new Path2D();
    for(let i=0;i<route.length;i+=5){
     const a=route.at(i);route.path.lineTo(a.x,a.z);
    }
    const end=route.at(route.length);route.path.lineTo(end.x,end.z);
   }
   ctx.strokeStyle='#00d9ff';ctx.lineWidth=10;ctx.stroke(route.path);
   const g=route.gates[next];ctx.fillStyle='#fff';
   ctx.beginPath();ctx.arc(g.x,g.z,12,0,Math.PI*2);ctx.fill();
  }
  if(search){
   ctx.beginPath();ctx.arc(law.centre.x,law.centre.z,350,0,Math.PI*2);
   ctx.fillStyle='#ffb32c33';ctx.fill();ctx.strokeStyle='#ffd37e';ctx.lineWidth=6;ctx.stroke();
  }
  if(law&&law.mode!=='off')for(const u of [...law.units,...law.remote]){
   ctx.beginPath();ctx.arc(u.x,u.z,8/zoom,0,Math.PI*2);
   ctx.fillStyle=(u.alert??law.level)&&now%540<270?'#ff374f':'#328dff';ctx.fill();
   ctx.strokeStyle='#fff';ctx.lineWidth=2.5/zoom;ctx.stroke();
  }
  ctx.restore();
  for(const p of peers||[]){
   const x=p.x-c.x,z=p.z-c.z,scale=Math.min(zoom,161/Math.max(1,Math.hypot(x,z)));
   ctx.beginPath();ctx.arc(180+(x*Math.cos(c.yaw)+z*Math.sin(c.yaw))*scale,180+(z*Math.cos(c.yaw)-x*Math.sin(c.yaw))*scale,10,0,Math.PI*2);
   ctx.fillStyle=p.color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();
  }
  ctx.fillStyle='#fff';ctx.strokeStyle='#173846';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(180,154);ctx.lineTo(197,200);ctx.lineTo(180,192);ctx.lineTo(163,200);ctx.closePath();ctx.stroke();ctx.fill();
 };
}
