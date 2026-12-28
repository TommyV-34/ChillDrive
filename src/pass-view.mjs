import * as T from 'three';
import {passArt} from './pass-art.mjs?v=8ea934e8b0e3';
import {track,count} from './track.mjs?v=8ea934e8b0e3';
import {route} from './maps/pass.mjs?v=8ea934e8b0e3';

export async function passView(scene,c){
 const decor=await passArt(scene,c);
 const chunks=[],terrain=[];
 const texture=async name=>{
  const m=await new T.TextureLoader().loadAsync('./assets/surfaces/'+name+'_diff_1k.jpg');
  m.wrapS=m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m;
 };
 const [tar,dirt]=await Promise.all(['asphalt_02','brown_mud_03'].map(texture));
 const asphalt=new T.MeshPhongMaterial({map:tar,color:0xb9c3cc,specular:0x475976,shininess:19});
 asphalt.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <specularmap_fragment>',`#include <specularmap_fragment>
   float wet=smoothstep(.28,.69,texture2D(map,vMapUv*.29).r*8.);
   specularStrength=.4+wet*1.8;
   diffuseColor.rgb*=1.-wet*.24;
   diffuseColor.rgb+=vec3(.027,.045,.083)*wet*pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),3.);`);
 };
 const stripe=new T.MeshLambertMaterial({color:0xf0ecdf,emissive:0x181f28});
 const center=new T.MeshLambertMaterial({color:0xf9a342,emissive:0x351902});
 const grit=new T.MeshLambertMaterial({map:dirt,color:0x526955,side:T.DoubleSide});
 function needles(group,i,last){
 const litter=new T.BufferGeometry(),leaves=[];
 for(let j=i;j<last;j++){
  if(j<842||j>=6054||track[j].tunnel)continue;
  const p=track[j];
  for(let k=0;k<64;k++){
   const r=Math.sin(j*684.6+k*432.6)*384.7,u=r-Math.floor(r),d=(k%2?1:-1)*(p.width-.55+u*.84);
   const x=p.x-p.dz*d+p.dx*(r%1),z=p.z+p.dx*d+p.dz*(r%1);
   leaves.push(x,p.y+.014,z,x+Math.sin(r)*.134,p.y+.014,z+Math.cos(r)*.134);
  }
 }
 litter.setAttribute('position',new T.Float32BufferAttribute(leaves,3));
 if(leaves.length)group.add(new T.LineSegments(litter,new T.LineBasicMaterial({color:0x735239})));
 }
 const cat=new T.MeshBasicMaterial({color:0xffb15e});
 function mesh(parent,pos,uv,faces,m){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);
  g.computeVertexNormals();const o=new T.Mesh(g,m);o.receiveShadow=true;parent.add(o);
  if(parent===scene){g.computeBoundingSphere();terrain.push(o)}
 }
 for(let i=0;i<count-1;i+=80){
  const group=new T.Group();scene.add(group);chunks.push([i,group]);
  const last=Math.min(count-1,i+80);needles(group,i,last);
  function band(m,side,lo,hi,h1,h2=h1,dash=0){
   const pos=[],uv=[],faces=[];
   for(let j=i;j<=last;j++){
    const p=track[j],k=pos.length/3;
    for(const [d,h] of [[lo,h1],[hi,h2]]){
     const x=side*p.width+d;
     pos.push(p.x-p.dz*x,p.y+h,p.z+p.dx*x);uv.push(x/5,j/3);
    }
    if(j>i&&(!dash||j%dash===1))faces.push(k-2,k-1,k,k,k-1,k+1);
   }
   mesh(group,pos,uv,faces,m);
  }
  const v=[],uv=[],f=[];
  for(let j=i;j<=last;j++){
   const p=track[j],k=v.length/3;
   for(const s of [-1,1]){
    v.push(p.x-p.dz*s*(p.width+.36),p.y,p.z+p.dx*s*(p.width+.36));uv.push(s*p.width/4,j/3);
   }
   if(j>i)f.push(k-2,k-1,k,k,k-1,k+1);
  }
  mesh(group,v,uv,f,asphalt);
  band(center,0,-.065,.065,.014);
  for(const s of [-1,1]){
   band(stripe,s,-s*.31-.072,-s*.31+.072,.016);
   band(grit,s,s*.32,s*5,0,-.92);
   const studs=new T.InstancedMesh(new T.BoxGeometry(.11,.115,.16),cat,Math.ceil((last-i)/6));
   for(let j=i;j<last;j+=6){
    const p=track[j],d=s*(p.width+.18);
    studs.setMatrixAt((j-i)/6,new T.Matrix4().makeTranslation(p.x-p.dz*d,p.y+.72,p.z+p.dx*d));
   }
   group.add(studs);
  }
 }
 // Same road vertices, one contiguous draw per material on lower tiers.
 const strips=[];
 for(const mat of [asphalt,grit,center,stripe]){
  const vertices=[],coords=[],indices=[],offsets=[0];
  for(const [,chunk] of chunks){
   for(const m of chunk.children)if(m.material===mat){
    const g=m.geometry,base=vertices.length/3;
    for(const i of g.index.array)indices.push(i+base);
    vertices.push(...g.attributes.position.array);coords.push(...g.attributes.uv.array);
   }
   offsets.push(indices.length);
  }
  const o=new T.Group();
  mesh(o,vertices,coords,indices,mat);
  const strip=o.children[0];scene.add(strip);strip.frustumCulled=false;strips.push({strip,offsets});
 }
 const dots=new T.InstancedMesh(new T.BoxGeometry(.11,.115,.16),cat,224);
 dots.frustumCulled=false;scene.add(dots);
 let first=-1,end=-1;
 const {nx,nz,cell,x0,z0,unit,h}=route.grid,levels=Float32Array.from(h,q=>q*unit);
 // Lower every 6 m cell touching the road, including its four corners.
 for(const p of track){
  const x=Math.round((p.x-x0)/cell),z=Math.round((p.z-z0)/cell);
  for(let b=z-3;b<=z+3;b++)for(let a=x-3;a<=x+3;a++){
   const d=Math.hypot(x0+a*cell-p.x,z0+b*cell-p.z)-p.width;
   if(d<8.6)levels[b*nx+a]=Math.min(levels[b*nx+a],p.y-.72-Math.max(0,d)*.08);
  }
 }
 for(let z=0;z<nz-1;z+=32)for(let x=0;x<nx-1;x+=32){
  const v=[],uv=[],f=[],w=Math.min(33,nx-x);
  for(let b=z;b<=Math.min(nz-1,z+32);b++)for(let a=x;a<x+w;a++){
   const j=v.length/3;v.push(x0+a*cell,levels[b*nx+a],z0+b*cell);uv.push(a*.4,b*.4);
   if(a>x&&b>z)f.push(j-w-1,j-1,j-w,j-w,j-1,j);
  }
  mesh(scene,v,uv,f,grit);
 }
 scene.fog=new T.FogExp2(0x152335,.0082);
 scene.background=new T.Color(0x091222);
 scene.add(new T.HemisphereLight(0xb2ceff,0x6f5b50,.76));
 const moon=new T.DirectionalLight(0xb6d6ff,1.3);moon.position.set(65,80,-40);scene.add(moon);
 const vapour=new T.Group();scene.add(vapour);
 const {soft}=await import('./model.mjs?v=8ea934e8b0e3');
 for(let i=0;i<11;i++){
  const v=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,opacity:.046,color:0xc2dbff,blending:T.AdditiveBlending}));
  v.position.set(0,.71,-4-i*1.4);v.scale.set(3+i*.81,.84+i*.32,1);vapour.add(v);
 }
 const water=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshPhongMaterial({color:0x193c56,emissive:0x0b253e,shininess:40}));
 water.rotation.x=-Math.PI/2;scene.add(water);
 for(const [,group] of chunks){group.updateMatrixWorld(true);group.updateMatrixWorld=()=>{}}
 let last,px=Infinity,pz=Infinity;
 return ()=>{
  const low=c.detail<.5,reduced=c.detail<1;
  if(c.detail!==last){
   for(const [i,v] of vapour.children.entries())v.visible=!reduced||i%(low?11:2)===0;
   for(const [,group] of chunks)for(const m of group.children)if(m.isLineSegments)m.visible=!low;
  }
  if(last!==c.detail||Math.abs(c.x-px)+Math.abs(c.z-pz)>20){
   last=c.detail;px=c.x;pz=c.z;
   for(const tile of terrain){
    const b=tile.geometry.boundingSphere;
    tile.visible=!reduced||(px-b.center.x)**2+(pz-b.center.z)**2<(b.radius+(low?262:515))**2;
   }
  }
  vapour.visible=!c.fall;vapour.position.set(c.x,c.y,c.z);vapour.quaternion.copy(c.q);
  decor();
  for(const [i,g] of chunks)g.visible=!reduced&&i<c.index+260&&i+80>c.index-210;
  dots.visible=reduced;
  for(const {strip} of strips)strip.visible=reduced;
  if(reduced){
   const lo=Math.max(0,Math.floor((c.index-210)/80)),hi=Math.min(chunks.length,Math.ceil((c.index+260)/80));
   if(lo!==first||hi!==end){
    first=lo;end=hi;
    for(const {strip,offsets} of strips)strip.geometry.setDrawRange(offsets[lo],offsets[hi]-offsets[lo]);
    dots.count=0;
    for(let i=lo;i<hi;i++)for(const obj of chunks[i][1].children)if(obj.material===cat){
     dots.instanceMatrix.array.set(obj.instanceMatrix.array,16*dots.count);dots.count+=obj.count;
    }
    dots.instanceMatrix.needsUpdate=true;
   }
  }
  return 1;
 };
}
