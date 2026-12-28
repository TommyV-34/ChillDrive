import {dial,newCode,normalize,invalid,version,worldOf} from './room.mjs?v=cc18e6ea4e0c';
import {choices} from './slide-menu.mjs?v=cc18e6ea4e0c';
import {profiles} from './profiles.mjs?v=cc18e6ea4e0c';
import {vehicles,loadRecordings} from './engines.mjs?v=cc18e6ea4e0c';
import {maps} from './track.mjs?v=cc18e6ea4e0c';
import {studio} from './workshop.mjs?v=cc18e6ea4e0c';
import {shop} from './style-shop.mjs?v=cc18e6ea4e0c';
const colors=['#ff6539','#e9244b','#ffc735','#53dc9b','#11c6db','#377aff','#a675fa','#f390be','#e7edef','#393949'];
const $=id=>document.getElementById(id);
export const validColor=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
export const cleanName=x=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,16):'';

export function garage(renderer,models,audio,ensure,initial){
 let saved={};
 try{saved=JSON.parse(localStorage.getItem('kiyi.profile'))||{}}catch{}
 let vehicle=initial,busy=false;
 const meters=['Hızlanma','Son hız','Yol tutuşu','Drift','Ağırlık'].map(name=>{
  const item=document.createElement('label'),meter=document.createElement('meter');
  item.textContent=name;item.append(meter);$('stats').append(item);
  return meter;
 });
 let editor;
 async function chooseCar(delta){
  if(busy)return;
  const target=(vehicle+delta+models.length)%models.length;
  if(!models[target]){
   busy=true;
   const buttons=['prevCar','nextCar','solo','room','listen'].map($);
   buttons.forEach(b=>b.disabled=true);
   $('motorType').textContent='Araç indiriliyor…';
   try{await ensure(target)}
   catch{$('motorType').textContent='Araç indirilemedi. Tekrar dene.';return}
   finally{busy=false;buttons.forEach(b=>b.disabled=false)}
  }
  vehicle=target;
  $('carName').textContent=vehicles[vehicle].name;
  $('motorType').textContent=vehicles[vehicle].label;
  const spec=profiles[vehicle];
  const values=[[3.47,4.5,3.5,3.37][vehicle],[307,334,301,302][vehicle],spec.grip,spec.drift,spec.mass];
  const ranges=[[5,3.3],[250,340],[.75,1.12],[.7,1.18],[800,1700]];
  meters.forEach((el,i)=>{
   el.value=(values[i]-ranges[i][0])/(ranges[i][1]-ranges[i][0]);
   el.title=values[i]+[' sn',' km/sa','×','×',' kg'][i];
   el.setAttribute('aria-valuetext',el.title);
  });
  editor?.sync();
  loadRecordings(vehicle).catch(()=>{});
  if(delta)audio.select(vehicle).catch(()=>{});
 }
 chooseCar(0);
 $('prevCar').onclick=()=>chooseCar(-1);
 $('nextCar').onclick=()=>chooseCar(1);
 $('listen').onclick=()=>audio.preview(vehicle);
 const name=$('nick'),paint=$('paint'),buttons=[];
 name.value=cleanName(saved.name);
 const count=()=>$('letters').textContent=name.value.length+' / 16';
 name.oninput=count;count();
 function color(value){
  paint.value=value;
  $('hex').textContent=value.toUpperCase();
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',colors[i]===value));
 }
 colors.forEach((hex,i)=>{
  const b=document.createElement('button');b.type='button';b.style.background=hex;
  b.ariaLabel=['Mandalina','Kırmızı','Sarı','Nane','Turkuaz','Mavi','Mor','Pembe','Buz','Antrasit'][i];
  b.onclick=()=>editor.paint(hex);
  buttons.push(b);$('palette').insertBefore(b,$('custom'));
 });
 editor=shop(models,()=>vehicle,color,validColor(saved.color)?saved.color:colors[0]);
 paint.oninput=()=>editor.paint(paint.value);
 let next;
 try{next=JSON.parse(sessionStorage.getItem('chill.next'));sessionStorage.removeItem('chill.next')}catch{}
 if(!/^[0-3][01][0-7]$/.test(next?.config)||!['solo','join','host'].includes(next?.action))next=null;
 const input=$('shortCode'),notice=$('notice');
 $('release').textContent='v'+version;
 let map='open',rain=false,remembered;
 try{
  const savedRoom=JSON.parse(localStorage.getItem('chill.lastRoom'));
  if(worldOf(savedRoom)&&normalize(savedRoom.code)===savedRoom.code&&savedRoom.code)remembered=savedRoom;
 }catch{}
 const weather=$('weather').querySelectorAll('button');
 function setRain(value){
  rain=value;
  for(const b of weather)b.setAttribute('aria-pressed',(b.value==='rain')===rain);
 }
 for(const b of weather){b.onclick=()=>setRain(b.value==='rain')}
 setRain(rain);
 const routes=$('routes');
 const slideOptions=choices(routes.parentElement,next?.config||'005',false);
 routes.after(slideOptions.el);
 function choose(id){
  map=id;slideOptions.el.hidden=id!=='slides';
  $('kilometres').textContent=id==='slides'?'2 TUR · PUAN':id==='open'?'SERBEST SÜRÜŞ':id==='stunt'?'600 × 400 M':(maps[id].count/500).toFixed(1).replace('.',',')+' KM';
  for(const button of routes.children)button.setAttribute('aria-pressed',button.value===id);
 }
 for(const [id,route] of Object.entries(maps)){
  const button=document.createElement('button');
  button.type='button';button.value=id;button.textContent=route.name;
  button.onclick=()=>choose(id);routes.append(button);
 }
 choose(next?'slides':map);
 const stop=studio(renderer,models,()=>models[vehicle]);
 $('loading').remove();$('garage').hidden=false;
 return new Promise(resolve=>{
  let request;
  function mode(join){
   $('modes').hidden=join;$('joinForm').hidden=!join;$('routeSettings').hidden=join;
   notice.textContent='';
   if(join)input.focus();
  }
  async function enter(action){
   if(busy)return;
   const create=action==='host',solo=action==='solo',reuse=action==='reopen';
   const code=solo?'':reuse?remembered.code:next?.code||(create?newCode():normalize(input.value));
   if(!solo&&!normalize(code)){notice.textContent=invalid;input.focus();return}
   busy=true;
   const controller=request=new AbortController();
   const player={vehicle,name:cleanName(name.value)||'Sürücü',color:paint.value};
   const world=reuse?worldOf(remembered):{map,rain,config:slideOptions.value()};
   notice.textContent=solo?'Hazırlanıyor…':create?'Oda kuruluyor…':'Oda aranıyor…';
   $('modes').inert=$('enterCode').disabled=true;
   $('abortRoom').hidden=!reuse;
   try{localStorage.setItem('kiyi.profile',JSON.stringify(player))}catch{}
   try{
    if(!await audio.select(vehicle))throw Error();
    if(controller.signal.aborted)return;
    const link=solo?{action,...world}:await dial(code,action,world,controller.signal,next?.config);
    if(!solo){
     history.replaceState(null,'','#'+code);
     if(link.action==='host')try{localStorage.setItem('chill.lastRoom',JSON.stringify({code,...worldOf(link)}))}catch{}
    }
    stop();$('garage').remove();resolve({...player,mods:editor.parts(),...link});
   }catch(error){
    if(!controller.signal.aborted)notice.textContent=error.message&&/^(Oda|Bağlantı|Yeni sürüm|Kod )/.test(error.message)?error.message:'Bağlantı kurulamadı. Tekrar dene.';
   }finally{
    busy=false;request=null;
    if($('modes')){
     $('modes').inert=$('enterCode').disabled=false;$('abortRoom').hidden=true;
    }
   }
  }
  if(remembered){
   $('reopen').hidden=false;$('reopen').querySelector('b').textContent=remembered.code;
   $('reopen').onclick=()=>enter('reopen');
  }
  $('abortRoom').onclick=()=>{request?.abort();notice.textContent=''};
  $('join').onclick=()=>mode(true);
  $('cancelJoin').onclick=()=>{
   request?.abort();next=null;
   history.replaceState(null,'',location.pathname+location.search);
   mode(false);
  };
  $('profile').onsubmit=e=>{e.preventDefault();enter($('joinForm').hidden?'solo':'join')};
  $('room').onclick=()=>enter('host');
  input.oninput=()=>notice.textContent='';
  if(next)enter(next.action);
  else if(location.hash.length>1){
   mode(true);
   let raw=location.hash.slice(1);
   try{raw=decodeURIComponent(raw)}catch{}
   input.value=normalize(raw);
   if(!input.value)notice.textContent=invalid;
   else name.focus();
  }
 });
}
