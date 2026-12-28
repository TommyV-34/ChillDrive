import {roads,pose,half,projectPeak} from './routes.mjs?v=cc18e6ea4e0c';
import {scenery,rand,wood,ivory,steel,glass,amber} from './scenery.mjs?v=cc18e6ea4e0c';

export function country(ground,out){
 const {site,frame}=scenery(ground,out),{orman,dag,halka,liman,rihtim}=roads;
 const brick=0xb44326,teal=0x128b89,pine=0x475729;
 for(let s=68;s<orman.length-35;s+=8){
  if(s%312<142){
   const d=s%16===4?1:-1,f=site(orman,s,d*5.9,1,1,true);
   if(f){
    f.tree(s,14+rand(s)*3,6+Math.floor(rand(s)*3),2.42);f.hull(.53,7,.53);
    f.line([0,4.9,0],[-4*d,9,1],.21,wood);
   }
  }
  if(s%216===68){
   const f=site(orman,s,-8,4,9);
   if(!f)continue;
   f.hull(3,2,7);
   for(let i=0;i<4;i++)for(let j=0;j<5-i;j++){
    const u=(j+i*.5-2)*.59,y=.26+i*.48;
    f.form('tube','stone',wood,u,y,0,.33,7,.33,0,Math.PI/2);
    for(const v of [-3.5,3.5])f.form('tube','metal',0xe3ac61,u,y,v,.252,.055,.252,0,Math.PI/2);
   }
  }
 }
 for(const s of [286,895,1420,1785]){
  const f=site(orman,s,12,10,12);if(!f)continue;
  f.box(wood,0,1,0,7,5,8);f.hull(7,5,8,0,1);
  f.form('sail','metal',pine,0,5,0,6.6,3.5,7);
  for(const v of [-2,1])f.box(amber,-3.51,2,v,.1,1.4,1.1);
  f.box(steel,0,5,2,1,5,1);
 }
 for(const d of [-1,1]){
  const f=site(orman,618,d*5.4,.5,12,true);
  if(f){f.hull(.22,1.35,12);for(let i=-6;i<=6;i+=2)f.box(wood,0,.39,i,.25,1.75,.25);
   for(const h of [.5,1.1])f.box(wood,0,h,0,.22,.2,12)}
  for(let i=6;i<34;i+=2){
   const p=pose(orman,618+Math.sin(i*.25),d*i);
   const f=frame(p.x,ground(p.x,p.z,p.y)+.04,p.z,-p.heading);
   f.box(0x4e9ea7,0,0,0,2.3,.1,3.6);
   f.form('rock','cliff',0x927d5d,0,0,1.75*d,1,.6,.9);
  }
 }
 let last;
 for(let s=90;s<dag.length-65;s+=87){
  const p=pose(dag,s),d=p.dx>0?1:-1;
  if(p.x>1960&&p.x<2360)continue;
  for(let j=0;j<4;j++){
   const f=site(dag,s+j*4,d*6,.9,3.7,true);if(!f)continue;
   f.form('cube','cliff',0xccb8a1,0,.12,0,.7,1.2,3.65);f.hull(.7,1.2,3.65,0,.12);
   if(j===2&&Math.abs(p.heading-pose(dag,s+40).heading)>.2){
    f.post(steel,0,1,0,.06,2);f.sign(d<0?'❯ ❯':'❮ ❮',0,1.9,0,2,1,'#b65710');
   }
  }
  for(let j=0;j<8-p.y/30;j++)site(dag,s+j*9,-d*(16+rand(j+s)*13))?.tree(s+j,9+rand(j*s)*8,9);
 }
 for(let i=0;i<9;i++){
  const s=projectPeak-215+69*i,f=site(dag,s,14,3,4);
  if(!f)continue;
  f.post(steel,0,12,0,.56,33);f.box(steel,0,28,0,6,.6,1);f.hull(1.1,32,1.1);
  const p=f.pt(0,28,0);
  if(last){
   for(const d of [-2,2])out.lines.push([{...last,z:last.z+d},{...p,z:p.z+d},.09,steel]);
   const g=frame((p.x+last.x)/2,(p.y+last.y)/2,(p.z+last.z)/2+2);
   g.box(steel,0,-1,0,.14,2,.14);g.box(brick,0,-3.4,0,3.6,3.2,2.6);
   g.box(glass,0,-3,0,3.69,1.5,2.68);g.box(ivory,0,-1.8,0,3.8,.25,2.8);
  }
  last=p;
 }
 for(const r of [roads.kasaba,roads.koprulu,roads.toprak]){
  for(let s=48;s<r.length-20;s+=13){
   const d=rand(s)>.5?1:-1,f=site(r,s,d*(half(r,s)+2),1,9);
   if(f){
    f.form('cube','cliff',0xd8bb8c,0,0,0,.62,1.65,9);f.hull(.62,1.65,9,0,0);
    f.box(ivory,0,.85,0,.7,.12,9);f.tree(s,5+rand(s)*3,s%3,1.48,d*2,1);
   }
  }
  for(let s=96;s<r.length-20;s+=211){
   const f=site(r,s,11,7,10);if(!f)continue;
   f.hull(6,5,8);f.box(ivory,0,1.65,0,6,5,8);f.box(glass,-3,1.48,0,.09,2.75,6.7);
   f.box(teal,-3.74,3,0,1.9,.14,8,0,0,.21);f.box(brick,0,4.24,0,6.55,.24,8.5);
   f.sign(s%2?'KAVUN  •  ÇAY':'KİLER  BAKKAL',-3.07,3.62,0,5.7,.94,'#933e29',-Math.PI/2);
   for(const z of [-2,2]){f.post(wood,-4.55,.4,z,.6,.83);f.post(ivory,-4.55,.87,z,.83,.12)}
  }
  const t=site(r,155,-8,3,6);if(t){
   t.box(brick,0,1.23,0,1.4,1,3.75);t.hull(2.5,2,4);t.box(glass,0,2.1,1,1.56,1.5,1.52);t.box(ivory,0,3,1,1.83,.25,2);
   for(const j of [-1,1])for(const v of [-1,1]){
    const h=v>0?1:.56;t.form('tube','metal',0x1b2121,j,h,v*1.28,h,.54,h,0,0,Math.PI/2);
    t.form('tube','metal',amber,j*1.28,h,v*1.28,h*.52,.05,h*.52,0,0,Math.PI/2);
   }
  }
 }
 const square=site(roads.kasaba,630,-14,13,18);
 if(square){
  square.box(0xd3bc96,0,-.53,0,13,1,18);
  square.post(ivory,0,.26,0,3,.52);square.post(teal,0,.54,0,2.7,.09);
  square.post(ivory,0,1,0,.38,2);square.post(ivory,0,1.85,0,1.33,.31);square.hull(5,.8,5);
  for(let j=0;j<4;j++)square.line([0,2,0],[Math.cos(j*1.57)*1.6,.61,Math.sin(j*1.57)*1.6],.09,0xaee1ee);
 }
 const m=site(roads.kasaba,590,-60,21,20);
 if(m){
  m.box(ivory,0,2,0,16,14,16);m.form('rock','metal',0x607b74,0,9,0,8,6,8);m.hull(16,14,16);
  m.post(ivory,8,12,8,1.28,32);m.post(0x796d52,8,22,8,2,.6);m.form('sail','metal',steel,8,32,8,2,9,2);
 }
 for(let s=4360;s<halka.length-50;s+=29){
  if(s<5150||s>6800){
   const f=site(halka,s,-17,5,7);if(!f)continue;
   f.post(wood,0,1,0,.06,3.5);f.form('cone','metal',s%2?brick:teal,0,2.54,0,2.2,.63,2.2);
   f.box(ivory,0,.31,1.05,2,.32,.78);f.box(0xdcc185,0,-.54,0,7,1.07,22);
  }else if(s%3===0){
   const p=pose(halka,s,-52-rand(s)*27),f=frame(p.x,0,p.z,-p.heading+.75);
   f.form('cone','metal',ivory,0,.36,0,2.3,1.65,7,0,0,Math.PI);f.box(glass,0,1.5,0,2,1,4);
   f.post(steel,0,8,0,.08,16);f.line([0,15,0],[0,1,5],.065,steel);
   for(let j=0;j<12;j++)f.box(j===7?teal:ivory,0,14-j,1+j*.15,.1,1.1,.6+j*.33);
  }
  if(s%4===0){
   const f=site(halka,s,29,17,26);if(!f)continue;
   const h=s%5===0?6:13+(s%7)*3;
   f.form('cube','facade',ivory,0,h/2-1,0,16,h+2,24);f.hull(16,h+2,24,0,h/2-1);
   for(let y=4;y<h;y+=3.4)f.box(ivory,-8.2,y,0,2,.28,24);
   f.box(teal,-9.2,3.4,0,3,.4,20);f.sign(h===6?'LİMON KAFE':'PANSİYON  •  LİVA',-8.14,4.9,0,10,1.25,'#077073',-Math.PI/2);
  }
 }
 for(const r of [liman,rihtim]){
  for(let s=50;s<r.length-25;s+=25){
   const f=site(r,s,15,10,24);
   if(f){
    f.form('cube','wet',0x737576,0,-.96,0,10,2,24.5);
    for(const u of [-1.1,1.1])f.box(steel,u,.11,0,.15,.18,25);
    if(s%225>60){
     f.box(steel,0,.95,0,3,1.18,18);f.box(s%50?brick:teal,0,3.05,0,3,3,15.6);f.hull(3,5,18);
     for(let j=-7;j<=7;j++)f.box(steel,0,3,j,3.08,3.05,.16);
    }
   }
   if(s%50===0){
    const g=site(r,s,-8,.3,1);if(!g)continue;
    g.post(steel,0,5,0,.14,12);g.hull(.3,12,.3);
    g.form('cube','light',amber,0,11,0,1.8,.4,.87);g.lamp(0,10,0,310);
   }
  }
 }
 const ship=frame(2830,0,2070,.24);
 ship.form('cone','metal',0x263748,0,5,0,111,16,23,0,0,Math.PI);
 ship.box(brick,0,1,0,167,2,32);
 for(let i=0;i<8;i++)for(let j=0;j<4;j++)ship.box([brick,teal,amber,steel][(i+j)%4],-44+i*14,14+j*3,0,13.8,2.87,22);
 ship.box(ivory,-63,19,0,19,21,25);ship.box(glass,-63,28,0,23,2,28);ship.box(ivory,-63,30,0,24,1,29);
 ship.post(brick,-78,23,0,4,24);ship.post(steel,-78,35,0,4,3);
 return out;
}
