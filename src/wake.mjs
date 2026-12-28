import * as T from 'three';
import {soft} from './model.mjs?v=8ea934e8b0e3';
import R from '../vendor/rapier/rapier.mjs';

// Fixed pool, just two draws for the whole wake.
export function wake(scene){
 const art=document.createElement('canvas');art.width=96;art.height=144;
 const ctx=art.getContext('2d');
 const leaf=new Path2D('M48 125Q-21 91 48 4Q110 82 48 125');
 const gradient=ctx.createLinearGradient(5,80,91,80);
 gradient.addColorStop(0,'#967650');gradient.addColorStop(.5,'#fff8cb');gradient.addColorStop(1,'#aba476');
 ctx.fillStyle=gradient;ctx.fill(leaf);ctx.strokeStyle='#715538';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(48,140);ctx.lineTo(48,14);
 for(let y=48;y<=115;y+=13)for(const s of [-1,1]){
  ctx.moveTo(48,y);ctx.lineTo(48+23*s,y-19);
 }
 ctx.stroke();
 const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;
 const textured=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,alphaTest:.45,side:T.DoubleSide}),48);
 const classic=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),48);
 const dust=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
  transparent:true,map:soft,opacity:.12,depthWrite:false,color:0xcfb798}),24);
 const live=[],pose=new T.Object3D(),origin=new T.Vector3(),sun=new T.Vector3(.26,.212,-.94).normalize();
 const colors=[0xdbac58,0x9d7436,0xc4863c,0xb4ac57].map(v=>new T.Color(v));
 const original=[0xeaa040,0x886328,0xb95125,0xada33d].map(v=>new T.Color(v));
 for(let j=0;j<48;j++){textured.setColorAt(j,colors[j%4]);classic.setColorAt(j,original[j%4])}
 for(const m of [dust,classic,textured]){m.frustumCulled=false;m.count=0;m.visible=false;scene.add(m)}
 let elapsed=0,adapt=0,scan=0,shade=false,id;
 return (car,cam,dt)=>{
  const leaves=car.open?textured:classic;
  if(id!==car.resetId){live.length=0;shade=false;id=car.resetId;adapt=0}
  leaves.visible=dust.visible=car.world===5;
  if(!leaves.visible)return 0;
  if((scan-=dt)<=0){
   scan=.065;origin.copy(car);origin.y+=1.25;
   const ray=new R.Ray(origin,sun);
   const blocked=!!(car.sim.castRay(ray,125,true,R.QueryFilterFlags.ONLY_FIXED)||car.structures?.hit(ray,125,true));
   if(shade&&!blocked)adapt=1;
   shade=blocked;
  }
  adapt*=Math.exp(-dt*4.2);
  const speed=Math.abs(car.speed);
  if((elapsed+=dt)>.049&&speed>10&&car.grounded){
   elapsed=0;
   const s=Math.random()<.5?1:-1;
   for(const leaf of [true,true,false]){
    const pos=new T.Vector3(s*(.72+Math.random()),.11,1.48).applyQuaternion(car.q).add(car);
    const vel=new T.Vector3(s*(.7+Math.random()*2),.6+Math.random()*2.5,Math.random()*-speed*.14).applyQuaternion(car.q);
    live.push({leaf,pos,vel,age:0});
    if(leaf&&car.near?.r?.name==='orman'){
     const p=new T.Vector3(s*Math.random()*5,5+Math.random()*2,-9-Math.random()*18).applyQuaternion(car.q).add(car);
     live.push({leaf,pos:p,vel:new T.Vector3(s,-3,.6),age:0});
    }
   }
  }
  leaves.count=dust.count=0;
  for(let i=live.length-1;i>=0;i--){
   const b=live[i],t=b.age+=dt;
   if(t>1){live.splice(i,1);continue}
   b.vel.y-=dt*(b.leaf?5:1.4);pose.position.copy(b.pos.addScaledVector(b.vel,dt));
   const m=b.leaf?leaves:dust;
   if(m.count>=m.instanceMatrix.count)continue;
   if(b.leaf){
    pose.rotation.set(i+t*11,t*7,t*9);
    if(car.open)pose.scale.set(.085,.13,1);else pose.scale.set(.064,.012,.109);
    pose.scale.multiplyScalar(1-t*t);
   }
   else{pose.quaternion.copy(cam.quaternion);pose.scale.setScalar((.8+2.6*t)*(1-t))}
   pose.updateMatrix();m.setMatrixAt(m.count++,pose.matrix);
  }
  for(const m of [dust,leaves])if(m.count)m.instanceMatrix.needsUpdate=true;
  return adapt;
 };
}
