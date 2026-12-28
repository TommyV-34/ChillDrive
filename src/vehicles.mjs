import {damage,dents,mark} from './damage.mjs?v=8ea934e8b0e3';
import * as T from 'three';
import {visibleCars,sizes} from './traffic.mjs?v=8ea934e8b0e3';
import {roadPose,grade} from './track.mjs?v=8ea934e8b0e3';

import {mint,variant} from './mint.mjs?v=8ea934e8b0e3';
import {palette} from './traffic-body.mjs?v=8ea934e8b0e3';
const box=new T.BoxGeometry();
const sphere=new T.SphereGeometry(.5,16,9),fin=new T.ConeGeometry(.5,1,4).rotateZ(Math.PI/2);
// Combine each silhouette into one static mesh, then instance it for every lane.
function shape(kind,style,lod){
 if(style!==3){
  const g=mint(kind,lod===true?false:lod),{mask,color,position}=g.attributes;
  const light=[],paint=[];
  for(let i=0;i<mask.count;i++){
   let glow=mask.getY(i);
   if(style===2&&glow>0){
    if(position.getZ(i)<0)color.setXYZ(i,.02,1,1);else color.setXYZ(i,1,.02,.38);
    glow*=2.7;
   }
   light.push(glow);paint.push(mask.getX(i));
  }
  g.setAttribute('emit',new T.Float32BufferAttribute(light,1));
  g.setAttribute('paint',new T.Float32BufferAttribute(paint,1));
  return g;
 }
 const [w,l,h]=sizes[kind],positions=[],colors=[],emission=[],paint=[];
 function add(geo,col,x,y,z,sx,sy,sz,angle=0,lit=0){
  const g=geo.index?geo.toNonIndexed():geo.clone();
  g.scale(sx,sy,sz);g.rotateX(angle);g.translate(x,y,z);
  const color=new T.Color(col??0xffffff);
  positions.push(...g.attributes.position.array);
  for(let i=0;i<g.attributes.position.count;i++){
   colors.push(...color.toArray());emission.push(lit);paint.push(col===null?1:0);
  }
 }
 {
  const whale=kind==='bus'||kind==='truck',hull=whale?0x296084:0x217e9b;
  add(sphere,hull,0,h*.53,-l*.13,w,h*.78,l*.75);
  add(sphere,0xadebdc,0,h*.37,-l*.16,w*.94,h*.44,l*.69);
  add(sphere,hull,0,h*.52,l*.18,w*.32,.28,l*.61);
  for(const side of [-1,1]){
   add(fin,0x219bb0,side*w*.42,h*.52,-.2,-side*w*(whale?.6:.94),.24,l*.48);
   add(fin,hull,side*w*.17,h*.54,l*.42,-side*w*.49,.15,l*.18);
   add(sphere,0x59efff,side*w*.36,h*.62,-l*.32,.13,.15,.2,0,2);
   for(let j=-3;j<3;j++)add(sphere,0x9fffff,side*w*.27,h*.81,j*l*.084-.56,.09,.08,.09,0,1.4);
  }
 }
 const g=new T.BufferGeometry();
 for(const [key,array,size] of [['position',positions,3],['color',colors,3],['emit',emission,1],['paint',paint,1]])
  g.setAttribute(key,new T.Float32BufferAttribute(array,size));
 g.computeVertexNormals();
 return g;
}
export function vehicles(scene){
 const pool=new Map(),pose=new T.Object3D();
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute float emit,paint,braking; varying float intensity;\n'+s.vertexShader.replace('#include <color_vertex>',`
   vColor=color*mix(vec3(1.),instanceColor,paint);
   intensity=emit+((position.z>0.&&emit>0.&&color.r>color.g*2.)?braking*3.:0.);`);
  s.fragmentShader='varying float intensity;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=vColor*intensity;
   #include <opaque_fragment>`);
 };
 damage(material);
 const signals=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:new T.Color(6,2,.02)}),64);
 const shadows=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0x171527,transparent:true,opacity:.48,depthWrite:false}),96);
 scene.add(signals,shadows);signals.frustumCulled=shadows.frustumCulled=false;
 function mesh(kind,style,lod){
  const id=kind+":"+style+lod;
  if(!pool.has(id)){
   const m=new T.InstancedMesh(shape(kind,style,lod),material,96);m.count=0;m.frustumCulled=false;
   m.geometry.setAttribute('braking',new T.InstancedBufferAttribute(new Float32Array(96),1));
   dents(m);scene.add(m);pool.set(id,m);
  }
  return pool.get(id);
 }
 return (c,world)=>{
  signals.count=shadows.count=0;
  for(const m of pool.values())m.count=0;
  for(const v of visibleCars(c)){
   const style=world<2?0:world,d=Math.abs(v.delta);
   const type=style===3?v.kind:variant(v);
   const m=mesh(type,style,style===3?false:d<62?true:d<188?false:'far');
   m.geometry.attributes.braking.setX(m.count,v.braking?1:0);
   if(!m.count)m.geometry.attributes.braking.needsUpdate=true;
   const p=v.p?{...v.p,heading:0}:roadPose(v.pos,v.x),dir=v.speed<0?-1:1;
   pose.position.set(p.x,p.y,p.z);pose.scale.setScalar(1);
   pose.rotation.set(-dir*Math.atan(grade),-p.heading+(dir<0?Math.PI:0)-(v.sideSpeed||0)/25,0,'YXZ');
   if(v.p){
    pose.position.copy(v.p);pose.quaternion.copy(v.q);pose.translateY(-v.height/2);
   }
   pose.updateMatrix();
   mark(m,c.wounds?.get(v.id),v.fade);m.setMatrixAt(m.count,pose.matrix);m.setColorAt(m.count++,new T.Color(palette[v.rand%palette.length]));
   if(v.signal&&c.roadTime%1<.5){
    pose.translateX(v.signal*v.width*.45);pose.translateY(.8);pose.translateZ(v.extent*.5+.09);
    pose.scale.set(.21,.14,.08);pose.updateMatrix();signals.setMatrixAt(signals.count++,pose.matrix);
   }
   if(v.p)continue;
   pose.position.set(p.x,p.y+.026,p.z);pose.scale.set(v.width*1.06,.012,v.extent);
   pose.rotation.z=0;pose.updateMatrix();shadows.setMatrixAt(shadows.count++,pose.matrix);
  }
  for(const m of [signals,shadows,...pool.values()]){
   m.visible=m.count>0;
   if(m.visible){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  }
 };
}
