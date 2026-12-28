import {list,pose,half,junction,pavement} from './routes.mjs?v=8ea934e8b0e3';
import {zone,regions} from './regions.mjs?v=8ea934e8b0e3';
import {rand,wood,ivory,glass,steel,amber} from './scenery.mjs?v=8ea934e8b0e3';
export const flower=0xb33162,sea=0x107180,brick=0xa3492e;
const paint=[
 [0x8e442d,0xba643c,0xab8064,0x724338,0xa9513d,0xb78855],
 [0xf0d296,0x9ebfa7,0xc26958,0xf1e3cd,0x8fbac2,0xe29a69],
 [0x586078,0x848997,0x513951,0x534b5e,0x254055,0x8f6c5a],
 [0xf8f3df,0xffefd6,0xf3dbc2,0xfff8f2,0xf7e4cc,0xebeff3]
];
const accents=[brick,sea,0xff408c,0x0065ab];
const shops=[
 ['CINDER','BEAN 42','ELMWOOD','FIELD','NORTH','COIL'],
 ['MAVNA','KORU FIRIN','ÇINAR','KÖPÜK','YAMAÇ','KAYIK'],
 ['星の街','カフェ','夜市','虹の駅','月光','ラーメン'],
 ['LİMON','YELKEN','SAKIZ','TUZ','DEFNE','GÜNEŞ']
];
// Place a frontage in its own local frame. Positive local Z looks at the road.
export function town(kit,id,ground){
 const {frame,site,out}=kit,palette=regions[id],accent=accents[id];
 function house(r,s,d,family,i){
  const variant=(i+family*2)%6,night=id===2;
  const wide=[11,15,18][family],deep=[9,12,14][family];
  const f=site(r,s,d,wide+1,deep+2,false,-Math.sign(d)*Math.PI/2);
  if(!f)return;
  const {form,box,hull,post,sign}=f;
  const levels=(id===3?2:id===2?4:3)+i%3+family*(id===3?0:1),h=levels*3.15;
  const wall=paint[id][variant],z=deep*.5;
  form('cube',family===2?'tower':family===0&&id===0?'brick':'facade',wall,0,h/2-2,0,wide,h+4,deep);
  hull(wide,h+4,deep,0,h/2-2);
  box(ivory,0,h,0,wide+.66,.38,deep+.78);
  if(family===0&&!night)form('sail','metal',id===3?0xc55a36:brick,0,h+1.46,0,wide*.775,3,deep*.8);
  else if(i%2)box(steel,-2,h+.96,0,4,1.8,2.9);
  if(family!==2){
   const edge=z+.14;
   box(variant%2?wood:accent,0,1.34,edge,wide*.93,3.1,.38);
   box(glass,0,1.42,edge+.22,wide*.85,2.51,.1);
   const door=i%2?1.65:-1.65;
   for(const x of [-wide*.36,door-1,door+1,wide*.36])box(ivory,x,1.37,edge+.33,.145,2.75,.1);
   box(variant%2?accent:wall,0,2.98,edge+.6,wide*.96,.19,1.63,0,.22);
   if(i%3===0)sign(shops[id][(i+family)%6],0,3.55,edge+.2,Math.min(7,wide*.68),1.04,palette.board);
   if(id===1){
    const x=(i%3-1)*1.85;
    box(wall,x,5.5,edge+.4,4.6,3.5,1.5);
    box(glass,x,5.62,edge+1.18,4.04,2.12,.08);
    for(const u of [-.7,.7])box(ivory,x+u,5.6,edge+1.24,.12,2.21,.16);
    box(wood,x,7.27,edge+.56,5.1,.25,1.9);
    for(const u of [-1.7,1.7])f.line([x+u,3.1,edge],[x+u,3.86,edge+1.09],.17,wood);
   }
   if(id===3)for(let u=-3;u<=3;u+=3){
    box(glass,u,5,edge,1.46,1.77,.12);
    for(const a of [-1,1])box(accent,u+a,5,edge,.5,1.78,.18);
   }
  }
  if(family===1)for(let y=id===1?7.6:4;y<h-1;y+=3.15){
   box(id===0?steel:ivory,0,y,z+.61,wide*.7,.2,1.2);
   box(steel,0,y+.86,z+1.15,wide*.7,.085,.07);
   for(const u of [-.34,0,.34])box(steel,u*wide,y+.42,z+1.15,.08,.9,.08);
   if(id===0)f.line([-4,y,z+1],[4,y+3.15,z+1],.21,steel);
  }
  if(night){
   const x=(wide/2-1.1)*(i%2?1:-1);
   const light=[0xff266c,0x20cde4,0xf76533,0x6b6aff,0xf025b0,0x72ffca][variant];
   form('cube','light',light,x,h*.55,z+.56,1.75,h*.58,1.26);
   sign(shops[id][variant],x,h*.55,z+1.21,h*.54,1.49,'#702261',0);
   Object.assign(out.signs.at(-1),{vertical:true,color:['#cc0850','#056576','#bc280a','#472b9d','#ad1367','#077881'][variant]});
   form('cube','light',light,0,2.94,z+1.5,wide*.87,.14,.13);
   f.lamp(0,3.4,z+2.7,178);
  }
  if(id===0&&family===2){
   post(steel,0,h+2,0,.78,4);post(wood,0,h+5,0,3.1,6);
   form('sail','metal',steel,0,h+9,0,4.4,2.32,4.4);
  }
  return f;
 }
 function plant(r,s,d,i,h){
  const f=site(r,s,d,.8,.8);if(!f)return;
  const n=i%4;h=h??(6+rand(i)*9);
  if((id===1&&n===1)||(id===3&&n!==0)){
   const tall=id===3&&n===1;
   const c=tall?0x314728:id===3?n===2?0x667748:0x92894a:0xb54982;
   f.form('tube','stone',wood,0,h*.19,0,.21,h*.49,.21,0,0,.14*(rand(s)-.5));
   for(let j=0;j<3;j++)f.form('rock','stone',c,tall?0:j*1.32-1.32,tall?h*(.4+j*.19):h*.47+(j%2),Math.sin(j),tall?1.23-j*.27:1.85+rand(s+j),tall?h*.285:1.32+rand(j+s)*.57,tall?1.12-j*.22:2.04,i+j,0,rand(s)*.24);
  }else f.tree(i,h,palette.trees[n],.84+rand(s)*.48);
  if(Math.abs(d)<half(r,s)+8)f.hull(.4,h*.6,.4);
 }
 // Off-road cut along the terrain with an optional takeoff on its outside edge.
 function cut(r,start,end,d){
  let last;
  for(let i=0;i<=60;i++){
   const t=i/60,p=pose(r,start+(end-start)*t,d*Math.sin(t*Math.PI));
   const a=pavement(p.x,p.z);
   if(a.dist<half(a.r,a.s)+3){last=null;continue}
   const y=ground(p.x,p.z,p.y);
   if(last){
    const len=Math.hypot(p.x-last.x,p.z-last.z);
    const f=frame((last.x+p.x)/2,(last.y+y)/2+.022,(last.z+p.z)/2,Math.atan2(p.x-last.x,p.z-last.z));
    f.box(0x9f8667,0,-.055,0,5,.1,len+.31,0,-Math.atan2(y-last.y,len));
   }
   if(i===30){
    const f=frame(p.x,y,p.z,-p.heading);
    for(let j=0;j<8;j++){
     const h=(j+.5)*.28;
     const q=f.box(0xa48160,4,h-.21,-j*1.5,3.5,.42,1.53,0,.1845);
     out.solids.push({...q,h:q.t});
    }
   }
   last={...p,y};
  }
 }
 return {house,plant,cut};
}
