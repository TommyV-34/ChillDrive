import {results,resultKeys,cruise} from './results.mjs?v=8ea934e8b0e3';
import {drive} from './drive.mjs?v=8ea934e8b0e3';
import {board} from './positions.mjs?v=8ea934e8b0e3';
import {loadCar} from './model.mjs?v=8ea934e8b0e3';
import {vehicles} from './engines.mjs?v=8ea934e8b0e3';
import {step,angle} from './drive.mjs?v=8ea934e8b0e3';
import {circuit,entrant,pilot,titles} from './slides.mjs?v=8ea934e8b0e3';
import {choices,changeMap} from './slide-menu.mjs?v=8ea934e8b0e3';
import {arena} from './slide-art.mjs?v=8ea934e8b0e3';

const $=id=>document.getElementById(id),score=r=>Math.floor(r.points+(r.chain?.points||0));
const names=['Pelin','Derin','İdil','Rüzgâr','Aras','Deniz','Sarp'];
const colors=['#88f9ed','#f6cb4a','#3739ce','#ec5356','#78b562','#eeeeec','#cf349e'];
export async function competition(c,profile,scene,cam){
 const [course,level,count]=[...profile.config].map(Number),path=circuit(course);
 let host=profile.action==='host',guest=profile.action==='join';
 const online=guest||host;
 function leader(exclude){
  const net=c.raceNet;
  if(!net)return;
  const members=[[net.self,net.order||Infinity]];
  for(const [id,p] of net.peers)if(id!==exclude)members.push([id,p.last.joinOrder||Infinity]);
  return members.sort(([a,x],[b,y])=>x-y||a.localeCompare(b))[0][0];
 }
 const art=arena(scene,path);
 const self=entrant(path,c.vehicle,profile.name,0,c,level);
 c.slides=true;c.race={};c.drift=true;
 const bots=await Promise.all(Array.from({length:count},async(_,i)=>{
  const v=(i+1)%4,r=entrant(path,v,names[i],i+1,null,level);
  r.color=colors[i];r.model=await loadCar(scene,vehicles[v].url,1+i%5);r.model.color(colors[i]);r.model.root.visible=false;
  // Keep the standby simulation separate from incoming render samples.
  r.display={...r.c,q:r.c.q.clone(),wheels:r.c.wheels.map(w=>({...w}))};
  return r;
 }));
 const others=new Map(),ui=document.createElement('div');ui.id='contest';
 ui.innerHTML=`<div id="runInfo"><small></small><strong></strong><span></span><b></b></div>
 <button id="slideY">Y　Yarış</button><div id="countdown"></div>
 <aside id="slideSetup"><small>İKİ TUR　 /　 DRİFT PUANI</small><h1>Drift Yarışı</h1>
 <p>Renkli virajlarda 1,5 kat puan. Dış çizgiye yaklaş, zinciri koru. Her 6 saniyede ve bölge çıkışında puan kasaya girer. Pist dışına çıkarsan açık puan ve çarpan silinir.</p>
 <div id="slideGrid"></div><p id="gridNote"></p>
 <button id="runSlide">Yarışı başlat</button><button id="toGarage">Açık dünyaya dön</button></aside>
 <aside id="slideFinish" hidden><small>DRİFT YARIŞI　 /　 SONUÇ</small><h1></h1><div class="resultRows"></div><button id="slideAgain">Tekrar</button><button id="slideBack">Parkur değiştir</button><button id="slideCar">Arabayı değiştir</button><button id="slideOpen">Açık dünyaya dön</button></aside>`;
 document.body.append(ui);const leaders=board(ui);$('tips').hidden=true;
 const cfg=choices($('slideGrid'),profile.config,online);
 const setup=$('slideSetup'),end=$('slideFinish'),info=$('runInfo'),counter=$('countdown');
 info.firstChild.textContent=titles[course]+'　/　'+(level?'Usta':'Rahat');
 let record=false,finished=0,paint=0,coast=0;
 let phase='ready',time=0,start=0,first=Infinity,serial=0,lastNet=-1;
 const all=()=>[self,...bots.map(r=>guest&&r.remote||r),...others.values()].sort((a,b)=>score(b)-score(a));
 function grid(at){
  record=false;finished=paint=0;start=at;time=serial=0;lastNet=-1;first=Infinity;phase='grid';others.clear();
  end.hidden=setup.hidden=true;counter.hidden=false;
  self.spawn(true);
  for(const r of bots){r.spawn(true);r.model.root.visible=true;r.sample=r.remote=null}
 }
 // A peer can receive a grid announcement before the host's first state
 // has established its identity and clock. Resend the same epoch during
 // countdown. Guests accept it only once, from the current leader.
 let announceAt=0;
 function announce(){
  c.raceNet.send({op:'grid',start});
  announceAt=performance.now()+550;
 }
 function begin(){
  if(guest||host&&!c.raceNet)return;
  if(!online&&cfg.value()!==profile.config){changeMap(cfg.value(),profile);return}
  const at=online?c.roadTime+3.4:3;
  grid(at);
  if(host)announce();
 }
 function toggle(){
  if(phase==='ready')return;
  if(self.done){phase='ready';setup.hidden=false;counter.hidden=end.hidden=true;return}
  if(guest){setup.hidden=!setup.hidden;return}
  if(host&&phase!=='over'){setup.hidden=!setup.hidden;return}
  phase='ready';setup.hidden=false;counter.hidden=end.hidden=true;
 }
 $('slideAgain').onclick=$('runSlide').onclick=begin;$('slideAgain').hidden=guest;
 $('slideY').onclick=$('slideBack').onclick=toggle;
 info.style.top=online?'14%':'5%';
 $('toGarage').onclick=()=>profile.returnOpen();
 $('runSlide').hidden=guest;
 $('slideCar').onclick=()=>profile.returnOpen(true);$('slideOpen').onclick=()=>profile.returnOpen();
 resultKeys(end,$('slideAgain'));
 function result(){
  if(!self.done)return;
  if(!online&&bots.every(r=>r.done))phase='over';
  end.hidden=false;counter.hidden=setup.hidden=true;
  const order=all(),table=results(order,self,'chill.slide.best.'+course+'.'+level,score,n=>n.toLocaleString('tr-TR')+' p');
  record||=table.record;
  end.querySelector('small').textContent=table.best+(record?' · Yeni rekor':'');
  end.querySelector('h1').textContent=(order.indexOf(self)+1)+'. OLDUN';
  end.querySelector('div').replaceChildren(table.view);
 }
 function stats(r){return [score(r),r.longest,Math.floor(r.top),+r.done]}
 const valid=a=>Array.isArray(a)&&a.length===4&&a.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=[1e9,1e5,1e9,1][i]);
 const values=([points,longest,top,done])=>({points,longest,top,done:!!done});
 c.raceMessage=(m,id)=>{
  const peer=c.raceNet?.peers.get(id),now=performance.now();
  if(!peer||!Number.isFinite(m?.start)||m.op==='pos'&&now-(peer.slideAt??-100)<26)return;
  peer.slideAt=now;
  const owner=guest&&id===leader();
  if(owner&&m.op==='grid'&&m.start>start&&Math.abs(m.start-c.roadTime)<6){grid(m.start);return}
  if(m.start!==start||!start)return;
  if(m.op==='stop'&&owner){result();return}
  if(m.op!=='pos'||!valid(m.stats))return;
  others.set(id,{vehicle:peer.last.vehicle,name:peer.last.name,...values(m.stats)});
  if(owner&&Array.isArray(m.bots)&&m.bots.length===count)for(let i=0;i<count;i++){
   const a=m.bots[i],r=bots[i];
   if(!Array.isArray(a)||a.length!==6||!valid(a[5])||!a.slice(0,5).every((x,j)=>Number.isFinite(x)&&Math.abs(x)<[560,350,4,100,3.15][j]))continue;
   r.sample=a;r.remote={vehicle:r.c.vehicle,name:r.name,...values(a[5])};
   if(Number.isFinite(m.first)&&m.first>=0&&m.first<=time+2)first=Math.min(first,m.first);
  }
 };
 c.raceLeft=id=>{
  others.delete(id);
  if(!guest||leader(id)!==c.raceNet.self)return;
  host=c.slideLeader=true;guest=false;
  $('runSlide').hidden=$('slideAgain').hidden=false;
  for(const r of bots)r.sample=r.remote=null;
  lastNet=-1;
 };
 function communicate(){
  if(!online||time-lastNet<.065||!start)return;
  lastNet=time;
  c.raceNet?.send({op:'pos',start,first:Number.isFinite(first)?first:null,stats:stats(self),bots:host?bots.map(r=>[r.c.x,r.c.z,r.c.yaw,r.c.speed,r.c.slip,stats(r)]):undefined});
 }
 function tick(buttons,settings){
  if(phase==='grid'){
   if(host&&c.raceNet&&performance.now()>=announceAt)announce();
   if(!online)start-=step;
   if((online?c.roadTime:0)>=start-1e-6)phase='run';
  }
  if(phase==='over'){coast+=Math.max(0,c.speed)*step;drive(c,cruise(c,path.at(coast+Math.max(8,c.speed*.46)),Math.min(25,Math.sqrt(11/Math.max(.001,Math.abs(path.k(coast+12)))))),settings);return}
  if(phase!=='run')return;
  time+=step;
  if(!self.done){
   self.move(buttons,settings);
   if(self.done){finished=time;coast=self.s}
  }else{
   coast+=Math.max(0,c.speed)*step;
   drive(c,cruise(c,path.at(coast+Math.max(8,c.speed*.46)),Math.min(25,Math.sqrt(11/Math.max(.001,Math.abs(path.k(coast+12)))))),settings);
  }
  // Deterministic fixed-step replicas can take over without a restart or a teleport.
  for(let i=0;i<count;i++){
   const r=bots[i];
   if(serial%8===0)r.keys=pilot(r,level,(i%5-2)*.014);
   r.move(r.keys);
  }
  serial++;
  communicate();
  if(!guest){
   if(first===Infinity&&(self.done||bots.some(r=>r.done)||[...others.values()].some(r=>r.done)))first=time;
   const complete=self.done&&bots.every(r=>r.done)&&(!host||others.size===c.raceNet.peers.size&&[...others.values()].every(r=>r.done));
   if(complete&&time-finished>.8&&end.hidden){
    if(host)c.raceNet.send({op:'stop',start});
    result();
   }
  }
 }
 function draw(dt){
  if(phase==='run'&&self.done){
   if(!online){
    const until=performance.now()+4;
    while(bots.some(r=>!r.done)&&performance.now()<until){
     for(const [i,r] of bots.entries())if(!r.done){
      if(serial%8===0)r.keys=pilot(r,level,(i%5-2)*.014);
      r.move(r.keys);
     }
     serial++;
    }
   }
   if(time-finished>.8&&time>paint){paint=time+.14;result()}
  }
  if(phase==='ready'||!setup.hidden){
   $('gridNote').textContent=guest?'Oda kurucusu başlatacak.':host?'Odadaki sürücü sayısı　'+(1+(c.raceNet?.peers.size||0)):'WASD　Sürüş　　 SPACE　El freni　　 R　Piste dön';
   if(host)$('runSlide').disabled=!c.raceNet;
  }
  if(phase==='grid')counter.textContent=Math.min(3,Math.ceil(start-(online?c.roadTime:0)));
  else if(phase==='run'){
   counter.hidden=self.done?time-finished>.8:time>1;counter.textContent=self.done?(all().indexOf(self)+1)+'. OLDUN':'BAŞLA';
   const order=all();leaders(order,self,score,2*path.L-self.s,Math.cos(self.c.course-path.at(self.s).heading)<-.4&&self.c.speed>4,self.s>=path.L);
   info.children[1].textContent=(1+order.indexOf(self))+' / '+order.length+'　　 TUR '+(self.s<path.L?1:2)+'/2';
   info.children[2].textContent=score(self).toLocaleString('tr-TR')+' puan　 ×'+self.chain.combo;
   info.children[3].textContent=self.done?'BİTİŞ':Math.abs(self.d)>path.width/2?'PİST DIŞI':self.edge?'DIŞ ÇİZGİ　 +%10':self.zone?'DRİFT BÖLGESİ　 ×1,5':'';
  }
  if(phase!=='run'||self.done)leaders();
  info.hidden=phase==='ready';
  for(const r of bots){
   const p=guest&&r.sample?r.display:r.c;
   if(guest&&r.sample){
    const [x,z,yaw,speed,slip]=r.sample;
    const mix=Math.hypot(p.x-x,p.z-z)>8?1:1-Math.exp(-21*dt);
    p.x+=(x-p.x)*mix;p.z+=(z-p.z)*mix;p.yaw+=angle(yaw-p.yaw)*mix;p.speed=speed;p.slip=slip;p.q.setFromAxisAngle({x:0,y:1,z:0},-p.yaw);
    for(const w of p.wheels)w.spin+=speed*dt/.34;
   }
   const dx=cam.position.x-c.x,dz=cam.position.z-c.z;
   const t=Math.min(1,Math.max(0,((p.x-c.x)*dx+(p.z-c.z)*dz)/Math.max(.01,dx*dx+dz*dz)));
   const gap=Math.hypot(p.x-c.x-t*dx,p.z-c.z-t*dz);
   p.opacity=.24+.76*Math.min(1,Math.max(0,(gap-1.55)/1.35));
   r.badgePose=p;r.model(p,course===2?.6:.08,0);
  }
 }
 return {grid:()=>phase==='grid'?(start-(online?c.roadTime:0))/3:0,self,path,bots,toggle,tick,draw,art,reset(){if(phase==='run'&&!self.done)self.spawn()}};
}
