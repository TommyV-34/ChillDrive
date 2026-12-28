import {celik} from './celik.mjs?v=7b3f56962545';
import {mese} from './mese.mjs?v=7b3f56962545';
import {merkez} from './merkez.mjs?v=7b3f56962545';
import {boulevard} from './bulvar.mjs?v=7b3f56962545';
import {roads,pose,half} from './routes.mjs?v=7b3f56962545';
import {cevre} from './cevre.mjs?v=7b3f56962545';
import {town,brick,sea} from './district-kit.mjs?v=7b3f56962545';
import {rand,wood,steel,ivory,glass,amber} from './scenery.mjs?v=7b3f56962545';
const red=0xb82415;
export function redCity(kit,ground){
 const {frame}=kit,{cut}=town(kit,0,ground);
 const {halka,bulvar,cadde5,cadde8,sanayi}=roads;
 for(const [r,s] of [[halka,130],[halka,1050],[halka,1680],[halka,7800],[cadde8,178],[cadde5,515],[sanayi,531]]){
  const p=pose(r,s),w=half(r,s);
  const f=frame(p.x,p.y,p.z,-p.heading);
  f.box(steel,0,8.2,0,2*w+9,.42,.41);
  for(const d of [-1,1]){
   f.post(steel,d*(w+3),4,0,.2,10.2);
   {
    f.box(0x171c20,d*w*.55,7.2,.12,.66,2,.28);
    f.form('rock','light',0x50ff90,d*w*.55,6.68,.27,.22,.22,.13);
   }
  }
  f.sign(s===531?'ÇELİK':s===515?'MERKEZ  ↑':s===7800?'LİMAN  ↑':s===178?'MEŞE':s<300?'LİMAN':'KIZILKENT',0,8.84,.31,8.5,1.72,'#264d42');
 }
 for(let i=0;i<5;i++){
  const x=451+rand(i)*123,z=1320+rand(i+53)*102,f=frame(x,ground(x,z,24),z);
  const h=89+rand(i+55)*115;
  f.form('cube','tower',0xc2bdac,0,h/2-6,0,36,h+12,32).far=true;
  f.hull(36,h,32);
  f.box(steel,0,h,0,25,16,22).far=true;
  f.post(steel,0,h+17,0,.45,33).far=true;
 }
 for(const [r,s] of [[sanayi,288],[bulvar,529],[cadde5,764]]){
  const p=pose(r,s),f=frame(p.x,p.y,p.z,-p.heading);
  f.box(steel,0,7,0,92,1.3,6);
  for(const d of [-1,1]){
   f.box(brick,d*13,2.7,0,3,9,7);f.hull(3,9,7,d*13,2.7);
   f.line([d*13,2,0],[d*8,6.4,0],1.25,steel);
  }
  if(r===sanayi)for(const x of [-9,-4,4,9]){
   f.form('cube','light',0xffdc91,x,6.31,0,1.6,.13,2.5);
   for(const z of [-3.03,3.03]){
    f.box(amber,x,6.98,z,2,.51,.1);
    for(const a of [-.65,0,.65])f.box(steel,x+a,6.98,z*1.02,.26,.48,.08,0,0,.43);
   }
  }
  const first=kit.out.parts.length;
  for(let j=-3;j<=3;j++){
   if(r!==sanayi){
    const x=j*12;
    f.box(0xe6daba,x,9.7,0,11.8,3.1,3.52);
    f.box(steel,x,11.31,0,11.91,.22,3.62);
    f.box(0x22292e,x,7.94,0,11.26,.42,3.3);
    for(const side of [-1,1]){
     f.box(brick,x,8.77,side*1.77,11.8,.48,.07);
     for(const u of [-4,4]){
      f.box(steel,x+u,9.58,side*1.83,1.6,2.8,.1);
      for(const a of [-.37,.37])f.box(glass,x+u+a,10.15,side*1.9,.59,1,.06);
      f.form('tube','metal',steel,x+u,8,side*1.63,.37,.26,.37,0,Math.PI/2);
     }
     for(const u of [-5.3,-2.25,-.75,.75,2.25,5.3]){
      f.box(steel,x+u,10.1,side*1.8,1.1,1.35,.12);
      f.box(glass,x+u,10.1,side*1.88,.97,1.2,.06);
     }
    }
    continue;
   }
   f.box([wood,sea,0xa7501f,steel][j+3&3],j*12,9.83,0,11.76,3.63,3.64);
   for(let k=-5;k<=5;k++)f.box(steel,j*12+k,9.81,0,.12,3.66,3.75);
  }
  if(r!==sanayi){
   const items=kit.out.parts.splice(first);
   for(const a of items)a.u=(a.z-p.z)*p.dx-(a.x-p.x)*p.dz;
   (kit.out.trains??=[]).push({p,items});
  }
 }
 for(let j=0;j<6;j++){
  const f=frame(414+j*95,3,2401+rand(j)*22);
  for(const d of [-1,1]){
   f.line([d*18,-5,0],[d*8,52,0],2.6,red);
   f.line([0,52,26*d],[0,76,0],.77,steel);
  }
  f.post(red,0,61,0,1.22,37).far=true;
  f.box(red,0,51,0,6,4,94).far=true;
  f.post(steel,0,39,29,.16,23);f.box(amber,0,28,29,4,3,10);
 }
 boulevard(kit);
 merkez(kit);
 mese(kit);
 celik(kit);
 cevre(kit,ground);
 cut(cadde8,698,922,17);
}
