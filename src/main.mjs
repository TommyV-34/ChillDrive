import * as T from 'three';
import {drive,createCar,step,changeWorld,reset,damp} from './drive.mjs?v=2386f2d4c934';
import {createSettings,rows} from './settings.mjs?v=2386f2d4c934';
import {output} from './render.mjs?v=2386f2d4c934';
import {selectMap} from './track.mjs?v=2386f2d4c934';
import {expressway} from './highway.mjs?v=2386f2d4c934';
import {mountain} from './land.mjs?v=2386f2d4c934';
import {atmosphere} from './atmosphere.mjs?v=2386f2d4c934';
import {loadCar} from './model.mjs?v=2386f2d4c934';
import {tyres} from './fx.mjs?v=2386f2d4c934';
import {session} from './session.mjs?v=2386f2d4c934';
import {garage} from './garage.mjs?v=2386f2d4c934';
import {governor,benchmark} from './quality.mjs?v=2386f2d4c934';
import {feedback,courseCamera} from './feel.mjs?v=2386f2d4c934';
import {download} from './transfers.mjs?v=2386f2d4c934';
import {vehicles,vehicleIndex} from './engines.mjs?v=2386f2d4c934';
import {scoreHUD} from './score.mjs?v=2386f2d4c934';
import {sound} from './audio.mjs?v=2386f2d4c934';

const $=id=>document.getElementById(id);
function setupPanel(c,settings,audio,storage){
 let levels={};
 try{levels=JSON.parse(storage?.getItem('chill.audio'))||{}}catch{}
 for(const [id,title] of Object.entries({engine:'Motor',turbo:'Turbo',environment:'Çevre',siren:'Siren'})){
  const key='vol-'+id;
  $('mix').insertAdjacentHTML('beforeend','<label for="'+key+'">'+title+'<output id="'+key+'-value"></output></label><input type="range" id="'+key+'">');
  const input=$(key);
  input.value=Number.isFinite(levels[id])?levels[id]:audio.volumes[id];
  const change=()=>{audio.volume(id,Number(input.value));$(key+'-value').textContent='%'+input.value};
  change();input.oninput=()=>{change();try{storage?.setItem('chill.audio',JSON.stringify(audio.volumes))}catch{}};
 }
 let message;
 function display(){
  const values=settings.profile(c.drift);
  $('settingMode').textContent=c.drift?'Drift modu':'Normal mod';
  $('save').textContent='Kaydet';
  clearTimeout(message);
  for(const [id] of rows){
   $(id).value=values[id];
   $(id+'Value').textContent='%'+values[id];
  }
 }
 for(const [id,title,help,min,max] of rows){
  $('options').insertAdjacentHTML('beforeend','<label for="'+id+'">'+title+'<output id="'+id+'Value"></output></label><small>'+help+'</small><input type="range" id="'+id+'" min="'+min+'" max="'+max+'">');
  $(id).oninput=()=>{settings.profile(c.drift)[id]=Number($(id).value);display()};
 }
 $('close').onclick=toggle;
 $('defaults').onclick=()=>{settings.reset(c.drift);display()};
 $('save').onclick=()=>{
  clearTimeout(message);
  try{settings.save(c.drift);$('save').textContent='Kaydedildi'}
  catch{$('save').textContent='Kayıt engellendi'}
  message=setTimeout(()=>$('save').textContent='Kaydet',1350);
 };
 display();
 return display;
}
const toggle=()=>{$('panel').hidden=!$('panel').hidden;document.activeElement.blur()};

