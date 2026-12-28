import {walkers} from './walkers.mjs?v=8ea934e8b0e3';
import * as T from 'three';
import {roads,pose,junction} from './maps/routes.mjs?v=8ea934e8b0e3';
import {rand} from './maps/scenery.mjs?v=8ea934e8b0e3';
import {soft} from './model.mjs?v=8ea934e8b0e3';

export function streetscape({root,material},belt){
 const solid=new T.MeshLambertMaterial(),light=new T.MeshBasicMaterial();
 function group(g,m,n){
  const b=new T.InstancedMesh(g,m,n);b.frustumCulled=false;root.add(b);return b;
 }
 const cube=new T.BoxGeometry(),box=group(cube,solid,1240),bulb=group(cube,light,96);
 const crowd=walkers(root,material);
 const spot=new T.Object3D(),color=new T.Color();
 function add(b,col,x,y,z,w,h,l,yaw=0,rx=0,rz=0){
  if(b.count>=b.instanceMatrix.count)return;
  spot.position.set(x,y,z);spot.scale.set(w,h,l);spot.rotation.set(rx,yaw,rz,'YXZ');spot.updateMatrix();
  b.setMatrixAt(b.count,spot.matrix);b.setColorAt(b.count++,color.setHex(col));
 }
 const people=[];
 for(const road of ['bulvar','cadde5','cadde8','avrupa','anadolu','sanayi','neon1','neon2']){
  const r=roads[road];
  for(let s=28;s<r.length-25;s+=16){
   if(junction(r,s,20))continue;
   const k=people.length,d=rand(k+71)<.5?-1:1;
   people.push({r,s,d,k,p:pose(r,s,d*(r.width/2+1.24)),fear:0});
  }
 }
 const smoke=(belt.stacks||[]).map(p=>{
  const sprites=Array.from({length:7},()=>{
   const m=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,color:0xa39b95}));root.add(m);return m;
  });
  return {p,sprites};
 });

 let last=-1;
 return c=>{
  const t=c.roadTime;
  if(t>=last&&t-last<1/(c.detail<.5?20:40))return;
  last=t;
  box.count=bulb.count=0;crowd.begin();
  for(const person of people){
   const {k,s,d,p,r}=person,dist=(p.x-c.x)**2+(p.z-c.z)**2;
   if(dist>(c.detail<.5?32:c.detail<1?62:93)**2||c.detail<1&&(!c.sight.sees(p.x,p.z,13)||c.detail<.5&&k%3))continue;
   const moving=k%3!==0;
   const phase=t*.13+k;
   person.fear=Math.max(0,Math.min(1,person.fear+(dist<14**2?.25:-.03)));
   const a=pose(r,s+(moving?9*Math.sin(phase):0),p.d+d*1.62*person.fear);
   crowd.put(k,a.x,a.y,a.z,-a.heading+(Math.cos(phase)<0?Math.PI:0),moving,t);
  }
  crowd.finish();
  c.railNoise=0;
  for(const {p,items} of belt.trains||[]){
   const dist=Math.hypot(p.x-c.x,p.z-c.z);
   if(dist>240)continue;
   const u=((t+4)%21)*14-106;
   c.railNoise=Math.max(c.railNoise,Math.max(0,1-dist/180)*Math.max(0,1-Math.abs(u)/95));
   for(const a of items){
    if(Math.abs(a.u+u)>44)continue;
    add(box,a.col,a.x-p.dz*u,a.y,a.z+p.dx*u,a.w,a.t,a.l,a.yaw,a.rx,a.rz);
   }
  }
  for(const {p,sprites} of smoke){
   const near=(p.x-c.x)**2+(p.z-c.z)**2<300**2;
   if(near&&Math.sin(4*t+p.x)>.2)add(bulb,0xff3522,p.x,p.y+.6,p.z,.38,.52,.38);
   sprites.forEach((o,j)=>{
    o.visible=near&&(c.detail>=1||j%(c.detail<.5?4:2)===0);if(!o.visible)return;
    const f=(t*.14+j/7)%1;
    o.position.set(p.x+13*f*f,p.y+18*f,p.z+Math.sin(f*4));
    o.scale.setScalar(3+13*f);o.material.opacity=.44*(1-f);
   });
  }
  for(let i=0;i<10;i++){
   const z=1050+(t*6+i*137)%1320,x=1785+60*(i%3);
   if(Math.abs(c.x-x)>800||Math.abs(c.z-z)>810)continue;
   const y=.9+.22*Math.sin(t*2+i);
   add(box,0x2b4761,x,y,z,6,3,19);
   add(box,0xfff3d8,x,y+1.61,z,4.4,1.5,10);
   add(box,0x206681,x,y+2.52,z,4,1,7.3);
   add(box,0xffe6ba,x,y+3.21,z,4.23,.4,7.54);
   for(const u of [-1,1])add(box,0xd0ebe7,x+u*3,.17,z-10,.33,.145,16,-u*.28);
  }
  for(let i=0;i<12;i++){
   const a=i*7.4+t*.19;
   for(const u of [-1,1])add(box,0x454756,c.x+73*Math.cos(a)+u*.5,c.y+23+i*1.2,c.z+82*Math.sin(a),1.16,.083,.35,0,0,u*.48*Math.sin(i+t*6));
  }
  for(let i=0;i<30;i++){
   const f=(t*.27+rand(i))%1;
   add(box,i%2?0xa55922:0xd6a836,c.x+56*(rand(i+22)-.5)+5*f,c.y+5*(1-f),c.z+56*(rand(i+54)-.5)+.7*Math.sin(t+i),.11,.012,.056,t+i,t*4+i);
  }
  for(const b of [box,bulb]){
   b.visible=!!b.count;
   if(b.visible)b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;
  }
 };
}
