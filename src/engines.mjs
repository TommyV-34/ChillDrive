import {profiles} from './profiles.mjs?v=2386f2d4c934';
import {clips} from './recordings.mjs?v=2386f2d4c934';

export const vehicles=[
 {name:'KIYI',label:'Atmosferik V6',url:'./assets/kiyi.glb'},
 {name:'POYRAZ',label:'Çift turbo • Sıralı 6',url:'./assets/poyraz.glb',turbo:2},
 {name:'KIVILCIM',label:'Turbo • Sıralı 4',url:'./assets/kivilcim.glb',turbo:1},
 {name:'BORAN',label:'Çapraz krank V8',url:'./assets/boran.glb'}
];
export const vehicleIndex=id=>Number.isInteger(id)&&vehicles[id]?id:0;
const bound=(x,a,b)=>Math.min(b,Math.max(a,x));
const requests=[],banks=[];
export function loadRecordings(id=0){
 return requests[id]??=fetch('./assets/sounds/'+vehicles[id].name.toLowerCase()+'.wav').then(async r=>{
  if(!r.ok)throw Error('Motor kaydı yüklenemedi');
  return new Int16Array(await r.arrayBuffer(),44);
 }).catch(err=>{requests[id]=null;throw err});
}
export function recordings(ctx,pcm,id){
 const bank={};
 for(const [key,[offset,length]] of Object.entries(clips[id])){
  if(offset+length>pcm.length)throw Error('Eksik motor kaydı');
  const buffer=ctx.createBuffer(1,length,24000),x=buffer.getChannelData(0);
  for(let j=0;j<length;j++)x[j]=pcm[offset+j]/32768;
  bank[key]=buffer;
 }
 return bank;
}
export function prepare(ctx,id){
 if(!banks[id])banks[id]=loadRecordings(id).then(pcm=>recordings(ctx,pcm,id)).catch(e=>{banks[id]=null;throw e});
 return banks[id];
}
const grid=clips.map((bank,i)=>[profiles[i].idle,...Object.keys(bank).filter(k=>k.startsWith('onload')).map(k=>parseInt(k.slice(7),10)).sort((a,b)=>a-b)]);
export function blend(id,rpm,load,pitch=1){
 const points=grid[id],r=bound(rpm,points[0],points.at(-1));
 let hi=1;
 while(points[hi]<r)hi++;
 const t=(r-points[hi-1])/(points[hi]-points[hi-1]),out=[];
 function add(index,weight){
  const n=points[index],rate=bound(rpm*pitch/n,.92,1.08);
  if(!index){out.push(['idle',Math.sqrt(weight),rate]);return}
  const key='_'+String(n).padStart(5,'0')+'rpm';
  out.push(['onload'+key,Math.sqrt(weight*load),rate],['offload'+key,Math.sqrt(weight*(1-load)),rate]);
 }
 add(hi-1,1-t);add(hi,t);return out;
}
export function voice(ctx,bank,id,bus){
 const active=new Map(),volume=ctx.createGain();volume.connect(bus);
 let last=-1,fuel=0;
 function fade(a,t){
  a.node.gain.setTargetAtTime(0,t,.014);a.src.stop(t+.098);
 }
 return {
  stop(){for(const a of active.values())fade(a,ctx.currentTime);active.clear()},
  play(rpm,load,level,pitch){
   const t=ctx.currentTime,dt=last<0?.15:Math.max(0,t-last);last=t;
   fuel+=(bound(load,0,1)-fuel)*(1-Math.exp(-dt*27));
   volume.gain.setTargetAtTime(level,t,.018);
   const flutter=.0017*Math.sin(24.9*t+Math.sin(t*8.7))+.0011*Math.sin(t*41.3+id);
   const layers=blend(id,rpm,fuel,pitch*(1+flutter));
   for(const [key,gain,rate] of layers){
    if(gain<.008)continue;
    let a=active.get(key);
    if(!a){
     const src=ctx.createBufferSource(),node=ctx.createGain();
     src.buffer=bank[key];src.loop=true;node.gain.value=0;
     src.connect(node);node.connect(volume);src.playbackRate.value=rate;src.start(t,t%src.buffer.duration);
     a={src,node};active.set(key,a);
    }
    a.src.playbackRate.setTargetAtTime(rate,t,.014);
    a.node.gain.setTargetAtTime(gain,t,.014);
   }
   for(const [key,a] of active)if(!layers.some(([k,g])=>k===key&&g>=.008)){fade(a,t);active.delete(key)}
  }
 };
}
