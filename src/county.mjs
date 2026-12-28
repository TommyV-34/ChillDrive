import {reflective} from './surfaces.mjs?v=cc18e6ea4e0c';
import * as T from 'three';
import {roadPose} from './track.mjs?v=cc18e6ea4e0c';
const V=T.Vector3,pi=Math.PI,mod=(x,d)=>(x%d+d)%d;
function noise(n){const a=Math.sin(n*153.787+32.854)*47374.293;return a-Math.floor(a)}
function asphalt(material,images,rain){
 const asphalt=material('road',{roughness:.78,normalScale:new T.Vector2(.32,.32),envMapIntensity:.21},s=>{
  s.uniforms.grit={value:images.drydiff};
  s.vertexShader='varying vec2 street;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreet=uv*6.;');
  s.fragmentShader='varying vec2 street;uniform sampler2D grit;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 a=street;
    float grain=texture2D(map,vMapUv*2.17).g;
    diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vMapUv.yx*.68).rgb,smoothstep(.02,.24,texture2D(grit,a*.047).g)*.73);
    float stone=texture2D(map,vMapUv*.27).g;
    float mottled=texture2D(grit,a*.023).r;
    float pools=${rain?1:0}.*smoothstep(.155,.315,mottled*.30+.08*sin(a.x*1.31+a.y*.15)+.11*sin(a.y*.62+a.x*.67)+.07);
    float line=abs(mod(a.x+2.,4.)-2.);
    float dash=1.-smoothstep(3.,3.045,mod(a.y,9.));
    float borders=1.-smoothstep(.055,.084,abs(abs(a.x)-8.));
    float stripe=max(borders,(1.-smoothstep(.059,.084,line))*dash*step(abs(a.x),7.));
    float rut=abs(line-1.1+.065*sin(a.y*.106+a.x));
    float groove=(1.-smoothstep(.1,.38,rut))*(.7+.26*sin(a.y*.14));
    float cut=abs(mod(a.y+grain*.042+stone*.11+.054*sin(a.x*9.)+.024*sin(a.x*22.)+a.x*.43,31.)-15.5);
    float fissure=(1.-smoothstep(.006,.022+fwidth(a.y)*.52,cut))*smoothstep(.1,.5,abs(a.x+1.));
    float resurfaced=(1.-smoothstep(1.2,1.28,abs(a.x-2.+.085*grain)))*(1.-smoothstep(2.8,2.86,abs(mod(a.y,48.)-8.)));
    float speck=min(.15,texture2D(map,vMapUv*4.85).r);
    diffuseColor.rgb=vec3(.138,.123,.111)*(.34+4.1*speck+1.74*min(stone,.19)+1.45*min(grain,.19));
    diffuseColor.rgb*=1.-.51*groove-.68*fissure-.32*resurfaced-.32*pools;
    diffuseColor.rgb=mix(diffuseColor.rgb,a.x< -7.?vec3(.76,.48,.10):vec3(.76,.72,.57),stripe*smoothstep(.015,.126,grain+.14*stone));
    diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(grit,a*.43).rgb,smoothstep(8.15,9.52,abs(a.x)+mottled*1.95));
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(.82-.1*resurfaced-.09*groove,.395+.36*speck,pools);
   `);
 });
 reflective(asphalt,'(.37*pools)');return asphalt;
}
function poster(material,ad){
 const c=document.createElement('canvas');c.width=1024;c.height=384;
 const g=c.getContext('2d');
 g.fillStyle=ad?'#a03d1d':'#21433b';g.fillRect(0,0,1024,384);
 g.fillStyle=ad?'#edb452':'#d6d3ae';g.strokeStyle='#ede5cc';g.lineWidth=8;
 g.strokeRect(15,15,994,354);g.textAlign='center';
 if(ad){
  g.beginPath();g.arc(770,185,136,0,2*pi);g.fill();
  for(let i=0;i<3;i++){
   g.fillStyle=['#c06327','#78301d','#321f1c'][i];g.beginPath();g.moveTo(22,362);
   for(let x=22;x<1004;x+=9)g.lineTo(x,258+i*41+Math.sin(x*.017+i)*32+Math.sin(x*.027)*14);
   g.lineTo(1002,362);g.fill();
  }
  g.fillStyle='#fff0cc';g.font='italic bold 124px Georgia';g.fillText('K U Z',305,167);
  g.font='34px Georgia';g.fillText('S O N B A H A R   /   0 6',315,225);
 }else{
  for(let i=0;i<2;i++){
   g.font='bold 61px Arial';g.fillText(i?'Çınarova':'Batı Geçidi',255+510*i,155);
   g.font='bold 99px Arial';g.fillText(i?'↗':'↑',257+i*510,283);
  }g.fillRect(509,18,7,350);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return material('wall',{map,normalScale:new T.Vector2(.12,.12),roughness:.87,side:T.DoubleSide});
}
export function county({root,material,images,rain},trees){
 const road=asphalt(material,images,rain),concrete=material('wall'),rock=material('stone',{normalScale:new T.Vector2(.91,.91),emissive:0x201b18},s=>{
  s.vertexShader='varying vec3 stratum;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     stratum=(instanceMatrix*vec4(position,1.)).xyz;
    #else
     stratum=position;
    #endif`);
  s.fragmentShader='varying vec3 stratum;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 slate=texture2D(map,vMapUv*2.82).rgb;
   float seam=fract(stratum.y*1.18+.052*sin(stratum.z*1.8)+slate.r*.39);
   float split=smoothstep(.008,.085,min(seam,1.-seam));
   diffuseColor.rgb*=(vec3(.24,.216,.188)+slate*1.35)*(.5+.5*split)*(.84+.16*seam);
  `);
 }),grass=material('grass'),
 leaf=material('leaf'),dry=material('dry'),brick=material('brick'),oak=material('bark'),
 steel=material('wall',{metalness:.61,roughness:.44,normalScale:new T.Vector2(.14,.14),envMapIntensity:.57}),
 glazing=material('wall',{color:0x618298,metalness:.75,roughness:.22,normalScale:new T.Vector2(.015,.015),envMapIntensity:.9}),
 sign=poster(material,false),ad=poster(material,true);
 const turf=material('grass',{map:images.ash,alphaTest:.36,side:T.DoubleSide,alphaToCoverage:true});
 const fallen=material('dry',{map:images.oak,alphaTest:.38,side:T.DoubleSide});
 // Low, irregular beds with bevelled fractured corners.
 const beds=Array.from({length:5},(_,k)=>{
  const g=new T.DodecahedronGeometry(1,3),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const fracture=Math.sin(6*x+7*z+k*12)*.048+Math.sin(y*9-x*3)*.056;
   const slab=(v,e)=>Math.sign(v)*Math.abs(v)**e;
   p.setXYZ(i,slab(x,.46)+fracture,slab(y,.4)+.086*x+fracture*.43,slab(z,.49)-.5*fracture);
  }
  g.computeVertexNormals();
  const normals=g.attributes.normal;
  for(let i=0;i<p.count;i++){
   const n=new V().fromBufferAttribute(normals,i);
   const v=new V().fromBufferAttribute(p,i);
   n.lerp(v.normalize(),.56).normalize();normals.setXYZ(i,n.x,n.y,n.z);
  }
  return g;
 });
 const box=new T.BoxGeometry(),bar=new T.CylinderGeometry(1,1,1,8),plane=new T.PlaneGeometry(),
 stone=new T.DodecahedronGeometry(1,0),tuft=new T.PlaneGeometry().translate(0,.5,0);
 const up=new V(0,1,0),pose=new T.Object3D(),tiles=new Map();
 function build(id){
  const group=new T.Group(),batches=new Map(),start=id*100;
  const metre=mod(start,1000),phase=metre/100;
  root.add(group);
  function add(g,m,color,s,d,h,x,y,z,turn=0,rx=0,rz=0){
   const p=roadPose(s,d,h);
   pose.position.set(p.x,p.y,p.z);pose.rotation.set(rx,-p.heading+turn,rz,'YXZ');pose.scale.set(x,y,z);pose.updateMatrix();
   const key=g.id+'/'+m.id;
   if(!batches.has(key))batches.set(key,{g,m,rows:[]});
   const row={matrix:pose.matrix.clone(),color:new T.Color(color)};
   batches.get(key).rows.push(row);return row;
  }
  function beam(m,col,a,b,r){
   const p=new V().copy(roadPose(...a)),q=new V().copy(roadPose(...b)),len=p.distanceTo(q);
   const row=add(bar,m,col,...a,r,len,r);
   pose.position.copy(p).lerp(q,.5);
   pose.quaternion.setFromUnitVectors(up,q.sub(p).normalize());pose.updateMatrix();row.matrix.copy(pose.matrix);
  }
  function strip(m,x0,x1,n,height,scale,offset=0){
   const points=[],uv=[],idx=[];
   for(let j=0;j<=50;j++)for(let k=0;k<=n;k++){
    const s=start+2*j,d=x0+(x1-x0)*k/n,a=mod(s,1000),p=roadPose(s,d,height(d,a,k));
    points.push(p.x,p.y,p.z);uv.push((d-offset)/scale,s/scale);
    const i=points.length/3-1;
    if(j&&k)idx.push(i-n-2,i-n-1,i,i-n-2,i,i-1);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
   const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;group.add(mesh);
  }
  for(const x of [0,-21])strip(road,x-9.5,x+9.5,4,()=>0,6,x);
  strip(dry,-11.5,-9.5,1,()=>.035,2);
  const hill=(d,a)=>{
   const w=Math.max(0,d>0?d-15:-d-36);
   const rise=(.5-.5*Math.cos(2*pi*a/1000));
   const cut=T.MathUtils.smoothstep(a,170,222)*(1-T.MathUtils.smoothstep(a,366,410));
   return -.06+w*(.087+Math.sin(a*.024+w*.059)*.14+rise*.09)
    +cut*(d>0?Math.min(14,w*1.67):-Math.min(21,w*.45))+.21*Math.sin(a*.45+d*.22)*Math.min(w*.4,1);
  };
  for(const side of [-1,1]){
   const edge=side>0?9.5:30.5;
   function band(m,l,h,n,scale){strip(m,side<0?-h:l,side<0?-l:h,n,hill,scale)}
   band(phase<2?leaf:phase===7?dry:grass,edge,edge+5,2,3.4);
   band(side>0&&(phase===2||phase===3)?rock:dry,edge+5,edge+18,9,6);
   band(grass,edge+18,edge+84,13,12);
   band(dry,edge+84,edge+322,15,46);
  }
  const silver=0xbdc0bc,dark=0x47413c,cream=0xe2c99f;
  for(let j=0;j<100;j++){
   const s=start+j,a=metre+j,r=n=>noise((a+83)*141+n*11);
   for(const side of [-1,1]){
    const rail=side>0?9.44:-9.42,edge=side>0?9.5:30.5;
    if(j%4===0){
     const wall=side<0||a>=200&&a<400||a>=550&&a<700;
     add(box,concrete,wall?0xbeb3a4:0xaea491,s+2,rail,wall?.37:.075,.39,wall?.84:.19,4.06,0,-.008);
     if(wall){
      add(box,concrete,0x776e62,s+2,rail,.79,.43,.07,4.07,0,-.008);
      add(box,steel,dark,s,rail-side*.202,.42,.024,.74,.046);
     }else{
      for(const h of [.53,.71])add(box,steel,silver,s+2,rail,h,.13,.19,4.1,0,-.008,.18);
      add(box,steel,0x817c68,s,rail+.16,.42,.13,.91,.16);
     }
     if(j%12===0)add(box,steel,0xffc654,s,rail,.88,.23,.1,.082);
    }
    for(let k=0;k<5;k++){
     const d=side*(edge+.22+r(k+4)*4.4),y=.23+r(k+7)**3*1.04;
     add(tuft,turf,[0xe9ae45,0x989345,0xe77821,0xbbad56][k%4],s+r(k+21),d,-.05,y*1.92,y,1,r(k+40)*pi);
    }
    for(let k=0;k<3;k++)add(plane,fallen,[0xffcc55,0xc44513,0xf89a29][k],s+r(64+k),side*(7.72+1.62*r(70+k)),.023,.47,.53,1,0,-pi/2,r(83+k)*6);
    if(j%2===0)add(stone,rock,0x968775,s,side*(edge+.62+r(3)*5),-.07,.18+r(1)*.44,.26,.48,r(2)*3);
    const forest=a<200||a>=400&&a<700;
    if(j%4===0){
     const rows=forest?6:a<400?3:a<850?1:2;
     for(let k=0;k<rows;k++){
      if((!forest&&r(k+80)<.36)||(side===1&&a>=400&&a<464&&k<3))continue;
      const dx=k*5+r(k+9)*4+(a>=850?17:a>=700?12:a>=200&&a<400?11:1.25);
      const d=side*(edge+dx),h=9+r(33+k)*14;
      trees.add(id,s+r(26+k)*3,d,h,r(16+k)<.29?9:Math.floor(9*r(94+k)),r(520+k)*6,hill(d,a)-.43);
     }
    }
    if(j%8===0)for(let k=0;k<3;k++){
     const d=side*(edge+32+r(8+k)*68);
     trees.add(id,s,d,13+r(k+52)*12,k===0?9:Math.floor(r(3+k)*9),r(7+k)*6,hill(d,a)-.6);
    }
   }
   if(a>=200&&a<400&&j%4===0){
    add(box,concrete,0xbeb3a0,s+2,13.4,1.96,1,4.3,4.12,0,-.008);
    add(box,concrete,0x827665,s,12.83,1.96,.28,4.48,.4);
    for(let k=0;k<5;k++){
     const block=beds[Math.floor(r(k+30)*5)];
     add(block,rock,[0xcbbfae,0xe0d9ca,0xc5bcae][k%3],s+r(k+18)*1.4,17.3+k*1.01,4+k*1.82+r(16+k)*.8,
      2.5+r(42+k)*1.2,1.04+r(62+k)*.58,2.7+r(18+k)*1.22,(r(15+k)-.5)*.43,-.075,.092);
    }
   }
   if(a>=400&&a<550&&a%30===10){
    add(bar,oak,0x907960,s,13.5,5.7,.19,11.7,.19);
    add(box,steel,dark,s,13.5,10.61,4,.16,.18);
    for(const d of [11.9,13.4,15.1]){
     add(bar,concrete,cream,s,d,10.92,.105,.57,.105);
     if(a<520)for(let k=0;k<6;k++){
      const node=i=>[s+5*i,d,11.18-.83*Math.sin(pi*i/6)];
      beam(steel,0x302729,node(k),node(k+1),.024);
     }
    }
   }
   if(a>=850&&a%15===0){
    trees.add(id,s,11.6,8.7+r(4)*3,Math.floor(8*r(13)),r(26)*6,-.22);
    add(box,concrete,cream,s,10.58,.12,2.21,.22,15.1,0,-.008);
   }
   if(a>=250&&a<=395&&j%18===0){
    add(box,steel,dark,s,10.42,1.36,.089,2.86,.1);
    add(box,concrete,0xffc229,s,10.42,2.42,1.1,1.2,.084);
    for(const side of [-1,1])add(box,steel,0x161310,s-.058,10.42,2.42+.25*side,.76,.28,.056,0,0,.79*side);
   }
   if(a===428){
    for(const d of [-10,10])for(const z of [-.6,.6]){
     add(bar,steel,silver,s+z,d,4.4,.146,9,.146);
     add(box,concrete,cream,s+z,d,.67,.62,1.49,.63);
    }
    for(const h of [7.7,9])add(box,steel,silver,s,0,h,21,.185,1);
    for(let d=-10;d<10;d++)beam(steel,silver,[s,d,7.7],[s,d+1,9],.072);
    add(plane,sign,0xffffff,s-1,0,8.24,12.5,4.65,1);
   }
   if(a===452){
    add(bar,steel,dark,s,16,6,.51,12,.51);
    add(box,steel,dark,s,16,10,15.8,6.2,.67,-.48);
    add(plane,ad,0xffffff,s-.36,15.81,10,15.6,6,1,-.48);
   }
   if(a===614){
    for(const d of [-34,-11,11,23])for(const z of [-5,5]){
     add(bar,concrete,0xc9b398,s+z,d,3.9,1,8,1);
     add(box,concrete,0x998b7a,s+z,d,7.12,7.4,1.1,2);
    }
    for(const z of [-8,8])for(const y of [9.4,10.15])add(box,steel,dark,s+z,-6,y,91,.12,.12);
    for(let k=-48;k<38;k+=2)add(bar,steel,dark,s-8,k,9.68,.05,1.26,.05);
    for(let z=-7;z<=7;z+=2)add(box,concrete,0x786659,s+z,-6,7.94,91,.93,1.4);
    add(box,concrete,0xc5ac8f,s,-6,8.8,91,1.04,16.6);
   }
   if(a>=700&&a<850&&j%4===0){
    add(box,oak,0xb39776,s,14,.73,.19,1.66,.2);
    for(const y of [.55,1.19])add(box,oak,0x977752,s+2,14,y,.14,.18,4.13,0,-.008);
   }
   if(a===774){
    for(let k=0;k<6;k++){
     const x=48+4*Math.cos(k*pi/3),z=s+4*Math.sin(k*pi/3);
     add(bar,steel,dark,z,x,11,.29,22,.29);
     beam(steel,dark,[z,x,6],[s+4*Math.sin((k+1)*pi/3),48+4*Math.cos((k+1)*pi/3),20],.15);
    }
    add(bar,steel,0xa05935,s,48,23,5.85,7,5.85);
    for(const y of [19.5,22,26.5])add(bar,steel,cream,s,48,y,6,.26,6);
    add(stone,steel,0x795645,s,48,26.55,6.55,1.82,6.55);
   }
   if(a>=850){
    if(j%4===0){
     add(box,concrete,cream,s+2,12.5,.37,.38,.88,4.03);
     for(const h of [.87,2.32])add(box,steel,dark,s+2,12.5,h,.08,.092,4.05);
     for(let k=0;k<12;k++)add(bar,steel,0x303133,s+k/3,12.5,1.63,.032,1.68,.032);
    }
    if(a%22===0){
     const floors=2+Math.floor(r(49)*3),h=floors*3.6,d=21+r(80)*4;
     const facade=r(2)>.56?brick:concrete;
     add(box,facade,0xd0ae8d,s,d,h/2-.1,11,h,17.8);
     add(box,concrete,0x766351,s,d,h,11.75,.56,18.47);
     for(let f=0;f<floors;f++){
      add(box,concrete,cream,s,d-5.55,f*3.6+.3,.32,.26,18.13);
      for(let w=-2;w<=2;w++){
       const z=s+w*3.24,y=1.99+f*3.6;
       if(r(w+f*24)>.87)continue;
       const width=1.18+r(f+4)*.97;
       add(box,concrete,cream,z,d-5.56,y,.29,2.45,width+.3);
       add(box,glazing,r(f+3*w)>.55?0x827261:0x463a34,z,d-5.73,y,.13,2.15,width);
       add(box,steel,dark,z,d-5.83,y,.12,2.18,.066);
       add(box,steel,dark,z,d-5.83,y+.42,.13,.073,width);
      }
     }
    }
   }
   if(a%26===0&&a>400){
    const x=a%52?10.22:-10.22;
    add(bar,steel,dark,s,x,4.2,.104,8.4,.104);
    beam(steel,dark,[s,x,8.37],[s,x*.76,8.92],.089);
    add(box,steel,0x58564b,s,x*.76,8.9,1.1,.24,.47);
    add(box,concrete,0xffe9a6,s,x*.76,8.76,.88,.08,.39);
   }
  }
  for(const {g,m,rows} of batches.values()){
   const mesh=new T.InstancedMesh(g,m,rows.length);
   rows.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
   mesh.castShadow=m!==fallen&&m!==turf;mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
 }
 return c=>{
  const n=Math.floor(c.index/50);
  for(let i=n-2;i<=n+6;i++)if(!tiles.has(i))tiles.set(i,build(i));
  for(const [id,group] of tiles)if(id<n-2||id>n+6){
   for(const child of group.children)if(child.isInstancedMesh)child.dispose();else child.geometry.dispose();
   root.remove(group);tiles.delete(id);trees.drop(id);
  }
 };
}
