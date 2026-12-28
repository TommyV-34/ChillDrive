import {listen,read} from './garage.mjs?v=8ea934e8b0e3';
import {regions,zone,neighbourhood} from './maps/regions.mjs?v=8ea934e8b0e3';
import {pose,roads} from './maps/routes.mjs?v=8ea934e8b0e3';
import {reset} from './drive.mjs?v=8ea934e8b0e3';

const $=id=>document.getElementById(id);
const quality={'Otomatik':'auto','Düşük':'low','Orta':'medium','Yüksek':'high'};
const police={'Kapalı':'off','Az':'few','Normal':'normal'};
export function destination(region){
 const [road,s,d]=({kizilkent:['bulvar',430,4],bogaz:['avrupa',420,2],hoshiyama:['gecit',290,1.6],mavikiyi:['kiyi',60,1.6]})[region]||['bulvar',430,4];
 if(roads[road])return pose(roads[road],s,d);
}
export function controls(settings,audio){
 const values=read('chill.ui.ayar',{});
 let active=false,frame=0,testing=false,lastSample=0;
 const keys={motor:'engine',cevre:'environment',turbo:'turbo',pop:'pop',slip:'slip',road:'road',rain:'rain',siren:'siren'};
 const panel=() => ui.durum()==='ayar'&&$('ayarIc').classList.contains('mixer');
 async function monitor(){
  if(testing===panel())return;
  testing=panel();
  if(!testing){cancelAnimationFrame(frame);audio.quiet();return}
  if(!await audio.select(read('chill.ui.araba',1))||!testing)return;
  function loop(){
   if(!testing)return;
   const load=(1-Math.cos(performance.now()*.0019))*.5;
   audio.play({rpm:910+load*2740,gear:1,world:0,speed:0,throttle:load*.47,skid:0},document.hidden);
   frame=requestAnimationFrame(loop);
  }
  loop();
 }
 for(const id of ['ayar','ayarIc'])new MutationObserver(monitor).observe($(id),{attributes:true});
 function update(ad,deger){
  values[ad]=deger;
  if(ad==='motorTip')audio.character(deger);
  if(ad==='kalite'||ad==='polis'){
   const select=$(ad==='kalite'?'quality':'police');
   const v=ad==='kalite'?quality[deger]:police[deger];
   if(v){
    select.value=v;select.onchange?.();
    try{localStorage.setItem(ad==='kalite'?'chill.quality':'chill.patrol',v)}catch{}
   }
  }
  if(ad==='fps')$('quality').dataset.fps=deger==='Açık'?'on':'off';
  if(ad==='gosterge')$('ui').dataset.mode=deger;
  if(Object.hasOwn(settings.profile(active),ad)&&Number.isFinite(deger)){
   const modes=ad==='blur'||ad==='camera'?[false,true]:[active];
   for(const d of modes){settings.profile(d)[ad]=deger;try{settings.save(d)}catch{}}
  }
  const master=(values.ana??80)*.01;
  for(const [id,bus] of Object.entries(keys))audio.volume(bus,master*(values[id]??(id==='siren'?60:['motor','turbo','pop'].includes(id)?80:70)));
  if(testing&&keys[ad]&&performance.now()-lastSample>140){audio.audition(keys[ad]);lastSample=performance.now()}
 }
 for(const key of ['ana','kalite','polis','gosterge','motorTip','fps'])update(key,values[key]);
 listen('ayar',({ad,deger})=>update(ad,deger));
 const content=$('ayarIc');
 function sync(){
  for(const input of content.querySelectorAll('input[type=range]')){
   const key=({'Direksiyon':'steering','Direksiyon yumuşatma':'smooth','Tutuş':'grip','Drift eğilimi':'drift','Otomatik kontra':'counter','Hız bulanıklığı':'blur','Kamera uzaklığı':'camera'})[input.ariaLabel];
   if(!key)continue;
   input.value=settings.profile(active)[key];
   input.nextElementSibling.textContent='%'+input.value;
  }
  const pick=Object.keys(quality).find(k=>quality[k]===$('quality').value);
  if(pick)for(const b of content.querySelectorAll('button'))if(quality[b.textContent])b.setAttribute('aria-pressed',b.textContent===pick);
 }
 new MutationObserver(sync).observe(content,{childList:true});
 new MutationObserver(sync).observe($('ayar'),{attributes:true,attributeFilter:['hidden']});
 return d=>{active=d;sync()};
}
export function bindGame(c,profile,swap,party,held,resetCamera,race){
 let prev='',entry=0,road,lastPlayers='',next=0;
 $('mini').hidden=!c.open&&!c.slides;
 if(c.slides){
  const layer=$('mini').querySelector('g'),road=layer.querySelector('path').cloneNode(false);
  const line=[];
  for(let s=0;s<race.path.L;s+=4){
   const p=race.path.at(s);line.push(p.x+','+p.z);
  }
  road.setAttribute('d','M'+line.join(' L')+' Z');
  road.setAttribute('stroke','#fff0bb');
  layer.replaceChildren(road,layer.lastElementChild);
 }
 document.querySelector('[data-is=harita]').hidden=!c.open;
 document.querySelector('[data-is=yaris]').hidden=!race;
 listen('isinlan',({bolge})=>{
  if(!c.open||c.race)return;
  c.destination=destination(bolge);reset(c);resetCamera();
 });
 listen('yaris',()=>race?.toggle());
 addEventListener('keydown',e=>{
  if(ui.geriTusu(e)&&ui.durum()==='oyun'&&$('entry')&&!$('entry').hidden){
   e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)race.toggle();
  }
 },true);
 const garage=document.querySelector('#esc [data-git=garaj]');
 let visited=false;
 new MutationObserver(()=>{
  if(!garage.closest('#esc').hidden){
   garage.disabled=!!c.race&&!race?.canSwap?.();
   garage.querySelector('b').textContent=garage.disabled?'Arabayı değiştir · Yarış sürüyor':'Arabayı değiştir';
  }
 }).observe($('esc'),{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(()=>{if(!$('garaj').hidden)visited=true}).observe($('garaj'),{attributes:true});
 new MutationObserver(async()=>{
  held.clear();
  const paused=ui.durum()!=='oyun';document.body.classList.toggle('paused',paused);
  if(paused||!visited||c.changing)return;
  visited=false;c.changing=true;
  try{await swap(await profile.ready());resetCamera()}catch(error){window.loadFailure(error)}
  finally{c.changing=false}
 }).observe($('hud'),{attributes:true,attributeFilter:['hidden']});
 let displayAt=0,radarAt=0;
 return (time,chain)=>{
  if(c.open){
   const {r,s}=c.near;
   if(road!==r){road=r;entry=s}
   const name=regions[zone(c)].name,sub=Math.abs(s-entry)>=60?neighbourhood[r.name]||'':'';
   if(name+sub!==prev){ui.bolge(name,sub);prev=name+sub}
  }
  if(party&&time>next){
   const kisiler=[profile,...party.positions()].map(p=>({ad:p.name,renk:p.color}));
   const key=JSON.stringify(kisiler);
   if(lastPlayers!==key)ui.oda({kod:profile.code,kisiler});
   lastPlayers=key;next=time+350;
  }
  if(time<displayAt)return;
  displayAt=time+1000/50;
  const radar=time>=radarAt;
  if(radar)radarAt=time+1000/25;
  ui.gosterge({kmh:c.speed*3.6,devir:c.rpm/8000,kirmizi:c.spec.limit/8000*.95,
   vites:c.speed<-.1?-1:c.gear,drift:c.drift,puan:chain?.points,carpan:chain?.combo,
   dots:radar?[...(c.law?.units||[]).map(u=>({x:u.x,z:u.z,color:'#368eff',police:true})),...(c.law?.remote||[]).map(u=>({x:u.x,z:u.z,color:'#368eff',police:true})),...(c.slides?race.bots.map(r=>r.sample?r.display:r.c):c.rivals||[]),...(party?.positions()||[])]:null,polis:c.law?.level,polisYazi:$('dispatchTitle')?.textContent,x:radar?c.x:undefined,z:c.z,yon:c.yaw});
 };
}
