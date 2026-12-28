import R from '../../vendor/rapier/rapier.mjs';

// The read-only index answers long sight and sunlight rays even for unloaded
// blocks. Only the main world steps. Its exact contact shapes cover every
// moving body, independently of camera, frame rate and graphics settings.
export function staticCells(world,descriptors){
 const index=new R.World({x:0,y:0,z:0});
 const cells=new Map(),active=new Set();
 for(const desc of descriptors){
  index.createCollider(desc);
  const {x,z}=desc.translation,h=desc.shape.halfExtents;
  const radius=Math.hypot(h.x,h.y,h.z),item={desc,tick:0};
  for(let i=Math.floor((x-radius)/48);i<=Math.floor((x+radius)/48);i++)
   for(let j=Math.floor((z-radius)/48);j<=Math.floor((z+radius)/48);j++){
    const key=i*10000+j;
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(item);
   }
 }
 index.step();
 let next=-1,reset,tick=0;
 function include({x,z},range){
  for(let i=Math.floor((x-range)/48);i<=Math.floor((x+range)/48);i++)
   for(let j=Math.floor((z-range)/48);j<=Math.floor((z+range)/48);j++){
    const items=cells.get(i*10000+j);
    if(!items)continue;
    for(const item of items){
     if(item.tick===tick)continue;
     item.tick=tick;
     if(!item.collider){item.collider=world.createCollider(item.desc);active.add(item)}
    }
   }
 }
 function update(c){
  if(c.resetId===reset&&c.roadTime<next&&next-c.roadTime<=.09)return;
  next=c.roadTime+.08;reset=c.resetId;tick++;
  include(c,42);
  world.forEachRigidBody(b=>{
   if(b!==c.body&&!b.isFixed())include(b.translation(),26);
  });
  for(const item of active)if(item.tick<tick-2){
   world.removeCollider(item.collider,false);item.collider=null;active.delete(item);
  }
 }
 update.spawn=p=>include(p,26);
 update.hit=(ray,len,solid)=>!!index.castRay(ray,len,solid);
 update.free=()=>index.free();
 return update;
}
