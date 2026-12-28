import {vehicles} from './engines.mjs?v=8ea934e8b0e3';
const name=id=>vehicles[id]?.name||'—';
export function results(list,mine,key,points,format){
 const value=p=>points?points(p):p.time,finished=p=>points?p.done:p.time;
 let best=0;
 try{best=Number(localStorage.getItem(key))||0}catch{}
 const record=!best||(points?value(mine)>best:value(mine)<best);
 if(record){
  best=value(mine);
  try{localStorage.setItem(key,String(best))}catch{}
 }
 const view=document.createDocumentFragment();
 for(const [i,p] of list.entries()){
  const line=document.createElement('div'),time=document.createElement('b');
  line.textContent=(i+1)+'. '+p.name+' · '+name(p.c?.vehicle??p.vehicle);
  const delta=Math.abs(value(p)-value(list[0]));
  time.textContent=p.out?'Ayrıldı':(finished(p)?format(value(p)):('Yarışıyor'+(points?' · '+format(value(p)):'')))+
   (i&&finished(p)?(points?'  −':'  +')+format(delta):'');
  line.append(time);if(p===mine)line.className='mine';view.append(line);
 }
 return {view,best:'En iyi '+format(best),record};
}
export function cruise(c,target,speed=25){
 const error=Math.atan2(target.x-c.x,c.z-target.z)-c.course;
 const angle=Math.atan2(Math.sin(error),Math.cos(error))-.16*c.turn-.26*c.slip;
 return {up:c.speed<speed-.45,down:c.speed>speed+1.6,left:angle<-.012,right:angle>.012,hand:false};
}
export function resultKeys(panel,again){
 addEventListener('keydown',e=>{
  if(panel.hidden||ui.durum()!=='oyun'||e.repeat||e.key!=='Enter'||e.target.closest('button,select,input'))return;
  e.preventDefault();if(!again.hidden&&!again.disabled)again.click();
 });
}
