import {roads,pose,half,project} from './routes.mjs?v=cc18e6ea4e0c';
import {town,flower,sea,brick} from './district-kit.mjs?v=cc18e6ea4e0c';
import {rand,wood,glass,amber,ivory,steel} from './scenery.mjs?v=cc18e6ea4e0c';
import {zone} from './regions.mjs?v=cc18e6ea4e0c';
export function bogaz(kit,ground){
 const {site,frame,out}=kit,{house,plant,cut}=town(kit,1,ground);
 const {halka,avrupa,anadolu,cinar,yokus,kule}=roads;
 // Parallel cables trace the curvature of the deck. The old crossing uses stone arcades.
 for(const d of [-1,1]){
  let last;
  for(let s=2385;s<=3095;s+=5){
   const p=pose(halka,s,17.45*d);
   const h=s<2545?125*((s-2385)/160)**2:s>2935?125*((3095-s)/160)**2:25+100*((s-2740)/195)**2;
   const q={...p,y:p.y+h};
   if(last)out.lines.push([last,q,.97,brick,true]);
   if(s%15===0)out.lines.push([p,q,.22,ivory,true]);
   last=q;
   if(s%30===0){
    const f=frame(p.x,p.y,p.z,-p.heading);
    f.line([0,0,0],[0,10,0],.21,steel);f.line([0,10,0],[-3*d,11,0],.18,steel);
    f.form('cube','light',amber,-3*d,11,0,1.36,.3,.65);
   }
  }
  for(const s of [2545,2935]){
   const p=pose(halka,s,18*d),f=frame(p.x,p.y,p.z,-p.heading);
   f.form('cube','light',0xff6934,0,62,3.07,.53,149,.16).far=true;
   for(let j=0;j<9;j++)f.box(0x6e2e21,0,j*15,0,5.15,1.1,6.44).far=true;
   f.form('rock','light',0xff2813,0,139,0,.69,.79,.69).far=true;
  }
  const center=project(halka,1850,2290).s;
  for(let j=-6;j<=6;j++){
   const p=pose(halka,center+48*j,14*d),f=frame(p.x,p.y,p.z,-p.heading);
   f.box(0xa68164,0,-19,0,4,36,6);
   for(let n=0;n<10;n++){
    const pt=a=>[0,-20+Math.sin(a*Math.PI/10)*15,24*(1-Math.cos(a*Math.PI/10))];
    f.line(pt(n),pt(n+1),3.48,0xd6ad87);
   }
  }
 }
 function vessel(x,z,size,a){
  const {box,post,form}=frame(x,0,z,a),w=size;
  form('cone','metal',sea,0,.12*w,0,w*.9,w*.56,w*3.28,0,0,Math.PI);
  box(ivory,0,w*.6,0,w*1.38,w*.71,4.65*w);
  box(glass,0,w*.68,0,w*1.42,w*.28,4.7*w);
  box(ivory,0,w,0,w*1.67,.11*w,5*w);
  if(size>3){
   box(ivory,0,1.23*w,-w,w,.55*w,1.7*w);
   box(glass,0,1.32*w,-w,1.04*w,.2*w,1.72*w);
   post(amber,0,1.41*w,w,.25*w,w);post(steel,0,1.9*w,w,.25*w,.22*w);
   for(let j=-6;j<=6;j++)box(ivory,0,.62*w,j*w*.33,1.45*w,.62*w,.065*w);
  }
 }
 vessel(1710,1480,9,.34);vessel(1945,2030,8,-.42);
 for(let i=0;i<38;i++)vessel(1642+rand(i)*394,1070+rand(i+544)*1340,1+rand(-i)*1.75,i);
 function quay(r,s,d,i){
  const f=site(r,s,d*9.6,5.6,16,true);
  if(!f)return;
  const {box,post,line}=f;
  box(0xe3c4a4,0,-.61,0,5.52,1.2,16);
  for(const v of [-7,-2,3,7]){
   post(steel,2*d,.48,v,.065,1);
   if(i%5===1){
    post(wood,0,.47,v,.57,.9);post(ivory,0,1,v,.95,.115);post(steel,0,2,v,.05,3.3);
    f.form('cone','metal',i%2?brick:sea,0,3.38,v,1.89,.69,1.89);
   }
  }
  for(const y of [.5,.96])box(steel,2*d,y,0,.06,.068,16);
  if(i%5!==1){
   box(wood,-d,.56,1,.62,.2,2.4);box(wood,-d*.67,.89,1,.14,.66,2.4);
   for(const v of [.1,1.9])box(steel,-d,.3,v,.54,.55,.12);
  }
  if(i%6===2){
   box(wood,d*14,-.65,0,25,1,4);
   for(let u=4;u<27;u+=4)for(const v of [-2,2])post(wood,u*d,-3,v,.24,8);
   for(const u of [6,12,19]){
    box(steel,d*u,.22,1,.42,1.07,.42);post(wood,d*u,.95,1,.2,.38);
    line([d*u,.42,1],[d*(u+2),2.2,3.5],.06,steel);
   }
  }
 }
 for(const r of [avrupa,anadolu,kule,yokus,cinar,halka]){
  const side=r===anadolu?-1:1;
  for(let s=24,i=0;s<r.length;s+=16,i++){
   const p=pose(r,s);if(zone(p)!==1)continue;
   if(r.loop&&p.x>1540&&p.x<2150)continue;
   const w=half(r,s),coastal=(r===avrupa||r===anadolu)&&p.y<9;
   if(coastal)quay(r,s,side,i);
   for(const d of [-1,1]){
    if(coastal&&d===side)continue;
    if(r===cinar&&s>360&&s<570)continue;
    if(!r.loop||i%2===0){
     const f=house(r,s,d*(w+9.4),i%6===1?1:0,i+(d>0?1:0));
     if(f&&i%6===3){
      f.line([-5,8,5.5],[5,8.53,5.5],.045,wood);
      for(let k=0;k<6;k++)f.box([ivory,sea,flower][k%3],-4+k,7.39+.06*k,5.5,.81,1.32,.07);
      f.form('rock','metal',steel,1,.37,6,.42,.22,.17);
      f.form('rock','metal',steel,1.32,.57,6,.18,.22,.19);
      for(const a of [1.22,1.42])f.form('sail','metal',steel,a,.78,6,.1,.19,.1);
     }
    }
    if(i%2===0)plant(r,s+6,d*(w+2),Math.floor(i/2)+d+1,8+rand(s)*6);
    if(i%3===0)house(r,s+7,d*(w+34),2,i);
    else plant(r,s+2,d*(w+36),i);
    if(i%14===7&&!r.loop){
     const f=site(r,s,d*14,15,2);
     if(f)for(let j=0;j<15;j++)f.box(ivory,d*(j-7),j*.16-.42,0,1,.95,2);
    }
   }
  }
 }
 // Stone lookout and the domes on the opposite skyline.
 const tower=frame(1255,43,1560);
 for(const [w,y,h,c] of [[10,22,58,0xd8bd95],[11,41,1.36,steel],[11,50,2,ivory],[10.4,54,6,0xa4896a]])tower.post(c,0,y,0,w,h).far=true;
 tower.form('sail','metal',0x344452,0,71,0,15,32,15).far=true;tower.hull(18,63,18);
 for(let i=0;i<18;i++)tower.box(glass,9.97*Math.cos(i*.349),46,9.97*Math.sin(i*.349),1.7,4.2,1.4,i);
 const dome=frame(1380,37,1036);
 dome.box(0x917d6d,0,11,0,71,47,61).far=true;
 for(let i=-1;i<=1;i++)dome.form('rock','stone',0x506768,23*i,33,0,i?13:24,i?12:24,i?15:23).far=true;
 for(const d of [-1,1])for(const j of [-1,1]){
  dome.post(ivory,39*d,29,j*32,2,86).far=true;
  dome.post(0xa2907f,39*d,57,j*32,3.4,1.1).far=true;
  dome.form('sail','metal',steel,39*d,80,j*32,3,19,3).far=true;
 }
 for(const s of [6560,6750,7010]){
  const p=pose(halka,s),f=frame(p.x,p.y,p.z,-p.heading);
  for(const d of [-1,1]){
   f.form('cube','cliff',0xd7ab8e,16.9*d,6,0,3.35,22,5);
   f.box(ivory,16.9*d,14,0,4.58,1,6);
   f.form('sail','metal',sea,16.9*d,19,0,3.42,5,5);
   f.hull(3.35,22,5,d*16.9,6);
   for(let j=0;j<12;j++){
    const pt=n=>[d*(16-16*n/12),7+7*Math.sin(n*Math.PI/24),0];
    f.line(pt(j),pt(j+1),1.2,0xffd8a9);
   }
  }
 }
 for(let s=6120;s<7560;s+=22){
  const p=pose(halka,s);
  for(const d of [-1,1]){
   const f=frame(p.x,p.y,p.z,-p.heading);
   f.box(steel,d*14.88,2.9,0,.14,5.8,.14);
   f.form('rock','light',0xffbe64,d*14.88,5.88,0,.45,.69,.45);
   if(p.x<1570||p.x>2130){
    plant(halka,s,d*22,s%3,14);
    house(halka,s,d*(33+rand(s)*14),s%3,s);
   }
  }
 }
 for(const r of [avrupa,anadolu,yokus,kule,cinar]){
  for(let s=87;s<r.length;s+=192){
   const d=(s%5>2?-1:1);
   const f=site(r,s,d*(half(r,s)+1.78),2,3);
   if(!f)continue;
   f.box(wood,0,.6,0,1.3,1.35,2.55);
   for(const v of [-1,1])f.post(steel,0,1.35,v,.06,2.7);
   for(let j=-3;j<=3;j++)f.box(j%2?ivory:brick,0,2.66,j*.45,2,.13,.45,0,0,.14*d);
   for(let j=0;j<8;j++)f.form('rock','metal',j%2?amber:brick,0,1.38,j*.31-1.1,.44,.27,.23);
   f.hull(1.3,1.5,2.55);
  }
 }
 cut(cinar,360,567,18);
}
