import {vehicleIndex,vehicles} from './engines.mjs?v=cc18e6ea4e0c';
import {raycast} from './maps/stunt.mjs?v=cc18e6ea4e0c';
import {Vector3} from 'three';
import {loadCar} from './model.mjs?v=cc18e6ea4e0c';
import {tyres} from './fx.mjs?v=cc18e6ea4e0c';
import {worlds,clamp} from './drive.mjs?v=cc18e6ea4e0c';

export function peerView(scene,slot,audio){
 const label=document.createElement('div'),name=document.createElement('strong'),realm=document.createElement('small');
 label.className='carLabel';label.hidden=true;label.append(name,realm);document.body.append(label);
 const arrow=document.createElement('span');
 arrow.className='waypoint';arrow.hidden=true;
 const glyph=document.createElement('b'),caption=document.createElement('span');
 glyph.textContent='➤';arrow.append(glyph,caption);document.body.append(arrow);
 const fx=tyres(scene);
 const wheels=[-1.39,1.39].flatMap(z=>[-.85,.85].map(x=>({x,z,spin:0,travel:0,contact:new Vector3()})));
 const point=new Vector3(),ray=new Vector3(),toPeer=new Vector3();
 let model,pose,color,resetId;
 const cache=new Map();
 let variant=-1;
 function choose(index){
  if(model)model.root.visible=false;
  model=pose=color=null;variant=index;
  if(!cache.has(index))cache.set(index,loadCar(scene,vehicles[index].url,slot));
  cache.get(index).then(car=>{car.root.visible=false;if(index===variant)model=car});
 }
 function clear(){
  pose=null;label.hidden=arrow.hidden=true;
  if(model)model.root.visible=false;
  fx.clear(true);audio.remote(slot,null);
 }
 function update(stream,now,c,cam,dt){
  const p=stream.sample(now,c);
  if(variant!==vehicleIndex(p.vehicle))choose(vehicleIndex(p.vehicle));
  if(!model)return;
  model.custom(stream.mods);
  const d=point.copy(p).distanceTo(c);
  if(d>80&&p.opacity>.1){
   const local=cam.worldToLocal(toPeer.copy(point));
   const a=Math.atan2(local.z,local.x),r=(slot-1)*.021;
   const x=.5+Math.cos(a)*(.397-r),y=.5+Math.sin(a)*(.39-r);
   arrow.hidden=false;arrow.style.left=x*100+'%';arrow.style.top=y*100+'%';
   arrow.style.opacity=p.opacity;glyph.style.transform='rotate('+a+'rad)';glyph.style.color=p.color;
   caption.textContent=p.name+' · '+Math.round(d)+' m';
  }else arrow.hidden=true;
  fx.draw(c,dt);
  if(d>180||p.opacity<=0){
   if(pose){clear();arrow.hidden=d<=80||p.opacity<=.1}
   return;
  }
  if(resetId!==p.resetId||pose&&Math.hypot(p.x-pose.x,p.z-pose.z)>12)fx.clear();
  pose=p;resetId=p.resetId;
  if(color!==p.color){color=p.color;model.color(color);label.style.borderColor=color}
  ray.subVectors(c,cam.position);ray.y+=.72;
  toPeer.copy(point).sub(cam.position);toPeer.y+=.72;
  const along=clamp(toPeer.dot(ray)/ray.lengthSq());
  const gap=toPeer.addScaledVector(ray,-along).length();
  if(gap<2.5)p.opacity*=.25+.75*clamp((gap-1.4)/1.1);
  if(p.ghost>0)p.opacity*=.48;
  p.park=c.park;
  p.wheels=wheels;p.grounded=p.fall?0:4;
  if(c.park){
   const hit=raycast(c,new Vector3(p.x,p.y+.49,p.z),new Vector3(0,-1,0).applyQuaternion(p.q),.69);
   if(!hit)p.grounded=0;
   point.y+=.49;
  }
  for(const w of wheels){
   w.spin-=p.speed*dt/.344;
   w.contact.set(w.x,c.park?-.49:0,w.z).applyQuaternion(p.q).add(point);
  }
  fx.tick(p,dt);audio.remote(slot,p,d,c.world);
  point.y+=1.79;point.project(cam);
  label.hidden=point.z>1||point.z<0||Math.abs(point.x)>1||d>90||d<2;
  if(!label.hidden){
   if(name.textContent!==p.name)name.textContent=p.name;
   const title=worlds[p.world].name;
   if(realm.textContent!==title)realm.textContent=title;
   label.style.opacity=p.opacity*clamp((90-d)/57);
   label.style.transform='translate('+((1+point.x)*innerWidth*.5)+'px,'+((1-point.y)*innerHeight*.5)+'px) translate(-50%,-100%)';
  }
 }
 function style(world,n){
  if(!pose)return;
  model.root.visible=true;model(pose,n,world);fx.style(world);
 }
 return {slot,update,style,clear};
}
