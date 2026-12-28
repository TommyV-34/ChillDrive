import {roads,pose,junction,nearestRoad,half,ease} from './routes.mjs?v=7b3f56962545';
import R from '../../vendor/rapier/rapier.mjs';
import {Quaternion,Vector3} from 'three';
const ring=roads.halka,pi=Math.PI;
const rand=n=>{const x=Math.sin(n*741.23)*47175.23;return x-Math.floor(x)};
export const bridges=[{s:1070,length:7},{s:2770,length:14}];
export const sectors=[0,900,1400,2300,3300,4350];
export function weight(i,s){
 return ease((s-sectors[i]+50)/100)*ease((sectors[i+1]+50-s)/100);
}
// All dimensions are metres. The same placements feed render batches and
// fixed Rapier occluders. No edits to the atlas or its road samples.
export function roadside(ground){
 const parts=[],solids=[],trees=[],signs=[],lines=[],trucks=[],lights=[];
 const white=0xebe3cb,steel=0x425364,red=0xb63823,orange=0xff8a20,concrete=0xa7a497;
 const point=(s,d,h=0)=>{
  const p=pose(ring,s,d);p.y+=h;return p;
 };
 const base=(s,d)=>{const p=point(s,d);return ground(p.x,p.z,p.y)-p.y};
 function free(s,d,w,l){
  if(junction(ring,s,l/2+4))return false;
  for(const a of [-.5,0,.5])for(const b of [-.5,.5]){
   const p=point(s+a*l,d+b*w),q=nearestRoad(p.x,p.z);
   if(q.dist<half(q.r,q.s)+1.15)return false;
  }
  return true;
 }
 const frame=(s,d,h)=>{const p=point(s,d,h);return {x:p.x,y:p.y,z:p.z,yaw:-p.heading}};
 function hull(p,w,h,l){solids.push({...p,w,h,l})}
 function obj(g,m,col,s,d,h,w,t,l,solid=false,rx=0,rz=0,turn=0){
  const p=frame(s,d,h);p.yaw+=turn;
  parts.push({g,m,col,...p,w,t,l,rx,rz});
  if(solid){
   if(g==='tube')hull(p,rz?t:w*2,rz?w*2:t,l*2);
   else hull(p,w,t,l);
  }
 }
 const box=(col,...args)=>obj('cube','metal',col,...args);
 const post=(s,d,h,w=.21,col=steel,b=0)=>box(col,s,d,b+h/2-.4,w,h+.8,w,true);
 function wire(a,b,width,col=steel){lines.push([a,b,width,col])}
 function sign(s,d,h,w,t,txt,color,dir=1){
  signs.push({...frame(s,d,h),w,t,txt,color,dir});
 }
 function glow(s,d,h,intensity){
  lights.push({...frame(s,d,h),intensity});
  obj('cube','light',0xffda94,s,d,h,1.8,.32,.84);
 }
 // Patchy field edges, grain stores and a pole line with sagging conductors.
 for(const side of [-1,1]){
  let last;
  for(let s=21;s<950;s+=43){
   const d=side*18.6,k=weight(0,s);
   if(!free(s,d,1,2)||rand(s)>k){last=null;continue}
   const b=base(s,d);
   post(s,d,9,.29,0x614127,b);
   for(const h of [7.75,8.55])box(0x735143,s,d,b+h,3.3,.14,.16);
   for(const n of [-1,0,1]){
    const x=d+1.34*n;
    obj('tube','metal',0xc9dece,s,x,b+8.77,.12,.32,.12);
    if(last)for(let j=0;j<5;j++){
     const at=t=>point(last.s+43*t,x,8.93+last.b+(b-last.b)*t-4.8*t*(1-t));
     wire(at(j/5),at((j+1)/5),.043,0x251f1c);
    }
   }
   last={s,b};
  }
  for(let s=18;s<940;s+=15){
   const d=side*(24+rand(s)*24);
   if(rand(s+side)>.85*weight(0,s)||!free(s,d,3,3))continue;
   const b=base(s,d);
   obj('tube','straw',0xd69d46,s,d,b+.87,1.02,2.12,1.02,true,0,pi/2);
   for(const k of [-.59,.59])obj('tube','metal',0x926334,s,d+k,b+.87,1.04,.065,1.04,false,0,pi/2);
  }
 }
 for(const [s,d] of [[158,40],[410,-38],[687,43],[811,-44]]){
  if(!free(s,d,34,44))continue;
  const b=base(s,d);
  obj('cube','brick',red,s,d,b+2.7,15,8,28,true);
  for(const side of [-1,1])box(0x494442,s,d+side*4,b+7.18,9.6,.42,30,false,0,-side*.38);
  for(const e of [-1,1])box(white,s+14*e,d,b+3,7,6.1,.32);
  for(const o of [12,19]){
   const x=d+o*Math.sign(d);
   obj('tube','metal',0xbcbdb7,s-4,x,b+7,3.35,20,3.35,true);
   obj('cone','metal',steel,s-4,x,b+18,3.48,2.2,3.48);
   for(let j=2;j<=16;j+=2) obj('tube','metal',steel,s-4,x,b+j,3.42,.13,3.42);
  }
 }
 for(let i=0;i<36;i++){
  const s=422+rand(i)*321,d=66+rand(i+40)*113;
  if(!free(s,d,14,15))continue;
  const b=base(s,d),h=5+rand(i-89)*9;
  obj('cube','facade',white,s,d,b+h/2-1,11,h+2,12,true);
  obj('sail','brick',red,s,d,b+h+1.6,9,4,9);
 }
 // Rest stop on the existing break in the shoulder.
 for(const side of [-1,1]){
  const d=side*28,s=1190;
  const b=base(s,d);
  box(0x838488,s,d,b-.36,22,.62,58);
  box(0x1d5359,s,d,b+6.14,16,1.1,32,true);
  for(const h of [5.65,6.52])obj('cube','light',0xffc045,s,d,b+h,16.15,.14,32.17);
  for(const n of [-10,0,10]){
   post(s+n,d,5.9,.44,white,b);
   box(red,s+n,d,b+1.02,1.34,2.16,2.96,true);
   glow(s+n,d-side*4,b+5.49,64);
  }
  obj('cube','facade',white,1211,d+side*17,b+2.1,11,7,30,true);
  sign(1173.7,d,b+6.1,12,1.77,'PİSTERA  /  24','#104d58');
  post(1146,side*20,13,.72,steel);
  sign(1146-side*.65,side*20,12,8.4,4.7,'PİSTERA','#b44119',side);
  for(let j=0;j<4;j++){
   const t=1244+j*19;
   const a=frame(t,d,base(t,d));trucks.push(a);hull({...a,y:a.y+1.8},2.5,3.6,13);
   const x=side*38;
   obj('sail','brick',red,t,x,3.32,4.3,1.9,4.3);
   post(t,x,2.86,.24,0x644227);box(0x985936,t,x,.79,3,.18,1.3);
  }
 }
 for(const {s,length} of bridges){
  for(const side of [-1,1]){
   for(const k of [-1,1])post(s+k*length*.31,side*19,9.4,1.42,concrete);
   box(steel,s+side*length/2,10,10.76,70,.24,.23);
   for(let d=-24;d<44;d+=3)box(steel,s+side*length/2,d,10,.105,1.56,.105);
   box(orange,s+side*length*.49,0,8.54,54,.26,.24);
  }
  obj('cube','stone',concrete,s,0,8.89,66,1.34,length,true);
  for(const d of [-11,-4,4,11])glow(s,d,8.12,21);
 }
 // City approach. Leave open stretches between acoustic panels.
 for(let s=1352;s<2350;s+=8)for(const side of [-1,1]){
  const k=weight(2,s),d=side*17;
  if(!free(s,d,1,9)||Math.sin(s*.035+side)<-.41||k<.1)continue;
  const h=k*(4.7+1.1*Math.sin(s*.027));
  obj('cube','acoustic',0x638591,s,d,h*.5-.5,.31,h+1,8.25,true);
  post(s-4,d,h+.22,.27,concrete);
  for(let j=1;j<=4;j++)box(j===4?white:steel,s,d,h*j*.25,.42,.105,8.1);
 }
 for(let s=1420;s<2300;s+=48){
  const side=rand(s)>.5?1:-1,d=side*45;
  if(free(s,d,28,38)){
   const b=base(s,d);
   obj('cube','stone',0xb6aca0,s,d,b+4,27,14,37,true);
   box(0x335767,s,d,b+10,27.38,1.43,37.3);
   for(const j of [-12,-4,4,12])box(steel,s+j,d-side*13.55,b+3,.32,6,5.6);
  }
  for(const sign of [-1,1]){
   const t=s+rand(s*sign)*21,x=sign*(85+rand(s+sign)*85);
   if(!free(t,x,27,32))continue;
   const h=14+((s-1400)/900)*(36+rand(t)*86),b=base(t,x);
   const tone=rand(t)>.5?0x8296a1:0xc5ad92;
   obj('cube','tower',tone,t,x,b+h/2-3,24,h+6,25,true);
   const crown=2+Math.floor(rand(s+sign)*5)*1.65;
   obj('cube','tower',tone,t,x,b+h+crown/2,18,crown,16);
   box(steel,t,x,b+h+crown+.34,19,.73,17);
   if(Math.abs(x)<130){
    post(t+1,x+4,9,.21,steel,b+h+crown);
    for(const j of [-1,1]){
     box(steel,t+j*11,x,b+h*.5,24.6,h,.54);
     box(0xbcbcc4,t,x+j*12,b+h*.5,.44,h,26);
    }
    for(let j=12;j<h;j+=16)box(steel,t,x,b+j,24.55,.48,25.44);
   }
  }
 }
 for(const [s,txt] of [[1510,'Sedefköy   ↑'],[1849,'Merkez   ↗'],[2170,'Taşgeçit   ↑'],[3700,'Döküm İskelesi  ↗']]){
  for(const d of [-18,18])post(s,d,9.7,.52);
  for(const h of [7.15,9.54])box(steel,s,0,h,37,.21,.52);
  sign(s-1,7,8.4,12,3.55,txt,'#115951');
  sign(s+1,-7,8.4,12,3.55,'Kırbağ  ↑','#124565',-1);
 }
 for(const [s,txt] of [[1450,'LUMORA'],[1730,'ARVEN  /  Ses'],[1981,'TURNA  74'],[2260,'KORVA']]){
  post(s,22,11.9,1.04);
  box(steel,s-.67,22,12,13.28,5.28,.25);
  sign(s-.86,22,12,13,5,txt,s%3?'#9c3e21':'#184a69');
 }
 // Sloping rock terraces, avalanche net cables and irregular pine groups.
 for(let s=2255;s<3350;s+=10)for(const side of [-1,1]){
  const k=weight(3,s),i=s+side*313;
  if(k<.02||!free(s,side*24,14,18))continue;
  const h=(13+rand(i)*9+6*Math.sin(i*.038))*k;
  hull(frame(s,side*22,h*.41),8,h*.92+2,10.2);
  for(let j=0;j<4;j++){
   const a=j/4,x=side*(24+a*9+rand(i+j)*2);
   obj('rock','cliff',j%2?0xada293:0xbba990,s+rand(i+j)*2,x,a*h,6.4,h*.24+1.24,8.9,false,.13*rand(i),side*.21,rand(i)*.36);
  }
  if(h>9&&Math.sin(i*.017)>-.32){
   const edge=(ds,j)=>point(s+ds,side*(17.58+j*.32),j);
   for(let j=0;j<=10;j+=2){
    wire(edge(j-5,0),edge(j-5,8),.088);
    if(j<10)for(let n=0;n<8;n+=2)for(const f of [-1,1])wire(edge(j-4+f,n),edge(j-4-f,n+2),.029,0x858887);
   }
   for(let j=2;j<=8;j+=2)wire(edge(-5,j),edge(5,j),.055);
  }
  for(let j=0;j<2;j++)trees.push([point(s+j*4,side*(30+j*3),h*.91),i+j,7+rand(i+j)*11]);
 }
 const colors=[0xb1482d,0x0d5c6b,0x254365,0xd2852e,0x888578];
 for(let s=3258;s<4370;s+=15)for(const side of [-1,1]){
  const k=weight(4,s),d=side*(22+2*rand(s));
  if(!free(s,d,7,15)||rand(s+side)>k||Math.sin(s*.054+side)<-.49)continue;
  const n=1+Math.floor(rand(side*s)*4),b=base(s,d);
  hull(frame(s,d,b+1.42*n),3.1,2.84*n,13.2);
  for(let j=0;j<n;j++){
   box(colors[Math.floor(rand(s+j*71+side)*5)],s,d,b+1.4+2.84*j,3,2.76,13);
   for(const z of [-6.4,6.4])box(white,s+z,d,b+1.42+2.84*j,3.12,2.83,.13);
   for(let z=-6;z<=6;z+=1.5)box(steel,s+z,d,b+1.42+2.84*j,3.06,2.72,.051);
  }
 }
 for(let s=3400;s<4340;s+=103){
  if(!free(s,44,27,33))continue;
  const b=base(s,44),h=b+40+rand(s)*19;
  for(const a of [-9,9]){
   post(s+a,44,h-b,1.9,orange,b);
   wire(point(s+a,44,b),point(s-a,44,h-7),.74,orange);
   wire(point(s+a,44,h),point(s+a,13,h-9),.31);
  }
  box(orange,s,29,h-9,67,2.4,23);
  box(white,s,22,h-12,4,4.7,6);
  for(const z of [-2,2])wire(point(s+z,14,h-9),point(s+z,14,18),.12);
  box(steel,s,14,18,2,1,5.4);
  post(s,18,16,.43);glow(s,18,15.9,145);
  const x=-48;
  if(free(s,x,23,24)){
   const t=base(s,x);
   obj('tube','metal',0xc1c4bb,s,x,t+6,10,20,10,true);
   for(const j of [10,15])obj('tube','metal',red,s,x,t+j,10.1,1,10.1);
   obj('cone','metal',steel,s,x,t+17,10,2.8,10);
  }
 }
 return {parts,solids,signs,trees,lines,trucks,lights};
}
export function fixedBox(p){
 return R.ColliderDesc.cuboid(p.w/2,p.h/2,p.l/2).setTranslation(p.x,p.y,p.z)
  .setRotation(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),p.yaw).multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),p.rx||0))).setFriction(.32);
}
