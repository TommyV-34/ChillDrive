import {motorRig} from './motor.mjs?v=8ea934e8b0e3';
import {blend} from './maps/regions.mjs?v=8ea934e8b0e3';
import {worlds,clamp} from './drive.mjs?v=8ea934e8b0e3';

import {vehicles,vehicleIndex,prepare,voice} from './engines.mjs?v=8ea934e8b0e3';
import {profiles} from './profiles.mjs?v=8ea934e8b0e3';
import {track} from './track.mjs?v=8ea934e8b0e3';

export function sound(context){
 let ctx,master,water,road,rainfall,spray,slip,wind,air,noiseBuffer,pipe,samples,echo;
 let city,surf,rail,birdAt=0,chirpAt=0;
 const buses={},volumes={engine:100,turbo:100,pop:100,slip:75,rain:75,road:75,environment:75,siren:80};
 let request=0,variation=0,engine,id,popIndex=-1,previewFrame,ignition=-10,last=0,boost=0;
 let fullSince=0,gear=1,shift=-1,blip=-1,lastLoad=0,lastPop=-1,roof=false,nextProbe=0;
 let style='Tok',rig,ready,driver,output,shelf,active=false;
 function character(value){style=['Açık','Eski'].includes(value)?value:'Tok'}
 function volume(key,value){
  volumes[key]=clamp(value,0,100);
  if(ctx)buses[key].gain.setTargetAtTime(volumes[key]/100,ctx.currentTime,.02);
 }
 function gain(parent,value=0){
  const node=ctx.createGain();node.gain.value=value;node.connect(parent);return node;
 }
 function filter(parent,type,freq,q,db=0){
  const f=ctx.createBiquadFilter();
  f.type=type;f.frequency.value=freq;f.Q.value=q;f.gain.value=db;f.connect(parent);return f;
 }
 function noise(parent,freq,q){
  const src=ctx.createBufferSource();src.buffer=noiseBuffer;src.loop=true;
  const g=gain(parent),f=filter(g,'bandpass',freq,q);
  src.connect(f);src.start(0,Math.random()*2);return {g,f};
 }
 function start(){
  if(ctx){if(ctx.state==='suspended'&&!context)ctx.resume();return}
  ctx=context||new AudioContext();
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-5;limiter.knee.value=1;limiter.ratio.value=20;
  limiter.attack.value=.001;limiter.release.value=.095;
  limiter.connect(ctx.destination);
  master=gain(limiter,0);
  water=filter(master,'lowpass',15500,.35);
  noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
  const noiseData=noiseBuffer.getChannelData(0);
  for(let i=0;i<noiseData.length;i++)noiseData[i]=Math.random()*2-1;

  for(const [key,value] of Object.entries(volumes))buses[key]=gain(water,value/100);
  echo=gain(water);
  for(const sec of [.071,.127,.193]){
   const delay=ctx.createDelay(.3);delay.delayTime.value=sec;
   buses.pop.connect(delay);buses.engine.connect(delay);buses.turbo.connect(delay);
   const wall=filter(echo,'lowpass',2200,.5);delay.connect(wall);
   wall.connect(gain(delay,.34));
  }
  pipe=filter(buses.engine,'lowpass',1400,.62);
  const env=buses.environment;
  city=noise(env,129,.62);surf=noise(env,855,.81);rail=noise(env,244,1.4);
  rainfall=noise(buses.rain,3260,.54);spray=noise(buses.rain,1940,.92);
  road=noise(buses.road,325,.78);slip=noise(buses.slip,1310,4.7);wind=noise(buses.road,510,.56);air=noise(env,400,.8);
  output=gain(ctx.destination);
  shelf=filter(output,'highshelf',2900,.7);
  ready=motorRig(ctx,shelf,buses).then(r=>{rig=r;driver=r?.channel()}).catch(()=>{});
 }
 async function select(index){
  const serial=++request;
  cancelAnimationFrame(previewFrame);
  start();
  quiet();
  if(id===vehicleIndex(index))return true;
  const [bank]=await Promise.all([prepare(ctx,index),ready]);
  if(serial!==request)return false;
  id=vehicleIndex(index);samples=bank;
  engine?.stop();engine=voice(ctx,samples,id,pipe);
  active=false;
  return true;
 }
 function ignite(){
  const t=ignition=ctx.currentTime;
  fullSince=t;gear=1;shift=blip=lastPop=-1;lastLoad=boost=0;
  sample('startup',t,.88,buses.engine,.018);
 }
 async function preview(index){
  if(!await select(index))return;
  ignite();
  function listen(){
   const t=ctx.currentTime-ignition,load=t>1.18&&t<3.13;
   const rpm=profiles[id].idle+(profiles[id].limit-profiles[id].idle)*.98*clamp((t-1.18)/1.95)*Math.exp(-Math.max(0,t-3.13)*1.95);
   play({speed:0,world:0,gear:1,rpm,throttle:+load,skid:0},false);
   if(t<5.2)previewFrame=requestAnimationFrame(listen);
   else quiet();
  }
  listen();
 }
 function sample(key,t,value,bus,attack){
  const source=ctx.createBufferSource(),g=gain(bus);
  source.buffer=samples[key];source.connect(g);
  source.playbackRate.value=.96+.08*Math.random();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(value,t+attack);
  if(key==='startup')g.gain.linearRampToValueAtTime(.29,t+.7);
  g.gain.exponentialRampToValueAtTime(.0001,t+(key==='startup'?1.32:source.buffer.duration*.91));
  source.start(t);
 }
 function burst(time,freq,to,duration,volume,q=.65,tone=false,bus=buses.environment){
  if(!ctx||volume<=.0001)return;
  const source=tone?ctx.createOscillator():ctx.createBufferSource();
  const level=gain(bus);
  volume*=.49;
  let shape;
  if(tone){source.connect(level);shape=source.frequency}
  else{
   source.buffer=noiseBuffer;
   const f=filter(level,'bandpass',freq,q);source.connect(f);shape=f.frequency;
  }
  shape.setValueAtTime(freq,time);shape.exponentialRampToValueAtTime(to,time+duration);
  level.gain.setValueAtTime(0,time);level.gain.linearRampToValueAtTime(volume,time+Math.min(.018,duration*.18));
  level.gain.exponentialRampToValueAtTime(.0001,time+duration);
  if(tone)source.start(time);else source.start(time,Math.random()*2);
  source.stop(time+duration+.01);
 }
 function play(c,mute){
  if(!ctx)return;
  const t=ctx.currentTime,w=worlds[c.world],v=Math.abs(c.speed);
  const set=(param,value,d=.055)=>param.setTargetAtTime(value,t,d);
  if(!engine)return;
  const dt=clamp(t-last,0,.1),spec=vehicles[id],age=t-ignition;
  last=t;
  if(c.throttle<.98||c.gear!==gear||mute)fullSince=t;
  const ease=clamp((t-fullSince-4)/3),comfort=10**(-3*ease/20);
  const shifting=gear!==c.gear;
  if(shifting){
   if(c.gear<gear)blip=t+.205;
   gear=c.gear;shift=t+.106;
   if(!rig||style==='Eski')burst(t+.07,122,51,.235,.31,.65,true,buses.engine);
  }
  if(c.open){
   const [town,strait,hill,sea]=blend(c);
   set(city.g.gain,(town+.48*strait)*.081,.68);
   set(surf.g.gain,(strait+sea)*(.044+.022*Math.sin(t*1.48)),.79);
   set(rail.g.gain,(c.railNoise||0)*(.13+.049*Math.sin(24*t)),.14);
   if(strait+sea>.47&&t>birdAt){
    birdAt=t+6+Math.random()*5;
    burst(t,810,1470,.18,.022,1,true);burst(t+.168,1470,696,.47,.022,1,true);
   }
   if(hill>.5&&t>chirpAt){
    chirpAt=t+.68+Math.random()*.45;
    for(let j=0;j<3;j++)burst(t+j*.084,4140,4550,.057,.012,1,true);
   }
  }
  const flight=clamp((c.floatTime||0)*6);
  const {limit,idle}=profiles[id];
  let revs=c.rpm+(limit-c.rpm)*flight*c.throttle;
  if(age<1)revs=age<.28?410:revs+950*Math.exp(-5*(age-.28));
  const rpm=revs/limit;
  const lifting=lastLoad>.53&&c.throttle<=.53;
  const live=style!=='Eski'&&driver?.play(spec.name,style,Math.min(revs,c.gear===6?limit*.96:limit),t<shift?0:c.throttle,t<shift?.55:1);
  if(live&&!active)engine.stop();
  if(!live&&active)driver.stop();
  active=!!live;
  set(output.gain,active&&!mute?comfort*volumes.engine*.01*(c.world===3?.42:1):0,.016);
  set(shelf.gain,-2*ease-(c.world===3?9:0),.03);
  if(live&&shifting&&lastLoad>.48)rig.event(true,spec.turbo,true);
  if(live&&lifting&&t-lastPop>.45){
   rig.event(false,spec.turbo,revs>2800);lastPop=t;
  }else if(!live&&lifting&&t-lastPop>.45){
   if(spec.turbo&&boost>.16)sample('air',t+.018,.85*boost,buses.turbo,.012);
   if(revs>4500&&Math.random()<.58){
    const count=1+Math.floor(Math.random()*3);
    let when=t+.046;
    for(let i=0;i<count;i++){
     popIndex=(popIndex+1+Math.floor(Math.random()*2))%3;
     sample('pop'+popIndex,when,.57/(1+i*.36),buses.pop,.0004);
     when+=.098+Math.random()*.074;
    }
   }
   lastPop=t;
  }
  lastLoad=c.throttle;
  boost+=((spec.turbo?c.throttle*clamp((rpm-.14)*2.25):0)-boost)*(1-Math.exp(-dt*(c.throttle>.5?5.5:17)));
  const cut=t<shift||revs>limit*.993&&t% .103<.045;
  if(t<blip)revs+=960*Math.sin((blip-t)*Math.PI/.205);
  const load=t<blip?.8:cut?0:c.throttle;
  const level=(age<.42?.035:cut?.38:.56+.89*load+.14*rpm);
  if(!live)engine.play(Math.max(idle,revs),load,level*comfort,w.pitch);
  set(master.gain,mute?0:.72,.02);
  set(water.frequency,c.world===3?510:15500,.12);
  set(pipe.frequency,(1150+rpm*650+w.filter*load*2.8)*(1-.24*ease),.035);
  if(t>=nextProbe){
   nextProbe=t+.09;
   roof=c.traffic&&c.world===5?Math.abs((2*c.index)%1000-614)<=9:!!track?.[c.index]?.tunnel;
   if(c.open||c.traffic){
    const ray={origin:{x:c.x,y:c.y+1.6,z:c.z},dir:{x:0,y:1,z:0}};
    roof||=!!c.sim?.castRay(ray,12,true,6,undefined,undefined,c.body);
    if(c.open&&c.near?.r.name==='dag'&&c.x>=1988&&c.x<=2332)roof=true;
   }
   set(echo.gain,roof?.13:0,.09);
  }
  set(air.f.frequency,[440,2400,3100,140,1050,560][c.world]*(1+.18*Math.sin(t*1.45)),.25);
  set(air.f.Q,[.7,1.3,.42,4,.85,.83][c.world]);
  set(air.g.gain,[.045,.065,.16,.48,.085,.066][c.world],.34);
  if(c.rain){
   set(rainfall.g.gain,c.covered?0:.085,.08);
   set(spray.g.gain,c.grounded?.19*clamp(v/38):0,.06);
  }
  set(road.g.gain,c.grounded?v*.003*w.noise:0,.025);set(road.f.frequency,161+v*12);
  set(wind.g.gain,(.15+.25*flight)*clamp(v/(c.traffic&&!c.drift?80:42))**2);set(wind.f.frequency,315+v*(c.traffic&&!c.drift?8:14));
  set(slip.g.gain,(c.trail??c.skid)*.36*w.noise*(1-flight),.075);
  set(slip.f.frequency,850+v*17+Math.sin(t*17)*89);
 }
 const engines=new Map(),near=new Map();
 function remote(slot,car,distance){
  if(car)near.set(slot,{slot,car,distance});else near.delete(slot);
 }
 function neighbours(c,bots){
  if(!ctx)return;
  function add(slot,p){
   const d=Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z);
   if(d<145)remote(slot,p,d);
  }
  for(const r of bots||c.rivals||c.descentBots||[])add(r,r.badgePose||r);
  for(const o of c.fleet?.values()||[]){
   const p=o.b.translation();p.speed=Math.abs(o.v?.speed||0);
   add(o,p);
  }
  const list=[...near.values()].sort((a,b)=>a.distance-b.distance).slice(0,7);
  near.clear();
  const t=ctx.currentTime;
  for(const [key,o] of engines)if(!list.some(s=>s.slot===key)){
   o.level.gain.setTargetAtTime(0,t,.02);o.voice?.stop();o.live?.stop();engines.delete(key);
  }
  for(const [i,{slot,car,distance:d}] of list.entries()){
   const id=vehicleIndex(car.vehicle),spec=profiles[id];
   let o=engines.get(slot);
   if(o&&o.index!==id){o.voice?.stop();o.live?.stop();engines.delete(slot);o=null}
   if(!o){
    const level=gain(buses.engine),f=filter(level,'lowpass',6500,.65);
    o={index:id,t,d,level,f};engines.set(slot,o);
    prepare(ctx,id).then(bank=>{if(engines.get(slot)===o)o.voice=voice(ctx,bank,id,f)}).catch(()=>{});
   }
   const radial=clamp((d-o.d)/Math.max(.008,t-o.t),-72,72);
   o.t=t;o.d=d;
   const pitch=343/(343+radial),v=Math.abs(car.speed||0),throttle=car.throttle??clamp(v/40,.08,.8);
   const rpm=car.rpm||Math.max(spec.idle,v/(spec.gears.find(g=>g>v)||spec.gears.at(-1))*spec.limit);
   o.f.frequency.setTargetAtTime(650+7100/(1+(d/20)**2),t,.05);
   o.level.gain.setTargetAtTime((car.opacity??1)*(.18+.35*throttle)/(1+(d/24)**2),t,.048);
   if(i<2&&rig&&style!=='Eski'){
    o.live??=rig.channel(o.f,2);
    if(o.live.play(vehicles[id].name,style,rpm*pitch,throttle,1)){o.voice?.stop();continue}
   }
   o.live?.stop();
   o.voice?.play(rpm,throttle,1,worlds[c.world].pitch*pitch);
  }
 }
 function traffic(event){
  if(!ctx)return;
  const t=ctx.currentTime,k=event.k??1;
  if(event.type==='dispatch'){
   burst(t,2400,1050,.32,.55,1.24,false,buses.siren);
   for(let i=0;i<2;i++){
    const hz=700+event.level*65+i*295;
    burst(t+.025+i*.093,hz,hz,.19,.26,1,true,buses.siren);
   }
   burst(t+.24,1550,810,.125,.36,1.8,false,buses.siren);
   return;
  }
  if(event.type==='rush'){burst(t,1180,165,.31,.96*k);return}
  if(event.type==='land'){
   burst(t,115,39,.36,.96*k,.6,true);burst(t,340,73,.31,2*k);
   burst(t+.035,1420,770,.25,.78*k,4);return;
  }
  if(event.type==='impact'){
   const pitch=[.88,1.14,.97,1.27,.81][variation++%5];
   burst(t,135*pitch,42,.22+.3*k,.97*k,.7,true);
   for(let j=0;j<3;j++)burst(t+j*.032*pitch,(1120+420*j)*pitch,108,.16+.34*k,(.32+1.18*k)/(1+j*.5),1.1);
   if(k>.5)for(let j=0;j<8;j++)burst(t+.03+Math.random()*.17,4800+Math.random()*5100,2350,.18+.25*Math.random(),.55*k,3);
   return;
  }
  const pass=event.type==='pass';
  if(!pass||!event.horn)return;
  for(const hz of [349,440]){
   const horn=ctx.createOscillator(),level=gain(buses.environment);
   horn.type='triangle';horn.frequency.value=hz;horn.connect(level);
   level.gain.setValueAtTime(.14,t+.06);level.gain.exponentialRampToValueAtTime(.001,t+.46);
   horn.start(t+.06);horn.stop(t+.46);
  }
 }
 const bank=[];
 function sirens(cars){
  if(!ctx)return;
  const t=ctx.currentTime;
  for(let i=0;i<4;i++){
   const car=cars[i];
   if(!bank[i]&&car){
    const tone=ctx.createOscillator(),level=gain(buses.siren);
    tone.type='triangle';tone.connect(filter(level,'lowpass',2400,.6));tone.start();
    bank[i]={tone,level};
   }
   if(!bank[i])continue;
   const {tone,level}=bank[i];
   if(car){
    const wave=.5-.5*Math.cos(t*(3.8+i*1.63+car.speed*.045)+i);
    tone.frequency.setTargetAtTime(525+410*wave+car.speed*1.8+23*i,t,.03);
   }
   level.gain.setTargetAtTime(car ? .105/(1+(car.d/42)**2) : 0,t,.07);
  }
 }
 function audition(key){
  if(!ctx||!samples)return;
  const t=ctx.currentTime;
  if(rig&&style!=='Eski'&&['pop','turbo'].includes(key))return rig.event(false,key==='turbo'&&vehicles[id].turbo,key==='pop');
  if(key==='pop')sample('pop0',t,2,buses.pop,.0004);
  if(key==='turbo'&&samples.air)sample('air',t,.9,buses.turbo,.012);
  else if(key==='siren')traffic({type:'dispatch',level:1});
  else if(key==='environment')traffic({type:'pass',horn:true});
  else if(['road','slip','rain','turbo'].includes(key)){
   const [a,b,q]=({road:[310,700,.75],slip:[1540,930,5],rain:[3300,2750,.54],turbo:[2200,1300,.9]})[key];
   burst(t,a,b,.68,.9,q,false,buses[key]);
  }
 }
 function quiet(){cancelAnimationFrame(previewFrame);if(ctx)for(const n of [master,output])n.gain.setTargetAtTime(0,ctx.currentTime,.014)}
 return {neighbours,audition,character,quiet,start,select,preview,ignite,volume,volumes,play,remote,traffic,sirens};
}
