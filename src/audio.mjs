import {worlds,clamp} from './drive.mjs?v=cc18e6ea4e0c';

import {vehicles,vehicleIndex,prepare,voice} from './engines.mjs?v=cc18e6ea4e0c';
import {profiles} from './profiles.mjs?v=cc18e6ea4e0c';
import {track} from './track.mjs?v=cc18e6ea4e0c';

export function sound(context){
 let ctx,master,water,road,rainfall,spray,slip,wind,air,noiseBuffer,pipe,samples,echo;
 const buses={},volumes={engine:100,turbo:100,environment:75,siren:80};
 let request=0,bed,variation=0,engine,id,spool,popIndex=-1,previewFrame,ignition=-10,last=0,boost=0;
 let gear=1,shift=-1,blip=-1,lastLoad=0,lastPop=-1,roof=false,nextProbe=0;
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
   buses.engine.connect(delay);buses.turbo.connect(delay);
   const wall=filter(echo,'lowpass',2200,.5);delay.connect(wall);
   wall.connect(gain(delay,.34));
  }
  pipe=filter(buses.engine,'lowpass',1400,.62);
  const env=buses.environment;
  rainfall=noise(env,3260,.54);spray=noise(env,1940,.92);
  road=noise(env,325,.78);slip=noise(env,1310,4.7);wind=noise(env,510,.56);air=noise(env,400,.8);
  spool=gain(buses.turbo);
 }
 async function select(index){
  const serial=++request;
  cancelAnimationFrame(previewFrame);
  start();
  master.gain.setTargetAtTime(0,ctx.currentTime,.012);
  if(id===vehicleIndex(index))return true;
  const bank=await prepare(ctx,index);
  if(serial!==request)return false;
  id=vehicleIndex(index);samples=bank;
  engine?.stop();engine=voice(ctx,samples,id,pipe);
  bed?.stop();bed=null;spool.gain.setTargetAtTime(0,ctx.currentTime,.01);
  if(samples.spool){
   bed=ctx.createBufferSource();bed.buffer=samples.spool;bed.loop=true;bed.connect(spool);bed.start();
  }
  return true;
 }
 function ignite(){
  const t=ignition=ctx.currentTime;
  gear=1;shift=blip=lastPop=-1;lastLoad=boost=0;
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
   else master.gain.setTargetAtTime(0,ctx.currentTime,.09);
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
  if(gear!==c.gear){
   if(c.gear<gear)blip=t+.205;
   gear=c.gear;shift=t+.106;
   burst(t+.07,122,51,.235,.31,.65,true,buses.engine);
  }
  const flight=clamp((c.floatTime||0)*6);
  const {limit,idle}=profiles[id];
  let revs=c.rpm+(limit-c.rpm)*flight*c.throttle;
  if(age<1)revs=age<.28?410:revs+950*Math.exp(-5*(age-.28));
  const rpm=revs/limit;
  const lifting=lastLoad>.53&&c.throttle<=.53;
  if(lifting&&t-lastPop>.45){
   if(spec.turbo&&boost>.16)sample('air',t+.018,.85*boost,buses.turbo,.012);
   if(revs>4500&&Math.random()<.58){
    const count=1+Math.floor(Math.random()*3);
    let when=t+.046;
    for(let i=0;i<count;i++){
     popIndex=(popIndex+1+Math.floor(Math.random()*2))%3;
     sample('pop'+popIndex,when,.57/(1+i*.36),buses.engine,.0004);
     when+=.098+Math.random()*.074;
    }
   }
   lastPop=t;
  }
  lastLoad=c.throttle;
  boost+=((spec.turbo?c.throttle*clamp((rpm-.14)*2.25):0)-boost)*(1-Math.exp(-dt*(c.throttle>.5?5.5:17)));
  set(spool.gain,boost*.48,.09);
  const cut=t<shift||revs>limit*.993&&t% .103<.045;
  if(t<blip)revs+=960*Math.sin((blip-t)*Math.PI/.205);
  const load=t<blip?.8:cut?0:c.throttle;
  const level=(age<.42?.035:cut?.38:.56+.89*load+.14*rpm);
  engine.play(Math.max(idle,revs),load,level,w.pitch);
  set(master.gain,mute?0:.72,.02);
  set(water.frequency,c.world===3?510:15500,.12);
  set(pipe.frequency,1150+rpm*650+w.filter*load*2.8,.035);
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
 const engines=new Map();
 function remote(slot,car,distance,world){
  if(!ctx)return;
  let other=engines.get(slot);
  const t=ctx.currentTime,index=vehicleIndex(car?.vehicle);
  if(!car){
   if(other){other.level.gain.setTargetAtTime(0,t,.02);other.sound?.stop();engines.delete(slot)}
   return;
  }
  if(!other||other.index!==index){
   other?.sound?.stop();
   const level=gain(buses.engine);
   other={index,level,t,distance};
   engines.set(slot,other);
   prepare(ctx,index).then(bank=>{
    if(engines.get(slot)===other)other.sound=voice(ctx,bank,index,filter(level,'lowpass',2400,.68));
   }).catch(()=>engines.delete(slot));
  }
  if(!other.sound)return;
  const radial=clamp((distance-other.distance)/Math.max(.008,t-other.t),-72,72);
  other.t=t;other.distance=distance;
  other.level.gain.setTargetAtTime(car.opacity*(.32+.53*car.throttle)/(1+(distance/14)**2),t,.048);
  other.sound.play(car.rpm,car.throttle,1,worlds[world].pitch*343/(343+radial));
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
 return {start,select,preview,ignite,volume,volumes,play,remote,traffic,sirens};
}
