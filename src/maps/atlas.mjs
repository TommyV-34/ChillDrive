import R from '../../vendor/rapier/rapier.mjs';
import {Vector3} from 'three';
import {classic,list,roads,startPose,pose,nearestRoad,half,rail,project} from './routes.mjs?v=cc18e6ea4e0c';
import {updateCars,beginFlow} from '../city-flow.mjs?v=cc18e6ea4e0c';
export {cityCars} from '../city-flow.mjs?v=cc18e6ea4e0c';

export const tiles=new Map(),guards=[],tileKey=(x,z)=>Math.floor(x/400)*100+Math.floor(z/400);
export let xyz,faces,tags;
function tile(x,z){
 const id=tileKey(x,z);
 if(!tiles.has(id))tiles.set(id,{id,x:Math.floor(x/400)*400+200,z:Math.floor(z/400)*400+200,tris:[],rails:[]});
 return tiles.get(id);
}
// A short list of triangles under each 16 m cell keeps scenery placement
// independent of mesh density in the surrounding 400 m tile.
const bins=new Map(),bin=(x,z)=>Math.floor(x/16)*1000+Math.floor(z/16);
// Ground anchoring for scenery. At seams a face can belong to a neighbour.
export function heightAt(x,z,fallback,lowest=false){
 let floor=Infinity;
 {
  for(const i of bins.get(bin(x,z))||[]){
   const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3;
   const ax=xyz[a],az=xyz[a+2],u=xyz[b]-ax,v=xyz[b+2]-az,w=xyz[c]-ax,t=xyz[c+2]-az;
   const det=u*t-v*w;
   if(Math.abs(det)<1e-6)continue;
   const f=((x-ax)*t-(z-az)*w)/det,g=(u*(z-az)-v*(x-ax))/det;
   if(f>=0&&g>=0&&f+g<=1){
    const h=xyz[a+1]+f*(xyz[b+1]-xyz[a+1])+g*(xyz[c+1]-xyz[a+1]);
    if(!lowest)return h;
    floor=Math.min(floor,h);
   }
  }
 }
 return floor<Infinity?floor:fallback;
}
export function loadAtlas(buffer){
 if(tiles.size)return;
 const [n,m]=new Uint32Array(buffer,0,2);
 xyz=new Float32Array(buffer,8,n);faces=new Uint32Array(buffer,8+n*4,m);
 tags=new Uint8Array(buffer,8+(n+m)*4);
 for(let i=0;i<m;i+=3){
  const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3;
  for(let u=Math.floor(Math.min(xyz[a],xyz[b],xyz[c])/16);u<=Math.floor(Math.max(xyz[a],xyz[b],xyz[c])/16);u++){
   for(let v=Math.floor(Math.min(xyz[a+2],xyz[b+2],xyz[c+2])/16);v<=Math.floor(Math.max(xyz[a+2],xyz[b+2],xyz[c+2])/16);v++){
    const k=u*1000+v;
    if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push(i);
   }
  }
  tile((xyz[a]+xyz[b]+xyz[c])/3,(xyz[a+2]+xyz[b+2]+xyz[c+2])/3).tris.push(i);
 }
 for(const r of classic?[roads.halka,roads.dag]:list)for(let s=0;s<r.length-4;s+=4){
  if(!rail(r,s+2))continue;
  for(const side of (r.loop?[-1,0,1]:r===roads.bulvar?[0]:[-1,1])){
   if(classic&&side===0&&s>=1244&&s<1284)continue;
   const d=half(r,s)*side;
   const a=pose(r,s,d),b=pose(r,s+4,d);
   const bar={a,b,median:side===0};
   guards.push(bar);tile(a.x,a.z).rails.push(bar);
  }
 }
 for(const t of tiles.values())mesh(t);
}
function mesh(t){
 if(t.shape)return t.shape;
 const local=[],indices=[],remap=new Map();
 for(const i of t.tris)for(let j=i;j<i+3;j++){
  const k=faces[j];
  if(!remap.has(k)){
   remap.set(k,local.length/3);local.push(xyz[k*3],xyz[k*3+1],xyz[k*3+2]);
  }
  indices.push(remap.get(k));
 }
 for(const {a,b} of t.rails){
  const i=local.length/3;
  for(const p of [a,b])local.push(p.x,p.y-.15,p.z,p.x,p.y+.89,p.z);
  indices.push(i,i+1,i+2,i+1,i+3,i+2);
 }
 return t.shape=R.ColliderDesc.trimesh(Float32Array.from(local),Uint32Array.from(indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.35);
}
function stream(c,x,z,initial){
 const id=tileKey(x,z);
 if(!initial&&id===c.chunk)return;
 c.chunk=id;
 for(const t of tiles.values()){
  const dist=Math.max(Math.abs(x-t.x),Math.abs(z-t.z));
  if(dist<720&&!c.active.has(t))c.active.set(t,c.sim.createCollider(mesh(t)));
  if(dist>900&&c.active.has(t)){c.sim.removeCollider(c.active.get(t),false);c.active.delete(t)}
 }
 if(initial)c.sim.step();
}
export function tunnelCamera(c,cam){
 const a=c.near;
 if(!classic&&a.r===roads.kiyi){
  const p=project(a.r,cam.x,cam.z);
  if((p.s>252&&p.s<344||p.s>1116&&p.s<1220)&&p.dist<9){
   const d=Math.min(4.68,Math.max(-4.68,p.d));
   cam.set(p.x-p.dz*d,Math.min(p.y+5.2,cam.y),p.z+p.dx*d);
  }
  return;
 }
 if(a.r!==roads.dag||a.x<1970||a.x>2350||a.dist>7)return;
 const p=project(roads.dag,cam.x,cam.z);
 if(p.x<1988||p.x>2332)return;
 const d=Math.min(4.67,Math.max(-4.67,p.d));
 cam.set(p.x-p.dz*d,Math.max(p.y+.7,Math.min(p.y+5.15,cam.y)),p.z+p.dx*d);
}
export function roadStart(p,distance=0){
 const a=nearestRoad(p.x,p.z),dir=Math.cos(a.heading-p.yaw)>=0?1:-1;
 const spot=pose(a.r,a.s-distance*dir,dir*(a.r.loop?3.5:Math.min(2,a.r.width*.21)));
 spot.heading+=dir<0?Math.PI:0;
 return spot;
}
export function restoreOpen(c,initial){
 if(!tiles.size)throw Error('atlas.bin');
 if(!c.active){
  Object.assign(c,{active:new Map(),fleet:new Map(),world:5,events:[],cars:[],spawnCars:true});
 }
 c.checkpoint=c.destination||c.race?.spawn||(!c.resetId?startPose:roadStart(c));
 c.destination=null;c.normal=new Vector3(0,1,0);c.grounded=4;
 for(const o of c.fleet.values())c.sim.removeRigidBody(o.b);
 c.fleet.clear();beginFlow(c);
 const {x,z}=c.checkpoint;
 stream(c,x,z,true);
 if(!classic)c.checkpoint={...c.checkpoint,y:heightAt(x,z,c.checkpoint.y)};
 const hit=c.sim.castRayAndGetNormal(new R.Ray({x,y:c.checkpoint.y+2,z},{x:0,y:-1,z:0}),5,true,R.QueryFilterFlags.ONLY_FIXED);
 if(hit){
  c.checkpoint={...c.checkpoint,y:c.checkpoint.y+2-hit.timeOfImpact};
  if(hit.normal.y>.7)c.normal.copy(hit.normal).normalize();
 }
 c.near=nearestRoad(x,z);c.anchorY=c.checkpoint.y;
}
export function openStep(c,dt){
 c.roadTime+=dt;
 stream(c,c.x,c.z,false);
 if((c.roadTime-(c.sampleTime??-1))>.025){
  c.near=nearestRoad(c.x,c.z);c.sampleTime=c.roadTime;
 }
 if(c.spawnCars)updateCars(c,dt);
 if(c.y<0||c.anchorY-c.y>25)c.crashed=dt;
 else if(c.grounded>=2)c.anchorY=c.y;
}
