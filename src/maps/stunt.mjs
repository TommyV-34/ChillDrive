import R from '../../vendor/rapier/rapier.mjs';
import {Vector3 as V,Quaternion} from 'three';

export const spawn={x:-120,z:288,y:0,heading:0};
export const pieces=[],props=[];
const {sin,cos,PI}=Math;
export const slippery=(x,z)=>Math.hypot(x+6,z+240)<54;
// Vertices are shared by the renderer and the fixed colliders.
// i advances along the ribbon, j across it.
function grid(kind,n,m,fn){
 const vertices=[],faces=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  vertices.push(...fn(i/n,j/m));
  if(!i||!j)continue;
  const a=i*(m+1)+j;
  faces.push(a-m-2,a-m-1,a-1,a-1,a-m-1,a);
 }
 pieces.push({kind,n,m,vertices:new Float32Array(vertices),faces:new Uint32Array(faces)});
}
grid('floor',30,20,(u,v)=>[400*v-200,0,300-600*u]);
for(const k of [-1,1]){
 // Trimesh normals must face the infield on all four sides.
 grid('wall',30,4,(u,v)=>[200*k,v*96,k*(300-600*u)]);
 grid('wall',20,4,(u,v)=>[k*(400*u-200),v*96,300*k]);
}
// A skew cylinder. Its axis has a longitudinal component so a straight
// approach carries momentum along the axle and exits beside the entry.
export const loops=[[-120,175,15],[-48,175,20]];
for(const [x,z,r] of loops){
 const k=2.16/r,h=Math.sqrt(1-k*k);
 grid('ring',256,16,(u,v)=>{
  const t=2*PI*u,d=13*(v-.5)+11.5*u/h;
  // Shallow transverse camber fades to a flat seam at both ends.
  const radial=r-.27/r*(13*(v-.5))**2*Math.min(1,4*sin(t/2)**2);
  return [x+d*h-radial*k*sin(t),r-radial*cos(t),z-d*k-radial*h*sin(t)];
 });
}
export const jumps=[
 // x, entry z, length, height, gap, width, direction
 [-108.5,93,22,4,35,14,1],[-108.5,-78,35,8,60,19,1],
 [-162,44,14,1.5,20,6,1],[-36.5,68,22,4,35,12,1],
 [-64,-194,22,4,35,9,-1],[-154,-209,14,1.5,20,6,-1],
 [95,241,14,1.5,20,8,1]
];
for(const [x,z,l,h,gap,width,dir] of jumps){
 grid('jump',96,1,(u,v)=>[x+dir*width*(v-.5),h*u*u,z-dir*l*u]);
 const len=gap===60?70:gap===35?99:55;
 grid('landing',64,1,(u,v)=>[x+dir*(width+9)*(v-.5),h*1.45*(1-u)**1.32,z-dir*(l+gap+u*len)]);
}
// Transverse jump through the infield.
grid('jump',96,1,(u,v)=>[126-22*u,4*u*u,-194.29-10*(v-.5)]);
grid('landing',64,1,(u,v)=>[69-90*u,5.8*(1-u)**1.32,-194.29-21*(v-.5)]);
// Half-circle, with tangent run-in and run-out. Constant fillet at the foot.
export const bank={x:121,z:-185,r:42};
grid('bank',192,40,(u,v)=>{
 const a=(u-.5)*PI*1.66,t=Math.max(-PI/2,Math.min(PI/2,a));
 const lead=(a-t)*62,phi=Math.min(v/.65,1)*1.16,edge=Math.max(v-.65,0)*30;
 const r=bank.r+21*sin(phi)+edge*cos(phi);
 return [bank.x+cos(t)*r-sin(t)*lead,21*(1-cos(phi))+edge*sin(phi),bank.z-sin(t)*r-cos(t)*lead];
});
grid('bowl',160,26,(u,v)=>{
 const t=u*2*PI,a=v*1.2,r=30+14*sin(a);
 return [120+r*cos(t),14*(1-cos(a)),r*sin(t)-57];
});
grid('spiral',300,1,(u,v)=>{
 const t=u*PI*3.6,r=33+11*(v-.5);
 return [11+r*cos(t),33*u*u*(2-u),83+r*sin(t)];
});
for(let j=0;j<5;j++)for(let i=0;i<10;i++)props.push({kind:'crate',x:-5+i*1.31,z:-87,y:.651+j*1.302,mass:9});
for(let j=0;j<4;j++)for(let i=0;i<=j;i++)props.push({kind:'pin',x:-106+3*(i-j/2),z:-249-2.65*j,y:1.81,mass:34});
for(let i=0;i<22;i++)props.push({kind:'drum',x:61+Math.cos(i*2.13)*7,z:-78+i*1.1,y:.71,mass:16});
export const pinProfile=[[.53,-1.8],[.77,-1.2],[.72,-.78],[.31,.48],[.32,.76],[.48,1.16],[.41,1.54],[.2,1.77],[0,1.8]];
function propShape(kind){
 if(kind==='pin'){
  const pts=[];
  for(const [r,y] of pinProfile)for(let i=0;i<10;i++)pts.push(r*cos(i*.2*PI),y,r*sin(i*.2*PI));
  return R.ColliderDesc.convexHull(Float32Array.from(pts));
 }
 return kind==='drum'?R.ColliderDesc.cylinder(.7,.5):R.ColliderDesc.roundCuboid(.62,.62,.62,.03);
}
export function buildPark(sim){
 for(const side of [-1,1]){
  sim.createCollider(R.ColliderDesc.cuboid(.2,48,300).setTranslation(side*200.2,48,0).setFriction(.45));
  sim.createCollider(R.ColliderDesc.cuboid(200,48,.2).setTranslation(0,48,side*300.2).setFriction(.45));
 }
 for(const {kind,vertices,faces} of pieces){
  if(kind==='wall')continue;
  sim.createCollider(R.ColliderDesc.trimesh(vertices,faces,R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.45));
 }
 const objects=props.map(p=>{
  const b=sim.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setSleeping(true));
  sim.createCollider(propShape(p.kind).setMass(p.mass).setRestitution(.12).setFriction(.6),b);
  return b;
 });
 // Populate the spatial query pipeline before the first wheel ray.
 sim.step();
 return objects;
}
// Restoring the props must not put a crate or a pin inside the car.
export function clearSpawn(x,z){
 return Math.abs(x)<190&&Math.abs(z)<290&&!props.some(p=>(x-p.x)**2+(z-p.z)**2<12);
}
export function restore(c){
 c.objects.forEach((b,i)=>{
  b.setTranslation(props[i],false);b.setRotation(new Quaternion(),false);b.sleep();
 });
 c.grounded=4;c.normal=new V(0,1,0);c.events=[];
}
export function raycast(c,p,dir,length){
 return c.sim.castRayAndGetNormal(new R.Ray(p,dir),length,false,R.QueryFilterFlags.ONLY_FIXED);
}
export function wheelRay(c,p,up){
 const hit=raycast(c,p.clone().addScaledVector(up,.35),up.clone().negate(),.35+.49+.16);
 if(!hit||up.dot(hit.normal)<.3)return {depth:-1,normal:up};
 return {depth:.49-(hit.timeOfImpact-.35),normal:new V().copy(hit.normal)};
}
export function airControl(c,k,v,w,axis,right){
 const torque=new V();
 if(k.up||k.down){
  const flight=Math.atan2(v.y,Math.hypot(v.x,v.z));
  const pitch=k.down?.7:-Math.min(.6,Math.max(0,(Math.asin(Math.max(-1,Math.min(1,axis.y)))-flight)*1.5));
  torque.addScaledVector(right,2130*Math.max(-1.6,Math.min(1.6,6*(pitch-w.dot(right)))));
 }
 if(k.left!==k.right){
  const roll=(+k.right-k.left)*.7;
  torque.addScaledVector(axis,650*Math.max(-2.4,Math.min(2.4,6*(roll-w.dot(axis)))));
 }
 if(torque.lengthSq())c.body.applyTorqueImpulse(torque.multiplyScalar(c.sim.timestep),true);
}
