import {roads} from './routes.mjs?v=8ea934e8b0e3';
import {streets} from './kent-kit.mjs?v=8ea934e8b0e3';
import {steel,ivory,rand} from './scenery.mjs?v=8ea934e8b0e3';
const pi=Math.PI;
export function mese(kit){
 const {place,walk}=streets(kit,roads.cadde8);
 const bays=['Brick_Window_Trim_Single','Brick_Window_Square_Single','Trim_Window','Brick_Window_Trim'];
 const stone=[0xefac84,0xd79881,0xffd398,0xf1bd95,0xc88063,0xffd5ac,0xb76854];
 for(const d of [-1,1]){
  walk(21,d>0?686:1004,d,'oak');
  if(d>0)walk(937,1004,d,'oak');
  for(const s of [35,267,358,983]){
   const edge=place(s,d,14.5);
   const grove=place(s,d,32);
   if(grove.safe(10,12))for(const u of [-4,0,4]){
    grove.tree(s+u,11+rand(s+u)*6,1,1,u,-5);
    grove.hull(.55,6,.55,u,3,-5);
   }
   if(edge.safe(6,10)){
    edge.tree(s+d,13,5,1.19,0,-4);edge.hull(.64,6,.64,0,3,-4);
    edge.put('Sidewalk_NoCurb_3m',0,-.052,-2.7,2.2,1,3,0xd8c2ac);
    edge.put('bench',0,0,0,1.44);edge.hull(1.65,.86,.5,0,.43,0);
   }
  }
  if(d>0)for(let s=700;s<937;s+=7){
   const f=place(s,d,26+3*rand(s));
   f.tree(s,13+5*rand(s+3),[1,2,4,5][s%4],1.21);
   f.hull(.51,6,.51,0,3);
   f.put('rail',0,0,1,7/4.7,1,.16,steel);f.hull(7,1,.21,0,.5,1);
  }
  let id=d>0?19:0;
  for(const [a,b] of [[42,122],[129,202],[209,275],[352,450],[456,557],[564,679],[690,785],[791,880],[887,987]]){
   if(d>0&&a>=690&&a<887)continue;
   for(let start=d>0&&a===887?940:a;start<b-7;id++){
    const school=a===456&&start===456&&d<0;
    const w=school?30:[8,10,12,10,8][id%5],s=start+w/2;
    if(start+w>b+.1)break;
    start+=w+.09;
    const f=place(s,d,16.8);
    if(!f.safe(w,11))continue;
    const levels=school?4:2+(id+Math.floor(id/7))%3,tint=school?0xffbd98:stone[id%7],h=levels*3+1;
    f.base(w,h,11,tint);
    for(const side of [-1,1])if(s-a<8||b-s<16||s>937&&s<950||school){
     const x=side*(w/2+.38);
     for(let k=0;k<levels;k++)for(const z of [-2.75,-8.25])
      f.put('Brick_Window_CurvedDouble',x,k*3+1,z,1.375,1,1,tint,side*pi/2);
     f.put('Cornice_Brick_Center',x,h,-5.5,5.5,.65,1,ivory,side*pi/2);
     f.put('Brick_Plain_3',x,0,-5.5,5.5,.335,1,ivory,side*pi/2);
    }
    const entry=school?7:id%2===0?1:w/2-2,e=2*entry+1-w/2;
    f.put('Brick_Plain_3',0,0,0,w/2,.34,1,0xddd6c3);
    for(let j=0;j<w/2;j++){
     const x=j*2+1-w/2;
     for(let k=0;k<levels;k++){
      if(j===entry&&!k){
       f.put('DoorFrame_Wooden',x,1,0);f.put('Door_'+(id%3+1),x+.5,1,-.11);
       f.put('Stairs_Entrance_Concrete',x,0,0);
       f.put('Stairs_Rails_Metal',x,0,0);
       f.hull(2,1,2,x,.5,1);
      }else f.put(school?bays[0]:bays[(id+Number(k===levels-1))%4],x,k*3+1,0,1,1,1,tint);
     }
     f.put(d>0?'Cornice_Trim_Center':'Cornice_Brick_Center',x,h,0,1,.63,1,ivory);
     if(id%3||school)f.put(j%3===1?'Roof_Slate_Window_1':'Roof_Slate_Center',x,h+.61,0,1,.85,1);
    }
    f.put('Brick_Column_TrimBricks',w/2-.2,0,.09,1,h/3,1,ivory);
    for(const side of [-1,1]){
     const width=w/2-1.13-side*e,x=side*(w/2-width/2);
     f.put('rail',x,0,3.5,width/4.7,1,.19,steel);
     f.hull(width,1,.22,x,.5,3.5);
     const pots=Math.max(1,Math.round(width/3.6));
     for(let j=0;j<pots;j++){
      const u=x+width*((j+.5)/pots-.5);
      f.put('Prop_Planter_Single',u,0,1.78,.47*width/pots,.66,1.44);
      f.hull(width/pots*.94,.4,2.88,u,.2,1.78);
      if(width/pots>2.1&&rand(id+j+side)>.42)f.tree(id*5+j,3.4+rand(id)*2,1,.86,u,1.82);
     }
     f.post(steel,e+side*1.16,.54,3.5,.085,1.16);
    }
    if(school){
     for(const side of [-1,1]){
      f.post(steel,side*7,2.94,3.85,.095,6.2);f.hull(.2,6.2,.2,side*7,3,3.85);
      f.put('pennant',side*7+.68,4.3,3.86,1.28,3.35,1,0xffffff,pi/5);
     }
     f.sign('MEŞE   •   İLKOKULU',0,5,.48,12,1.48,'#203844');
     for(let i=-2;i<=2;i++){
      f.put('Brick_Window_Trim',i*2,h,0,1,1.6,1,0xffefcf);
      f.put('Roof_Slate_Center',i*2,h+4.8,0);
     }
     f.post(steel,0,h+8,-1,.07,7);f.box(0xbd3b29,1.31,h+10.55,-1,2.6,1.55,.1);
     for(const x of [-4,4])f.put('Trim_Column_Center',x,0,.38,1.85,4.56,1.85);
    }
   }
  }
 }
}
