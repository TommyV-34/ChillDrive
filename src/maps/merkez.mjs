import {roads} from './routes.mjs?v=cc18e6ea4e0c';
import {streets} from './kent-kit.mjs?v=cc18e6ea4e0c';
import {steel,ivory,amber,glass} from './scenery.mjs?v=cc18e6ea4e0c';
const pi=Math.PI;
export function merkez(kit){
 const {place,walk}=streets(kit,roads.cadde5);
 const skyline=[17,25,11,15,21,30,18,13,23,16,29,12,19];
 const palette=[0xffe1be,0xb2c3cf,0xe7a179,0xc5a598,0xadcbca,0xe1d3c8];
 for(const d of [-1,1]){
  walk(20,1018,d,'centre');
  for(const s of [32,426,488,755,777]){
   const f=place(s,d,14);
   if(!f.safe(11,13))continue;
   f.put('Sidewalk_NoCurb_3m',0,-.042,-5.7,3.75,1,4.4,0xd0c4bb);
   f.tree(s,14,4,1.05,0,-6);f.hull(.6,6,.6,0,3,-6);
   f.put('bench',0,0,-2,1.66);f.hull(1.95,.9,.5,0,.45,-2);
   f.put('lamp1',4,0,-3,1.35,1.58,1.35);f.hull(.25,5.8,.25,4,2.9,-3);
  }
  let id=Number(d===1)*7;
  for(const [a,b] of [[39,171],[179,297],[305,420],[497,604],[611,746],[782,898],[905,1014]]){
   for(let start=a;start<b-16;id++){
    const size=[20,26,22,24,28,18][id%6],w=Math.floor((b-start<size+16?b-start:size)/2)*2;
    const s=start+w/2,f=place(s,d);start+=w+.3;
    if(!f.safe(w,17))continue;
    const tint=palette[id%6],n=skyline[id%13]+(d>0?1:0),h=n*3;
    if(a===497&&s<550&&d===-1){
     f.put('Sidewalk_NoCurb_3m',0,-.03,-8,w/3,1,5.4,0xf6d8b3);
     for(const x of [-2,2]){
      f.post(steel,x,2.4,-4,.11,4.8);f.hull(.23,4.8,.23,x,2.4,-4);
      f.put('pennant',x+.6,3.25,-4,1.14,2.86,1,0xffffff,pi/4);
     }
     f.tree(id,13,1,1.05,0,-9);f.hull(.64,8,.64,0,4,-9);
     for(const x of [-5,5]){
      f.put('bench',x,0,-3,1.65);f.hull(1.9,1,.5,x,.5,-3);
      f.put('lamp1',x,0,-11,1.5,1.6,1.5);f.hull(.3,6,.3,x,3,-11);
     }
     continue;
    }
    if(a===611&&s<635&&d===1){
     for(let k=0;k<8;k++){
      f.put('Roof_4x4',0,3*k,-8,w/4,2,4);
      f.put('Brick_Plain_3',0,k*3,-.15,w/2,.31,1,0xf6dec2);
      for(const x of [-1,0,1])f.put('Metal_Column_Center',x*(w/2-1),k*3,-.3,2,1,2,steel);
     }
     f.hull(w,21,16,0,10.5,-8);
     f.sign('P   •   KATLI OTOPARK',0,3.75,.26,11,1.7,'#165579');
     continue;
    }
    f.base(w,h,17,tint);
    const cinema=d===-1&&a===179&&s<204;
    const name=(id*5+Number(d>0)*3)%18;
    for(let j=0;j<w/2;j++){
     const x=j*2+1-w/2;
     if(j===Math.floor(w/4)){
      f.put('DoorFrame_Metal_Single',x,0,0);f.put('Door_2',x+.5,.01,-.11);
     }else f.put(id%2?'Metal_FirstFloor_Window':'Metal_FullWindow',x,0,0).room=cinema?0:name%6+6*(j%3);
     if(j%2===0)f.put('Metal_Column_Center',x-1,0,.08,1.04,n,1,ivory);
     for(const y of [3,h-1])f.put('Cornice_Trim_Center',x,y,.24,1,1,1);
     for(let k=1;k<Math.min(10,n);k++){
      const arch=id%3===0&&k%4===1;
      f.put(arch?'Brick_Window_Trim_Single':id%3===2?'Metal_Window_Half':'Metal_FullWindow',x,k*3,0,1,1,1,tint);
     }
    }
    f.put('distance',0,30,0,w,h-30,1,tint);
    for(let y=15;y<h;y+=12)f.put('Cornice_Metal_Center',0,y,.1,w/2,.52,1,tint);
    for(const side of [-1,1])for(let k=0;k<7;k++){
     f.put('Metal_Window',side*(w/2+.42),k*3,-8,4,1,1,tint,side*pi/2);
     if(k===1)f.put('brand'+name,side*(w/2+.75),3.5,-8,9,1.4,1,0xffffff,side*pi/2);
    }
    f.put('Roof_4x4',0,h+1,-8,w/5,6,3);
    if(n>=22)f.post(steel,0,h+6,-8,.22,14).far=true;
    if(cinema){
     f.box(0x9a2416,0,4.8,1.46,w-.32,2.2,3.6);
     f.sign('★   R Ü Y A    S İ N E M A S I   ★',0,4.75,3.31,w-1,1.86,'#93211c');
     for(const side of [-1,1])f.sign('SİNEMA',side*w/2,4.8,1.55,3.44,1.9,'#b22722',side*pi/2);
     for(let i=1;i<w;i++)for(const y of [3.83,5.73])f.form('rock','light',0xffcc73,i-w/2,y,3.36,.13,.13,.13);
    }else{
     f.put('brand'+name,0,3.52,.87,w*.62,1.32);
     for(const side of [-1,1])f.put('blade'+name,side*.09+w*.38,6.28,1.62,2.6,5.85,1,0xffffff,side*pi/2);
     f.put('Roof_4x4',0,3.05,1,w/4,1.2,.6,id%2?glass:amber);
    }
   }
  }
 }
}
