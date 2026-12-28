import {display,shopTypes,keepRight} from './shop-art.mjs?v=8ea934e8b0e3';
import * as T from 'three';

const shops=['KÖMÜR','KETEN','SAYFA','MAKAS','GÜN','DÖNENCE','MİRA','KAVİS','HARF','ÇINAR','MEYVE','BULVAR','MERCAN','İPEK','ROMAN','USTA','KORU','KADRAN','B  14   •   MERKEZ'];
const lines=shops.slice(0,18).map((_,i)=>shopTypes[i%6]);
function artwork(id){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const g=canvas.getContext('2d');
 if(id==='mesh'){
  canvas.width=2048;canvas.height=192;
  g.lineWidth=1.65;g.strokeStyle='#44403d';
  g.beginPath();
  for(let x=-192;x<2250;x+=12)for(const k of [-1,1]){
   g.moveTo(x,0);g.lineTo(x+k*144,192);
  }
  g.stroke();
 }else if(id==='pennant'){
  canvas.width=128;canvas.height=320;
  g.fillStyle='#174d5e';g.fillRect(0,0,128,320);g.fillStyle='#eee1ba';
  g.beginPath();g.moveTo(62,47);g.lineTo(13,187);g.lineTo(62,187);g.fill();
  g.fillStyle='#db6b38';g.beginPath();g.moveTo(70,90);g.lineTo(112,187);g.lineTo(70,187);g.fill();
  for(const y of [198,215,232])g.fillRect(10,y,108,7);
 }else if(id==='arrow')keepRight(g);
 else if(id==='station'){
  canvas.width=1024;canvas.height=236;
  g.fillStyle='#153d3e';g.fillRect(0,0,1024,236);
  g.strokeStyle='#ecc37e';g.lineWidth=7;g.strokeRect(13,13,998,210);
  g.textAlign='center';g.fillStyle='#fff1cd';g.font='900 106px Georgia';
  g.fillText('KIZILKENT',512,130);
  g.fillStyle='#fbbd5c';g.font='bold 31px Segoe UI';g.fillText('M E R K E Z    •    İ S T A S Y O N',512,187);
  for(const side of [0,1]){
   g.save();g.translate(side*1024,0);g.scale(side?-1:1,1);
   for(let i=-2;i<=2;i++)g.fillRect(46,114+i*19,122-31*Math.abs(i),8);
   g.restore();
  }
 }else if(id==='timetable'||typeof id==='string'&&id.startsWith('blade')){
  canvas.width=234;canvas.height=425;
  const route=id==='timetable',n=route?0:+id.slice(5);
  g.fillStyle=['#195051','#9c3225','#d28226','#245144','#523341','#233654'][n%6];g.fillRect(0,0,234,425);
  g.fillStyle='#ffdf9b';g.textAlign='center';g.font='bold 58px Georgia';
  if(route){
   g.fillText('B 14',117,85);g.fillRect(41,122,7,254);
   for(let i=0;i<5;i++){g.fillRect(35,118+62*i,20,20);g.fillRect(69,119+62*i,120-12*(i%3),10)}
  }else{
   g.strokeStyle='#f7cf8d';g.lineWidth=6;g.strokeRect(11,11,212,403);
   g.font='bold 147px Georgia';g.fillText(shops[n][0],117,199);
   g.fillRect(41,243,152,6);g.font='bold 38px Segoe UI';g.fillText(lines[n],117,336,178);
  }
 }else if(id==='awning'){
  for(let j=0;j<24;j++){
   g.fillStyle=j%2?'#afac9b':'#fff4dc';
   g.fillRect(j*512/24,0,22,97);g.beginPath();g.arc((j+.5)*512/24,93,11,0,Math.PI);g.fill();
  }
 }else if(id==='signal'){
  canvas.width=96;canvas.height=270;
  g.fillStyle='#161f26';g.beginPath();g.roundRect(0,0,96,270,18);g.fill();
  for(let i=0;i<3;i++){
   g.fillStyle=['#582122','#755635','#55ffb2'][i];
   g.beginPath();g.arc(48,51+i*83,33,0,Math.PI*2);g.fill();
  }
 }else if(id==='shade'){
  const a=g.createRadialGradient(256,64,0,256,64,256);
  a.addColorStop(0,'#000a');a.addColorStop(.63,'#0006');a.addColorStop(1,'#0000');
  g.scale(1,.25);g.translate(0,192);g.fillStyle=a;g.fillRect(0,-192,512,512);
 }else{
  g.fillStyle=['#17545a','#9c3225','#c57921','#245144','#523341','#233654'][id%6];g.fillRect(0,0,512,128);
  g.strokeStyle='#ecc88f';g.lineWidth=2;g.strokeRect(6,7,500,114);
  g.fillStyle='#fff2ca';g.textAlign='center';
  g.font=id%2?'900 61px Segoe UI':'bold 64px Georgia';
  g.fillText(shops[id],256,id===18?83:76,459);
  if(lines[id]){g.font='bold 23px Segoe UI';g.fillText(lines[id].split('').join(' '),256,106)}
 }
 return canvas;
}
import {download,pictures} from './transfers.mjs?v=8ea934e8b0e3';
async function load(){
 const base='./assets/city/';
 const [manifest,mesh]=await download(['json','bin'].map(ext=>base+'downtown.'+ext),'Şehir indiriliyor');
 const {parts,layers}=JSON.parse(await manifest.text()),buffer=await mesh.arrayBuffer();
 const g={},raw=new T.ImageLoader(),size=512;
 const sources=await pictures(layers.map(url=>base+url),raw);
 const pixels=new Uint8Array(size*size*4*(layers.length+6));
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 sources.forEach((img,i)=>{
  ctx.drawImage(img,0,0,size,size);
  pixels.set(ctx.getImageData(0,0,size,size).data,i*size*size*4);
 });
 for(let i=0;i<6;i++){
  display(ctx,i,sources[1+i%2]);
  pixels.set(ctx.getImageData(0,0,size,size).data,(layers.length+i)*size*size*4);
 }
 const sheets=new T.DataArrayTexture(pixels,size,size,layers.length+6);
 sheets.wrapS=sheets.wrapT=T.RepeatWrapping;sheets.colorSpace=T.SRGBColorSpace;
 sheets.minFilter=T.LinearMipMapLinearFilter;sheets.magFilter=T.LinearFilter;
 sheets.generateMipmaps=true;sheets.anisotropy=4;sheets.needsUpdate=true;
 for(const [key,[off,n,count]] of Object.entries(parts)){
  const src=new Int16Array(buffer,off,n*10),data=new Float32Array(src.length);
  const scales=[1000,1000,1000,32000,32000,32000,4096,4096,1,1];
  for(let j=0;j<src.length;j++)data[j]=src[j]/scales[j%10];
  const geo=g[key]=new T.BufferGeometry(),v=new T.InterleavedBuffer(data,10);
  for(const [name,size,k] of [['position',3,0],['normal',3,3],['uv',2,6],['page',2,8]])
   geo.setAttribute(name,new T.InterleavedBufferAttribute(v,size,k));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(buffer,off+n*20,count),1));
 }
 const far=g.distance=new T.PlaneGeometry().translate(0,.5,0);
 far.setAttribute('page',new T.Float32BufferAttribute([3,5,3,5,3,5,3,5],2));
 return {sheets,g};
}
function walls(material,sheets){
 return material('wall',{map:null,roughnessMap:null,normalMap:null,side:T.DoubleSide,roughness:.82,envMapIntensity:.25},s=>{
  s.uniforms.sheets={value:sheets};
  s.vertexShader='attribute float roomID;flat varying float shopID;attribute vec2 page;varying vec4 card;varying vec3 loc;flat varying vec3 section;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   shopID=roomID;card=vec4(uv,page);loc=(instanceMatrix*vec4(position,1.)).xyz;
   section=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),fract(dot(instanceMatrix[3].xyz,vec3(.349,.615,.579))));
  `);
  s.fragmentShader='flat varying float shopID;uniform highp sampler2DArray sheets;varying vec4 card;varying vec3 loc;flat varying vec3 section;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float kind=round(card.w);
   vec2 st=kind==5.?card.xy*section.xy/3.:card.xy;
   if(kind==3.&&section.y>1.5)st*=section.xy;
   vec3 raw=texture(sheets,vec3(st,card.z)).rgb;
   if(loc.x>2640.&&loc.z>1000.&&kind!=1.&&kind!=2.){
    raw=mix(raw,vec3(.77,.758,.725),.82);
   }
   float baseY=27.-.0105*(loc.z-1200.)-.000010*pow(max(0.,loc.z-1500.),2.);
   float foot=loc.x>2640.&&loc.z>1000.?1.:smoothstep(-.05,1.24,loc.y-baseY);
   diffuseColor.rgb*=raw*(kind==3.?1.38:kind==4.?.52:1.)*(.55+.45*foot);
  `).replace('#include <opaque_fragment>',`
   if(kind==1.||kind==2.){
    vec3 view=normalize(loc-cameraPosition);
    vec3 ray=reflect(view,inverseTransformDirection(normal,viewMatrix));
    float unit=section.z;
    bool lit=kind==2.||unit>.68;
    vec2 uv=clamp(card.xy*.85+.075+.064*vec2(view.z,-view.y),.01,.99);
    float layer=lit?1.+step(.55,unit):0.;
    if(kind==2.&&shopID>=0.){
     layer=float(textureSize(sheets,0).z)-6.+mod(shopID,6.);
     if(shopID>=6.)uv.x=clamp((uv.x+floor(shopID/6.)-1.)*.5,.02,.98);
     if(unit>.73)uv.x=1.-uv.x;
    }
    vec3 room=texture(sheets,vec3(uv,layer)).rgb;
    if(kind==2.)room*=mix(vec3(.55,.73,.84),vec3(1.18,1.07,.97),fract(unit*7.));
    vec3 sky=mix(vec3(.047,.069,.087),vec3(.54,.61,.70),smoothstep(-.05,.61,ray.y));
    sky*=.67+.18*sin(ray.x*17.+ray.y*15.+ray.z*11.);
    outgoingLight=sky*(lit?.26:.73)+room*(lit?vec3(1.45,.92,.5):vec3(.86,.85,.99));
   }else{
    outgoingLight+=diffuseColor.rgb*.29;
    if(kind==5.){
     vec2 pane=abs(fract(st)-.5);
     if(pane.x<.26&&pane.y<.32)outgoingLight=vec3(.109,.136,.159);
    }
   }
   #include <opaque_fragment>`);
 });
}
export async function downtown({root,material},street){
 const {sheets,g}=await load(),main=walls(material,sheets);
 const batches=new Map(),pose=new T.Object3D();
 const plane=new T.PlaneGeometry();
 for(const a of street.items){
  const {name,x,y,z,w,h,l,yaw,rx,rz}=a;
  if(!batches.has(name))batches.set(name,[]);
  pose.position.set(x,y,z);pose.rotation.set(rx,yaw,rz,'YXZ');pose.scale.set(w,h,l);pose.updateMatrix();
  batches.get(name).push({matrix:pose.matrix.clone(),color:new T.Color(a.color),x:a.origin?.x??x,z:a.origin?.z??z,room:a.room??-1,r:a.range});
 }
 // Cast the building silhouette once, instead of submitting every window
 // and mullion to both shadow cascades. Use the roof module for exact depth.
 const roofs=street.items.filter(a=>a.name==='Roof_4x4'&&a.w>=2&&a.l>=2&&a.origin&&a.y>a.origin.y+5);
 const hulls=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),roofs.length);
 hulls.castShadow=true;hulls.frustumCulled=false;hulls.count=0;root.add(hulls);
 const groups=[];
 for(const [name,parts] of batches){
  const shadow=name==='shade';
  let m=main;
  if(!g[name]){
   if(!shadow&&!['mesh','pennant','arrow','awning','signal','timetable','station'].includes(name)&&!name.startsWith('brand')&&!name.startsWith('blade'))throw Error('Eksik parça '+name);
   const map=new T.CanvasTexture(artwork(name.startsWith('brand')?+name.slice(5):name));
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   m=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:shadow,alphaTest:shadow?0:.35,depthWrite:!shadow});
  }
  const mesh=new T.InstancedMesh(g[name]||plane,m,parts.length);
  if(name==='signal'||name==='station'||name.startsWith('blade'))m.side=T.FrontSide;
  mesh.frustumCulled=false;mesh.castShadow=['Roof_4x4','lamp1','bench','bin','rail','hydrant','Metal_Column_Center','Roof_Slate_Center'].includes(name);
  mesh.receiveShadow=m===main;mesh.setColorAt(0,new T.Color());
  const rooms=new T.InstancedBufferAttribute(new Float32Array(parts.length),1);
  if(g[name])g[name].setAttribute('roomID',rooms);
  // Group by frontage centre, including the fallback plane in the same cell.
  const tiles=new Map();
  for(const part of parts){
   const ix=Math.floor(part.x/48),iz=Math.floor(part.z/48),key=ix*1024+iz;
   if(!tiles.has(key))tiles.set(key,{x:48*ix+24,z:48*iz+24,reach:0,list:[]});
   const tile=tiles.get(key);
   const r=part.r<0?365:part.r>220?Math.min(365,part.r):Math.min(104,part.r);
   part.min=part.r<0?1:0;part.max=r*r;part.detail=part.r>0&&part.r<=220;
   tile.reach=Math.max(tile.reach,(r+34)**2);
   tile.list.push(part);
  }
  root.add(mesh);groups.push({tiles:[...tiles.values()],mesh,rooms,live:[]});
 }
 const cars=street.parking.map(({x,y,z,yaw,height,extent},i)=>({id:4900+i,kind:'car',width:1.85,height,extent,rand:i*5,signal:0,braking:false,p:new T.Vector3(x,y+height/2,z),q:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw),delta:0}));
 const angle={};
 let x=1e6,z=1e6,detail;
 return c=>{
  c.parkedCars=cars;
  if((c.x-x)**2+(c.z-z)**2<10&&detail===c.detail&&!(detail<1&&c.sight.moved(angle)))return;
  detail=c.detail;
  const radius=detail<.5?12**2:detail<1?30**2:57**2;
  x=c.x;z=c.z;
  hulls.count=0;hulls.visible=detail>=.5;
  if(hulls.visible)for(const a of roofs){
   if((a.x-x)**2+(a.z-z)**2>(detail<.5?60:205)**2)continue;
   const height=a.y-a.origin.y;
   pose.position.set(a.x,a.y-height/2,a.z);
   pose.rotation.set(0,a.yaw,0);pose.scale.set(a.w*4,height,a.l*4);
   pose.updateMatrix();hulls.setMatrixAt(hulls.count++,pose.matrix);
  }
  hulls.instanceMatrix.needsUpdate=true;
  for(const {tiles,mesh,rooms,live} of groups){
   let n=0,dirty=false;
   for(const tile of tiles){
     if((tile.x-x)**2+(tile.z-z)**2>Math.min(tile.reach,detail<.5?145**2:detail<1?210**2:Infinity))continue;
    if(detail<1&&!c.sight.sees(tile.x,tile.z,58))continue;
    for(const p of tile.list){
     const d=(p.x-x)**2+(p.z-z)**2;
     if(d>(detail<.5?105:detail<1?167:257)**2||detail<1&&!c.sight.sees(p.x,p.z,23))continue;
     if(d>=p.max||(p.min?d<radius:p.detail&&d>=radius))continue;
     // A static bay can stay in its GPU slot across several visibility updates.
     if(live[n]!==p){
      live[n]=p;dirty=true;
      rooms.setX(n,p.room);mesh.setMatrixAt(n,p.matrix);mesh.setColorAt(n,p.color);
     }
     n++;
    }
   }
   mesh.visible=!!n;mesh.count=n;
   if(dirty)for(const attr of [rooms,mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
   }
  }
 };
}
