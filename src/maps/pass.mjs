import {touge} from './touge.mjs?v=8ea934e8b0e3';
import {maps} from '../track.mjs?v=8ea934e8b0e3';
export let route;
export async function preparePass(json,bin){
 if(!json){
  [json,bin]=await Promise.all([fetch('./assets/touge.json').then(r=>r.json()),fetch('./assets/touge.bin').then(r=>r.arrayBuffer())]);
 }
 const path=route=touge(json,bin);
 const track=json.x.map((x,i)=>{
  const s=i*json.adim,p=path.pose(s),a=path.pose(s-4),b=path.pose(s+4);
  const k=Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading))/8;
  const cliff=path.heightAt(x-12*p.dz,p.z+12*p.dx)<path.heightAt(x+12*p.dz,p.z-12*p.dx)?1:-1;
  return {...p,x,y:json.y[i],z:json.z[i],width:json.w[i]/2,grade:-p.slope,cliff,k,guard:true,
   tunnel:s>=path.tunel[0]&&s<=path.tunel[1],safe:Math.abs(k)<.034,leg:p.section};
 });
 maps.touge={name:'Dağdan Denize',count:track.length,start:0,grade:0,portal:{x:0,y:0,z:0},track};
 return path;
}
export function passKeys(c,speed=26,slide=true,lane=0){
 const a=route.project(c.x,c.z,c.index*2),v=Math.max(0,c.speed);
 const look=Math.max(6.5,v*.5),p=route.pose(a.s+look,lane);
 const diff=x=>Math.atan2(Math.sin(x),Math.cos(x));
 let cap=speed;
 for(let j=0;j<Math.max(65,v*3);j+=6){
  const bend=Math.abs(diff(route.pose(a.s+j+9).heading-route.pose(a.s+j).heading))/9;
  cap=Math.min(cap,Math.sqrt(7.6/Math.max(.0001,bend)+Math.max(0,j-7)*12));
 }
 const bend=diff(route.pose(a.s+16).heading-a.heading);
 const aim=slide?Math.max(-.42,Math.min(.42,bend*.96)):0;
 if(slide){
  const swing=Math.sign(bend);
  if(Math.abs(bend)>.22&&v>12&&v<25&&Math.abs(c.slip)<.1&&!(c.passDelay>0)){
   c.passTap=4;c.passDelay=59;
  }
  c.passDelay=Math.max(0,(c.passDelay||0)-1);
  if(c.passTap>0){c.passTap--;return {up:true,down:false,hand:true,left:swing<0,right:swing>0}}
 }
 const error=diff(Math.atan2(p.x-c.x,c.z-p.z)-c.course)-.16*c.turn-.53*c.slip+.59*aim;
 return {up:v<cap,down:v>cap+1.3,right:error>.024,left:error<-.024,hand:false};
}
