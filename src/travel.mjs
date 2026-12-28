import {reload,write} from './garage.mjs?v=8ea934e8b0e3';
import {profiles} from './profiles.mjs?v=8ea934e8b0e3';
import {Vector3,Quaternion} from 'three';
import {vehicles} from './engines.mjs?v=8ea934e8b0e3';
import {loadCar} from './model.mjs?v=8ea934e8b0e3';

const bookmark='chill.driftReturn';
export function remember(c,profile){
 if(!c.open)return;
 const {x,y,z,yaw:heading,vehicle}=c;
 sessionStorage.setItem(bookmark,JSON.stringify({x,y,z,heading,vehicle,rain:profile.rain}));
}
export function returnOpen(profile,garage=false){
 const saved=JSON.parse(sessionStorage.getItem(bookmark)||'null');
 if(saved&&!garage)write('chill.ui.araba',saved.vehicle);
 reload({action:'solo',world:{map:'open',rain:saved?.rain??profile.rain},spot:saved,garage});
}
export function switchCar(scene,c,profile,audio,initial){
 const pool=new Map([[c.vehicle,initial]]);
 let active=initial;
 return async p=>{
  if(c.vehicle!==p.vehicle){
   const spec=profiles[p.vehicle],v=new Vector3(),b=c.body;
   const next=pool.get(p.vehicle)??await loadCar(scene,vehicles[p.vehicle].url);
   pool.set(p.vehicle,next);next.root.visible=false;
   if(!await audio.select(p.vehicle))return active;
   active.root.visible=false;active=next;active.root.visible=true;
   b.collider(0).setMassProperties(spec.mass,v,new Vector3(2130*spec.scale,2160*spec.I,650*spec.scale),new Quaternion());
   b.recomputeMassPropertiesFromColliders();b.setLinvel(v,true);b.setAngvel(v,true);
   Object.assign(c,{vehicle:p.vehicle,spec,gear:1,rpm:spec.idle,parked:!c.flat,speed:0,throttle:0,turn:0,slip:0,press:0,slide:0,steer:0,pressure:0,loose:0,hb:0,course:c.yaw});
   for(const w of c.wheels)Object.assign(w,{spin:0,travel:0,load:spec.mass*9.81/4});
   c.resetId++;audio.ignite();
  }
  Object.assign(profile,p);
  active.custom(p.mods);active.color(p.color);
  return active;
 };
}
