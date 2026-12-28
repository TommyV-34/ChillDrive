import {roads,pose,junction,projectPeak,half} from './routes.mjs?v=cc18e6ea4e0c';
import {town} from './district-kit.mjs?v=cc18e6ea4e0c';
import {rand,steel,ivory,glass,amber} from './scenery.mjs?v=cc18e6ea4e0c';
import {zone} from './regions.mjs?v=cc18e6ea4e0c';
const pink=0xff1458,blue=0x16c8ff,red=0xc62311;
export function hoshi(kit,ground){
 const {frame,site,out}=kit,{house,plant,cut}=town(kit,2,ground);
 const {neon1,neon2,ekspres,gecit,halka}=roads;
 // Each shop contributes its own light ribbon on the pavement, in road space.
 for(const r of [neon1,neon2]){
  const prev=[null,null];
  for(let s=27,i=r===neon1?0:3;s<r.length-18;s+=14,i++){
   const p=pose(r,s);
   for(const side of [-1,1]){
    const k=side>0?1:0,j=i+3*k,col=(i+k)%2?blue:pink;
    const f=house(r,s,side*13.1,i%3===1?1:0,j);
    if(f&&j%3===1){
     f.box(red,-3,1.13,7.57,1.6,2.43,1.12);
     for(let v=0;v<3;v++){
      f.form('cube','light',ivory,-3,2.1-v*.32,8.15,1.38,.26,.07);
      for(let a=0;a<5;a++)f.box([blue,pink,amber][(a+v)%3],-3.52+a*.26,2.1-v*.32,8.22,.13,.21,.07);
     }
     f.box(steel,-3,.6,8.15,1,.32,.08);
    }
    const end=site(r,s,side*6.3,.34,.42,true);
    if(end&&i%2===0){
     end.post(steel,0,5,0,.13,11);end.hull(.26,11,.26);
     end.box(steel,0,9.62,0,3.2,.22,.26);
     const here=end.pt(0,9.72,0);
     if(prev[k])for(const x of [-1.3,0,1.3]){
      const a={...prev[k],x:prev[k].x+x},b={...here,x:here.x+x},q={x:(a.x+b.x)/2,y:(a.y+b.y)/2-1.4,z:(a.z+b.z)/2};
      out.lines.push([a,q,.055,steel],[q,b,.055,steel]);
     }
     prev[k]=here;
    }
    if(i%2===0)house(r,s,side*35,2,j);
   }
   if(i%7===2){
    const f=frame(p.x,p.y,p.z,-p.heading);
    f.line([-7,9,0],[7,9,0],.08,steel);
    for(let j=-5;j<=5;j+=2)f.form('rock','light',j===1?ivory:pink,j,8.55,0,.31,.45,.31);
   }
  }
  const p=pose(r,r.length*.46),f=frame(p.x,p.y,p.z,-p.heading);
  f.box(steel,0,8,0,72,1.6,6);
  f.box(0x8f999f,0,10,0,68,3.4,3.6);
  f.form('cube','light',blue,0,9.2,0,67,.26,3.74);
  for(let j=-14;j<=14;j++)f.form('cube','light',j%4?0xffd090:0x516185,2.29*j,10.5,0,1.87,1.03,3.68);
 }
 for(const r of [ekspres,halka]){
  for(let i=0,s=r.loop?15:10;s<r.length;s+=10,i++){
   const p=pose(r,s);if(zone(p)!==2||junction(r,s,10))continue;
   for(const side of [-1,1]){
    const d=side*(r.width/2+.74),f=frame(p.x,p.y,p.z,-p.heading);
    if(i%27<14){
     f.form('cube','acoustic',0x616383,d,1.28,0,.22,3.61,10.3,0,Math.atan(p.slope));f.hull(.22,3.56,10,d,1.31);
     f.form('cube','light',side===1?blue:pink,d,2.94,0,.32,.12,10.5,0,Math.atan(p.slope));
     f.box(steel,d,1.42,4.8,.34,3.77,.36);
    }
    if(i%3===0){
     f.post(steel,d,4,0,.105,8.45);f.line([d,8.1,0],[d-2.52*side,8.6,0],.15,steel);
     f.form('cube','light',amber,d-2.54*side,8.55,0,1.6,.29,.37);f.lamp(d-2.54*side,8,0,285);
    }
    if(i%3===2){
     const g=site(r,s,side*(32+rand(i)*21),18,22);
     if(!g)continue;
     const h=13+rand(i+side*241)*69;
     g.form('cube','tower',glass,0,h/2-9,0,18,h+18,21);g.hull(18,h+18,21,0,h/2-9);
     for(let n=4;n<h;n+=11)g.form('cube','light',n%2?blue:amber,0,n,0,18.11,.17,21.11);
     g.form('cube','light',pink,0,h+.16,0,18.5,.43,21.6);
    }
   }
  }
 }
 // Ridge, lookout, torii and road mirrors.
 for(let s=310;s<3560;s+=221){
  const p=pose(gecit,s),d=Math.sign(p.dx||1);
  if(s%3===2){
   const f=frame(p.x,p.y,p.z,-p.heading);
   for(const j of [-1,1])f.post(steel,6*j,3.8,0,.24,9.3);
   f.box(steel,0,7.46,0,30,.85,3.4);
   for(let i=-10;i<=10;i++)f.box(0xb42e1d,i,8.44,0,.19,1.44,3.49);
   f.box(0xb42e1d,0,9.21,0,29,.24,3.64);
   f.form('cube','light',amber,0,7.19,1.74,11,.21,.12);
  }else{
   for(let j=0;j<5;j++){
    const f=site(gecit,s+8*j,d*5.65,.64,.73,true);
    if(!f)continue;
    f.post(steel,0,1.12,0,.095,2.58);
    f.form('rock','light',j%2?0xff8454:0xff3316,0,2.43,0,.32,.51,.32);
    f.box(steel,0,2.94,0,.77,.14,.76);
    if(j===2)f.lamp(0,2.1,0,84);
   }
   const f=site(gecit,s,-d*14,6,7);
   if(f)for(let i=0;i<4;i++){
    f.box(red,0,1.9+i*3,0,4,3.2,4);
    f.form('cube','light',amber,0,2+i*3,0,4.1,.64,4.1);
    f.form('sail','metal',steel,0,4+i*3,0,6-i*.41,2.8,6-i*.41);
   }
  }
 }
 const peak=frame(3530,4,-475),snow=0xdfe9ff;
 for(let j=0;j<9;j++){
  const h=rand(j)*168+215;
  peak.form('sail','cliff',0x454778,(j-4)*156,h/2,0,592,h,520,j*.2).far=true;
  peak.form('sail','metal',snow,(j-4)*156,h*.89,0,143,h*.23,126,j*.2).far=true;
 }
 for(let i=0,s=38;s<gecit.length-25;i++,s+=9){
  const p=pose(gecit,s);
  if(Math.abs(s-projectPeak)<45)continue;
  for(const d of [-1,1]){
   const u=d*(8+rand(i+d)*6);
   if(!(s>720&&s<972))plant(gecit,s,u,i%4===0?2:0,10+rand(i)*15);
   plant(gecit,s,d*(19+rand(i+d*538)*31),i,12+rand(i)*18);
  }
  if(i%11===0){
   const f=site(gecit,s,(p.dx<0?-1:1)*5.8,.54,1.2,true);
   if(!f)continue;
   f.post(red,0,1.35,0,.09,3.4);f.hull(.18,3.3,.18);
   f.form('tube','metal',red,0,2.9,0,.7,.16,.7,0,Math.PI/2);
   f.form('rock','wet',0xbdcede,0,2.9,.09,.59,.59,.17);
   f.form('cube','light',amber,0,1,0,.24,.49,.24);
  }
 }
 for(const s of [109,1017,projectPeak+83,3179]){
  const p=pose(gecit,s),f=frame(p.x,p.y,p.z,-p.heading);
  for(const j of [-1,1]){
   f.form('tube','metal',red,j*6,4,0,.57,11,.57,0,0,j*.03);
   f.post(steel,j*6,.62,0,.7,1.86);f.hull(1.2,11,1.2,6*j,4);
   f.form('cube','light',amber,5*j,7.62,0,.79,1.08,.79);
   f.lamp(5*j,7.2,0,260);
  }
  f.box(red,0,8.1,0,15,.58,.51);f.box(red,0,9.84,0,18,.7,1);
  f.box(steel,0,10.31,0,19,.38,1.36);f.sign('星',0,9,.38,1.27,1.7,'#252137');
 }
 const p=pose(gecit,projectPeak),f=frame(p.x,p.y,p.z,-p.heading);
 f.box(steel,20,-1,0,24,1.9,36);f.hull(24,1.9,36,20,-1);
 for(let i=-5;i<=5;i++)f.box(ivory,24,-.026,i*3,6,.08,.14);
 for(const i of [-1,1])f.post(steel,28*i,5,0,.2,13);
 f.sign('星 の 展望台',9,2,0,7,1.7,'#351f55');
 cut(gecit,721,969,19);
}
