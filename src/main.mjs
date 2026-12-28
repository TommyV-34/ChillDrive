import * as T from 'three';
import {drive,createCar,step,changeWorld,reset,damp} from './drive.mjs?v=8ea934e8b0e3';
import {createSettings,rows} from './settings.mjs?v=8ea934e8b0e3';
import {output} from './render.mjs?v=8ea934e8b0e3';
import {selectMap} from './track.mjs?v=8ea934e8b0e3';
import {expressway} from './highway.mjs?v=8ea934e8b0e3';
import {mountain} from './land.mjs?v=8ea934e8b0e3';
import {atmosphere} from './atmosphere.mjs?v=8ea934e8b0e3';
import {badges} from './labels.mjs?v=8ea934e8b0e3';
import {loadCar} from './model.mjs?v=8ea934e8b0e3';
import {tyres} from './fx.mjs?v=8ea934e8b0e3';
import {session} from './session.mjs?v=8ea934e8b0e3';
import {controls,destination,bindGame} from './interface.mjs?v=8ea934e8b0e3';
import {garage,read} from './garage.mjs?v=8ea934e8b0e3';
import {viewport,diagnostics} from './visual-budget.mjs?v=8ea934e8b0e3';
import {governor,benchmark} from './quality.mjs?v=8ea934e8b0e3';
import {feedback,courseCamera} from './feel.mjs?v=8ea934e8b0e3';
import {download} from './transfers.mjs?v=8ea934e8b0e3';
import {vehicles,vehicleIndex} from './engines.mjs?v=8ea934e8b0e3';
import {scoreHUD} from './score.mjs?v=8ea934e8b0e3';
import {remember,returnOpen,switchCar} from './travel.mjs?v=8ea934e8b0e3';
import {orbit} from './orbit.mjs?v=8ea934e8b0e3';
import {sound} from './audio.mjs?v=8ea934e8b0e3';

