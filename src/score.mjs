// A deposit keeps the current chain alive. Clearing only discards its open balance.
export function scoring(c,profile,storage,onBank){
 const key='chill.score.'+profile.map+'.'+profile.vehicle;
 const best={drift:0,pass:0};
 try{
  const data=JSON.parse(storage?.getItem(key));
  for(const id in best)if(Number.isSafeInteger(data?.[id]))best[id]=data[id];
 }catch{}
 const traffic=new Map();
 function chain(id){
  return {id,points:0,combo:1,age:0,remaining:0,dir:0,
   saved:0,elapsed:0,
   deposit(){
    this.saved+=this.points;
    if(id==='drift'&&this.points>0)onBank?.(this.points,this.saved);
    this.points=this.elapsed=0;
   },
   clear(bank=false){
    if(bank)this.deposit();
    if(bank&&Math.floor(this.saved)>best[id]){
     best[id]=Math.floor(this.saved);
     try{storage?.setItem(key,JSON.stringify(best))}catch{}
    }
    this.saved=this.elapsed=this.points=this.age=this.remaining=this.dir=0;this.combo=1;
   }};
 }
 const drift=chain('drift'),pass=chain('pass');
 let resetId=c.resetId,sample=0;
 function scan(){
  const dx=Math.sin(c.course),dz=-Math.cos(c.course);
  for(const [id,o] of c.fleet){
   if(o.dynamic||o.remote){traffic.delete(id);continue}
   const p=o.b.translation(),x=p.x-c.x,z=p.z-c.z;
   const along=x*dx+z*dz;
   const gap=Math.abs(x*dz-z*dx)-.94-o.v.width*.5;
   const prev=traffic.get(id);
   if(Math.abs(along)>13||gap>6||Math.abs(c.y-p.y)>3){traffic.delete(id);continue}
   traffic.set(id,along);
   if(prev>0&&along<=0&&prev-along>.25&&prev-along<8&&gap>=0&&gap<1.6){
    if(pass.remaining>0)pass.combo=Math.min(10,pass.combo+1);
    pass.points+=Math.round((2.2-gap)*c.speed*2)*pass.combo;
    pass.remaining=3;
   }
  }
  for(const id of traffic.keys())if(!c.fleet.has(id))traffic.delete(id);
 }
 function tick(dt,multiplier=1){
  const award=c.arena?.tick(dt)||0;
  const a=Math.abs(c.slip)*180/Math.PI;
  if(c.resetId!==resetId||c.contactHit||c.fall||c.crashed||a>75){
   resetId=c.resetId;drift.clear();pass.clear();traffic.clear();return;
  }
  if(a>=12&&c.speed>6&&c.grounded>=2){
   const side=Math.sign(c.slip);
   if(drift.dir&&drift.dir!==side)drift.combo=Math.min(10,drift.combo+1);
   drift.dir=side;drift.remaining=.85;drift.age+=dt;
   drift.points+=award;
   drift.points+=multiplier*dt*(a-8)*c.speed*.24*drift.combo*(1+Math.min(1,drift.age*.1));
  }else if(drift.remaining>0&&(drift.remaining-=dt)<=0)drift.clear(true);
  if(pass.remaining>0&&(pass.remaining-=dt)<=0)pass.clear(true);
  if(c.fleet&&c.speed>22){
   if((sample+=dt)>=.04){sample=0;scan()}
  }else traffic.clear();
 }
 return {tick,drift,pass,best};
}
export function scoreHUD(c,profile,storage){
 const s=scoring(c,profile,storage);
 const badge=document.getElementById('near'),toggle=document.getElementById('points');
 try{toggle.checked=storage?.getItem('chill.points')!=='off'}catch{}
 toggle.onchange=()=>{try{storage?.setItem('chill.points',toggle.checked?'on':'off')}catch{}};
 let last='';
 return {tick:s.tick,chain:()=>toggle.checked?(s.drift.points>s.pass.points?s.drift:s.pass):{},draw(){
  const lines=[];
  if(toggle.checked&&!c.race?.time)for(const a of [s.drift,s.pass]){
   if(a.points>=1)lines.push((a===s.drift?'DRİFT':'MAKAS')+'   '+Math.floor(a.points)+'  ×'+a.combo+'    /    En iyi '+s.best[a.id]);
  }
  const str=lines.join('\n');
  if(last!==str){badge.textContent=last=str;badge.hidden=!str}
  const records='En iyi drift '+s.best.drift+' · Makas '+s.best.pass;
  const el=document.getElementById('records');
  if(el.textContent!==records)el.textContent=records;
 }};
}
