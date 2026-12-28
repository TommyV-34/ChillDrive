import {roads} from './routes.mjs?v=8ea934e8b0e3';
import {streets} from './kent-kit.mjs?v=8ea934e8b0e3';
import {steel,ivory,amber,wood} from './scenery.mjs?v=8ea934e8b0e3';
const red=0xb73e24,blue=0x285068;
export function stack(f,x,z,n=2){
 const palette=[blue,red,0x3c7971,amber,0x862d24];
 for(let j=0;j<n;j++){
  const h=1.32+j*2.65;
  f.box(palette[(Math.round(Math.abs(x))+j)%5],x,h,z,6.1,2.62,2.54);
  for(let i=-3;i<=3;i+=.5)f.box(steel,x+i,h,z+1.28,.059,2.58,.076);
  for(const y of [-1.27,1.27])f.box(steel,x,h+y,z,6.16,.087,2.6);
 }
 f.hull(6.13,2.65*n,2.61,x,n*1.325,z);
}
export function fence(f,w,z){
 const n=Math.ceil(w/4);
 f.put('mesh',0,1.17,z,w,2.35);
 for(let j=0;j<=n;j++)f.post(steel,w*(j/n-.5),1.19,z,.065,2.45);
 f.box(steel,0,2.37,z,w,.065,.08);
 f.hull(w,2.4,.13,0,1.2,z);
}
function siding(f,w,i){
 for(const z of [-3.32,-4.86])f.box(steel,0,.11,z,w,.12,.085);
 for(let x=1-w/2;x<w/2;x+=.85)f.box(wood,x,0,-4.1,.24,.15,2.9);
 for(const x of [-6,6]){
  for(const u of [-4,4])for(const z of [-3.32,-4.86])f.form('tube','metal',steel,x+u,.57,z,.45,.35,.45,0,Math.PI/2);
  f.box(steel,x,1.04,-4.1,11.8,.42,3);
  f.box(i%2?0x964a28:blue,x,2.57,-4.1,11.66,2.67,2.91);
  for(let j=-5;j<6;j++)f.box(steel,x+j,2.56,-4.1,.12,2.68,3);
  f.hull(11.8,3.65,3,x,2,-4.1);
 }
}
function reservoir(f,h){
 for(const a of [-1,1])for(const b of [-1,1]){
  f.post(steel,a*2,h+3.5,-10+b*2,.23,7);
  f.line([a*2,h,-10+b*2],[-a*2,h+7,-10+b*2],.16);
 }
 f.post(wood,0,h+10,-10,3.5,6.7).far=true;
 for(const k of [7,9,11,13])f.post(steel,0,h+k,-10,3.59,.21).far=true;
 f.post(ivory,0,h+13.46,-10,3.74,.26).far=true;
}
export function celik(kit){
 const {place,walk}=streets(kit,roads.sanayi);
 for(const d of [-1,1]){
  walk(23,865,d,'works');
  for(const s of [36,302,366,529,853]){
   const f=place(s,d,15);
   if(!f.safe(14,15))continue;
   f.put('Sidewalk_NoCurb_3m',0,-.064,-6,5,1,5.4,0x988c81);
   fence(f,14,0);
   stack(f,-3.3,-4,2);stack(f,3.3,-4,1);
   f.post(steel,-5.5,5.1,-1,.16,10.5);f.hull(.3,10.5,.3,-5.5,5,-1);
   f.form('cube','light',0xffcb70,-5.5,10,-1,1.83,.54,.48);
  }
  let id=d>0?7:0;
  for(const [a,b] of [[47,276],[381,520],[541,846]]){
   for(let s=a;s<b-25;id++){
    const w=([27,33,30,36,30][id%5]),yard=id%4===1,dist=yard?14:14+id%3;
    if(s+w>b+3)break;
    const f=place(s+w/2,d,dist);
    s+=w+3;
    if(!f.safe(w,20))continue;
    const tint=[0xe99771,0xffddaa,0xf9b595,0xe4c6a9,0xf7d2b9][id%5];
    f.put('Sidewalk_NoCurb_3m',0,-.05,yard?-9:1,(w+3)/3,1,yard?8:1.33,0xa79989);
    if(yard){
     fence(f,w,0);siding(f,w,id);
     for(const x of [-8,0,8])stack(f,x,-10,2+(id+Math.abs(x)/8)%3);
     continue;
    }
    const n=2+id%4,h=4*n;
    f.base(w,h,20,tint);
    for(let j=0;j<w/3;j++){
     const x=j*3+1.5-w/2;
     if(j%4===0&&j<w/3-1){
      f.put('garage',x+1.5,0,0,1,4/3);
      f.put('Roof_4x4',x+1.5,4.06,1.11,1.69,1.35,.69,steel);
      for(const u of [-1.66,1.66])f.form('cube','light',amber,x+1.5+u,3.78,.18,1,.13,.28);
     }else if(j%4!==1)f.put(j%4===2?'bd':'bw',x,0,0,1,4/3);
     for(let k=1;k<n;k++)f.put('b'+(1+((id+k)%4)),x,k*4,0,1,4/3,1,0xffdfbf);
     if(j%2===0)f.put('Brick_Column_Small',x-1.4,0,.03,1.6,h/3,1.6,tint);
     f.put('bt',x,h,0,1,4,3);
    }
    for(const a of [-1,1])for(let j=0;j<4;j++)for(let k=0;k<n;k++)
     f.put(k?'b2':'bw',a*(w/2+.65),4*k,-2.5-5*j,5/3,4/3,1,0xffffff,a*Math.PI/2);
    if(id%2===0){
     f.sign('Ç  /  '+String(id+1).padStart(2,'0'),3-w/2,4.73,.44,5,1.19,id%4===0?'#862d20':'#234059');
     for(const x of [-2.4,2.4]){
      const u=3-w/2+x;
      f.post(amber,u,.56,1.3,.14,1.32);f.post(steel,u,.85,1.3,.15,.22);
      f.hull(.28,1.32,.28,u,.56,1.3);
     }
    }
    if(id%3===1)reservoir(f,h);
    if(id%3===0)for(const x of [-6,0,6]){
     const len=16+(id%5)*3+(x+6)/2;
     (kit.out.stacks??=[]).push(f.pt(x,h+len,-12));
     f.post(0x913f2b,x,h+len/2,-12,1.58,len).far=true;
     for(let j=0;j<4;j++)f.post(j%2?ivory:red,x,h+len-1.4*j,-12,1.64,1.42).far=true;
    }
    if(id%2===0)f.put('ladder',w/2-.7,0,.29,1,h/3,1);
   }
  }
 }
}
