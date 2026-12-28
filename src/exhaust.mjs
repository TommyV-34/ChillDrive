import * as T from 'three';
import {soft} from './model.mjs?v=8ea934e8b0e3';
import {zone} from './maps/regions.mjs?v=8ea934e8b0e3';
const outlets=[-.782,-.626,.626,.782];

export function tailpipe(scene){
 const clouds=[],fire=[];
 let elapsed=0,lastGas=0,lastGear,lastRPM=0,puff=0,flash=0,index=0,shift=0;
 function sprite(burn){
  const s=new T.Sprite(new T.SpriteMaterial({map:soft,depthWrite:false,transparent:true,
   color:burn?new T.Color(6,1.75,.38):0xb9bfd1,blending:burn?T.AdditiveBlending:T.NormalBlending}));
  s.visible=false;scene.add(s);return s;
 }
 function place(s,x,c){
  s.position.set(x,-.276,2.35).applyQuaternion(c.q).add(c);s.position.y+=.49;s.visible=true;
 }
 function tick(c,dt){
  const gas=c.throttle,rpm=c.rpm;
  const compact=c.vehicle===2,twin=c.vehicle===1;
  if(lastGas>.56&&gas<=.56){
   const rev=lastRPM/(c.spec?.limit||7100);
   if(compact&&rev>.4)flash=rev>.68?.19:.073;
   else if(!twin&&rev>.69)flash=.135;
   if(twin){puff=.155;elapsed=.04}
  }
  if(lastGear!=null&&c.gear!==lastGear||!c.gear&&lastRPM-rpm>390&&gas>.55)shift=.16;
  if(!twin&&(lastGas>.45&&gas<=.45||lastGas<.18&&gas>=.18))puff=.38;
  lastGas=gas;lastRPM=rpm;lastGear=c.gear;
  elapsed+=dt;
  const emit=elapsed>(shift>0||puff>0?.035:.36);
  if(emit)elapsed=0;
  for(const [i,x] of outlets.entries()){
   if(flash>0&&(!compact||flash>.124||flash<.074)){
    const f=fire[i]??=sprite(true);place(f,x,c);
    const left=compact&&flash>.124?flash-.124:flash;
    f.scale.set(.19,.135,.23).multiplyScalar(compact?.49+left*6:.8+.8*flash/.135);
    f.material.opacity=Math.min(1,left*(compact?36:19));
   }else if(fire[i])fire[i].visible=false;
   if(!emit)continue;
   const s=clouds[index++%68]??=sprite(false);place(s,x,c);
   const night=zone(c)===2||c.world===0||c.world===2||c.park&&!c.open;
   const burst=twin&&puff>0;
   s.userData={age:0,life:burst?.39:.94,v:new T.Vector3(Math.random()*.28-.14,.34+Math.random()*.21,burst?6:2.4+gas*3).applyQuaternion(c.q),
    alpha:(burst?.26:shift>0||puff>0?.145:.006)*(night||c.rain?1.42:1)};
  }
  puff-=dt;flash-=dt;shift-=dt;
 }
 function draw(dt){
  for(const s of clouds)if(s.visible){
   const d=s.userData,t=d.age+=dt;
   s.visible=t<d.life;s.position.addScaledVector(d.v,dt);
   s.scale.set(.18+t*1.25,.08+t*.36,1);s.material.opacity=d.alpha*Math.max(0,1-t/d.life)**1.6;
  }
 }
 return {tick,draw,clear(){lastGear=undefined;lastGas=lastRPM=flash=shift=puff=elapsed=0;for(const s of [...fire,...clouds])s.visible=false}};
}