async function start(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.12,2100);
 const draw=output($('game'),scene,cam);
 const models=vehicles.map(()=>null);
 async function ensure(i){return models[i]??=await loadCar(scene,vehicles[i].url)}
 let chosen=0;
 try{chosen=vehicleIndex(JSON.parse(localStorage.getItem('kiyi.profile'))?.vehicle)}catch{}
 await ensure(chosen);
 const fx=tyres(scene),audio=sound();
 const profile=await garage(draw.renderer,models,audio,ensure,chosen);
 const model=models[profile.vehicle];
 selectMap(profile.map);
 const wait=document.createElement('div');wait.id='loading';wait.textContent='Sahne hazırlanıyor…';document.body.append(wait);
 const atlas=profile.map==='open'?await import('./maps/atlas.mjs?v=2386f2d4c934'):null;
 if(atlas){
  wait.textContent='Açık Dünya hazırlanıyor…';
  const path=(await import('./maps/routes.mjs?v=2386f2d4c934')).classic?'./assets/atlas.bin':'./assets/strait.bin';
  const [map]=await download([path],'Harita indiriliyor');
  atlas.loadAtlas(await map.arrayBuffer());
  $('tips').querySelectorAll('div')[2].remove();$('panel').querySelector('p').remove();
 }
 const radar=atlas?(await import('./minimap.mjs?v=2386f2d4c934')).mapHUD():null;
 const slideMap=profile.map==='slides';
 const c=createCar(slideMap,profile.vehicle),classic=c.traffic||atlas?new T.Group():scene;
 c.rain=profile.rain;
 if(slideMap){c.drift=true;c.mode=1}
 const shower=c.rain?(await import('./rain.mjs?v=2386f2d4c934')).rain(scene,cam):null;
 let storage;
 try{storage=window.localStorage}catch{}
 const settings=createSettings(storage),display=setupPanel(c,settings,audio,storage);
 let options=settings.blend(c.mode);
 if(c.traffic){classic.userData.alternateLightRig=true;scene.add(classic)}
 const stadium=c.park&&!c.open?(await import('./stadium.mjs?v=2386f2d4c934')).stadium(scene,c,cam):null;
 const light=c.park||slideMap?null:atmosphere(classic),land=c.park||slideMap?null:c.traffic?expressway(classic,c.rain):mountain(scene,c.rain);
 let gold;
 if(c.traffic||atlas){
  const loading=$('loading')||document.createElement('div');loading.id='loading';loading.textContent='Altın Saat hazırlanıyor…';
  document.body.append(loading);
  const {goldenHour}=await import('./golden.mjs?v=2386f2d4c934');
  gold=await goldenHour(scene,cam,draw.renderer,!!atlas,c.rain);
  c.world=5;
  $('tips').querySelectorAll('kbd').forEach(key=>{if(key.textContent==='1–5')key.textContent='1–6'});
 }
 if(stadium){
  const tips=$('tips').querySelectorAll('div');
  tips[1].innerHTML='<kbd>R</kbd> Son güvenli yer <kbd>P</kbd> Ayarlar <kbd>Q</kbd> Drift modu';
  tips[2].innerHTML='Havada <kbd>W</kbd> Burnu indir <kbd>S</kbd> Kaldır <kbd>A</kbd><kbd>D</kbd> Yatır';
 }
 const quality=governor(q=>{c.detail=q.detail;c.shadowRange=q.shadow;draw.quality(q);gold?.quality(q)});
 let policeView,mirror;
 if(atlas){
  const {patrol}=await import('./police.mjs?v=2386f2d4c934');
  const view=await import('./police-view.mjs?v=2386f2d4c934');
  const setting=$('police');$('policeRow').hidden=false;
  try{setting.value=storage?.getItem('chill.patrol')||'normal'}catch{}
  if(!setting.value)setting.value='normal';
  const law=patrol(c,setting.value);
  mirror=(await import('./mirror.mjs?v=2386f2d4c934')).rearMirror(draw.renderer,scene,c);
  const rear=$('mirror');$('mirrorRow').hidden=false;
  try{rear.checked=storage?.getItem('chill.mirror')!=='off'}catch{}
  rear.onchange=()=>{try{storage?.setItem('chill.mirror',rear.checked?'on':'off')}catch{}};
  policeView=view.policeView(scene,cam,c,audio);
  setting.onchange=()=>{law.configure(setting.value);try{storage?.setItem('chill.patrol',setting.value)}catch{}};
 }
 const select=$('quality');
 let preset;
 try{preset=storage?.getItem('chill.quality')}catch{}
 const firstRun=!['low','medium','high','auto'].includes(preset);
 select.value=quality.select(firstRun?'high':preset);
 select.onchange=()=>{quality.select(select.value);try{storage?.setItem('chill.quality',select.value)}catch{}};
 let entered=performance.now();
 const slow=$('slowMotion');
 try{slow.checked=storage?.getItem('chill.slow')!=='off'}catch{}
 slow.onchange=()=>{try{storage?.setItem('chill.slow',slow.checked?'on':'off')}catch{}};
 const sparks=new T.InstancedMesh(new T.BoxGeometry(.026,.026,.23),new T.MeshBasicMaterial(),60);
 sparks.visible=false;sparks.frustumCulled=false;scene.add(sparks);
 const bits=[],spark=new T.Object3D(),hot=new T.Color(6,2.7,.3),chip=new T.Color(.24,.21,.2);
 function emit(e){
  audio.traffic(e);
  if(e.type==='land')fx.dust(c,e.k);
  if(e.type!=='impact')return;
  bits.length=0;
  for(let i=0,n=Math.round(10+50*e.k);i<n;i++){
   const p=e.at.clone(),v=e.hint.clone().multiplyScalar(1+e.k*5).add(new T.Vector3(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(2+8*e.k));
   bits.push({p,v,t:i%4===0?.33+.25*e.k:.075+Math.random()*.15,chip:i%4===0});
  }
 }
 function effects(dt){
  if(c.events)for(const e of c.events.splice(0))audio.traffic(e);
  sparks.count=0;
  for(const bit of bits)if((bit.t-=dt)>0){
   bit.v.y-=dt*13;spark.position.copy(bit.p.addScaledVector(bit.v,dt));
   spark.lookAt(bit.p.clone().add(bit.v));
   if(bit.chip)spark.scale.set(3,1,.42);
   else{
    const depth=cam.getWorldDirection(new T.Vector3()).dot(bit.p.clone().sub(cam.position));
    if(depth<.2)continue;
    const width=Math.min(.21,2.7*(depth-.06)*Math.tan(cam.fov*Math.PI/360)/(1080*.026));
    spark.scale.set(width,width,Math.min(.48,bit.t*4));
    hot.setRGB(4,1.48,.18).multiplyScalar(Math.min(1,bit.t*7)**2);
   }
   spark.updateMatrix();sparks.setColorAt(sparks.count,bit.chip?chip:hot);sparks.setMatrixAt(sparks.count++,spark.matrix);
  }
  sparks.visible=sparks.count>0;
  if(sparks.visible){sparks.instanceColor.needsUpdate=true;sparks.instanceMatrix.needsUpdate=true}
 }
 const held=new Set(),keys={up:false,down:false,left:false,right:false,hand:false};
 let height=c.y,rise=0;
 let muted=false,previous=performance.now(),remaining=0,follow=c.yaw,dist=6.52,fov=51;
 const codes=['KeyC','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','Space','KeyP','KeyM','KeyR','KeyQ','Digit1','Digit2','Digit3','Digit4','Digit5'];
 const stopped={...keys};
 const online=profile.action!=='solo';
 slow.disabled=online;
 const heading=courseCamera(c);
 const contest=slideMap?await (await import('./slide-view.mjs?v=2386f2d4c934')).competition(c,profile,scene,cam):null;
 const scores=scoreHUD(c,profile,storage);
 const races=atlas?(await import('./race-view.mjs?v=2386f2d4c934')).racing(c,profile,scene,()=>{
  follow=c.yaw;height=c.y;rise=0;fx.clear();
 }):null;
 const feel=feedback(c,online,()=>slow.checked&&!c.race,emit);
 const party=online?session(profile,c,scene,audio,({index,direction,friend},parked,rank=1)=>{
  if(atlas){
   c.destination=atlas.roadStart(friend,8*rank);reset(c,parked);follow=c.yaw;height=c.y;fx.clear();return
  }
  if(stadium){stadium.join(friend,rank);reset(c,parked);fx.clear();return}
  c.safe=index;reset(c,parked,direction,parked?(rank%2?1.8:-1.8):0);follow=c.yaw;fx.clear();
 }):null;
 if(contest){codes.push('KeyY');codes.splice(codes.indexOf('Digit1'),5);codes.splice(codes.indexOf('KeyE'),1)}
 let looks,showLook;
 if(!contest&&!atlas){
  const theme=await import('./looks.mjs?v=2386f2d4c934');
  looks=theme.decorations(scene,c);
  const caption=document.createElement('div');caption.id='district';$('hud').append(caption);
  let hideLabel;
  showLook=i=>{
   const label=theme.nextLook(c,i);if(!label)return;
   caption.textContent=label;caption.style.opacity=1;
   clearTimeout(hideLabel);hideLabel=setTimeout(()=>caption.style.opacity=0,2450);
  };
  $('tips').querySelectorAll('div')[2].innerHTML='<kbd>E</kbd> Bölge　<kbd>Shift</kbd> + <kbd>E</kbd> Evren'+(stadium?'　Havada <kbd>S</kbd> Burun yukarı':'');
 }
 if(gold&&!atlas)codes.push('Digit6');
 if(atlas){codes.push('KeyY');codes.splice(codes.indexOf('Digit1'),5);codes.splice(codes.indexOf('KeyE'),1)}
 if(online){
  codes.push('Tab','KeyT');
  $('tips').insertAdjacentHTML('beforeend','<div><kbd>C</kbd> Arkaya bak <kbd>T</kbd> Arkadaşına git '+(atlas?'<kbd>Y</kbd> Yarış':'')+'</div>');
 }
 addEventListener('keydown',e=>{
  if(!codes.includes(e.code)||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.target.matches?.('input,select')&&e.code.startsWith('Arrow'))return;
  e.preventDefault();if(e.repeat)return;
  audio.start();held.add(e.code);
  if(e.code==='KeyY')(contest||races).toggle();
  if(e.code==='KeyT'&&!c.race)party.follow();
  if(e.code==='KeyQ'){c.drift=!c.drift;display()}
  if(e.code==='KeyP')toggle();
  if(e.code==='KeyM')muted=!muted;
  if(e.code==='KeyE')showLook?.(e.shiftKey?-1:undefined);
  if(e.code.startsWith('Digit'))showLook?.(Number(e.code.slice(-1))-1);
  if(e.code==='KeyR'&&contest){contest.reset();fx.clear();return}
  if(e.code==='KeyR'&&!races?.blocked()&&c.law?.phase!=='caught'){reset(c);height=c.y;rise=0;follow=c.yaw;fx.clear()}
 });
 addEventListener('keyup',e=>held.delete(e.code));
 addEventListener('blur',()=>{held.clear();audio.play(c,true)});
 document.addEventListener('visibilitychange',()=>{previous=performance.now();held.clear();audio.play(c,document.hidden||muted)});
 function tick(){
  const before=c.resetId;
  options=settings.blend(c.mode);
  if(contest)contest.tick(keys,options);
  else drive(c,c.law?.phase==='caught'||races?.blocked()?stopped:keys,options);
  if(!contest)scores.tick(step);races?.tick();feel.tick();
  if(c.shift){
   height+=c.shift.y;
   c.shift=null;fx.clear();
  }
  if(before!==c.resetId){height=c.y;rise=0;follow=c.yaw;fx.clear()}
  follow=heading();
  if(stadium){fx.tick(c,step);return}
  const w=c.grounded?9:4.2;
  rise+=step*((c.y-height)*w*w-1.5*w*rise);
  height=c.y+T.MathUtils.clamp(height+step*rise-c.y,-1.1,1.1);
  fx.tick(c,step);
  dist=damp(dist,(c.world===5?6.48+Math.min(1.3,c.speed*.017):6.52)*options.camera/100+.39*c.slide,4);
  fov=damp(fov,(c.world===5?49:51)+Math.abs(c.speed)*(c.traffic&&!c.drift?.15:.251),3);
 }
 function frame(now,warm=false){
  quality.sample(now-previous);
  const dt=Math.max(0,Math.min(.25,(now-previous)/1000));previous=now;
  keys.up=held.has('KeyW')||held.has('ArrowUp');
  keys.down=held.has('KeyS')||held.has('ArrowDown');
  keys.left=held.has('KeyA')||held.has('ArrowLeft');
  keys.right=held.has('KeyD')||held.has('ArrowRight');keys.hand=held.has('Space');
  const elapsed=feel.scale(dt);remaining+=elapsed;
  if(c.roadClock&&!warm){
   // Frame timestamps share the same timeline as the WebRTC clock. Real
   // time lost to a background tab must not accumulate in the traffic phase.
   c.roadTime=Math.max(0,c.roadClock(performance.timeOrigin+now)-remaining);
  }
  while(remaining+1e-10>=step){tick();remaining-=step}
  if(!contest)scores.draw();races?.draw();
  const reverse=held.has('KeyC'),view=follow+(reverse?Math.PI:0);
  const si=Math.sin(view),co=Math.cos(view);
  const goldView=c.world===5;
  const h=goldView?1.96+.087*(dist-6.48):1.04+.276*dist;
  cam.position.set(c.x-si*dist,height+h+.19*c.slide,c.z+co*dist);
  cam.lookAt(c.x+si*4.4,height+(goldView?1.6:.84)-Math.max(0,6.52-dist)*.57,c.z-co*4.4);
  if(atlas){
   cam.position.y-=Math.max(-.16,Math.min(.16,c.near.slope*Math.cos(view-c.near.heading)))*dist;
   atlas.tunnelCamera(c,cam.position);
   cam.lookAt(c.x+si*4.4,c.y+1.53,c.z-co*4.4);
   radar(c,party?.positions(),now);
  }
  if(stadium)fov=stadium.camera(elapsed,options.camera/100,follow,reverse);
  feel.camera(cam,reverse);effects(elapsed);
  if(c.fall){
   const a=c.fall;
   cam.position.set(a.x-a.dx*4,a.y+3.8,a.z-a.dz*4);
   cam.lookAt(c.x,c.y+.48,c.z);
  }
  $('crash').hidden=!(c.fall||c.crashed);
  cam.fov=fov+Math.max(0,1.32-cam.aspect)*21;cam.updateProjectionMatrix();
  shower?.update(c,now,party?.positions());
  fx.draw(c,elapsed);audio.play(c,warm||muted||document.hidden||!document.hasFocus());
  contest?.draw(dt);
  party?.update(cam,dt,held.has('Tab'));
  policeView?.(now);
  draw(c,now,options.blur,(world,old)=>{
   c.look=old?c.wave.prevTheme:c.theme;looks?.(c.look);
   if(contest){contest.art(cam);fx.style(0);const n=profile.config[0]==='2'?.88:.16;model(c,n,0);party?.style(0,n);return n}
   if(stadium){stadium.update(world,c.look);fx.style(world);model(c,1,world);party?.style(world,1);return 1}
   if(gold){
    classic.visible=world!==5;gold.show(world===5);
    if(world===5){
     fx.style(world);model(c,0,world);party?.style(world,0);
     gold.update(c,now);return 0;
    }
    scene.fog=classic.fog;
   }
   const n=light(c,cam,world,now);
   land(c.traffic?c:c.index,world,now,c.detail);fx.style(world);model(c,n,world);party?.style(world,n);
   return n;
  });
  mirror?.(now,$('mirror').checked&&!reverse);
  $('speed').textContent=Math.round(Math.abs(c.speed)*3.6);
  $('hud').classList.toggle('paper',c.world===1&&(!c.wave||c.wave.age>.48));
  $('driftMode').hidden=!c.drift;
  $('gear').textContent=c.speed<0?'R':c.gear;
  $('tips').style.opacity=online?(now-entered<20000?'1':'0'):goldView?(now-entered<6000?'1':'0'):(c.time<4||Math.abs(c.speed)<.4?'1':'0');
  if(!warm)requestAnimationFrame(frame);
 }
 wait.textContent='Işık ve dokular hazırlanıyor…';
 frame(previous,true);
 await draw.prime(c);wait.textContent='Yansımalar hazırlanıyor…';
 // Fill all six reflection faces without advancing the simulation clock.
 for(let i=0;i<5;i++)frame(previous,true);
 if(firstRun){
  const choice=await benchmark(now=>{previous=now;frame(now,true)},s=>{
   const text='Görüntü kalitesi ölçülüyor · '+s+' sn';
   if(wait.textContent!==text)wait.textContent=text;
  });
  select.value=choice;select.onchange();
 }
 entered=previous=performance.now();wait.remove();audio.ignite();
 frame(previous);
 $('hud').hidden=false;
}
start().catch(window.loadFailure);
