import {roads,pose} from './routes.mjs?v=7b3f56962545';
import {rand,wood,steel,ivory,amber} from './scenery.mjs?v=7b3f56962545';
const blue=0x075fa4,red=0xd54429;
export function coast(kit,ground){
 const {frame,site}=kit;
 const {kiyi,koy,bag,halka}=roads;
 for(const [a,b] of [[262,334],[1126,1210]]){
  for(let s=a;s<=b;s+=4){
   const p=pose(kiyi,s),f=frame(p.x,p.y,p.z,-p.heading);
   for(const d of [-1,1]){
    if(a===262&&d===-1){
     if((s-a)%12===0){
      f.form('cube','limestone',0xcbd4cc,-6,2.35,0,1.16,8,1.26);
      f.hull(1.16,8,1.26,-6,2.35);
     }
     continue;
    }
    f.form('cube','limestone',0x998775,6*d,2.3,0,1.24,8,4.6);
    f.hull(1.24,8,4.6,d*6,2.3);
    f.form('cube','light',amber,5.32*d,1,0,.12,.18,4.4,0,Math.atan(p.slope));
    for(let j=0;j<4;j++){
     const k=rand(s+j);
     f.form('shelf','limestone',j%2?0xbcb098:0xd7c4a4,d*(11.6+k),1+j*3.2,0,9.4,5.4,10,.08-k*.22,.08,-d*.14);
     if(j===3&&s%12===2)kit.out.trees.push([f.pt(d*10,11.4,0),s,5+k*4,12,1]);
    }
   }
   f.form('cube','limestone',0x8b827a,0,7.53,0,13,2.6,4.54,0,Math.atan(p.slope));
   f.hull(13,2.6,4.54,0,7.53);
   if(a!==262){
    f.form('shelf','limestone',0xd7c5a6,0,9.8,0,21,3,9,0,Math.atan(p.slope));
    if(s===a||s===b)for(const d of [-1,1]){
     for(let i=0;i<5;i++){
      const q=i*Math.PI/12;
      f.form('cube','limestone',0xf2dfb9,d*5.84*Math.cos(q),2.35+4.92*Math.sin(q),s===a?2.42:-2.42,1.12,1.61,.58,0,0,d*q);
     }
    }
    if(s%8===6)kit.out.trees.push([f.pt(4,10,0),s,8+rand(s)*3,11,1]);
   }
   if(s%8===6){
    f.form('cube','light',0xffdfa3,0,6.05,0,3,.18,.6);f.lamp(0,5.3,0,166);
   }
  }
 }
 for(const s of [5770]){
  const p=pose(halka,s),f=frame(p.x,p.y,p.z,-p.heading);
  for(const d of [-1,1]){
   f.post(steel,16.74*d,4,0,.23,10);
   f.sign(s===4665?'BEYAZ KÖY  ↗':s===5215?'KORDON  •  2':'ÇINARALTI  ↗',6.6*d,7.75,0,11,2.5,'#164f74',d<0?Math.PI:0);
  }
  for(const h of [7.1,8.6])f.box(steel,0,h,-.5,34,.25,.39);
  for(let i=-16;i<16;i+=2)f.line([i,7,-.55],[i+2,8.6,-.55],.18,steel);
 }
 const light=frame(3789,39,2112);
 for(let i=0;i<10;i++)light.form('shelf','limestone',i%2?0xc3af93:0xb9a388,0,-39+4*i,0,26-i,5,26-i,.19*i,.07,.034).far=true;
 light.post(ivory,0,-1,0,8,2).far=true;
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
  const p=pose(kiyi,s,-14);
  const f=frame(p.x,p.y,p.z,-p.heading);
  f.box(wood,0,-.97,0,14,1.85,18);
  for(const z of [-8,8])f.post(wood,-5,-6,z,.28,12);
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
  arch.form('cube','limestone',0xe9c69c,20*j+10,-5,0,4,34,6);
  arch.hull(4,34,6,20*j+10,-5);
  for(let i=0;i<10;i++){
   const at=t=>[20*j-10*Math.cos(t*.314),5+7*Math.sin(t*.314),0];
   const v=at(i+.5);
   arch.form('cube','limestone',0xf4d8b2,v[0],(15+v[1])*.5,0,3.26,16.1-v[1],6.05).far=true;
  }
  arch.box(ivory,20*j,15.5,0,20,.95,7).far=true;
 }

}
