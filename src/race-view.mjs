import * as T from 'three';
import {choices,changeMap} from './slide-menu.mjs?v=7b3f56962545';
import {classic,pose,roads} from './maps/routes.mjs?v=7b3f56962545';
import {courses,run,ranking} from './race.mjs?v=7b3f56962545';
import {opponents} from './rivals.mjs?v=7b3f56962545';
import {results,resultKeys,cruise} from './results.mjs?v=7b3f56962545';
import {board} from './positions.mjs?v=7b3f56962545';
import {loadCar} from './model.mjs?v=7b3f56962545';
import {vehicles} from './engines.mjs?v=7b3f56962545';
import {reset,step} from './drive.mjs?v=7b3f56962545';
const $=id=>document.getElementById(id);
const stamp=ms=>Math.floor(ms/60000)+':'+(ms/1000%60).toFixed(3).padStart(6,'0');

function markers(scene){
 const geometry=new T.BoxGeometry(),groups=[];
 for(let i=0;i<3;i++){
  const group=new T.Group(),mat=new T.MeshBasicMaterial({transparent:true,opacity:[.91,.39,.18][i],fog:false});
  for(let j=0;j<4;j++)group.add(new T.Mesh(geometry,mat));
  group.visible=false;scene.add(group);groups.push(group);
 }
 return r=>groups.forEach((group,i)=>{
  const p=r?.route.gates[r.next+i];
  group.visible=!!p;
  if(!p||group.userData.at===p)return;
  group.userData.at=p;
  group.position.set(p.x,p.y,p.z);group.rotation.y=-p.heading;
  const [a,b,top,line]=group.children;
  a.material.color.setHex(p===r.route.gates.at(-1)?0xff773a:0x1be6ff).multiplyScalar(2);
  for(const post of [a,b]){
   post.position.set((post===a?-1:1)*p.width,3.6,0);post.scale.set(.24,9,.3);
  }
  top.position.y=8;top.scale.set(p.width*2,.28,.3);
  line.position.y=.09;line.scale.set(p.width*2,.07,.55);
 });
}

