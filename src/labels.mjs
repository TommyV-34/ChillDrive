import {Vector3} from 'three';
import {read,listen} from './garage.mjs?v=8ea934e8b0e3';
let mode=read('chill.ui.ayar',{}).isim??'Yalnız arkadaşlar';
listen('ayar',({ad,deger})=>{if(ad==='isim')mode=deger});
export const allowed=friend=>mode==='Açık'||friend&&mode==='Yalnız arkadaşlar';
const point=new Vector3();
export function label(){
 const el=document.createElement('div');
 el.className='carLabel';el.hidden=true;document.body.append(el);
 return el;
}
export function place(el,p,cam,d,name,color,opacity=1){
 el.hidden=d>=180||opacity<=.01;
 if(el.hidden)return;
 point.set(p.x,p.y+2.02,p.z).project(cam);
 el.hidden=point.z>1||point.z<0||Math.abs(point.x)>1||Math.abs(point.y)>1;
 if(el.hidden)return;
 const text=Array.from(name||'Sürücü').slice(0,16).join('');
 if(el.firstChild?.nodeValue!==text){
  if(el.firstChild?.nodeType===3)el.firstChild.nodeValue=text;
  else el.prepend(document.createTextNode(text));
 }
 el.style.color=color;el.style.opacity=opacity*Math.min(1,(180-d)/30);
 el.style.transform='translate('+((1+point.x)*innerWidth*.5)+'px,'+((1-point.y)*innerHeight*.5)+'px) translate(-50%,-100%)';
}
export function badges(c,profile,cam,contest){
 const own=label(),pool=[];
 return ()=>{
  cam.updateMatrixWorld();
  if(allowed(false))place(own,c,cam,0,profile.name,profile.color);
  else own.hidden=true;
  let count=0;
  if(allowed(false))for(const r of contest?.bots||c.rivals||c.descentBots||[]){
   if(r.model&&!r.model.root.visible)continue;
   const p=r.badgePose||r;
   if(!Number.isFinite(p.x))continue;
   place(pool[count]??=label(),p,cam,point.copy(p).distanceTo(c),r.name,r.color,p.opacity);
   count++;
  }
  for(;count<pool.length;count++)pool[count].hidden=true;
 };
}
