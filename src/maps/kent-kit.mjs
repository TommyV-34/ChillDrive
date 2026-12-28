import {pose,half,pavement,junction} from './routes.mjs?v=8ea934e8b0e3';
import {rand} from './scenery.mjs?v=8ea934e8b0e3';
const pi=Math.PI;
export function streets(kit,r){
 const {frame,out}=kit,st=out.bulvar;
 function place(s,d,dist=13){
  const p=pose(r,s,d*dist),yaw=-p.heading-d*pi/2;
  const f=frame(p.x,p.y+.128,p.z,yaw),origin=f.pt();
  f.put=(name,x,y,z,w=1,h=1,l=1,color=0xffffff,turn=0,range=124,rx=0,rz=0)=>{
   const obj={...f.pt(x,y,z),name,w,h,l,color,yaw:yaw+turn,rx,rz,range,origin};
   st.items.push(obj);return obj;
  };
  f.safe=(width,depth)=>{
   for(const u of [-.5,0,.5])for(const v of [0,-.5,-1]){
    const q=f.pt(u*width,0,v*depth),a=pavement(q.x,q.z);
    if(a.dist<half(a.r,a.s)+.65||q.x>1200)return false;
   }
   return true;
  };
  f.base=(w,H,l,color)=>{
   f.hull(w,H+2,l,0,H/2-1,-l/2);
   f.put('Brick_Plain_3',0,-2,-.06,w/2,.67,1,color,0,245);
   f.put('distance',0,-2,-l,w,H+2,1,color,pi,395);
   f.put('Roof_4x4',0,H+.08,-l/2,w/4,1,l/4,0xccbba1,0,395);
   f.put('distance',0,0,-.01,w,H,1,color,0,-124);
   for(const a of [-1,1]){
    const x=a*(w/2-.04);
    f.put('Brick_Plain_3',x,-2,-l/2,l/2,(H+2)/3,1,color,a*pi/2,395);
    f.put('distance',x+a*.27,0,-l/2,l,H,1,color,a*pi/2,295);
   }
   f.put('shade',0,.022,.42,w*1.25,3.7,1,0xffffff,0,86,-pi/2);
  };
  return f;
 }
 function walk(a,b,d,mode){
  const n=Math.ceil((b-a)/3);
  for(let i=0;i<n;i++){
   const s=a+(i+.5)*(b-a)/n,p=pose(r,s);
   if(junction(r,s,10))continue;
   const f=place(s,d),angle=Math.atan(-d*p.slope),w=(b-a)/n/3+.02;
   for(const z of [1.5,4.5])f.put(z>3?'Sidewalk_Straight_3m':'Sidewalk_NoCurb_3m',0,0,z,w,1,1,0xe2d6c9,0,245,0,angle);
   if(junction(r,s,16)||Math.abs(s-764)<6&&mode==='centre'||Math.abs(s-288)<6&&mode==='works')continue;
   const seed=i+Number(d>0)*3,j=seed%10;
   if(j===0){
    f.put('lamp1',0,0,4.7,1.2,1.54,1.2);f.hull(.24,5.8,.24,0,2.9,4.7);
   }else if(mode==='oak'?j%3===1:j===4||j===7&&mode==='centre'){
    const h=mode==='oak'?15+rand(seed)*6:8+rand(seed)*4;
    f.tree(seed,h,[1,2,4,5][Math.floor(rand(seed*93)*4)],mode==='oak'?1.28:.84,0,4);
    f.hull(.49,6,.49,0,3,4);
    f.put('shade',0,.025,4,3.3,3.3,1,0xffffff,0,75,-pi/2);
   }else if(rand(seed)>.8){
    const id=['bin','hydrant','bench'][i%3];
    f.put(id,0,0,4.3);f.hull(id==='bench'?1.2:.55,.88,.5,0,.44,4.3);
   }
  }
 }
 return {place,walk};
}