const $=id=>document.getElementById(id);
async function start(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.12,2100);
 const draw=output($('game'),scene,cam);
 const studioScene=new T.Scene(),models=vehicles.map(()=>null);
 async function ensure(i){return models[i]??=await loadCar(studioScene,vehicles[i].url)}
 const chosen=vehicleIndex(read('chill.ui.araba',1));
 await ensure(chosen);
 const fx=tyres(scene),audio=sound();
 let storage;
 try{storage=window.localStorage}catch{}
 const settings=createSettings(storage),display=controls(settings,audio);
 const profile=await garage(draw.renderer,models,audio,ensure,chosen);
 let model=await loadCar(scene,vehicles[profile.vehicle].url);
 model.color(profile.color);model.custom(profile.mods);
 const pass=profile.map==='touge'?await import('./maps/pass.mjs?v=8ea934e8b0e3'):null;
 if(pass)await pass.preparePass();
 selectMap(profile.map);
 const wait=document.createElement('div');wait.id='loading';wait.textContent='Sahne hazırlanıyor…';document.body.append(wait);
 const atlas=profile.map==='open'?await import('./maps/atlas.mjs?v=8ea934e8b0e3'):null;
 if(atlas){
  wait.textContent='Açık Dünya hazırlanıyor…';
  const path=(await import('./maps/routes.mjs?v=8ea934e8b0e3')).classic?'./assets/atlas.bin':'./assets/strait.bin';
  const [map]=await download([path],'Harita indiriliyor');
  atlas.loadAtlas(await map.arrayBuffer());

 }

 const slideMap=profile.map==='slides';
 const c=createCar(slideMap,profile.vehicle),classic=c.traffic||atlas?new T.Group():scene;
 c.pass=!!pass;
 c.rain=profile.rain;
 profile.returnOpen=garage=>returnOpen(profile,garage);profile.remember=()=>remember(c,profile);
 if(c.open&&(profile.region||profile.spot)){c.destination=profile.spot||destination(profile.region);reset(c,true)}
 if(slideMap){c.drift=true;c.mode=1}
 const shower=c.rain?(await import('./rain.mjs?v=8ea934e8b0e3')).rain(scene,cam):null;
 display(c.drift);
 let options=settings.blend(c.mode);
 if(c.traffic){classic.userData.alternateLightRig=true;scene.add(classic)}
 const stadium=c.park&&!c.open?(await import('./stadium.mjs?v=8ea934e8b0e3')).stadium(scene,c,cam):null;
 if(c.traffic||atlas)await (await import('./mint.mjs?v=8ea934e8b0e3')).trafficModels();
 const passDraw=pass?await (await import('./pass-view.mjs?v=8ea934e8b0e3')).passView(scene,c):null;
 const light=c.park||slideMap||pass?null:atmosphere(classic),land=c.park||slideMap||pass?null:c.traffic?expressway(classic,c.rain):mountain(scene,c.rain);
 let gold;
 if(c.traffic||atlas){
  const loading=$('loading')||document.createElement('div');loading.id='loading';loading.textContent='Altın Saat hazırlanıyor…';
  document.body.append(loading);
  const {goldenHour}=await import('./golden.mjs?v=8ea934e8b0e3');
  gold=await goldenHour(scene,cam,draw.renderer,!!atlas,c.rain);
  c.world=5;

 }

 const sight=c.sight=viewport();let stats,level;
 const quality=governor(q=>{level=q;c.detail=q.detail;c.shadowRange=q.shadow;draw.quality(q);gold?.quality(q)});
 let policeView,mirror;
 if(atlas){
  const {patrol}=await import('./police.mjs?v=8ea934e8b0e3');
  const view=await import('./police-view.mjs?v=8ea934e8b0e3');
  const setting=$('police');$('policeRow').hidden=false;
  try{setting.value=storage?.getItem('chill.patrol')||'normal'}catch{}
  if(!setting.value)setting.value='normal';
  const law=patrol(c,setting.value);
  mirror=(await import('./mirror.mjs?v=8ea934e8b0e3')).rearMirror(draw.renderer,scene,c);
  const rear=$('mirror');$('mirrorRow').hidden=false;
  try{rear.checked=storage?.getItem('chill.mirror')!=='off'}catch{}
  rear.onchange=()=>{try{storage?.setItem('chill.mirror',rear.checked?'on':'off')}catch{}};
  policeView=view.policeView(scene,cam,c,audio);
  setting.onchange=()=>{law.configure(setting.value);try{storage?.setItem('chill.patrol',setting.value)}catch{}};
 }
 const select=$('quality');
 let preset;
 try{preset=storage?.getItem('chill.quality')}catch{}
 let initial;
 try{initial=storage?.getItem('chill.initial45')}catch{}
 const firstRun=!initial&&!['low','medium','high'].includes(preset);
 select.value=quality.select(preset,initial);
 select.onchange=()=>{quality.select(select.value,initial);try{storage?.setItem('chill.quality',select.value)}catch{}};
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
 const heading=courseCamera(c),mouse=orbit($('game'));
 const contest=slideMap?await (await import('./slide-view.mjs?v=8ea934e8b0e3')).competition(c,profile,scene,cam):null;
 const scores=scoreHUD(c,profile,storage);
 const races=atlas?(await import('./race-view.mjs?v=8ea934e8b0e3')).racing(c,profile,scene,()=>{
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
 const downhill=pass?await (await import('./pass-mode.mjs?v=8ea934e8b0e3')).descentMode(c,scene,profile,()=>{held.clear();fx.clear();height=c.y;rise=0;follow=c.yaw}):null;
 if(contest){codes.push('KeyY');codes.splice(codes.indexOf('Digit1'),5);codes.splice(codes.indexOf('KeyE'),1)}
 let looks,showLook;
 if(!contest&&!atlas&&!pass){
  const theme=await import('./looks.mjs?v=8ea934e8b0e3');
  looks=theme.decorations(scene,c);
  const caption=document.createElement('div');caption.id='district';$('hud').append(caption);
  let hideLabel;
  showLook=i=>{
   const label=theme.nextLook(c,i);if(!label)return;
   caption.textContent=label;caption.style.opacity=1;
   clearTimeout(hideLabel);hideLabel=setTimeout(()=>caption.style.opacity=0,2450);
  };

 }
 if(gold&&!atlas)codes.push('Digit6');
 if(atlas){codes.push('KeyY');codes.splice(codes.indexOf('Digit1'),5);codes.splice(codes.indexOf('KeyE'),1)}
 if(online){
  codes.push('Tab','KeyT');

 }
 const names=badges(c,profile,cam,contest);
 const swap=switchCar(scene,c,profile,audio,model);
 const showHUD=bindGame(c,profile,async p=>{model=await swap(p);fx.clear()},party,held,()=>{follow=c.yaw;height=c.y;rise=0;fx.clear()},contest||races);
 addEventListener('keydown',e=>{
  if(ui.durum()!=='oyun')return;
  if(!codes.includes(e.code)||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.target.matches?.('input,select')&&e.code.startsWith('Arrow'))return;
  e.preventDefault();if(e.repeat)return;
  audio.start();held.add(e.code);
  if(e.code==='KeyY')(contest||races).toggle();
  if(e.code==='KeyT'&&!c.race)party.follow();
  if(e.code==='KeyQ'){c.drift=!c.drift;display(c.drift)}
  if(e.code==='KeyP'){ui.ac('esc');ui.ac('ayar')}
  if(e.code==='KeyM'){muted=!muted;ui.bolge(muted?'Ses kapalı':'Ses açık')}
  if(e.code==='KeyE')showLook?.(e.shiftKey?-1:undefined);
  if(e.code.startsWith('Digit'))showLook?.(Number(e.code.slice(-1))-1);
  if(e.code==='KeyR'&&downhill?.blocked())return;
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
  else if(!downhill?.blocked())drive(c,c.law?.phase==='caught'?stopped:races?.auto()??(races?.blocked()?stopped:keys),options);
  downhill?.tick();
  if(!contest&&!downhill?.scored)scores.tick(step);races?.tick();feel.tick();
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
  const paused=!warm&&ui.durum()!=='oyun',listen=paused&&ui.durum()==='ayar'&&$('ayarIc').classList.contains('mixer');
  if(c.changing){previous=now;requestAnimationFrame(frame);return}
  if(paused&&!online){if(ui.durum()==='garaj')draw.renderer.setRenderTarget(null);previous=now;if(!listen)audio.play(c,true);requestAnimationFrame(frame);return}
  quality.sample(now-previous);
  const dt=Math.max(0,Math.min(.25,(now-previous)/1000));previous=now;
  keys.up=held.has('KeyW')||held.has('ArrowUp');
  keys.down=held.has('KeyS')||held.has('ArrowDown');
  keys.left=held.has('KeyA')||held.has('ArrowLeft');
  keys.right=held.has('KeyD')||held.has('ArrowRight');keys.hand=held.has('Space');
  if(paused)Object.assign(keys,stopped,{down:c.speed>2.5,hand:Math.abs(c.speed)<=2.5});
  const elapsed=feel.scale(dt);remaining+=elapsed;
  if(c.roadClock&&!warm){
   // Frame timestamps share the same timeline as the WebRTC clock. Real
   // time lost to a background tab must not accumulate in the traffic phase.
   c.roadTime=Math.max(0,c.roadClock(performance.timeOrigin+now)-remaining);
  }
  while(remaining+1e-10>=step){tick();remaining-=step}
  if(!contest&&!downhill?.scored)scores.draw();races?.draw();
  const reverse=held.has('KeyC'),view=follow+(reverse?Math.PI:0)+mouse.update(c,now,dt,reverse);
  const si=Math.sin(view),co=Math.cos(view);
  const goldView=c.world===5;
  const h=goldView?1.96+.087*(dist-6.48):1.04+.276*dist;
  cam.position.set(c.x-si*dist,height+h+.19*c.slide,c.z+co*dist);
  cam.lookAt(c.x+si*4.4,height+(goldView?1.6:.84)-Math.max(0,6.52-dist)*.57,c.z-co*4.4);
  if(atlas){
   cam.position.y-=Math.max(-.16,Math.min(.16,c.near.slope*Math.cos(view-c.near.heading)))*dist;
   atlas.tunnelCamera(c,cam.position);
   cam.lookAt(c.x+si*4.4,c.y+1.53,c.z-co*4.4);

  }
  if(pass){const slope=pass.route.pose(c.index*2).slope*Math.cos(view-c.course);cam.position.y-=slope*dist;cam.lookAt(c.x+si*6,height+1+slope*6,c.z-co*6)}
  if(stadium)fov=stadium.camera(elapsed,options.camera/100,follow,reverse);
  mouse.place(c,cam,view,reverse,atlas?.tunnelCamera);
  const grid=(contest||races)?.grid?.()||0;
  const lamps=$('countdown');if(lamps)lamps.dataset.phase=String(Math.min(3,Math.ceil(grid*3)));
  if(grid>0&&!reverse){
   const a=follow-1.27*grid*grid;
   cam.position.lerp(new T.Vector3(c.x-Math.sin(a)*7,c.y+2.45,c.z+Math.cos(a)*7),Math.min(1,grid*5));
   cam.lookAt(c.x,c.y+1,c.z);
  }
  feel.camera(cam,reverse);effects(elapsed);
  if(c.fall){
   const a=c.fall;
   cam.position.set(a.x-a.dx*4,a.y+3.8,a.z-a.dz*4);
   cam.lookAt(c.x,c.y+.48,c.z);
  }
  $('crash').hidden=!(c.fall||c.crashed);
  cam.fov=fov+Math.max(0,1.32-cam.aspect)*21;cam.updateProjectionMatrix();
  sight.set(cam,!!c.law?.mirror);
  stats?.(now,level,select.value,$('quality').dataset.fps==='on');
  shower?.update(c,now,party?.positions());
  fx.draw(c,elapsed);if(!listen)audio.play(c,warm||muted||document.hidden||!document.hasFocus());
  contest?.draw(dt);
  if(paused&&ui.durum()==='garaj'){draw.renderer.setRenderTarget(null);requestAnimationFrame(frame);return}
  party?.update(cam,dt,held.has('Tab'));
  audio.neighbours(c,contest?.bots);
  policeView?.(now);
  draw(c,now,mouse.moving?0:options.blur,(world,old)=>{
   c.look=old?c.wave.prevTheme:c.theme;looks?.(c.look);
   if(pass){downhill.draw();passDraw();fx.style(0);model(c,1,0);party?.style(0,1);return 1}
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
  if(!warm)names();
  mirror?.(now,$('mirror').checked&&!reverse);
  if(!warm&&!paused)showHUD(now,contest?.self.chain||downhill?.chain||scores.chain());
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
  initial=choice;
  try{storage?.setItem('chill.initial45',initial)}catch{}
  if(select.value==='auto')quality.select('auto',choice);
 }
 stats=diagnostics(draw.renderer);
 entered=previous=performance.now();wait.remove();audio.ignite();
 window.playing=true;ui.ac('oyun');watch();if(profile.spot)sessionStorage.removeItem('chill.driftReturn');if(profile.garage){ui.ac('esc');ui.ac('garaj')}
 frame(previous);
}
start().catch(window.loadFailure);
