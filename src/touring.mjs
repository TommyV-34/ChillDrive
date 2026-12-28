import {damage,dents,mark} from './damage.mjs?v=8ea934e8b0e3';
import * as T from 'three';
import {soft} from './model.mjs?v=8ea934e8b0e3';
import {visibleCars} from './traffic.mjs?v=8ea934e8b0e3';
import {roadPose,grade} from './track.mjs?v=8ea934e8b0e3';
import {body,palette as colors} from './traffic-body.mjs?v=8ea934e8b0e3';
import {classic} from './maps/routes.mjs?v=8ea934e8b0e3';
import {zone} from './maps/regions.mjs?v=8ea934e8b0e3';
import {mint,variant,paintMap,lamps} from './mint.mjs?v=8ea934e8b0e3';
export {body};
const localPaint=[[0x7b3724,0x194459,0xc69a41],[0xfeaa1c,0xddd6ca,0x22537b],[0x302142,0xc8224a,0x112033],[0xb6d6df,0x008197,0xf2efd9]];
function tags(root){
 const plate=new T.PlaneGeometry(.49,.138),point=new T.Object3D(),list=new Map();
 return {
  start(){for(const obj of list.values())obj.visible=false},
  show(v,id,p,type){
   const key=id*32+v.rand%32;
   let o=list.get(key);
   if(!o){
    const sheet=document.createElement('canvas');sheet.width=192;sheet.height=54;
    const a=sheet.getContext('2d');
    a.fillStyle=['#f9c156','#f6f2e9','#ffeda2','#ebf6fb'][id];a.fillRect(0,0,192,54);
    a.fillStyle=['#472717','#15345b','#15594c','#17569e'][id];a.fillRect(0,0,15,54);
    a.font='bold 31px Arial';a.fillText(['KK','BG','星','MK'][id]+'  '+(1070+key*53),24,39);
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
    o=new T.Mesh(plate,new T.MeshBasicMaterial({map}));list.set(key,o);root.add(o);
   }
   point.position.copy(p.position);point.quaternion.copy(p.quaternion);
   point.translateY(.57);point.translateZ(({hatch:3.96,car:4.57,suv:4.35}[type]||v.extent)*.5+.023);
   o.visible=true;o.position.copy(point.position);o.quaternion.copy(point.quaternion);
  }
 };
}
export function fleet({root,material},cars=visibleCars){
 const plates=tags(root);
 const m=material('wall',{side:T.DoubleSide,vertexColors:true,metalness:0,roughness:.45,clearcoat:.22,clearcoatRoughness:.18,envMapIntensity:.54,normalMap:null,roughnessMap:null,map:paintMap},lamps);
 damage(m);
 const history=new Map();
 const pool=new Map(),p=new T.Object3D(),flat=new T.Object3D();
 const shade=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({
  map:soft,transparent:true,opacity:.97,color:0x0e0703,depthWrite:false}),128);
 shade.frustumCulled=false;root.add(shade);
 for(let type=0;type<17;type++)for(const near of ['far',false,true]){
  const key=type+':'+near;
  const mesh=new T.InstancedMesh(mint(type,near),m,96);mesh.count=0;mesh.frustumCulled=false;
  dents(mesh);mesh.layers.enable(2);
  mesh.geometry.setAttribute('lights',new T.InstancedBufferAttribute(new Float32Array(96*2),2));
  mesh.geometry.setAttribute('lastPose',new T.InstancedBufferAttribute(new Float32Array(96*16),16));
  mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false;
  mesh.receiveShadow=true;mesh.castShadow=near===true;root.add(mesh);pool.set(key,mesh);
  mesh.setColorAt(0,new T.Color());
 }
 return c=>{
  const shown=new Set(),low=c.detail<.5,reduced=c.detail<1;
  shade.count=0;plates.start();
  for(const mesh of pool.values())mesh.count=0;
  for(const v of cars(c)){
   const type=variant(v);
   const dist=Math.abs(v.delta),near=dist<(low?10:reduced?18:26)?true:dist<(low?37:reduced?65:92)?false:'far',key=type+':'+near;

   const mesh=pool.get(key);
   if(v.p){p.position.copy(v.p);p.quaternion.copy(v.q);p.translateY(-v.height/2)}
   else{
    const a=roadPose(v.pos,v.x),dir=v.speed>=0?1:-1;
    p.position.copy(a);p.rotation.set(-grade*dir,-a.heading+(dir<0?Math.PI:0)-v.sideSpeed/30,0,'YXZ');
   }
   if(reduced&&(dist>(low?165:260)||!c.sight.sees(p.position.x,p.position.z,v.extent+3)))continue;
   p.updateMatrix();
   const old=history.get(v.id);
   const prior=old&&Math.abs(old.elements[14]-p.position.z)<18?old:p.matrix;
   prior.toArray(mesh.geometry.attributes.lastPose.array,mesh.count*16);
   history.set(v.id,p.matrix.clone());shown.add(v.id);
   mesh.geometry.attributes.lights.setXY(mesh.count,c.roadTime%1<.5?v.signal||0:0,v.braking?1:0);
   const loc=c.open&&!classic?zone(p.position):c.theme;
   if(type!==15&&loc!=null&&dist<(low?10:35)&&!v.fade)plates.show(v,loc,p,type);
   const color=type===7?0xffad13:loc!=null&&v.rand%4===0?localPaint[loc][v.rand%3]:colors[v.rand%colors.length];
   mark(mesh,c.wounds?.get(v.id),v.fade);mesh.setMatrixAt(mesh.count,p.matrix);mesh.setColorAt(mesh.count++,new T.Color(color));
   if(!v.fade&&shade.count<128&&(!v.p||c.open)&&dist<(low?52:145)){
    flat.position.copy(p.position);flat.position.y+=.042;
    flat.rotation.copy(p.rotation);flat.scale.set(v.width*2.25,1,v.extent*1.98);
    flat.updateMatrix();shade.setMatrixAt(shade.count++,flat.matrix);
   }
  }
  for(const id of history.keys())if(!shown.has(id))history.delete(id);
  shade.instanceMatrix.needsUpdate=true;
  for(const mesh of pool.values()){
   mesh.visible=!!mesh.count;if(!mesh.count)continue;
   for(const a of [mesh.geometry.attributes.lights,mesh.geometry.attributes.lastPose,mesh.instanceMatrix,mesh.instanceColor]){
    a.clearUpdateRanges();a.addUpdateRange(0,mesh.count*a.itemSize);a.needsUpdate=true;
   }
  }
 };
}
