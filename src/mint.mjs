import * as T from 'three';
import {download} from './transfers.mjs?v=7b3f56962545';
import {sizes} from './traffic.mjs?v=7b3f56962545';

export let paintMap;
const models=[],cars=[0,1,2,3,4,6,7,10];
export const variant=v=>v.model??(v.kind==='car'?cars[v.rand%cars.length]:v.kind==='truck'?13:v.kind==='bus'?(v.rand%2?14:9):v.rand%4?5:8);
export const dimensions=id=>id===15?[.87,2.28,1.23]:id===12?[1.85,4.4,1.76]:sizes[id===13?'truck':id===9||id===14?'bus':[5,8,16].includes(id)?'van':'car'];
export const mint=(id,lod)=>models[id][lod===true?0:lod===false?1:2].clone();

export async function trafficModels(){
 const [mesh,image]=await download(['./assets/city/mint.bin','./assets/city/mint.jpg'],'Araçlar indiriliyor');
 const data=await mesh.arrayBuffer(),view=new DataView(data);
 const url=URL.createObjectURL(image);
 try{paintMap=await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
 paintMap.flipY=false;paintMap.colorSpace=T.SRGBColorSpace;
 let start=0;
 function take(type,count){const a=new type(data,start,count);start+=a.byteLength;return a}
 for(let id=0;id<17;id++){
  const [w,l,h]=dimensions(id);
  models[id]=[];
  for(let j=0;j<3;j++){
   const n=view.getUint32(start,true),len=view.getUint32(start+4,true);start+=8;
   const points=take(Uint16Array,n*3),norm=take(Int8Array,n*3),rgb=take(Uint8Array,n*3),st=j?null:take(Uint16Array,n*2);
   const g=new T.BufferGeometry(),pos=new Float32Array(n*3),color=new Float32Array(n*3),mask=new Float32Array(n*2),uv=new Float32Array(n*2),ink=new T.Color();
   for(let i=0;i<n;i++){
    const a=i*3,b=2*i,x=points[a]/65535-.5,y=points[a+1]/65535,z=points[a+2]/65535-.5;
    pos[a]=x*w;pos[a+1]=y*h;pos[a+2]=z*l;
    uv[b]=j?.9:(id%4+st[b]/65535)/4;uv[b+1]=j?.95:(Math.floor(id/4)+st[b+1]/65535)/5;
    const r=rgb[a],green=rgb[a+1],blue=rgb[a+2],gray=(r+green+blue)/765;
    const outer=Math.abs(x)>.255&&Math.abs(x)<.463;
    const rear=outer&&z>.435&&((r>green*1.6&&r>70&&y>.21&&y<.72)||y>.39&&y<.49);
    const front=outer&&z<-.435&&y>.33&&y<.435;
    const panel=id!==11&&id!==12&&id!==15&&y>.26&&gray>.16&&(y<.56||y>.87||Math.max(r,green,blue)-Math.min(r,green,blue)>38);
    mask[b]=panel&&!rear&&!front?.88:0;mask[b+1]=rear?.63:front?1.6:0;
    if(j)ink.setRGB(r/255,green/255,blue/255,T.SRGBColorSpace);
    else ink.setRGB(1,1,1);
    if(rear)ink.setRGB(1,.025,.009);else if(front)ink.setRGB(1,.95,.84);
    ink.toArray(color,a);
   }
   g.setIndex(new T.BufferAttribute(take(Uint16Array,len),1));
   g.setAttribute('normal',new T.BufferAttribute(norm,3,true));
   for(const [key,array,k] of [['position',pos,3],['color',color,3],['uv',uv,2],['mask',mask,2]])g.setAttribute(key,new T.BufferAttribute(array,k));
   models[id].push(g);
  }
 }
 if(start!==data.byteLength)throw Error('Araç paketi geçersiz');
}
export function lamps(s){
 s.vertexShader='attribute vec2 mask,lights;varying vec2 lamp;varying float paint;varying vec3 tint;\n'+s.vertexShader.replace('#include <color_vertex>',`
  vColor=color;paint=mask.x;tint=instanceColor;lamp=vec2(mask.y,0.);
  if(position.z>0.&&mask.y>0.){
   lamp.x+=lights.y*3.4;
   if(position.x*lights.x>.54){lamp.y=1.;lamp.x=2.4;}
  }`);
 s.fragmentShader='varying vec2 lamp;varying float paint;varying vec3 tint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  float value=dot(diffuseColor.rgb,vec3(.3,.55,.15));
  diffuseColor.rgb=mix(diffuseColor.rgb,tint*(.34+value*1.1),paint);
  diffuseColor.rgb=mix(diffuseColor.rgb,vColor,clamp(lamp.x,0.,1.));`)
 .replace('#include <opaque_fragment>',`
  outgoingLight+=mix(vColor,vec3(1.,.24,.01),lamp.y)*lamp.x;
  #include <opaque_fragment>`);
}
