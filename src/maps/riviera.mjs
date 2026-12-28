import {roads,pose,half,junction,pavement} from './routes.mjs?v=7b3f56962545';
import {rand,wood,ivory} from './scenery.mjs?v=7b3f56962545';

const sea=0x146987,ink=0x234858;
export function riviera({frame,site,out},ground,villa){
 const {halka,kiyi,koy,bag}=roads;
 out.vines=[];
 const tree=(road,s,d,h,type=10,spread=1)=>{
  const p=pose(road,s,d),a=pavement(p.x,p.z),y=ground(p.x,p.z,-4);
  if(y<1||a.dist<half(a.r,a.s)+1.5)return;
  out.trees.push([{x:p.x,y:y-.24,z:p.z},s+d,h,type,spread]);
 };
 function lane(r,from,to,side,spacing,pattern){
  const town=r===koy,farm=r===bag;
  for(let i=0,s=from;s<to;i++,s+=spacing){
   if(junction(r,s,10))continue;
   const w=half(r,s),seed=from+i+(side===1?3:0),k=rand(seed);
   const p=pose(r,s,side*(w+6.8+1.6*k));
   const type=(i*3+from+(side<0?5:0))%8;
   if(side<0)p.heading+=Math.PI;
   if(pattern[i%pattern.length]==='v'){
    villa(p,type,0,seed);
    if(town&&i%3===1){
     const f=frame(p.x,p.y,p.z,-p.heading-Math.PI/2);
     for(let j=-5;j<=5;j++)f.form('cube','enamel',j%2?ivory:sea,j*.53,2.97,1.32,.54,.092,2.1,0,.24);
     f.sign(['SAKIZ','MELTEM','YELKEN','ADA'][seed%4],0,3.48,1.08,3.6,.67,'#17546b');
    }
   }else{
    for(let j=0;j<4;j++)tree(r,s+j*2-3,side*(w+6+rand(i+j)*4),4+rand(j+s)*6,j%2?10:12);
   }
   tree(r,s-7,side*(w+3.6),farm?5:6+k*6,i%3?11:10);
   if(i%2)tree(r,s-6,side*(w+20),10+5*k,12,1.15);
  }
  if(farm)return;
  for(let s=from-5;s<to+4;s+=4){
   const p=pose(r,s,side*(half(r,s)+1.72));
   if(junction(r,s,6))continue;
   const f=frame(p.x,p.y,p.z,-p.heading),slope=Math.atan(p.slope);
   f.form('cube','limestone',0xede0cf,0,-.36,0,3.31,.94,4.13,0,slope);
   f.box(ivory,-side*1.5,.14,0,.26,.18,4.16,0,slope);
   if(s%24<4){
    f.form('cube','limestone',0xc6ab90,side*.63,.36,0,.98,.7,2.9,0,slope);
    out.bloom.push({...f.pt(side*.53,.91,0),yaw:-p.heading-side*Math.PI/2,w:2.94,h:.95,seed:s});
    if(town){
     f.post(ink,side*.63,2,0,.068,4.2);
     f.post(ink,side*.63,4,0,.38,.11);
     f.form('tube','light',0xffedbd,side*.63,4.31,0,.24,.54,.24);
     f.form('cone','metal',ink,side*.63,4.67,0,.47,.25,.47);
    }
   }
  }
 }
 for(const d of [-1,1]){
  lane(halka,4370,4619,d,20,'v.vv.');
  lane(halka,5250,6030,d,22,d===1?'vvv.v.':'v..v.');
  lane(koy,d>0?33:40,1190,d,18,d>0?'vv.vvv':'vvv.v.');
  for(let s=31;s<1180;s+=11){
   tree(koy,s,d*(24+rand(s)*13),8+rand(s+2)*7,s%2?12:11);
   if(s%3===0)tree(koy,s+5,d*45,11,10);
  }
 }
 for(const [a,b] of [[367,531],[728,873],[965,1095],[1240,1458],[1628,1774],[1840,2087]])lane(kiyi,a,b,1,19,'vv.v.');
 // Keep views across the outside of the hairpins open.
 for(let s=349;s<2090;s+=7){
  if(s>1100&&s<1230||junction(kiyi,s,4))continue;
  const k=rand(s);
  tree(kiyi,s,25+24*k,7+9*k,s%3?12:11);
  if(k>.71){
   tree(kiyi,s,-12,5+3*k,10,1.1);
   for(let j=0;j<4;j++)tree(kiyi,s+2*j,-8.5-j*1.6,1.45+rand(s+j)*2.1,12,1.25);
  }
  if(s>540&&s<716||s>1470&&s<1619||s>875&&s<960){
   const p=pose(kiyi,s,12),f=frame(p.x,p.y,p.z,-p.heading);
   for(let j=0;j<3;j++)f.form('shelf','limestone',j===1?0xb59a7f:0xd1b992,j*1.8,j*2.2-1,0,9,4.1+k,13,.07-k*.13,.13*k,.13);
   tree(kiyi,s+3,8,4+6*k,11);
  }
 }
 // The existing inlet is below the hill leading into Koy. Docks follow
 // its waterline, without cutting terrain or moving the road.
 for(const s of [5040,5120,5170]){
  const p=pose(halka,s,-32),f=frame(p.x,0,p.z,-p.heading);
  f.box(wood,-25,1,0,57,.79,4);
  f.box(wood,-52,1,0,4,.79,35);
  for(let i=0;i<7;i++)for(const k of [-1,1]){
   f.post(ink,-8*i,0,k*1.9,.22,4.2);
   if(i%2||i===0)continue;
   const x=-8*i+3,z=k*10,paint=[0x0f6690,0xc45432,0x36786b][i/2-1];
   f.form('cone','enamel',ivory,x,.63,z,2.38,2.35,6.9,0,0,Math.PI);
   f.box(paint,x,1.79,z,4,.64,10.3);
   f.box(ivory,x,2.83,z,3.12,1.72,4);
   f.box(ink,x,3.23,z,3.16,.6,4.04);
   f.box(paint,x,3.9,z,3.6,.22,4.57);
   f.post(ink,x,9,z+3,.081,18);
   f.line([x,17,z+3],[x,2,z-4],.05,ivory);
  }
 }
 for(let s=25;s<70;s+=8)for(const d of [-1,1])tree(koy,s,d*(19+rand(s)*7),7+rand(s)*7,12,1.1);
 for(let s=120;s<412;s+=6)for(const d of [-1,1]){
  const f=site(bag,s,5.7*d,1,5.8);
  if(f&&s%42!==0)f.form('cube','limestone',0xc6af90,0,.14,0,.58,.79,6.3,0,Math.atan(pose(bag,s).slope));
 }
 const quay=site(halka,5260,-20,5,.7,true);
 if(quay){
  quay.post(ink,0,2,0,.11,4.6);
  quay.sign('BEYAZ KÖY   /   LİMAN  ↗',0,3.6,0,5.4,1.31,'#185975',Math.PI);
 }
 // Behind the aqueduct the rows follow the hillside rather than the road grade.
 lane(bag,34,85,1,23,'v.');
 lane(bag,154,278,-1,28,'v..v');
 lane(bag,347,431,1,29,'vv.');
 for(const d of [-1,1])for(let s=18;s<435;s+=7){
  if(junction(bag,s,8)||Math.abs(s-110)<6)continue;
  const field=d>0?s<319:s>245||s<96;
  if(!field){
   for(let j=0;j<6;j++)tree(bag,s,d*(9+j*7+rand(s)*1.9),4+rand(s+j)*2.5,10,1.32);
   continue;
  }
  for(let j=0;j<7;j++){
   const dist=d*(j*4.3+8),p=pose(bag,s,dist);
   if(d>0&&s<95&&j<4)continue;
   const y=ground(p.x,p.z,-5),q=pose(bag,s+7,dist),h=ground(q.x,q.z,-5);
   if(Math.min(y,h)<1||junction(bag,s,12))continue;
   const f=frame(p.x,y,p.z,-p.heading);
   f.post(wood,0,.8,0,.059,1.91);
   out.lines.push([f.pt(0,1.4,0),{x:q.x,y:h+1.4,z:q.z},.044,wood]);
   out.vines.push([{x:p.x,y,z:p.z},{x:q.x,y:h,z:q.z}]);
  }
 }
}
