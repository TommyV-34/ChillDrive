import * as T from 'three';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {landmarks} from './pass-coast.mjs?v=8ea934e8b0e3';
import {soft} from './model.mjs?v=8ea934e8b0e3';
import {route} from './maps/pass.mjs?v=8ea934e8b0e3';

const random=n=>{const v=Math.sin(n*78.233+26)*43758.545;return v-Math.floor(v)};
function needles(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const g=canvas.getContext('2d');g.strokeStyle='white';g.lineCap='round';
 for(let i=0;i<200;i++){
  const y=random(i+90)*238,x=126+(random(i)-.5)*118*(1-y/270);
  g.lineWidth=1+random(i+4)*3;g.beginPath();g.moveTo(128,y);
  g.lineTo(x+(i%2?-1:1)*random(i+3)*92*(1-y/267),y+12+random(i+7)*42);g.stroke();
 }
 const t=new T.CanvasTexture(canvas);t.channel=1;return t;
}
const tunnel=s=>s>=route.tunel[0]-4&&s<=route.tunel[1]+4;
function sign(){
 const cv=document.createElement('canvas');cv.width=768;cv.height=304;
 const ctx=cv.getContext('2d');
 ctx.fillStyle='#164369';ctx.fillRect(0,0,768,304);ctx.strokeStyle='#e5efee';ctx.lineWidth=12;ctx.strokeRect(9,9,750,286);
 ctx.font='bold 95px Yu Gothic, sans-serif';ctx.fillStyle='white';ctx.textAlign='center';
 ctx.fillText('急カーブ注意',384,135);ctx.fillStyle='#f9c146';ctx.font='bold 86px Yu Gothic, sans-serif';ctx.fillText('速度落とせ',384,250);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 return new T.Mesh(new T.PlaneGeometry(2.89,1.23),new T.MeshBasicMaterial({map}));
}
export async function passArt(scene,c){
 const loader=new GLTFLoader();
 const [kit,coast]=await Promise.all([loader.loadAsync('./assets/pass41.glb'),loader.loadAsync('./assets/coast44.glb')]);
 const groups=new Map(),entries=[],scenery=[],poles=[],lights=[],wires=[],bulbs=[];
 const plane=sign(),empty=new T.Object3D(),mask=needles();
 function add(key,s,d,y=0,scale=1,rot=0,tilt=0){
  const p=route.pose(s,d);
  empty.position.set(p.x,p.y+y,p.z);
  empty.rotation.set(0,Math.atan2(-p.dz,p.dx)+rot,tilt,'YXZ');
  if(typeof scale==='number')empty.scale.setScalar(scale);else empty.scale.fromArray(scale);
  empty.updateMatrix();entries.push({key,s,m:empty.matrix.clone()});
  return empty;
 }
 for(let s=0;s<route.length;s+=2){
  const inside=tunnel(s),coast=s>=9420,port=s>=12108,open=s<1684||route.manzara.some(([a,b])=>a<=s&&s<=b);
  const p=route.pose(s),half=p.width*.5,hill=route.heightAt(p.x-p.dz*12,p.z+p.dx*12)>p.y?1:-1;
  for(const side of [-1,1]){
   const edge=side*(half+.35);
   if(s%4===0)add('Rail',s,edge,0,1,side===1?0:Math.PI,Math.atan(p.slope)*side);
   if(inside||port||s<156&&side===-1)continue;
   const outlook=open&&(side===(coast?-1:1))||s>6950&&s<7430&&side===1;
   if(!outlook&&s%6===0&&side===hill&&s%180<119&&s>1684&&s<12108)add('Stone',s,side*(half+1.24),-1.15,[1.08,.91+random(s+2)*.18,.88+random(s)*.57],side>0?0:Math.PI,Math.atan(p.slope)*side);
   if(s%8===0&&random(s+side)>.56)add('Rock',s,edge+side*3,-1.25,.66+random(s)*.68,random(s)*5);
   if(outlook)continue;
   if(s%20===0&&random(s+5)>.37)add('Log',s,edge+side*2,-.42,.75+random(s)*.46,random(s)*.48);
   for(let j=0;j<3;j++){
    const r=s*6+j*157+side*32;
    const depth=.4+random(r+.8)*2.36;
    add('Fern',s+2*random(r),edge+side*depth,-depth*.19,1+random(r+6)*1.14,random(r+3)*6);
   }
   if(s%4===0){
    if((s<1684||s>=8008&&s<9420)&&random(s)<.78)continue;
    for(let k=0;k<(coast?1:3);k++){
     if(k===0&&(s%70<8||s%70>62||s%124<6||s%124>118))continue;
     const r=10000*side+s*4+k,d=edge+side*(2.4+random(r)*2.6+k*5.2);
     const pt=route.pose(s,d);
     if(Math.abs(route.project(pt.x,pt.z,s).d)<half+1.45)continue;
     const h=k>1?Math.min(12,Math.max(-8,route.heightAt(pt.x,pt.z)-pt.y)):k?-1.6:-.64;
     add('Pine'+((Math.floor(s/4)+k+Number(side>0)+Math.floor(s/112))%3),s+random(r+5)*3,d,h,.85+random(r+7)*.72,side>0?0:Math.PI,.12*(random(r+42)-.5));
    }
   }
  }
  if(inside)continue;
  if(s%70===0){
   const o=add('Lamp',s,half+.88,-.26);
   poles.push(o.localToWorld(new T.Vector3(0,6.75,0)));
   bulbs.push({s,p:o.localToWorld(new T.Vector3(0,7.09,2.6))});
  }
  if(port||s<155)continue;
  if(s%84===0)add('Mirror',s,-half-.86,-.16,1,-1.13);
  if(s%124===0&&s>480){
   const o=add('Sign',s,-half-1.14,1.32,1,-Math.PI*.43);
   const front=plane.clone();front.position.copy(o.localToWorld(new T.Vector3(0,3,.35)));
   front.quaternion.copy(o.quaternion);scene.add(front);scenery.push({s,obj:front});
  }
  if(s%310===0&&s>1684&&!open)add('Shrine',s,-half-3,-.46,1.1+random(s)*.37,-.21+random(s+1)*.35);
 }
 for(let i=1;i<poles.length;i++)for(const d of [-.3,.3]){
  if(poles[i].distanceTo(poles[i-1])>78)continue;
  const pt=u=>{const p=poles[i-1].clone().lerp(poles[i],u);p.x+=d;p.y-=6*u*(1-u);return p};
  for(let k=0;k<10;k++)wires.push(pt(k/10),pt((k+1)/10));
 }
 scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(wires),new T.LineBasicMaterial({color:0x0a1423})));
 for(const b of bulbs){
  const haze=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,opacity:.22,color:0xffba74,blending:T.AdditiveBlending}));
  haze.position.copy(b.p);haze.position.y-=3.4;haze.scale.set(7,9,1);scene.add(haze);
  const glow=new T.Sprite(new T.SpriteMaterial({map:soft,color:new T.Color(6,2.6,.64),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  glow.position.copy(b.p);glow.scale.set(2.85,2.85,1);scene.add(glow);scenery.push({s:b.s,obj:glow},{s:b.s,obj:haze});
 }
 for(let i=0;i<2;i++){const light=new T.PointLight(0xffac51,0,24,1.68);lights.push(light);scene.add(light)}
 const stars=[],colors=[];
 for(let j=0;j<route.length/42;j++){
  const p=route.pose(j*42,(-1)**j*(50+random(j)*94));
  const fog=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,opacity:.21,color:0x879ec4}));
  fog.scale.set(156,42,1);fog.position.set(p.x,p.y-8,p.z);scene.add(fog);scenery.push({s:j*42,obj:fog});
 }
 for(let j=0;j<7600;j++){
  const s=random(j)*10900,p=route.pose(s,(j%2?-1:1)*(70+random(j+5)*200));
  stars.push(p.x,p.y-22-random(j+83)*38,p.z);colors.push(4,1+random(j)*3,1.4);
 }
 const dots=new T.BufferGeometry();dots.setAttribute('position',new T.Float32BufferAttribute(stars,3));dots.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 scene.add(new T.Points(dots,new T.PointsMaterial({vertexColors:true,size:.55})));
 // Draw the near and simplified variants in independent instance buffers.
 const animate=landmarks(scene,c,add,bulbs,scenery);
 for(const model of [...kit.scene.children,...coast.scene.children]){
  if(!model.isMesh)continue;
  const m=new T.MeshLambertMaterial({map:model.material.map,side:T.DoubleSide});
  if(model.name.startsWith('Stone'))m.color.setScalar(.47);
  if(/^(Beacon|Dome|Inn|Shed|Torii|Boat)/.test(model.name)){m.emissiveMap=m.map;m.emissive.setScalar(.19)}
  if(/^Pine[0-2]$/.test(model.name)){
   const g=model.geometry,uv=new Float32Array(g.attributes.position.count*2);
   const ix=g.index;
   for(let i=0;i<ix.count;i++){
    const k=ix.getX(i),tip=g.attributes.position.getY(k)>1.35;
    uv[k*2]=tip?[0,1,.5][i%3]:.5;uv[k*2+1]=tip&&i%3===2?0:.84;
   }
   g.setAttribute('uv1',new T.BufferAttribute(uv,2));
   m.alphaMap=mask;m.alphaTest=.32;m.alphaToCoverage=true;
  }
  const mesh=new T.InstancedMesh(model.geometry,m,model.name.startsWith('Fern')?740:420);
  mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);groups.set(model.name,mesh);
 }
 const bins=[];
 for(const e of entries)(bins[Math.floor(e.s/128)]??=[]).push(e);
 let last=-999,detail;
 const angle={};
 const fixed=new T.Group();scene.add(fixed);
 for(const [i,item] of scenery.entries()){
  fixed.add(item.obj);item.i=i;
 }
 fixed.updateMatrixWorld(true);fixed.updateMatrixWorld=()=>{};
 for(const [i,e] of entries.entries())e.density=random(i+38);
 return ()=>{
  const s=c.index*2;
  animate(s);
  const low=c.detail<.5,reduced=c.detail<1;
  if(detail===c.detail&&Math.abs(last-s)<(reduced?5:12)&&!(reduced&&c.sight.moved(angle)))return;
  detail=c.detail;
  last=s;for(const m of groups.values())m.count=0;
  for(const {obj,s:at,i} of scenery){
   const mist=obj.isSprite&&obj.scale.x>30;
   obj.visible=Math.abs(at-s)<230&&(!reduced||
    (!mist||i%(low?5:2)===0)&&(!low||obj.scale.x!==7)&&(!low||!obj.isSprite||obj.scale.x>3||i%2===0||Math.abs(at-s)<50)&&
    c.sight.sees(obj.position.x,obj.position.z,mist?87:12));
  }
  for(let i=Math.floor((s-224)/128);i<=Math.floor((s+224)/128);i++)for(const item of bins[i]||[]){
   const d=Math.abs(item.s-s);
   if(d>(item.key==='Fern'?94:220))continue;
   const k=item.key;
   if(reduced){
    const p=item.m.elements;
    if(!c.sight.sees(p[12],p[14],16))continue;
    if(k==='Fern'&&(d>(low?20:50)||item.density>(low?.09:.45)))continue;
    if((k.startsWith('Pine')||k.startsWith('Bamboo'))&&(d>(low?145:190)||item.density>(low?.32:.72)))continue;
    if((k==='Rock'||k==='Log')&&item.density>(low?.28:.65))continue;
   }
   const m=groups.get(k+(d>(low?(k==='Rail'||k==='Stone'?6:12):reduced?34:58)?'Far':''));
   if(m&&m.count<m.instanceMatrix.count)m.setMatrixAt(m.count++,item.m);
  }
  for(const m of groups.values()){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true}
  bulbs.sort((a,b)=>Math.abs(a.s-s)-Math.abs(b.s-s));
  lights.forEach((l,i)=>{if(bulbs[i])l.position.copy(bulbs[i].p);l.intensity=bulbs[i]&&Math.abs(bulbs[i].s-s)<110?165:0});
 };
}
