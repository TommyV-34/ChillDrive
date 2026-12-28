import R from '../vendor/rapier/rapier.mjs';
import {Vector3 as V,Quaternion} from 'three';
import {defaults,forces,step,reset,angle,clamp} from './drive.mjs?v=8ea934e8b0e3';
import {classic,nearestRoad,pose,half,district,list} from './maps/routes.mjs?v=8ea934e8b0e3';
import {districts} from './streets.mjs?v=8ea934e8b0e3';
import {zone} from './maps/regions.mjs?v=8ea934e8b0e3';
import {roadStart} from './maps/atlas.mjs?v=8ea934e8b0e3';
import {control,routesTo,levels} from './police-route.mjs?v=8ea934e8b0e3';
import {closing,promote} from './traffic.mjs?v=8ea934e8b0e3';

const up=new V(0,1,0),gears=[0,14,25,37,49,62,78],counts=[3,1,3,6,12,20];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y);
const direction=(c,a)=>Math.cos(c.yaw-a.heading)>=0?1:-1;
const idle={up:false,down:false,left:false,right:false,hand:false};
export function policeShape(heavy){
 const kg=heavy?2300:1340;
 return R.ColliderDesc.roundCuboid(heavy?.94:.88,heavy?.46:.34,2.13,.06)
  .setMassProperties(kg,new V(),new V(2130,2160,650).multiplyScalar(kg/1340),new Quaternion())
  .setFriction(.15).setFrictionCombineRule(R.CoefficientCombineRule.Min)
  .setRestitution(.05).setRestitutionCombineRule(R.CoefficientCombineRule.Max);
}
function createUnit(c,id,a,heavy,block,serial){
 const q=new Quaternion().setFromAxisAngle(up,-a.heading);
 const body=c.sim.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(a.x,a.y+.59,a.z)
  .setRotation(q).setCcdEnabled(true).setCanSleep(false));
 c.structures?.spawn(a);
 const collider=c.sim.createCollider(policeShape(heavy),body);
 const wheels=[-1.39,1.39].flatMap(z=>[-.85,.85].map(x=>({x,z,spin:0,travel:0,load:0})));
 return {id,serial,heavy,block,body,collider,q,wheels,sim:c.sim,open:true,park:true,events:[],
  motion:{dy:0,dp:0},normal:up.clone(),x:a.x,y:a.y,z:a.z,near:a,world:5,course:a.heading,yaw:a.heading,turn:0,slip:0,
  speed:0,mode:0,gear:1,shiftAge:1,impact:0,hb:0,loose:0,throttle:0,steer:0,brake:0,press:0,
  airTime:0,reverseTime:0,boost:0,dir:0,keys:idle,tune:{...defaults},reverse:0,stuck:0,far:0};
}
function observe(u){
 const b=u.body,p=b.translation(),v=b.linvel();
 u.x=p.x;u.y=p.y-.49;u.z=p.z;u.q.copy(b.rotation());
 const axis=new V(0,0,-1).applyQuaternion(u.q),vertical=up.clone().applyQuaternion(u.q);
 u.yaw=Math.atan2(axis.x,-axis.z);u.turn=-vertical.dot(b.angvel());
 const speed=Math.hypot(v.x,v.y,v.z),forward=axis.dot(v);
 u.speed=forward<-.1?-speed:speed;
 u.course=speed>.2?Math.atan2(v.x,-v.z):u.yaw;
 if(u.speed<0)u.course=angle(u.course+Math.PI);
 u.slip=speed>.2?Math.atan2(-axis.cross(vertical).dot(v)*Math.sign(u.speed),Math.abs(forward)):0;
 u.shiftAge+=step;
 if(u.gear<6&&speed>gears[u.gear]*.97){u.gear++;u.shiftAge=0}
 if(u.gear>1&&speed<gears[u.gear-1]*.79){u.gear--;u.shiftAge=0}
}
function hiddenStop(c){
 if(!classic)return Math.abs(c.speed)<=1&&district(c.near.r,c.near.s)==='Şehir'&&c.near.dist>half(c.near.r,c.near.s)+2;
 if(Math.abs(c.speed)>1||c.x<1350||c.x>2050||c.z<1150||c.z>1570)return false;
 const x=Math.abs((c.x-1350)%175-87.5),z=Math.abs((c.z-1150)%140-70);
 return c.near.dist>half(c.near.r,c.near.s)+1&&(x<9||z<9||c.near.dist>18);
}
export function allocate(requests){
 const active=requests.filter(p=>p.need>0).sort((a,b)=>a.key-b.key);
 const wanted=active.filter(p=>p.level);
 const pool=wanted.length?wanted:active;
 const shares=new Map();
 for(let i=0,left=wanted.length?20:Math.max(0,...pool.map(p=>p.need));i<20&&left;i++)for(const p of pool){
  if(left&&i<p.need){shares.set(p.key,i+1);left--}
 }
 return shares;
}
export function patrol(c,mode='normal'){
 if(!c.open)throw Error('Polis sadece Açık Dünya’da');
 let frame=0,nav,unseen=0,caught=0,score=0,serial=0,grace=0,cool=0,radioTime=0,searchDir=1,searchAt,sectors=[];
 const units=[];
 const local=()=>districts[classic?0:zone(c)];
 const law={mode,units,phase:'patrol',level:0,timer:0,message:'',limit:20,remote:[],respawns:0,
  get need(){
   if(!classic&&!this.level&&this.mode!=='off')return this.mode==='few'?1:local().police;
   return this.mode==='off'||this.phase==='caught'?0:this.mode==='few'?Math.ceil(counts[this.level]/2):counts[this.level]},
  quota(n){
   if(this.limit===n)return;
   this.limit=n;resize();
  },
  configure(value){
   if(!['off','few','normal'].includes(value))return;
   this.mode=value;
   if(value==='off'){finish();this.clearPeers?.()}
   resize();
  },
  start(level=1){
   if(this.mode==='off'||grace>0||this.phase!=='patrol')return;
   score=[0,0,24,55,96,150][level];this.level=level;this.phase='chase';
   const v=c.body.linvel(),fast=Math.hypot(v.x,v.z)>55;
   const rank=u=>distance(u,c)+(fast&&((u.x-c.x)*v.x+(u.z-c.z)*v.z)<0?60:0);
   units.sort((a,b)=>rank(a)-rank(b));
   units.forEach((u,i)=>u.id=i);
   nav=null;searchAt=null;unseen=caught=0;announce();
  },
  impact(dv){
   if(this.mode==='off'||grace>0||this.phase==='caught'||cool>0)return;
   const own=c.body.collider(0);
   const touches=b=>own.contactCollider(b,.38)!=null;
   const car=[...c.fleet.values()].some(o=>touches(o.col))||units.some(o=>touches(o.collider))||this.remote.some(o=>touches(o.collider));
   if(this.phase==='patrol'&&car&&dv>=6)this.start();
   if(this.level){score+=Math.min(16,dv*(car?.8:.3));cool=.75}
  },
  tick(){
   if(this.mode==='off')return;
   this.remoteStep?.();
   if(this.phase==='caught'){
    if((this.timer-=step)<=1e-8){
     c.destination=roadStart(c);reset(c);finish();grace=6;resize();
    }
    return;
   }
   if(frame%24===0)decision();
   if(this.phase==='caught')return;
   for(const u of units){
    if(u.dormant)continue;
    observe(u);
    u.rain=c.rain;
    forces(u,u.keys,u.tune);
   }
   // Traffic can be promoted to a dynamic body on contact, just as for the player.
   for(const o of c.fleet.values())if(!o.dynamic&&o.velocity){
    const p=o.b.translation();
    for(const u of units)if(Math.abs(u.x-p.x)<10&&Math.abs(u.z-p.z)<10&&closing(u.collider,o.col,u.body.linvel(),o.velocity,step)){
     promote(o);break;
    }
   }
   frame++;
  }
 };
 function announce(){
  resize();radio(levels[law.level].call);
  c.events.push({type:'dispatch',level:law.level});
 }
 function radio(text){law.message=text;radioTime=3}
 function remove(u){c.sim.removeRigidBody(u.body)}
 function finish(){
  units.splice(0).forEach(remove);
  law.level=law.timer=score=unseen=caught=0;law.phase='patrol';law.message='';nav=null;
 }
 function spawn(id,recycle=false){
  const a=c.near,dir=direction(c,a),hot=!!law.level;
  const block=hot&&law.level>=4&&(id===6||id===7)&&!recycle;
  const heavy=law.level>=5&&id>=12&&id%3===0;
  const gap=block?180:hot?-156-10*id:[103,-91,245][id]??-100;
  const candidate=(s,r,lane,d)=>{
   const p=pose(r,s,lane);
   p.heading+=(d<0?Math.PI:0)+(block?(id===6?.98:-.98):0);
   return p;
  };
  function free(p){
   return distance(p,c)>13&&!units.some(u=>distance(u,p)<6.1)&&
    ![...c.fleet.values()].some(o=>distance(o.b.translation(),p)<8);
  }
  function hidden(p){
   const d=distance(c,p);
   return d>=150&&d<=(recycle?170:460)&&(!law.visible?((p.x-c.x)*Math.sin(c.yaw)-(p.z-c.z)*Math.cos(c.yaw)<0):!law.visible(p));
  }
  // Two shoulders of a road block must both be outside the view.
  if(block){
   for(const r of [a.r,...list.filter(r=>r!==a.r)]){
    const origin=r===a.r?a.s:0;
    for(let j=0;j<=(r===a.r?26:Math.ceil(r.length/14));j++){
     const s=r===a.r?origin+dir*(gap+j*10):j*14;
     if(!r.loop&&(s<6||s>r.length-6))continue;
     const width=half(r,s);
     if(width<5.7)continue;
     const pair=[-3.43,3.43].map(x=>candidate(s,r,dir*((r.loop?width*.5:0)+x),dir));
     if(id===7){
      const first=units[6];
      if(!first?.block||distance(pair[0],first)>2)continue;
      if(hidden(pair[1])&&free(pair[1]))return createUnit(c,id,pair[1],heavy,true,++serial);
     }else if(pair.every(p=>hidden(p)&&free(p)))return createUnit(c,id,pair[0],heavy,true,++serial);
    }
   }
   return;
  }
  for(let j=0;j<20;j++){
   const range=recycle?-(150+j%5*5):gap+(gap>0?1:-1)*Math.floor(j/3)*9;
   const s=a.s+range*dir,r=a.r;
   if(!r.loop&&(s<4||s>r.length-4))continue;
   const width=half(r,s);
   let lane=r.loop?dir*Math.min(width-1.7,2.6+3.7*((id+j)%3)):dir*(j%2?-1.55:1.55);

   const p=candidate(s,r,lane,dir);
   if(free(p)&&(!recycle&&!hot&&!grace||hidden(p)))return createUnit(c,id,p,heavy,block,++serial);
  }
  for(const r of list)for(let s=8;s<r.length;s+=8){
   const p=pose(r,s,2);
   if(!hidden(p)||!free(p))continue;
   const sign=(c.x-p.x)*p.dx+(c.z-p.z)*p.dz<0?-1:1;
   return createUnit(c,id,candidate(s,r,sign*2,sign),heavy,false,++serial);
  }
 }
 function resize(){
  const size=Math.min(law.limit,law.need);
  while(units.length>size)remove(units.pop());
  while(units.length<size){
   const u=spawn(units.length);if(!u)break;
   units.push(u);
  }
 }
 function sees(u,d){
  if(d<1)return true;
  const searching=law.phase==='search';
  const city=!classic?district(u.near.r,u.near.s)==='Şehir':u.x>1340&&u.x<2060&&u.z>1140&&u.z<1580;
  if(d>(levels[law.level]?.sight??260)*(searching?.42:city?.62:1))return false;
  // Close peripheral awareness, then a forward visual cone. A search car
  // cannot identify a car two blocks behind it through a narrow opening.
  const forward=(c.x-u.x)*Math.sin(u.yaw)-(c.z-u.z)*Math.cos(u.yaw);
  if(d>(searching?22:55)&&forward<d*(searching?.46:-.19))return false;
  const from=new V(u.x,u.y+1.42,u.z),ray=new V(c.x,c.y+1,c.z).sub(from);
  const l=ray.length();
  const sight=new R.Ray(from,ray.normalize());
  return !c.sim.castRay(sight,l,false,R.QueryFilterFlags.ONLY_FIXED)&&!c.structures?.hit(sight,l,false);
 }
 function decision(){
  if((radioTime-=.1)<=0)law.message='';
  grace=Math.max(0,grace-.1);cool=Math.max(0,cool-.1);
  resize();
  let min=Infinity;
  const seen=units.some(u=>sees(u,distance(u,c)));
  law.seen=seen;
  for(let i=0;i<units.length;i++){
   let u=units[i];const d=distance(u,c);
   u.far=d>330?u.far+1:0;
   if(!!u.dormant!==(d>510)){
    u.dormant=d>510;u.body.setEnabled(!u.dormant);
   }
   if(u.far>=30&&law.level>=3&&seen&&law.phase==='chase'){
    const fresh=spawn(u.id,true);
    if(fresh){remove(u);units[i]=fresh;law.respawns++;continue}
   }
   min=Math.min(min,d);
  }
  if(!law.level&&grace<=0&&(min<(classic?36:local().alarm)||law.remote.some(u=>distance(c,u)<(classic?36:local().alarm)))){
   const region=district(c.near.r,c.near.s);
   if(Math.abs(c.speed)*3.6>(region==='Otoyol'?160:90))law.start();
  }
  if(law.level){
   caught=min<9&&Math.abs(c.speed)*3.6<10?caught+1:0;
   if(caught>=40){
    law.phase='caught';law.timer=3;radio('YAKALANDIN');resize();return;
   }
   if(law.phase==='chase'){
    if(seen)score+=.04*(classic?1:local().call);
    const level=1+[24,55,96,150].filter(n=>score>=n).length;
    if(level>law.level&&!law.fixedLevel){
     law.level=level;announce();
    }
    if(!law.message&&frame%1920===0)radio(['Kuzeye','Doğuya','Güneye','Batıya'][(Math.round(c.course/(Math.PI*.5))+4)%4]+' gidiyor');
    if(seen||!searchAt){
     searchAt=c.near;searchDir=direction(c,c.near);
     law.centre={x:c.x,z:c.z};
    }
    const screened=!classic?district(c.near.r,c.near.s)==='Şehir':c.x>=1350&&c.x<=2050&&c.z>=1150&&c.z<=1570;
    unseen=!seen&&min>=(screened?30:120)?unseen+1:0;
    if(unseen>=50){
     law.phase='search';law.timer=levels[law.level].search;
     nav=null;radio('Bağlantı kesildi');
    }
   }else if(seen){
    law.phase='chase';unseen=0;nav=null;radio('Araç görüldü');
   }else if((law.timer-=hiddenStop(c)?.2:.1)<=1e-6){
    finish();grace=8;resize();radio('Takip sona erdi');
   }
  }
  const lost=law.phase==='search'||law.level&&!seen&&!!searchAt;
  if(!nav||frame%120===0){nav=routesTo(lost?searchAt:c.near);sectors=[]}
  for(const u of units){
   if(u.dormant)continue;
   u.pass=law.level>=2&&u.id===1;
   // Split the search between the last sighting and exits further along
   // that road. Never read the hidden driver's current heading or position.
   const sweep=lost&&law.level>=3?(u.id%law.level):0;
   const clue=sweep?pose(searchAt.r,searchAt.s+searchDir*sweep*70,searchAt.d):searchAt;
   // Dispatch additional units to alternate exits without losing contact
   // with the lead car's last report.
   const route=sweep?(sectors[sweep]??=routesTo(clue)):nav;
   const target=lost?{...clue,near:clue,yaw:clue.heading,speed:0,body:{linvel:()=>new V()}}:c;
   u.keys=control(u,target,route,law.level,units);
   if(!classic&&zone(c)===2&&law.level)u.tune.power*=1.08;
   if(u.block&&distance(c,u)<30)u.block=false;
  }
 }
 c.law=law;resize();return law;
}