export function racing(c,profile,scene,placed){
 let guest=profile.action==='join';
 const online=profile.action!=='solo',mark=markers(scene);
 const ui=document.createElement('section');ui.id='racing';
 ui.innerHTML=`
  <button id="raceMenu"><kbd>Y</kbd> Yarış</button>
  <section id="split" hidden><strong></strong><span></span><small></small></section>
  <div id="countdown" hidden></div>
  <aside id="entry" hidden>
   <header><h1>${online?'Oda yarışı':'Sokak yarışı'}</h1><button id="back" aria-label="Kapat">×</button></header>
   <p id="raceInfo">${guest?'Rotayı oda kurucusu seçer. Yarış başladığında otomatik olarak ızgaraya geçersin.':online?'Başlattığında odadaki sürücüler başlangıç çizgisine geçer.':'Kontrol kapılarından sırayla geç. R son kapıya döndürür.'}</p>
   <div id="choices">
    <label><input type="radio" name="course" checked> Kısa <small>1,5 km · Düzlük</small></label>
    <label><input type="radio" name="course"> Virajlı <small>${classic?'3,2 km · Orman ve dağ':'3,8 km · Yıldız Geçidi'}</small></label>
    <label><input type="radio" name="course"> Uzun <small>${classic?'7,8':'8,5'} km · Tam tur</small></label>
    <label id="levelRow">Zorluk<select id="raceLevel"><option>Rahat</option><option selected>Normal</option><option>Usta</option></select></label>
    <label id="botRow">Rakip<select id="raceBots">${Array.from({length:8},(_,i)=>'<option value="'+i+'" '+(i===5?'selected':'')+'>'+(i||'Zamana karşı')+'</option>').join('')}</select></label>
    <label>Trafik<input id="raceTraffic" type="checkbox" checked></label>
    <label>Polis<input id="racePolice" type="checkbox"></label>
    <button id="goRace">Yarışı başlat</button>
   </div>
  </aside>
  <aside id="finish" hidden>
   <header><h1>Yarış sonucu</h1><small></small></header>
   <div id="standings"></div>
   <footer><button id="freeDrive">Açık dünyaya dön</button><button id="otherRace">Parkur değiştir</button><button id="otherCar">Arabayı değiştir</button><button id="again">Tekrar</button></footer>
  </aside>`;
 document.body.append(ui);
 const leaders=board(ui);
 $('levelRow').hidden=$('botRow').hidden=online;
 let group,models=[];
 function discard(){
  group?.dispose();group=null;c.rivals=[];leaders();
  for(const m of models)m.root.visible=false;
 }
 const menu=document.createElement('details'),invite=document.createElement('button');
 menu.className='slideEntry';menu.innerHTML='<summary>Drift Yarışı</summary>';const config=choices(menu);
 const go=document.createElement('button');go.textContent='Drift parkuruna git';go.type='button';menu.append(go);$('choices').append(menu);
 invite.id='slideInvite';invite.hidden=true;ui.append(invite);
 go.onclick=async()=>{
  if(guest)return;
  profile.remember();const code=config.value();
  if(c.raceNet)await c.raceNet.send({op:'slides',code});
  changeMap(code,profile);
 };
 const portals=[];
 if(!classic)for(const [i,[r,s]] of [[roads.bulvar,220],[roads.avrupa,495],[roads.neon1,128],[roads.koy,626]].entries()){
  const p=pose(r,s),o=new T.Mesh(new T.TorusGeometry(5.6,.32,8,48),new T.MeshBasicMaterial({color:0x36e6de}));
  o.material.color.multiplyScalar(3);o.position.set(p.x,p.y+.6,p.z);o.rotation.y=-p.heading;scene.add(o);portals.push({i,p,o});
 }
 function approach(){
  if(classic||guest||c.race)return;
  const hit=portals.find(({p})=>Math.hypot(p.x-c.x,p.z-c.z)<50);
  $('raceMenu').textContent=hit?'Y: Drift Yarışı':'Y · Yarış';
  if($('entry').hidden){menu.open=!!hit;if(hit)config.select(hit.i)}
 }
 $('choices').hidden=guest;$('again').hidden=guest;
 c.promote=()=>{
  if(!guest||!c.raceNet?.order)return;
  guest=false;profile.action='host';$('choices').hidden=$('again').hidden=false;
  $('raceInfo').textContent='Artık yarış rotasını sen seçebilirsin.';
 };
 let rows=[],mine,previous,seq=0,sent=-Infinity,lastStart=-Infinity,paint=-Infinity;
 const now=()=>c.roadTime*1000;
 let record=false;
 function toggle(){
  if(c.race){leave();return}
  $('entry').hidden=!$('entry').hidden;
 }
 function leave(){
  if(!c.race)return;
  if(!mine.time)c.raceNet?.send({op:'leave',start:c.race.start});
  discard();c.race=null;mark(null);
  c.spawnCars=previous.traffic;c.law.configure(previous.police);
  $('police').disabled=false;$('tips').hidden=false;
  $('split').hidden=$('countdown').hidden=$('finish').hidden=true;
  $('raceMenu').textContent='Y · Yarış';$('raceMenu').hidden=false;
 }
 function enter(msg){
  discard();
  const net=c.raceNet,self=net?.self||'local';
  if(!c.race)previous={traffic:c.spawnCars,police:c.law.mode};
  record=false;
  rows=msg.ids.map(id=>({id,vehicle:id===self?c.vehicle:net?.peers.get(id)?.last.vehicle,name:id===self?profile.name:net?.peers.get(id)?.last.name||'Sürücü',next:1,time:0,metres:0,out:false,seq:0}));
  mine=rows.find(p=>p.id===self);
  seq=0;sent=paint=-Infinity;lastStart=msg.start;
  c.law.configure('off');c.spawnCars=msg.traffic;
  c.race=run(courses[msg.route],rows.indexOf(mine),msg.start);
  reset(c,true);placed();
  if(!online){
   group=opponents(c.race.route,+$('raceBots').value,$('raceLevel').selectedIndex,c.sim);
   c.rivals=group.bots;
   for(const [i,r] of group.bots.entries()){
    rows.push(r);const model=models[i];model.root.visible=true;model.color(r.color);r.model=model;
   }
  }
  if(msg.police)c.law.configure('normal');
  $('police').disabled=true;
  $('entry').hidden=$('tips').hidden=$('finish').hidden=true;
  $('raceMenu').textContent='Y · Ayrıl';$('raceMenu').hidden=false;
  $('split').hidden=false;
 }
 async function start(){
  if(guest||c.race&&!mine.time)return;
  const net=c.raceNet;
  if(online&&!net){$('raceInfo').textContent='Oda bağlantısı hazırlanıyor. Birazdan tekrar dene.';return}
  if(!online){
   $('goRace').disabled=true;
   try{const n=+$('raceBots').value;models=await Promise.all(Array.from({length:Math.max(n,models.length)},async(_,i)=>{if(models[i])return models[i];const m=await loadCar(scene,vehicles[(i+1)%4].url,1+i%5);m.root.visible=false;return m}))}finally{$('goRace').disabled=false}
  }
  const msg={op:'grid',route:[...document.getElementsByName('course')].findIndex(b=>b.checked),
   traffic:$('raceTraffic').checked,police:$('racePolice').checked,start:Math.round(now()+3200),
   ids:net?[net.self,...net.peers.keys()]:['local']};
  net?.send(msg);enter(msg);
 }
 c.raceLeft=id=>{const row=rows.find(p=>p.id===id);if(row&&!row.time)row.out=true};
 c.raceMessage=(msg,id)=>{
  const net=c.raceNet,peer=net?.peers.get(id),r=c.race;
  if(msg?.op==='slides'&&guest&&peer&&net.leader===id&&typeof msg.code==='string'&&/^[0-3][01][0-7]$/.test(msg.code)){
   profile.redirect?.(msg.code);
   invite.hidden=false;invite.textContent='Drift yarışına katıl';invite.onclick=()=>{profile.remember();changeMap(msg.code,profile)};return;
  }
  if(!peer||!Number.isSafeInteger(msg?.start))return;
  if(msg.op==='grid'){
   const ids=msg.ids;
   if(!guest||net.leader!==id||msg.start<=lastStart||msg.start<now()-500||msg.start>now()+5000||
      !Array.isArray(ids)||ids[0]!==id||ids.length>6||new Set(ids).size!==ids.length||
      !ids.includes(net.self)||!ids.every(v=>typeof v==='string'&&v.length<=128)||
      !Number.isInteger(msg.route)||!courses[msg.route]||typeof msg.police!=='boolean'||typeof msg.traffic!=='boolean')return;
   enter(msg);return;
  }
  if(!r||msg.start!==r.start)return;
  const p=rows.find(p=>p.id===id);
  if(!p||p.out||p.time)return;
  if(msg.op==='leave'){c.raceLeft(id);return}
  if(msg.op!=='split'||!Number.isSafeInteger(msg.seq)||msg.seq<=p.seq||
    !Number.isInteger(msg.next)||msg.next<p.next||msg.next>r.route.gates.length||
    !Number.isFinite(msg.m)||msg.m<0||msg.m>r.route.length+.01||
    !Number.isSafeInteger(msg.time)||msg.time<0||msg.time>Math.max(0,now()-r.start)+500||
    Boolean(msg.time)!==(msg.next===r.route.gates.length)||
    !msg.time&&performance.now()-p.last<30)return;
  Object.assign(p,{seq:msg.seq,next:msg.next,metres:msg.m,time:msg.time,last:performance.now(),name:peer.last.name});
 };
 $('raceMenu').onclick=$('back').onclick=toggle;
 $('goRace').onclick=$('again').onclick=start;
 $('freeDrive').onclick=leave;
 $('otherRace').onclick=()=>{leave();toggle()};
 $('otherCar').onclick=()=>{leave();window.ui.ac('esc');window.ui.ac('garaj')};
 resultKeys($('finish'),$('again'));
 function tick(){
  const r=c.race;
  if(!r)return;
  group?.tick(step,now()-r.start,c,c.spawnCars?c.cars:[]);
  if(r.time)return;
  r.step(c,now());
  Object.assign(mine,{speed:c.speed,next:r.next,metres:r.metres,time:r.time});
  if(online&&(r.time||now()-sent>=100)){
   sent=now();c.raceNet?.send({op:'split',start:r.start,seq:++seq,next:r.next,m:r.metres,time:r.time});
  }
 }
 function draw(){
  approach();
  const r=c.race;if(!r)return;
  mark(r);
  const elapsed=now()-r.start,order=ranking(rows);
  for(const bot of group?.bots||[]){
   bot.model.root.visible=Math.hypot(bot.x-c.x,bot.z-c.z)<350;
   if(bot.model.root.visible)bot.model(bot,0,5);
  }
  const g=r.route.gates[r.next];
  if(elapsed>0&&!r.time)leaders(order,mine,null,r.route.length-r.metres,g&&c.speed>5&&Math.cos(c.course-g.heading)<-.4,r.route===courses[2]);
  else leaders();
  const counter=$('countdown');
  counter.hidden=elapsed>=750;
  if(!counter.hidden)counter.textContent=elapsed>=0?'BAŞLA':Math.min(3,Math.ceil(-elapsed/1000));
  const split=$('split');
  split.children[0].textContent=(order.indexOf(mine)+1)+' / '+order.length;
  split.children[1].textContent=stamp(r.time||Math.max(0,Math.floor(elapsed)));
  split.children[2].textContent=Math.ceil(r.route.length-r.metres)+' m';
  if(!r.time)return;
  if(elapsed-r.time<950){counter.hidden=false;counter.textContent=(order.indexOf(mine)+1)+'. OLDUN';return}
  if(now()-paint<150)return;
  paint=now();
  $('finish').hidden=false;$('raceMenu').hidden=true;
  $('again').disabled=false;
  const table=results(order,mine,'chill.race.best.'+r.route.name,null,stamp);
  record||=table.record;
  $('finish').querySelector('h1').textContent=(order.indexOf(mine)+1)+'. OLDUN';
  $('finish').querySelector('small').textContent=table.best+(record?' · Yeni rekor':'');
  $('standings').replaceChildren(table.view);
 }
 return {toggle,tick,draw,auto:()=>{
   const r=c.race;
   if(!r?.time)return null;
   const {r:road,s}=c.near;
   return cruise(c,pose(road,s+Math.max(10,c.speed*.51),road.loop?5.5:0));
  },grid:()=>c.race?Math.max(0,(c.race.start-now())/3200):0,blocked:()=>c.race&&(now()<c.race.start||c.race.time>0)};
}
