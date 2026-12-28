import * as T from 'three';
import {choices,changeMap} from './slide-menu.mjs?v=2386f2d4c934';
import {classic,pose,roads} from './maps/routes.mjs?v=2386f2d4c934';
import {courses,run,ranking} from './race.mjs?v=2386f2d4c934';
import {reset} from './drive.mjs?v=2386f2d4c934';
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
   <header><h1>${online?'Oda yarışı':'Zamana karşı'}</h1><button id="back" aria-label="Kapat">×</button></header>
   <p id="raceInfo">${guest?'Rotayı oda kurucusu seçer. Yarış başladığında otomatik olarak ızgaraya geçersin.':online?'Başlattığında odadaki sürücüler başlangıç çizgisine geçer.':'Kontrol kapılarından sırayla geç. R son kapıya döndürür.'}</p>
   <div id="choices">
    <label><input type="radio" name="course" checked> Kısa <small>1,5 km · Düzlük</small></label>
    <label><input type="radio" name="course"> Virajlı <small>${classic?'3,2 km · Orman ve dağ':'3,8 km · Yıldız Geçidi'}</small></label>
    <label><input type="radio" name="course"> Uzun <small>${classic?'7,8':'8,5'} km · Tam tur</small></label>
    <label>Trafik<input id="raceTraffic" type="checkbox" checked></label>
    <label>Polis<input id="racePolice" type="checkbox"></label>
    <button id="goRace">Yarışı başlat</button>
   </div>
  </aside>
  <aside id="finish" hidden>
   <header><h1>Yarış sonucu</h1><small></small></header>
   <div id="standings"></div>
   <footer><button id="freeDrive">Serbest sürüş</button><button id="again">Tekrar</button></footer>
  </aside>`;
 document.body.append(ui);
 const menu=document.createElement('details'),invite=document.createElement('button');
 menu.className='slideEntry';menu.innerHTML='<summary>Drift Yarışı</summary>';const config=choices(menu);
 const go=document.createElement('button');go.textContent='Drift parkuruna git';go.type='button';menu.append(go);$('choices').append(menu);
 invite.id='slideInvite';invite.hidden=true;ui.append(invite);
 go.onclick=async()=>{
  if(guest)return;
  const code=config.value();
  if(c.raceNet)await c.raceNet.send({op:'slides',code});
  changeMap(code,profile);
 };
 const portals=[];
 if(!classic)for(const [i,[r,s]] of [[roads.bulvar,220],[roads.avrupa,495],[roads.neon1,128],[roads.koy,626]].entries()){
  const p=pose(r,s),o=new T.Mesh(new T.TorusGeometry(4.7,.15,8,48),new T.MeshBasicMaterial({color:0x36e6de}));
  o.position.set(p.x,p.y+.12,p.z);o.rotation.y=-p.heading;scene.add(o);portals.push({i,p,o});
 }
 function approach(){
  if(classic||guest||c.race)return;
  const hit=portals.find(({p})=>Math.hypot(p.x-c.x,p.z-c.z)<25);
  $('raceMenu').textContent=hit?'Y · Drift Yarışı':'Y · Yarış';
  if(hit&&$('entry').hidden){config.select(hit.i);menu.open=true}
 }
 $('choices').hidden=guest;$('again').hidden=guest;
 c.promote=()=>{
  if(!guest||!c.raceNet?.order)return;
  guest=false;profile.action='host';$('choices').hidden=$('again').hidden=false;
  $('raceInfo').textContent='Artık yarış rotasını sen seçebilirsin.';
 };
 let rows=[],mine,previous,seq=0,sent=-Infinity,lastStart=-Infinity,paint=-Infinity;
 const now=()=>c.roadTime*1000;
 const done=()=>rows.every(p=>p.out||p.time);
 function toggle(){
  if(c.race){leave();return}
  $('panel').hidden=true;$('entry').hidden=!$('entry').hidden;
 }
 function leave(){
  if(!c.race)return;
  if(!mine.time)c.raceNet?.send({op:'leave',start:c.race.start});
  c.race=null;mark(null);
  c.spawnCars=previous.traffic;c.law.configure(previous.police);
  $('police').disabled=false;$('tips').hidden=false;
  $('split').hidden=$('countdown').hidden=$('finish').hidden=true;
  $('raceMenu').textContent='Y · Yarış';$('raceMenu').hidden=false;
 }
 function enter(msg){
  const net=c.raceNet,self=net?.self||'local';
  if(!c.race)previous={traffic:c.spawnCars,police:c.law.mode};
  rows=msg.ids.map(id=>({id,name:id===self?profile.name:net?.peers.get(id)?.last.name||'Sürücü',next:1,time:0,metres:0,out:false,seq:0}));
  mine=rows.find(p=>p.id===self);
  seq=0;sent=paint=-Infinity;lastStart=msg.start;
  c.law.configure('off');c.spawnCars=msg.traffic;
  c.race=run(courses[msg.route],rows.indexOf(mine),msg.start);
  reset(c,true);placed();
  if(msg.police)c.law.configure('normal');
  $('police').disabled=true;
  $('entry').hidden=$('panel').hidden=$('tips').hidden=$('finish').hidden=true;
  $('raceMenu').textContent='Y · Ayrıl';$('raceMenu').hidden=false;
  $('split').hidden=false;
 }
 function start(){
  if(guest||c.race&&!done())return;
  const net=c.raceNet;
  if(online&&!net){$('raceInfo').textContent='Oda bağlantısı hazırlanıyor. Birazdan tekrar dene.';return}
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
   invite.hidden=false;invite.textContent='Drift yarışına katıl';invite.onclick=()=>changeMap(msg.code,profile);return;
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
 function tick(){
  const r=c.race;
  if(!r||r.time)return;
  r.step(c,now());
  Object.assign(mine,{next:r.next,metres:r.metres,time:r.time});
  if(online&&(r.time||now()-sent>=100)){
   sent=now();c.raceNet?.send({op:'split',start:r.start,seq:++seq,next:r.next,m:r.metres,time:r.time});
  }
 }
 function draw(){
  approach();
  const r=c.race;if(!r)return;
  mark(r);
  const elapsed=now()-r.start,order=ranking(rows);
  const counter=$('countdown');
  counter.hidden=elapsed>=750;
  if(!counter.hidden)counter.textContent=elapsed>=0?'BAŞLA':Math.min(3,Math.ceil(-elapsed/1000));
  const split=$('split');
  split.children[0].textContent=(order.indexOf(mine)+1)+' / '+order.length;
  split.children[1].textContent=stamp(r.time||Math.max(0,Math.floor(elapsed)));
  split.children[2].textContent=Math.ceil(r.route.length-r.metres)+' m';
  if(!r.time||now()-paint<150)return;
  paint=now();
  $('finish').hidden=false;$('raceMenu').hidden=true;
  $('again').disabled=!done();$('finish').querySelector('small').textContent=r.route.name;
  $('standings').replaceChildren(...order.map((p,i)=>{
   const line=document.createElement('div'),time=document.createElement('b');
   line.textContent=(i+1)+'.   '+p.name;
   time.textContent=p.out?'Ayrıldı':p.time?stamp(p.time):Math.ceil(r.route.length-p.metres)+' m kaldı';
   line.append(time);if(p===mine)line.className='mine';return line;
  }));
 }
 return {toggle,tick,draw,blocked:()=>c.race&&(now()<c.race.start||c.race.time>0)};
}
