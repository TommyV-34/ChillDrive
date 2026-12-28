import {roads,pose,junction} from './routes.mjs?v=8ea934e8b0e3';
import {streets} from './kent-kit.mjs?v=8ea934e8b0e3';
import {steel,ivory,amber,glass,rand} from './scenery.mjs?v=8ea934e8b0e3';
import {fence} from './celik.mjs?v=8ea934e8b0e3';
const red=0xc53f1e,teal=0x20545c,pi=Math.PI;
function crossing(f){
 for(const d of [-1,1]){
  const x=d*19;
  f.form('cube','brick',0xbc6441,x,3.6,0,4,11,11);
  f.hull(4,11,11,x,3.6);
  f.form('cube','brick',0xcc8355,d*33,4.15,0,24,12,10);
  f.hull(24,12,10,d*33,4.15);
  for(const z of [-4,4]){
   f.line([x,2,z],[d*11,8.95,z],1.52,0x8c4733);
   f.line([x,3,z],[d*14,8.91,z],1.5,0xa25939);
  }
  for(const a of [-1,1]){
   f.form('cube','brick',0xd57341,a*20,9,d*4.9,5,12,2.4);
   f.box(ivory,a*20,15,d*4.9,5.5,.55,2.7);
   f.box(steel,a*20,12.4,d*6.2,2.4,3.2,.21);
   for(const u of [-.8,0,.8])f.form('cube','light',0xffc470,a*20+u,12.4,d*6.35,.42,2.87,.13);
  }
  f.box(ivory,0,9.8,d*5.05,90,.34,.28);
  for(let j=-42;j<=42;j+=3)f.post(steel,j,10.52,d*4.8,.087,1.56);
  f.box(steel,0,11.18,d*4.8,89,.19,.17);
 }
 f.form('cube','brick',0xbf6944,0,9,0,90,1.84,10);
 for(let x=-14;x<=14;x+=4)f.form('cube','light',0xffcb70,x,8.05,0,1.42,.16,3.3);
 for(const s of [-1,1])f.sign('K I Z I L K E N T',0,9,s*5.19,15,1.48,'#254349',s<0?pi:0);
}
function fuel(f){
 f.box(0x827974,0,-.29,-12,72,.38,40);
 f.box(teal,0,7,-7,46,1.31,17);
 f.form('cube','light',0xffab3e,0,6.46,-7,46.2,.35,17.15);
 f.box(ivory,0,7.62,-7,46.2,.18,17.24);
 f.sign('P İ S T O N     9 6',0,7.04,1.7,15,1.05,'#20545c');
 for(const x of [-16,-5,5,16]){
  f.post(red,x,3,-7,.38,7);
  f.hull(.77,7,.77,x,3,-7);
  for(const z of [-10,-4]){
   f.box(ivory,x,1,z,1.5,2.18,1.08);f.hull(1.5,2.2,1.08,x,1,z);
   f.box(red,x,.6,z,1.58,.89,1.14);f.box(steel,x,1.51,z+.57,1.04,.59,.06);
   f.form('cube','light',0xffe0a2,x,6.29,z,2.8,.19,1.58);
  }
 }
 for(const x of [-27,27]){
  f.post(teal,x,7,0,.45,17);f.hull(.9,17,.9,x,7);
  for(const a of [-1,1]){
   f.sign('P 96',x+a*.19,14,0,8,5,'#be401d',a*pi/2);
   f.sign('YAKIT',x+a*.19,10.2,0,7,2,'#204647',a*pi/2);
  }
 }
}
function board(f,n){
 const text=['GÜNEY   •   72','FREKANS  91','AKS   /   800','MAVİ   ROTA'];
 for(const u of [-5,5]){
  f.post(steel,u,5,0,.31,12);f.hull(.65,12,.65,u,5,0);
 }
 f.box(steel,0,10.4,0,19,7,.44);
 for(const a of [-1,1]){
  f.sign(text[n%4],0,10.4,a*.31,18.6,6.62,['#a33820','#20505e','#be6523','#26587e'][n%4],a<0?pi:0);
  for(let i=-7;i<=7;i+=3.5){
   f.box(steel,i,14.26,a*.78,.12,.09,2);
   f.form('cube','light',0xffdead,i,14.11,a*1.61,1.52,.21,.46);
  }
 }
}
export function cevre(kit,ground=(x,z,y)=>y){
 const r=roads.halka,{place}=streets(kit,r),{frame,site}=kit;
 for(const anchor of [0,400,1300,1800,8100]){
  for(const d of [-1,1])for(let j=-11;j<=11;j++){
   const s=(r.length+anchor+j*6)%r.length;
   const p=pose(r,s,d*(21+rand(s)*4)),q=pose(r,s,d*(38+rand(s)*9));
   const near=place(s,d,20),back=place(s,d,35);
   if(p.x<1198&&near.safe(7,6)){
    const f=frame(p.x,ground(p.x,p.z,p.y),p.z);
    for(let k=0;k<3;k++)f.tree(j+22+k,1.7+rand(j+k)*1.9,k%2?4:1,1.47,k-1,k);
   }
   if(q.x<1198&&back.safe(9,16)){
    const f=frame(q.x,ground(q.x,q.z,q.y),q.z,-q.heading-d*pi/2);
    f.tree(j+22,10+rand(s)*11,j%2?2:4,1.17);
    f.hull(.55,6,.55,0,3);
   }
  }
 }
 for(const s of [1310,1320,1330,1340,1350,1360,1370]){
  const f=place(s,-1,24);
  if(!f.safe(10,15))continue;
  fence(f,10.3,0);
  for(let j=0;j<3;j++){
   f.tree(s+j,6+6*rand(s+j),4,1.3,j*3-3,-4);
   f.hull(.5,5,.5,j*3-3,2.5,-4);
  }
 }
 const over=pose(r,72);
 crossing(frame(over.x,over.y,over.z,-over.heading));
 fuel(place(648,1,27));
 // The second group is seen across the bend, beyond the outside of the ring.
 for(let i=0;i<9;i++){
  const p=pose(r,525+42*rand(i),-85-i*17);
  const f=frame(p.x,ground(p.x,p.z,p.y),p.z,i*.17);
  const h=47+85*rand(i*3+1);
  f.form('cube','tower',0xb8c5d2,0,h/2-7,0,27,h+14,29).far=true;
  f.hull(27,h+14,29,0,h/2-7);
  for(let j=0;j<3;j++)f.box(steel,0,h+j*5,0,24-6*j,5,22-6*j).far=true;
  f.post(steel,0,h+17,0,.43,22).far=true;
 }
 for(const s of [-696,-327,274,571,740,1271,1708,1885]){
  const p=pose(r,s),f=frame(p.x,p.y,p.z,-p.heading);
  const name=s<0?'LİMAN':s<400?'MERKEZ':s<800?'P 96    •    YAKIT':s<1500?'MEŞE':'KIZILKENT';
  for(const x of [-17.4,17.4]){
   f.post(steel,x,4,0,.29,9.85);f.hull(.58,9.85,.58,x,4);
   for(const z of [-1,1])f.line([x,5,0],[x*.8,8,z],.18);
  }
  for(const y of [8,9.15])for(const z of [-1,1]){
   f.box(steel,0,y,z,35.5,.23,.18);
   for(let x=-17;x<17;x+=2)f.line([x,y,z],[x+1,17.15-y,z],.085);
  }
  for(const d of [-1,1])f.sign(name+'  ↑',d*7.5,8.63,d*1.24,12.9,2.68,s<800&&s>400?'#963516':'#184b46',d>0?0:pi);
 }
 for(const start of [1280,1740]){
  for(let i=0;i<30;i++){
   const s=start+i*4,dist=25+rand(i)*19,f=place(s,1,dist);
   if(!f.safe(7,7))continue;
   const p=f.pt(),g=frame(p.x,ground(p.x,p.z,p.y),p.z);
   g.tree(61+i,9+rand(s)*10,i%2?1:4,1.25);
   g.hull(.52,6,.52);
  }
 }
 for(let s=1810;s<=1950;s+=14){
  const f=place(s,-1,27);
  if(!f.safe(10,14))continue;
  f.tree(s,15,4,1.3);f.hull(.58,7,.58);
  f.tree(s+1,21,1,1.21,4,-10);f.hull(.58,7,.58,4,3,-10);
 }
 for(const d of [-1,1]){
  for(let s=-908;s<1965;s+=12){
   const u=s<0?r.length+s:s;
   if(junction(r,u,10)||Math.abs(s-72)<9||Math.abs(s-648)<43&&d>0)continue;
   const f=place(u,d,19.6);
   if(!f.safe(12,6))continue;
   if(s%48===4||s%48===-44){
    f.post(steel,0,5.4,2,.16,12);
    f.hull(.32,12,.32,0,5.4,2);
    f.line([0,10,2],[0,11.6,5.55],.16);
    f.form('cube','light',0xffdeb0,0,11.6,5.61,.52,.18,1.81);
   }
   if(s<-545){
    for(const x of [-3.08,3.08]){
     const n=2+Math.floor(rand(x+s*d)*3);
     for(let j=0;j<n;j++)f.form('cube','cargo',[0x4d748a,0xad5331,0xb79752,0x457a75,0xad594f][Math.floor(rand(x+s*d+j)*5)],x,1.31+j*2.65,-3.4,6.1,2.62,2.54);
     f.hull(6.1,n*2.65,2.54,x,n*1.325,-3.4);
    }
    fence(f,12,0);
   }else if(s<-190){
    if(s%36===-20||d>0&&rand(s)>.65){
     f.post(ivory,0,4,-8,4.62,11);f.hull(9.24,11,9.24,0,4,-8);
     for(const h of [1.3,8.4,9.5])f.post(red,0,h,-8,4.69,.39);
    }
    fence(f,12,-.8);
   }else if(s>1230&&s<1600){
    const height=7+4*Math.sin((s-1230)*pi/365);
    f.form('cube','acoustic',0x697d84,0,height/2-.9,0,12.55,height+1.8,.29);
    f.hull(12.55,height+1.8,.29,0,height/2-.9,0);
    for(const x of [-6,-2,2])f.box(steel,x,height/2-.45,.17,.24,height+1.14,.32);
    f.box(ivory,0,height,.04,12.6,.24,.47);
    f.box(amber,0,1.75,.17,12.6,.28,.15);
    f.box(teal,0,height-1.31,.27,12.5,2.21,.31);
    for(const x of [-4,0,4])f.box(ivory,x,height-1.31,.51,1.02,2.58,.1,0,0,d*.58);
   }else{
    const forest=s>865&&s<=1230;
    if(!forest&&(s<868||s>1610)){
     f.form('cube','stone',0x847468,0,-.48,0,12.5,1.34,1.46);
     f.hull(12.5,1.34,1.46,0,-.48);
     f.put('rail',0,.16,0,2.64,1,.24,steel,0,182);
     f.hull(12.4,1,.32,0,.65);
    }
    for(let j=0;j<(forest?6:2);j++){
     const dist=22+rand(s+j*8)*5+j*(forest?5:10);
     const p=pose(r,u+rand(s+j*5)*10-5,dist*d);
     if(p.x>1198||!site(r,u,d*dist,4,9,true))continue;
     const g=frame(p.x,ground(p.x,p.z,p.y),p.z);
     g.tree(s+j,forest?14+rand(s*4+j)*14:6+rand(s+j)*9,[1,2,4,5][Math.floor(rand(s*j+s+d)*4)],1.17);
     g.hull(.56,7,.56,0,3);
    }
    if(forest&&place(u,d,25).safe(24,24)){
     f.form('rock','cliff',0xc4936c,0,0,-17,11,10+7*rand(s),10);
     f.hull(14,13,13,0,3,-17);
    }
   }
  }
 }
 for(const [i,s] of [1619,1684,1830,1945].entries()){
  const f=site(r,s,i%2?27:-27,21,3,true,.18);
  if(f)board(f,i);
 }
 for(let i=0;i<13;i++){
  const s=154+i*19,f=site(r,s,113+rand(i)*49,26,25);
  if(!f)continue;
  const h=38+rand(i+11)*79;
  f.form('cube','tower',i%2?0xc0ad94:0x95a1ae,0,h/2-3,0,24,h+6,23).far=true;
  f.hull(24,h+6,23,0,h/2-3);
  f.box(glass,0,h+4,0,17,8,17).far=true;
  if(i%3===0)f.post(steel,0,h+16,0,.4,25).far=true;
 }
}
