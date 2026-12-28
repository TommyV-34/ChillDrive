import * as T from 'three';
import {route,passKeys} from './maps/pass.mjs?v=7b3f56962545';
import {createCar,drive,reset,step,defaults} from './drive.mjs?v=7b3f56962545';
import {vehicles} from './engines.mjs?v=7b3f56962545';
import {loadCar,soft} from './model.mjs?v=7b3f56962545';
import {scoring} from './score.mjs?v=7b3f56962545';

const labels=['Serbest iniş','Drift puanı','Arkadaşlarla iniş','Bot yarışı'];
const metres=s=>Math.max(0,Math.round(route.length-s))+' m';
const number=x=>Math.floor(x).toLocaleString('tr');
const time=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
function element(tag,parent,cls,text=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e;
}
async function car(scene,i,opposing=false){
 const v=(i+1)%4,model=await loadCar(scene,vehicles[v].url,i%5+1);
 const color=['#fda02c','#29abdc','#bf3f69','#c4e2cc','#808be4'][i%5];
 model.color(color);model.root.visible=false;
 const p=opposing?{vehicle:v,q:new T.Quaternion(),brake:0,front:0,wheels:[-1.39,1.39].flatMap(z=>[-.85,.85].map(x=>({x,z,travel:0,spin:0})))}:createCar(false,v);
 if(opposing)for(const side of [-1,1]){
  const flare=new T.Sprite(new T.SpriteMaterial({map:soft,color:new T.Color(5,4.4,3),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  flare.position.set(side*.62,.61,-2.5);flare.scale.set(2.7,1.25,1);model.root.add(flare);
 }
 return Object.assign(p,{color,model,name:['Ren','İpek','Haru','Mert','Sora'][i]});
}
export async function descentMode(c,scene,profile,home){
 const [mode,traffic,count,level]=profile.config.split('').map(Number);
 const friends=mode===2,scored=mode===1||friends,sections=route.bolumler;
 const bots=c.descentBots=await Promise.all(Array.from({length:mode===3?count:0},(_,i)=>car(scene,i)));
 const oncoming=traffic?await Promise.all([car(scene,1,true),car(scene,2,true)]):[];
 const hud=document.getElementById('hud'),panel=element('div',hud,'passHud');
 const title=element('small',panel,''),place=element('strong',panel,''),stat=element('div',panel,''),rank=element('div',panel,'passRank');
 const banner=element('button',hud,'passGo'),finish=element('div',hud,'passFinish');
 element('small',finish,'','DAĞDAN DENİZE   /   12,8 KM');
 const headline=element('h2',finish,''),table=element('div',finish,'passTable'),total=element('b',finish,'');
 const back=element('button',finish,'','Zirveye dön   ↵');
 const again=document.querySelector('[data-is=devam]').cloneNode(true);
 again.removeAttribute('data-is');again.querySelector('b').textContent='Baştan başla';
 document.querySelector('[data-is=devam]').after(again);
 const records=Array(8).fill(0),points=Array(7).fill(0),peers=new Map();
 let section=0,elapsed=0,startAt=0,finished=false,update=0,frame=0,local=0,send=0,version=0,oldBest=0;
 const recordKey='chill.touge.v1';
 try{const a=JSON.parse(localStorage.getItem(recordKey));records.forEach((_,i)=>{if(Number.isSafeInteger(a?.[i]))records[i]=a[i]})}catch{}
 const score=scoring(c,profile,null,value=>points[section]+=value),chain=score.drift;
 const sum=()=>Math.floor(points.reduce((a,b)=>a+b,chain.points));
 const net=()=>c.raceNet;
 const leader=()=>net()?.order>0&&net().leader===net().self;
 const now=()=>c.roadClock?c.roadTime:local;
 function store(i,value){
  records[i]=Math.max(records[i],Math.floor(value));
  try{localStorage.setItem(recordKey,JSON.stringify(records))}catch{}
 }
 function begin(epoch=0){
  version=epoch;startAt=friends?(epoch||Infinity):mode===3?now()+3:0;
  finished=false;finish.hidden=true;elapsed=frame=section=update=0;points.fill(0);chain.clear();peers.clear();
  c.safe=0;reset(c,true,1,friends?(leader()?-1.2:1.2):0);home();
  c.race=mode?{pass:true}:null;
  bots.forEach((p,i)=>{
   p.safe=0;reset(p,true,1,i%2?-1.42:1.42);
   p.end=0;p.input=null;p.wait=.4*i;p.idle=0;
  });
 }
 begin();
 function restart(){
  if(friends&&!leader())return;
  begin(friends?Math.round((now()+4)*1000)/1000:0);send=0;ui.ac('oyun');
 }
 again.onclick=back.onclick=restart;
 banner.onclick=()=>{if(friends&&!version&&net()?.peers.size)restart()};
 addEventListener('keydown',e=>{
  if(ui.durum()!=='oyun'||e.repeat)return;
  if((finished&&e.code==='Enter')||friends&&!version&&net()?.peers.size&&e.code==='KeyY'){e.preventDefault();restart()}
 });
 if(friends)c.raceLeft=id=>peers.delete(id);
 if(friends)c.raceMessage=(packet,id)=>{
  if(!Array.isArray(packet)||packet.length!==4||packet[0]!=='pass')return;
  const [,epoch,value,done]=packet;
  if(!Number.isSafeInteger(epoch)||epoch<0||epoch>1e11||!Number.isSafeInteger(value)||value<0||value>1e9||typeof done!=='boolean')return;
  const v=epoch/1000;
  if(id===net()?.leader&&v>version&&v<now()+8)begin(v);
  if(version===v)peers.set(id,{value,done});
 };
 function rows(){
  const list=[{name:profile.name,s:c.index*2,end:finished?elapsed:0,value:sum(),done:finished}];
  if(friends)for(const [id,p] of net()?.peers||[])list.push({name:p.last.name,value:0,...peers.get(id)});
  for(const p of bots)list.push({name:p.name,s:p.index*2,end:p.end});
  list.sort((a,b)=>friends?b.value-a.value:(a.end||Infinity)-(b.end||Infinity)||b.s-a.s);
  return list.map((p,i)=>(i+1)+'.  '+p.name+'    '+(friends?number(p.value)+(p.done?' ✓':''):p.end?time(p.end):metres(p.s))).join('\n');
 }
 function end(){
  finished=true;finish.hidden=false;chain.clear(true);
  oldBest=records[7];
  if(scored){store(section,points[section]);store(7,sum())}
  headline.textContent=scored?'İniş puanı  ·  '+number(sum()):'Dalgakıran  ·  '+time(elapsed);
  table.replaceChildren();
  if(scored)sections.forEach(({ad},i)=>{
   element('span',table,'',ad);element('b',table,'',number(points[i]));element('span',table,'','En iyi  '+number(records[i]));
  });
 }
 function tick(){
  if(!window.playing)return;
  local+=step;
  if(friends&&net()&&now()>=send){
   send=now()+.18;net().send(['pass',Math.round(version*1000),sum(),finished]);
  }
  if(now()<startAt)return;
  if(!finished){
   if(friends)elapsed=Math.max(0,now()-startAt);
   else if(!c.parked||mode===3)elapsed+=step;
  }
  frame++;
  for(let i=0;i<bots.length;i++){
   const p=bots[i];
   if(p.end||(p.wait-=step)>0)continue;
   if(!p.input||frame%8===1)p.input=passKeys(p,[18,24,31][level]+i*.34,false,i%2?-.92:.92);
   drive(p,p.input,defaults);
   p.idle=p.speed<1?p.idle+step:0;
   if(p.idle>3){reset(p);p.idle=0}
   if(p.index*2>=route.length-4)p.end=frame*step;
  }
  if(finished)return;
  const next=route.b[c.index];
  if(next>section){
   if(scored){chain.clear(true);store(section,points[section])}
   section=next;
  }
  if(scored&&next===section){
   score.tick(step);
   if(chain.remaining>0&&(chain.elapsed+=step)>=6)chain.deposit();
  }else chain.clear();
  if(c.index*2>=route.length-4)end();
 }
 function show(p,s){
  const d=Math.hypot(p.x-c.x,p.z-c.z);
  p.model.root.visible=d<182&&Math.abs(c.index*2-s)<240;
  if(p.model.root.visible){p.opacity=Math.min(1,.14+d/6,(182-d)/28);p.model(p,1,0)}
 }
 function draw(){
  for(const bot of bots)show(bot,bot.index*2);
  for(const [i,p] of oncoming.entries()){
   const period=680,base=310+i*329-(now()*14)%period;
   const s=base+Math.round((c.index*2-base)/period)*period;
   if(s<0||s>route.length){p.model.root.visible=false;continue}
   const a=route.pose(s),h=route.pose(s,-a.width*.24);
   Object.assign(p,{x:h.x,y:h.y,z:h.z,index:Math.round(s/2),speed:14,yaw:h.heading+Math.PI});
   p.q.setFromEuler(new T.Euler(-Math.atan(h.slope),-p.yaw,0,'YXZ'));
   for(const w of p.wheels)w.spin=-s/.344;
   show(p,s);
  }
  if(performance.now()<update)return;
  update=performance.now()+90;
  const remain=startAt-now(),sec=sections[section];
  banner.hidden=remain<=0;banner.disabled=!(friends&&!version&&leader()&&net()?.peers.size);
  if(!banner.hidden)banner.textContent=!version&&friends?(leader()?(net()?.peers.size?'Y  ·  Birlikte başla':'Arkadaş bekleniyor'):'Başlangıç bekleniyor'):String(Math.ceil(remain));
  again.disabled=friends&&!leader();back.disabled=again.disabled;
  if(friends)back.textContent=back.disabled?'Oda lideri yeniden başlatabilir':'Birlikte zirveye dön  ↵';
  panel.hidden=finished&&!friends&&mode!==3;
  title.textContent=labels[mode]+'    /    '+(section+1)+' · 7';
  place.textContent=sec.ad;
  stat.textContent=metres(c.index*2)+'  ·  '+time(elapsed)+(scored?'\n'+number(sum())+' puan    ×'+chain.combo+'\nBölüm  '+number(points[section]+chain.points)+'   /   Rekor  '+number(records[section]):'');
  if(mode>=2)rank.textContent=rows();
  if(finished){
   if(mode===3)table.textContent=rows();
   total.textContent=scored?'Toplam  '+number(sum())+'    /    En iyi  '+number(records[7])+(sum()>oldBest?'    ·    Yeni rekor':''):time(elapsed);
  }
 }
 return {scored,chain:scored?chain:null,tick,draw,blocked:()=>finished||now()<startAt};
}
