import {roads,pose,half} from './routes.mjs?v=cc18e6ea4e0c';
import {zone} from './regions.mjs?v=cc18e6ea4e0c';
import {town,flower} from './district-kit.mjs?v=cc18e6ea4e0c';
import {rand,wood,steel,ivory,amber,glass} from './scenery.mjs?v=cc18e6ea4e0c';
const blue=0x075fa4,red=0xd54429;
export function coast(kit,ground){
 const {frame,out,site}=kit,{house,plant,cut}=town(kit,3,ground);
 const {kiyi,koy,bag,halka}=roads;
 for(const r of [kiyi,koy,bag,halka]){
  for(let s=31,i=0;s<r.length;i++,s+=13){
   const p=pose(r,s),w=half(r,s);if(zone(p)!==3)continue;
   if(r===kiyi&&(s>245&&s<352||s>1110&&s<1227))continue;
   if(r===bag&&s>185&&s<395)continue;
   for(const d of [-1,1]){
    if(r===kiyi&&d===-1){
     if(i%8===0)plant(r,s,-9,1,11);
     continue;
    }
    const grove=r===bag||r.loop&&i%15<7||r===kiyi&&i%22<10;
    if(grove){
     for(let j=0;j<4;j++)plant(r,s,d*(w+5+j*10),j+(j===0?1:0),j?5+rand(i)*4:12);
     const f=site(r,s,d*(w+1.82),.7,12);
     if(f){
      f.form('cube','cliff',0xe1c7aa,0,-.32,0,.63,2.78,13);
      f.hull(.62,2.78,13,0,-.32);
     }
    }else{
     const f=house(r,s,d*(w+8),i%5===0?1:0,i+(d>0?1:0));
     if(f){
      const v=i%5===0?7.35:5.92;
      for(let j=0;j<6;j++)f.form('rock','stone',j%2?flower:0xef61a0,3.9-j*.59,3.79+Math.sin(j+i),v,.99,.86,.66,.43*j);
      f.post(wood,4,1.59,v,.12,3.4);
     }
     if(i%2===0)house(r,s,d*(w+31),2,i);
     plant(r,s+5,d*(w+2),i,6+rand(i)*7);
    }
   }
  }
 }
 for(const [a,b] of [[262,334],[1126,1210]]){
  for(let s=a;s<=b;s+=4){
   const p=pose(kiyi,s),f=frame(p.x,p.y,p.z,-p.heading);
   for(const d of [-1,1]){
    f.form('cube','cliff',0x998775,6*d,2.3,0,1.24,8,4.6);
    f.hull(1.24,8,4.6,d*6,2.3);
    f.form('cube','light',amber,5.32*d,1,0,.12,.18,4.4,0,Math.atan(p.slope));
    f.form('rock','cliff',0xcab595,12*d,6,0,6.3,9,8,s);
   }
   f.form('cube','cliff',0x8b827a,0,7.53,0,13,2.6,4.54,0,Math.atan(p.slope));
   f.hull(13,2.6,4.54,0,7.53);
   f.form('rock','cliff',0xb4a290,0,14,0,10,6.4,8.5,s);
   if(s%8===6){
    f.form('cube','light',0xffdfa3,0,6.05,0,3,.18,.6);f.lamp(0,5.3,0,166);
   }
  }
 }
 for(const s of [4665,5215,5770]){
  const p=pose(halka,s),f=frame(p.x,p.y,p.z,-p.heading);
  for(const d of [-1,1]){
   f.post(steel,16.74*d,4,0,.23,10);
   f.sign(s===4665?'BEYAZ KÖY  ↗':s===5215?'KORDON  •  2':'ÇINARALTI  ↗',6.6*d,7.75,0,11,2.5,'#164f74',d<0?Math.PI:0);
  }
  for(const h of [7.1,8.6])f.box(steel,0,h,-.5,34,.25,.39);
  for(let i=-16;i<16;i+=2)f.line([i,7,-.55],[i+2,8.6,-.55],.18,steel);
 }
 const light=frame(3789,39,2112);
 light.form('rock','cliff',0xc19e79,0,-17,0,27,22,27).far=true;
 for(let i=0;i<8;i++)light.post(i%3===2?red:ivory,0,i*7,0,6-i*.34,7.05).far=true;
 light.post(blue,0,53,0,5.7,1.21).far=true;
 light.form('tube','light',0xffec96,0,56,0,3.81,5.24,3.81).far=true;
 light.form('sail','metal',red,0,60,0,7,5,7).far=true;
 for(let i=0;i<41;i++){
  const f=i<22?frame(3830+rand(i+1)*328,0,1600+rand(i)*754,i):frame(2740+rand(i)*1014,0,2380+rand(i+31)*154,i);
  const w=1+rand(i+654)*1.96;
  f.form('cone','metal',i%2?blue:ivory,0,.69,0,1.18*w,1.8,3*w,0,0,Math.PI);
  f.post(steel,0,4*w,0,.13,8*w);
  for(let j=0;j<14;j++)f.box(j===9?blue:ivory,0,w*(7.63-.46*j),w*j*.066,.14,.49*w,w*(.22+j*.13));
 }
 for(const s of [508,871,1360,1560,1790,2030]){
  const p=pose(kiyi,s,-13);
  const f=frame(p.x,p.y,p.z,-p.heading);
  f.box(wood,0,-.97,0,14,1.85,18);
  for(let j=-3;j<=3;j++){
   f.box(ivory,0,1,j*2.4,1.8,.2,1.33);f.post(blue,0,.48,j*2.4,.19,1);
   if(j%2===0){
    f.post(ivory,0,1.8,j*2.4,.064,3.6);f.form('cone','metal',j===0?red:blue,0,3.7,j*2.4,2,.55,2);
   }
  }
 }
 const plaza=site(koy,600,-19,22,24);
 if(plaza){
  plaza.box(0xe4d0b8,0,-.6,0,22,1.15,24);plaza.post(ivory,0,.46,0,4,.92);
  plaza.post(blue,0,.91,0,3.75,.2);plaza.post(ivory,0,2,0,.75,3.5);
  for(let j=0;j<6;j++){
   const x=Math.cos(j*1.05)*8,z=Math.sin(j*1.05)*8;
   plaza.post(wood,x,1.7,z,.08,3.8);plaza.form('cone','metal',j%2?blue:ivory,x,3.65,z,2,.72,2);
   plaza.post(wood,x,.51,z,.81,1);
  }
  plaza.hull(7,.89,7);
 }
 const p=pose(bag,110),arch=frame(p.x,p.y,p.z,-p.heading);
 for(let j=-7;j<=7;j++){
  arch.form('cube','cliff',0xe9c69c,20*j+10,-5,0,4,34,6);
  arch.hull(4,34,6,20*j+10,-5);
  for(let i=0;i<10;i++){
   const at=t=>[20*j-10*Math.cos(t*.314),5+7*Math.sin(t*.314),0];
   const v=at(i+.5);
   arch.form('cube','cliff',0xf4d8b2,v[0],(15+v[1])*.5,0,3.26,16.1-v[1],6.05).far=true;
  }
  arch.box(ivory,20*j,15.5,0,20,.95,7).far=true;
 }
 cut(bag,184,398,-17);
}
