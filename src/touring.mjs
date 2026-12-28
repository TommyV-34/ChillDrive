import {damage,dents,mark} from './damage.mjs?v=2386f2d4c934';
import * as T from 'three';
import {soft} from './model.mjs?v=2386f2d4c934';
import {visibleCars} from './traffic.mjs?v=2386f2d4c934';
import {roadPose,grade} from './track.mjs?v=2386f2d4c934';
import {body,palette as colors} from './traffic-body.mjs?v=2386f2d4c934';
import {classic} from './maps/routes.mjs?v=2386f2d4c934';
import {zone} from './maps/regions.mjs?v=2386f2d4c934';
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
 const m=material('wall',{side:T.DoubleSide,vertexColors:true,metalness:0,roughness:.45,clearcoat:.22,clearcoatRoughness:.18,envMapIntensity:.54,normalMap:null,roughnessMap:null,map:null},s=>{
  s.vertexShader='varying vec3 pointInCar,eyeInCar; varying vec2 optic;attribute vec2 lens,mask,lights;attribute float finish;varying float lit;flat varying float coat;\n'+s.vertexShader.replace('#include <color_vertex>',`
   pointInCar=position;optic=lens;
   eyeInCar=(cameraPosition-instanceMatrix[3].xyz)*mat3(instanceMatrix);
   float dust=(1.-smoothstep(.18,.74,position.y))*(.043+.066*fract(sin(dot(position.xz,vec2(13.5,87.)))*127.));
   vColor=color*mix(vec3(1.),mix(instanceColor,vec3(.13,.105,.09),dust),mask.x);lit=mask.y;coat=finish;
   if(position.z>0.&&lit>0.&&color.r>color.g*2.){
    lit+=lights.y*3.;
    if(position.x*lights.x>.54&&position.y>.62){lit=2.;vColor=vec3(1.,.28,.012);}
   }`);
  s.fragmentShader='varying vec3 pointInCar,eyeInCar; varying vec2 optic; varying float lit;flat varying float coat;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=coat==1.?.45:coat==2.?.10:coat==3.?.29:coat==4.?.79:coat==5.?.28:.9;')
   .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=coat==3.?.94:coat==4.?.36:0.;')
   .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n if(coat!=1.)material.clearcoat=0.;')
   .replace('#include <opaque_fragment>',`
    vec3 limit=coat==0.?vColor*.95+vec3(.017):coat==2.?vec3(.16,.185,.21):coat==3.?vec3(.31):coat==4.?vec3(.84):vec3(.51)+vColor*1.32;
    outgoingLight=limit*(1.-exp(-outgoingLight/limit))+vColor*lit;
    if(coat==1.)outgoingLight+=vColor*.089;
    if(coat==6.)outgoingLight=vec3(.024,.032,.046);
    if(optic.x>0.&&optic.x<1.&&optic.y>0.&&optic.y<1.){
     vec2 d=abs(optic-.5)-vec2(.376,.24);
     float edge=length(max(d,0.)*vec2(1.,.55));
     vec2 lensPos=vec2(fract(optic.x*2.24)-.5,(optic.y-.445)*1.32);
     float r=length(lensPos);
     float core=1.-smoothstep(.1,.185,r);
     float ring=1.-smoothstep(.018,.05,abs(r-.292));
     float strip=1.-smoothstep(.031,.066,abs(optic.y-.796));
     vec3 lamp=vec3(.054,.072,.089)+vec3(.34,.45,.6)*(ring*.78+.15*sin(32.*r)+.1);
     lamp+=vec3(1.,.95,.81)*(1.4*core+.74*strip);
     if(optic.x>.89)lamp=vec3(.79,.318,.064);
     outgoingLight=mix(vec3(.015,.018,.024),lamp,1.-smoothstep(.08,.118,edge));
    }
    if(coat==2.){
     // Project a recessed cabin through the window. Work in vehicle space so
     // seat backs and head restraints move in parallax without a glass pass.
     vec3 ray=normalize(pointInCar-eyeInCar);
     float seat=0.;
     bool tall=pointInCar.y>1.82;
     float base=tall?1.64:.884;
     for(int i=0;i<4;i++){
      float side=(i%2==1?1.:-1.);
      vec3 center=vec3(side*.385,base,i>=2?1.04:.02);
      vec3 p=(pointInCar-center)/vec3(.242,.261,.103);
      vec3 d=ray/vec3(.242,.261,.103);
      vec3 e=abs(p-d*min(0.,dot(p,d)/dot(d,d)));
      float hit=length(max(e-vec3(.65,.64,.37),0.))+.57;
      p=(pointInCar-center-vec3(0.,.253,.008))/vec3(.151,.126,.081);
      d=ray/vec3(.151,.126,.081);
      e=abs(p-d*min(0.,dot(p,d)/dot(d,d)));
      hit=min(hit,.46+length(max(e-.51,0.)));
      seat=max(seat,1.-smoothstep(.84,1.08,hit));
     }
     vec3 cabin=mix(vec3(.021,.032,.048),vec3(.096,.134,.155),smoothstep(-.24,.22,ray.y));
     float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     outgoingLight=mix(cabin,vec3(.012,.016,.022),seat*.76)+outgoingLight*(.65+fres)+vec3(.12,.17,.24)*fres;
    }
    #include <opaque_fragment>`);
 });
 damage(m);
 const history=new Map();
 const pool=new Map(),p=new T.Object3D(),flat=new T.Object3D();
 const shade=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({
  map:soft,transparent:true,opacity:.97,color:0x0e0703,depthWrite:false}),128);
 shade.frustumCulled=false;root.add(shade);
 for(const type of ['car','suv','hatch','van','bus','truck'])for(const near of ['far',false,true]){
  const key=type+near;
  const mesh=new T.InstancedMesh(body(type,near),m,96);mesh.count=0;mesh.frustumCulled=false;
  dents(mesh);mesh.layers.enable(2);
  mesh.geometry.setAttribute('lights',new T.InstancedBufferAttribute(new Float32Array(96*2),2));
  mesh.geometry.setAttribute('lastPose',new T.InstancedBufferAttribute(new Float32Array(96*16),16));
  mesh.receiveShadow=true;mesh.castShadow=near===true;root.add(mesh);pool.set(key,mesh);
  mesh.setColorAt(0,new T.Color());
 }
 return c=>{
  const shown=new Set();
  shade.count=0;plates.start();
  for(const mesh of pool.values())mesh.count=0;
  for(const v of cars(c)){
   const type=v.kind==='car'?['suv','hatch','car'][v.rand%3]:v.kind;
   const dist=Math.abs(v.delta),near=dist<62?true:dist<188?false:'far',key=type+near;

   const mesh=pool.get(key);
   if(v.p){p.position.copy(v.p);p.quaternion.copy(v.q);p.translateY(-v.height/2)}
   else{
    const a=roadPose(v.pos,v.x),dir=v.speed>=0?1:-1;
    p.position.copy(a);p.rotation.set(-grade*dir,-a.heading+(dir<0?Math.PI:0)-v.sideSpeed/30,0,'YXZ');
   }
   p.updateMatrix();
   const old=history.get(v.id);
   const prior=old&&Math.abs(old.elements[14]-p.position.z)<18?old:p.matrix;
   prior.toArray(mesh.geometry.attributes.lastPose.array,mesh.count*16);
   history.set(v.id,p.matrix.clone());shown.add(v.id);
   mesh.geometry.attributes.lights.setXY(mesh.count,c.roadTime%1<.5?v.signal:0,v.braking?1:0);
   const loc=c.open&&!classic?zone(p.position):c.theme;
   if(loc!=null&&dist<35&&!v.fade)plates.show(v,loc,p,type);
   const color=loc!=null&&v.rand%4===0?localPaint[loc][v.rand%3]:colors[v.rand%colors.length];
   mark(mesh,c.wounds?.get(v.id),v.fade);mesh.setMatrixAt(mesh.count,p.matrix);mesh.setColorAt(mesh.count++,new T.Color(color));
   if(!v.fade&&(!v.p||c.open)&&Math.abs(v.delta)<145){
    flat.position.copy(p.position);flat.position.y+=.042;
    flat.rotation.copy(p.rotation);flat.scale.set(v.width*2.25,1,v.extent*1.98);
    flat.updateMatrix();shade.setMatrixAt(shade.count++,flat.matrix);
   }
  }
  for(const id of history.keys())if(!shown.has(id))history.delete(id);
  shade.instanceMatrix.needsUpdate=true;
  for(const mesh of pool.values()){
   mesh.geometry.attributes.lights.needsUpdate=true;
   mesh.visible=!!mesh.count;mesh.geometry.attributes.lastPose.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 };
}
