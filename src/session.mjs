import {packMods,unpackMods,stock} from './mods.mjs?v=8ea934e8b0e3';
import {pack,motion,readMotion,packWrecks,unpackWrecks} from './wire.mjs?v=8ea934e8b0e3';
import {wrecks,receiveWrecks} from './traffic.mjs?v=8ea934e8b0e3';
import {Stream,clock,snapshot,distance,rendezvous} from './sync.mjs?v=8ea934e8b0e3';
import {peerView} from './peers.mjs?v=8ea934e8b0e3';
import {dial} from './room.mjs?v=8ea934e8b0e3';

const $=id=>document.getElementById(id);
export function session(profile,c,scene,audio,place){
 const {code}=profile,host=profile.action==='host';
 if(c.traffic||c.open)c.seed=parseInt(code,36)>>>0;
 const identity={name:profile.name,color:profile.color,vehicle:profile.vehicle,joinOrder:host?1:0};
 // Use an epoch for traffic only. It continues while the other tab loads
 // shaders, independently of the local player's fixed-step accumulator.
 let origin=clock()-c.roadTime*1000;
 if(c.open||c.slides||c.pass)c.roadClock=now=>Math.max(0,(now-origin)*.001);
 if(c.open||c.traffic)c.roadUsers=()=>[c,...[...peers.values()].filter(s=>!s.last.away&&clock()-s.received<500).map(s=>s.last)];
 const pending=new Map(),peers=new Map(),pool=[],roster=$('roster'),status=$('roomStatus');
 let leaving=false,keyframe=true,room,channel,probe,probeTime=0,damage,damageSeq=0,seq=0,attempt=0,timeout,joined=host,lastList=0,cycle=[],ready=false;
 $('social').hidden=false;
 $('roomCode').textContent=code;
 function copy(button,value,label){
  button.onclick=async()=>{
   try{
    await navigator.clipboard.writeText(value);
    button.textContent='Kopyalandı';
    setTimeout(()=>button.textContent=label,1500);
   }catch{
    const field=$('invite');field.value=value;field.hidden=false;
    field.select();field.onblur=()=>field.hidden=true;
   }
  };
 }
 copy($('roomCode'),code,code);copy($('copy'),(parent.fullDrive?parent:window).location.href,'Linki kopyala');
 function fail(message='Odaya ulaşılamadı. Linki ve internet bağlantını kontrol edip tekrar dene.'){
  clearTimeout(timeout);
  status.textContent=message;$('retry').hidden=false;
 }
 function count(){
  status.textContent=(1+peers.size)+' / 6 sürücü';
  $('retry').hidden=true;
 }
 let accessories,lastKit=profile.mods??stock;
 const finishes=new Map();
 function remove(id){
  finishes.delete(id);
  keyframe=true;pending.delete(id);
  const stream=peers.get(id);
  if(!stream)return;
  c.raceLeft?.(id);stream.view.clear();pool.push(stream.view);peers.delete(id);count();
  if(c.open&&c.raceNet?.leader===c.raceNet?.self)c.promote?.();
  if(!leaving)status.textContent=stream.last.name+' ayrıldı · '+(1+peers.size)+' / 6 sürücü';
  if(!peers.size&&!leaving)status.textContent='Odadaki son sürücüsün. Kod hâlâ geçerli.';
 }
 function receive(p,id){
  let stream=peers.get(id)||pending.get(id);
  if(!peers.has(id)&&peers.size>=5)return;
  if(!stream){
   if(pending.size>=5)return;
   stream=new Stream(true);pending.set(id,stream);
  }
  const away=stream.last?.away;
  if(!stream.accept(p,clock()))return;
  if(away&&!p.away)stream.back=clock();
  if((c.traffic||c.open||c.slides||c.pass)&&p.joinOrder>0&&(!identity.joinOrder||p.joinOrder<identity.joinOrder)){
   const earliest=Math.min(...[...peers.values()].map(s=>s.last.joinOrder||Infinity),p.joinOrder);
   if(earliest===p.joinOrder){
    const diff=p.roadTime+Math.max(0,clock()-stream.last.t)*.001-c.roadTime;
    if(c.open||c.slides||c.pass){
     const error=stream.last.t-p.roadTime*1000-origin;
     origin+=!joined||Math.abs(error)>1000?error:Math.max(-5,Math.min(5,error*.2));
    }else if(!joined||Math.abs(diff)>1)c.roadTime+=diff;
    else c.roadTime+=Math.max(-.005,Math.min(.005,diff*.15));
   }
  }
  if(!peers.has(id)){
   pending.delete(id);
   stream.mods=finishes.get(id)?.kit??stock;
   stream.view=pool.pop()||peerView(scene,peers.size+1,audio);
   keyframe=true;peers.set(id,stream);count();clearTimeout(timeout);
   if(!joined){
    joined=true;
    setTimeout(()=>{
     const members=[...peers].sort(([a],[b])=>a.localeCompare(b)).map(([,s])=>s.last);
     const ranks=members.map(p=>p.joinOrder).filter(Boolean);
     identity.joinOrder=Math.min(2**31,1+Math.max(0,...ranks));
     const first=members.find(p=>p.joinOrder===Math.min(...ranks))||members[0];
     if(first&&c.parked&&!c.race&&!c.pass)place(rendezvous(first),true,peers.size);
    },350);
   }
  }
 }
 function send(){
  if(identity.vehicle!==profile.vehicle||identity.color!==profile.color){identity.vehicle=profile.vehicle;identity.color=profile.color;keyframe=true}
  if(!channel||!ready)return;
  if(accessories&&profile.mods&&profile.mods!==lastKit){
   lastKit=profile.mods;accessories.send(packMods(lastKit)).catch(()=>{});
  }
  if(damage&&seq%2===0){
   const list=wrecks(c),n=peers.size>3?2:5;
   const batch=Array.from({length:Math.min(n,list.length)},(_,i)=>list[(damageSeq*n+i)%list.length]);
   if(batch.length)damage.send(packWrecks(++damageSeq,batch)).catch(()=>{});
  }
  const now=clock();
  for(const [id,s] of peers)if(now-s.received>15000&&!s.last.away)remove(id);
  if(peers.size&&now-probeTime>1000){
   probeTime=now;probe.send([now,0]).catch(()=>{});
  }
  const state=snapshot(c,identity,++seq,now,document.hidden);
  if(c.roadClock)state.roadTime=c.roadClock(now);
  channel.send(keyframe||seq%20===1||seq===10?pack(state):motion(state)).catch(()=>{});keyframe=false;
 }
 let police;
 async function connect(){
  keyframe=true;police?.close();police=null;
  const current=++attempt;
  clearTimeout(timeout);ready=false;channel=null;
  $('retry').hidden=true;status.textContent=host?'Oda kuruluyor…':'Bağlanıyor…';
  timeout=setTimeout(()=>{if(!peers.size&&(!host||!ready))fail()},15000);
  try{
   if(room){await room.leave();room=null}
   for(const id of [...peers.keys()]){const s=peers.get(id);s.view.clear();pool.push(s.view);peers.delete(id)}
   pending.clear();
   room=profile.room||(await dial(code,'join')).room;
   profile.room=null;
   if(current!==attempt)return;
   room.onError(error=>{
    if(current!==attempt||peers.size)return;
    if(error.code==='room-full')fail('Oda dolu. En fazla 6 sürücü katılabilir. Yer açılınca tekrar dene.');
    if(error.code==='relay-failed')fail('Eşleştirme ağına ulaşılamadı. Bağlantını kontrol edip tekrar dene.');
   });
   if(c.traffic||c.open){
    damage=room.makeAction('wrecks');
    damage.onMessage((bytes,{peerId})=>{
     const data=unpackWrecks(bytes);
     const s=peers.get(peerId),now=performance.now();
     if(!s||current!==attempt||!Array.isArray(data)||data.length!==2||
        !Number.isSafeInteger(data[0])||data[0]<=(s.wreckSeq||0)||now-s.wreckTime<28)return;
     s.wreckTime=now;s.wreckSeq=data[0];receiveWrecks(c,data[1],peerId,now);
    });
   }
   if(c.open&&c.law){
    const {policeLink}=await import('./police-net.mjs?v=8ea934e8b0e3');
    if(current!==attempt)return;
    police=policeLink(room,c,peers);
   }
   probe=room.makeAction('clock');
   probe.onMessage((msg,{peerId})=>{
    if(current!==attempt||!Array.isArray(msg)||msg.length!==2||!msg.every(v=>Number.isFinite(v)&&v>=0&&v<1e13))return;
    const s=peers.get(peerId),now=clock();
    if(!s)return;
    if(msg[1]===0){
     if(now-(s.replyTime||0)<500)return;
     s.replyTime=now;probe.send([msg[0],now],{target:peerId}).catch(()=>{});
    }else if(msg[0]===probeTime&&s.lastProbe!==probeTime){
     s.lastProbe=probeTime;s.sync(probeTime,msg[1],now);
    }
   });
   const race=c.open||c.slides||c.pass?room.makeAction('race'):null;
   race?.onMessage((data,{peerId})=>{
    if(current===attempt&&peers.has(peerId))c.raceMessage?.(data,peerId);
   });
   channel=room.makeAction('car');
   channel.onMessage((data,{peerId})=>{if(current===attempt){const p=readMotion(data,peers.get(peerId)?.last);if(p)receive(p,peerId)}});
   finishes.clear();
   accessories=room.makeAction('trim');
   accessories.onMessage((bytes,{peerId})=>{
    if(current!==attempt||(!finishes.has(peerId)&&finishes.size>=6))return;
    const now=performance.now(),old=finishes.get(peerId);
    if(old&&now-old.time<100)return;
    const kit=unpackMods(bytes);
    finishes.set(peerId,{time:now,kit});
    const peer=peers.get(peerId);
    if(peer)peer.mods=kit;
   });
   room.onPeerJoin(({peerId})=>{
    if(current!==attempt)return;
    keyframe=true;accessories.send(packMods(lastKit),{target:peerId}).catch(()=>{});
   });
   room.onPeerLeave(({peerId})=>{if(current===attempt)remove(peerId)});
   await room.ready;
   if(current!==attempt)return;
   if(race){
    const {peerId}=await room.getSelf();
    if(current!==attempt)return;
    c.raceNet={self:peerId,get leader(){
     const list=[[peerId,identity.joinOrder||Infinity],...[...peers].map(([id,s])=>[id,s.last.joinOrder||Infinity])];
     return list.sort(([a,x],[b,y])=>x-y||a.localeCompare(b))[0][0];
    },get order(){return identity.joinOrder},peers,send:msg=>race.send(msg).catch(()=>{})};
   }
   ready=true;if(host||peers.size){clearTimeout(timeout);count()}
  }catch(err){if(current===attempt){clearTimeout(timeout);fail();console.warn(err.message)}}
 }
 const metres=p=>c.park||c.slides?Math.round(Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z)):distance(c.index,p.index);
 function list(now){
  function row(p,subtitle){
   const line=document.createElement('div'),dot=document.createElement('i'),text=document.createElement('b'),right=document.createElement('span');
   dot.style.background=p.color;text.textContent=p.name;right.textContent=subtitle;
   line.append(dot,text,right);return line;
  }
  const lines=[row(profile,'Sen · 0 ms')];
  for(const s of peers.values()){
   const p=s.last,away=p.away||now-s.received>1500;
   const latency=s.probes.length?Math.round(s.probes.at(-1).dt)+' ms':'… ms';
   lines.push(row(p,(away?'Uzakta':metres(p)+' m')+' · '+latency));
  }
  roster.replaceChildren(...lines);lastList=now;
 }
 function follow(){
  const now=clock();
  const ordered=[...peers.values()].filter(s=>!s.last.fall&&!s.last.away&&now-s.received<1500)
    .sort((a,b)=>metres(a.last)-metres(b.last));
  cycle=cycle.filter(s=>ordered.includes(s));
  if(!cycle.length)cycle=ordered;
  const friend=cycle.shift();
  if(friend)place(rendezvous(friend.last),false);
 }
 function update(cam,dt,tab){
  const now=clock();
  if(tab&&(roster.hidden||now-lastList>150))list(now);
  roster.hidden=!tab;
  if(peers.size)cam.updateMatrixWorld();
  for(const s of peers.values())s.view.update(s,now,c,cam,dt);
 }
 function style(world,n){for(const s of peers.values())s.view.style(world,n)}
 $('retry').onclick=connect;
 const timer=setInterval(send,50);
 document.addEventListener('visibilitychange',send);
 addEventListener('pagehide',()=>{leaving=true;clearInterval(timer);police?.close();room?.leave()},{once:true});
 connect();
 return {update,style,follow,positions:()=>[...peers.values()].map(p=>p.last)};
}
