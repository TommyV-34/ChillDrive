import {fullscreen,roomLink} from './screen.mjs?v=7b3f56962545';
import {dial,newCode,normalize,invalid,version,worldOf} from './room.mjs?v=7b3f56962545';
import {passChoices} from './pass-menu.mjs?v=7b3f56962545';
import {choices} from './slide-menu.mjs?v=7b3f56962545';
import {vehicles,vehicleIndex,loadRecordings} from './engines.mjs?v=7b3f56962545';
import {studio} from './workshop.mjs?v=7b3f56962545';
import {shop} from './style-shop.mjs?v=7b3f56962545';

const $=id=>document.getElementById(id);
export const validColor=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
export const cleanName=x=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,16):'';
export function read(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
export function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
export const listen=(name,fn)=>document.addEventListener('chill:'+name,e=>fn(e.detail));
export function reload(request){
 if(request)sessionStorage.setItem('chill.restart',JSON.stringify(request));
 ui.ac('yukle');ui.yukleme(0,'Hazırlanıyor');
 $('yukleAd').textContent=request?'Sürüş':'Garaj';
 roomLink(request?.code);
 requestAnimationFrame(()=>requestAnimationFrame(()=>location.reload()));
}
export function garage(renderer,models,audio,ensure,initial){
 let vehicle=initial,selected=initial,busy=false,active,controller;
 const editorPane=document.createElement('div');
 editorPane.id='editor';
 editorPane.innerHTML='<div id="parts"></div><div id="tones"><label>Gövde<input id="bodyTone" type="color"></label></div><div class="editRow"><input id="plate" maxlength="16" placeholder="Plaka" aria-label="Plaka"><button id="randomParts">Rastgele</button><button id="factory">Sıfırla</button><button id="listen">Dinle</button></div>';
 $('parca').hidden=true;$('parca').after(editorPane);
 const color=value=>{
  $('bodyTone').value=value;
  write('chill.ui.renk',value);
  const probe=document.createElement('span');probe.style.background=value;
  for(const b of $('renk').children)b.setAttribute('aria-pressed',b.style.background===probe.style.background);
 };
 const editor=shop(models,()=>vehicle,color,read('chill.ui.renk','#ff6539'));
 $('bodyTone').oninput=()=>editor.paint($('bodyTone').value);
 $('listen').onclick=()=>audio.preview(vehicle);

 studio(renderer,models,()=>models[vehicle]);
 let loading=Promise.resolve();
 listen('araba',({id,renk})=>{
  const changed=selected!==id;selected=vehicleIndex(id);
  loading=ensure(selected).then(()=>{
   if(selected!==id)return;
   vehicle=id;
   if(changed)editor.sync();else if(validColor(renk))editor.paint(renk);
   loadRecordings(vehicle).catch(()=>{});
  });
 });
 loadRecordings(vehicle).catch(()=>{});
 const me=read('kiyi.profile',{});
 if(!$('ad').value)$('ad').value=cleanName(me.name);
 const gameCode=normalize(location.hash.slice(1));
 const saved=read('chill.lastRoom',null);
 const back=document.createElement('button');
 back.id='backUI';back.textContent='← Geri';back.onclick=()=>ui.geri();$('ui').append(back);
 const pause=document.createElement('button');
 pause.id='pauseUI';pause.textContent='Ⅱ';pause.ariaLabel='Menü';pause.onclick=()=>ui.ac('esc');$('hud').append(pause);
 fullscreen();
 const tag=document.createElement('small');tag.id='version';tag.textContent='v'+version;$('ana').append(tag);
 const race=choices($('yerYazi').parentElement,'005',false);
 for(const select of race.el.querySelectorAll('select'))select.id='menu-'+select.id;
 $('yerYazi').after(race.el);
 const downhill=passChoices(race.el);
 const syncMap=()=>{
  race.el.hidden=!document.querySelector('[data-harita="slides"][aria-current="true"]');
  downhill.sync();
 };
 new MutationObserver(syncMap).observe($('haritalar'),{subtree:true,attributes:true,attributeFilter:['aria-current']});syncMap();
 const remembered=worldOf(saved)&&normalize(saved?.code);
 $('ayniOda').hidden=!remembered;
 if(remembered)$('ayniOda').textContent='Aynı odayı aç · '+remembered;
 function wait(text){
  $('yukleAd').textContent=text;ui.ac('yukle');ui.yukleme(0,'Hazırlanıyor');
 }
 function settings(){
  return {vehicle,name:cleanName($('ad').value)||'Sürücü',color:$('bodyTone').value,mods:editor.parts()};
 }
 let next,again;
 try{
  next=JSON.parse(sessionStorage.getItem('chill.next'));
  again=JSON.parse(sessionStorage.getItem('chill.restart'));
  sessionStorage.removeItem('chill.next');sessionStorage.removeItem('chill.restart');
 }catch{}
 $('loading').remove();
 $('sahne').classList.add('live');
 ui.ac('ana');window.watch?.();
 return new Promise(resolve=>{
  async function start(action,world,code,region){
   if(busy&&!active)return;
   if(action!=='solo'&&!code){ui.hata(invalid);return}
   if(!again&&!next&&read('chill.ui.ayar',{}).tam!=='Kapalı')parent.fullDrive?.();
   if(active){
    if(active.map==='open'&&world?.map==='open'&&action==='solo'&&active.action==='solo'&&world.rain===active.rain){
     document.dispatchEvent(new CustomEvent('chill:isinlan',{detail:{bolge:region}}));ui.ac('oyun');return;
    }
    if(active.map==='slides'&&world?.map==='open')return active.returnOpen();
    if(world?.map==='slides')active.remember?.();
    return reload({action,world,code,region});
   }
   window.retryDrive={action:action==='host'?'reopen':action,world,code,region,spot:again?.spot};
   busy=true;controller=new AbortController();
   audio.start();
   try{
    await loading;
    const player=settings();
    write('kiyi.profile',{vehicle,name:player.name,color:player.color});
    if(!await audio.select(vehicle))throw Error('Motor hazırlanamadı.');
    if(action!=='join')wait(action==='reopen'?'Oda aranıyor':'Sürüş');
    const link=action==='solo'?{action,...world}:await dial(code,action,world,controller.signal,next?.config);
    if(link.action!=='solo'){
     roomLink(code);
     if(link.action==='host'){
      write('chill.lastRoom',{code,...worldOf(link)});write('chill.ui.kod',code);
     }
     ui.oda({kod:code,kisiler:[{ad:player.name,renk:player.color}]});
    }else ui.oda(null);
    write('chill.ui.harita',link.map);
    wait(({open:'Açık Dünya',stunt:'Stunt Alanı',motorway:'Otoyol',mountain:'Dağ İnişi',touge:'Dağdan Denize',slides:'Drift Yarışı'})[link.map]);
    active={...player,...link,region:link.action==='join'?null:region,spot:again?.spot,garage:again?.garage,current:settings,ready:async()=>{await loading;return settings()}};
    resolve(active);
   }catch(e){
    busy=false;
    if(!controller.signal.aborted){ui.ac('arkadas');ui.hata(e.message||'Bağlantı kurulamadı.')}
   }
  }
  $('ayniOda').onclick=()=>start('reopen',worldOf(saved),remembered);
  listen('basla',d=>{
   const code=d.oda?normalize(d.kod)||newCode():null;
   start(d.oda?'host':'solo',{map:d.harita,rain:d.hava==='yagmur',config:d.harita==='touge'?downhill.value():race.value()},code,d.bolge);
  });
  listen('katil',d=>start('join',null,normalize(d.kod)));
  listen('cik',()=>reload());
  listen('ad',({ad})=>write('chill.ui.ad',cleanName(ad)));
  new MutationObserver(()=>{
   if(!active&&busy&&ui.durum()==='ana')controller?.abort();
  }).observe($('ana'),{attributes:true,attributeFilter:['hidden']});
  if(!again&&!next)sessionStorage.removeItem('chill.driftReturn');
  if(again)start(again.action,again.world,again.code,again.region);
  else if(next&&/^[0-3][01][0-7]$/.test(next.config))start(next.action,{map:'slides',rain:false,config:next.config},next.code);
  else if(location.hash){
   ui.ac('arkadas');
   if(gameCode)[...$('kodGir').children].forEach((n,i)=>n.value=gameCode[i]);
   else ui.hata(invalid);
  }
 });
}
