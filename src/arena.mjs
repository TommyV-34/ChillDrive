import * as T from 'three';
import R from '../vendor/rapier/rapier.mjs';
import {courses,gates} from './stunt-games.mjs?v=7b3f56962545';
import {soft} from './model.mjs?v=7b3f56962545';

const tau=Math.PI*2,Y=new T.Vector3(0,1,0),V=T.Vector3;
function canvas(w,h,paint){
 const el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'));
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;return map;
}
function screen(parent,map,w,h,x,y,z,a=0){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.1,side:T.DoubleSide}));
 mesh.position.set(x,y,z);mesh.rotation.y=a;parent.add(mesh);return mesh;
}
function debris(scene,activity){
 // These dynamic pieces share a floor but no impulses with the vehicle.
 const sim=new R.World({x:0,y:-12,z:0});sim.timestep=1/60;
 sim.createCollider(R.ColliderDesc.cuboid(205,.2,305).setTranslation(0,-.2,0));
 const pile=new Map(),cube=new T.BoxGeometry(),water=new T.CylinderGeometry(.43,.43,1.18,22);
 const layers=new Map();
 function add(g,geo,color,x,y,z,w,h,l,rz=0){
  if(!layers.has(color))layers.set(color,new T.MeshLambertMaterial({color}));
  const a=new T.Mesh(geo,layers.get(color));a.position.set(x,y,z);a.scale.set(w,h,l);a.rotation.z=rz;g.add(a);
 }
 const chevron=canvas(512,256,ctx=>{
  ctx.fillStyle='#0d1624';ctx.fillRect(0,0,512,256);
  ctx.strokeStyle='#ffa458';ctx.lineWidth=28;
  for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(50+i*157,215);ctx.lineTo(99+i*157,44);ctx.lineTo(208+i*157,215);ctx.stroke()}
 });
 for(const p of activity.objects){
  const group=new T.Group();group.position.set(p.x,0,p.z);scene.add(group);
  pile.set(p,{group,epoch:0});
  if(p.kind==='carton'){
   for(let j=0;j<5;j++)for(let i=0;i<5-j;i++){
    const x=(i-2+j*.5)*.73,y=.32+j*.66;
    add(group,cube,i%2?0xb98046:0xcb9958,x,y,0,.72,.64,.7);
    add(group,cube,0xf7d49c,x,y,0,.12,.65,.71);
    add(group,cube,0x59382f,x+.19,y-.07,0,.15,.12,.714);
   }
  }else if(p.kind==='water'){
   for(let i=-1;i<3;i++){
    const x=(i-.5)*.96;
    add(group,water,0x087bbe,x,.59,0,1,1,1);
    for(const y of [.2,.75,.95])add(group,water,0xbdf5ff,x,y,0,1.03,.057,1.03);
   }
  }else if(p.kind==='sign'){
   for(const k of [-1,1])add(group,cube,0xb3bcc6,k*.92,.86,0,.09,1.72,.08);
   add(group,cube,0xe96b20,0,1.24,0,3.42,1.61,.13);
   screen(group,chevron,3.28,1.46,0,1.24,.07);
   screen(group,chevron,3.28,1.46,0,1.24,-.07,Math.PI);
  }else{
   for(let i=-1;i<=1;i++){
    const x=i*1.23;
    for(let j=0;j<6;j++)add(group,cube,j%2?0xa27143:0xc4935a,x,.1+j*.19,0,1.17,.18,1.12);
    for(const d of [-1,1]){
     add(group,cube,0x66432e,x+d*.51,.57,0,.09,1.14,1.19);
     add(group,cube,0xe1b073,x,.56,.61,1.46,.1,.06,d*.8);
    }
   }
  }
 }
 const pieces=[],chips=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.57}),240);
 chips.frustumCulled=false;chips.count=0;scene.add(chips);
 const dummy=new T.Object3D();
 let last=0;
 return ()=>{
  const t=activity.score.time;
  for(const [p,item] of pile){
   item.group.visible=!p.gone;
   if(p.hit===item.epoch)continue;
   item.epoch=p.hit;
   const liquid=p.kind==='water',wood=p.kind==='wood',count=liquid?43:wood?32:24;
   for(let i=0;i<count&&pieces.length<240;i++){
    const h=liquid?.086:wood?.08:.31,w=liquid?.068:wood?.87:.41,l=liquid?.068:.12;
    const speed=Math.min(14,Math.abs(p.speed)*.33);
    const b=sim.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x+(i%6-2.5)*.63,.32+Math.floor(i/6)*.46,p.z));
    sim.createCollider(R.ColliderDesc.cuboid(w/2,h/2,l/2).setRestitution(.43).setCollisionGroups(0x00020001),b);
    b.setLinvel({x:speed*Math.sin(p.direction)+7*Math.sin(i*43),y:2+i%9,z:-speed*Math.cos(p.direction)+5*Math.cos(i*18)},true);
    b.setAngvel({x:i%12-5,y:6*Math.cos(i),z:6*Math.sin(i)},true);
    pieces.push({b,w,h,l,expiry:t+(liquid?1.7:4),color:new T.Color(liquid?(i%3?0x7edfff:0x37a3ff):p.kind==='sign'?(i%2?0xff8725:0x344370):i%2?0xca945c:0xf4c47e)});
   }
  }
  if(!pieces.length)last=t;
  while(t-last>=1/60){sim.step();last+=1/60}
  for(let i=pieces.length-1;i>=0;i--)if(pieces[i].expiry<t){sim.removeRigidBody(pieces[i].b);pieces.splice(i,1)}
  if(!pieces.length){chips.count=0;return}
  chips.count=pieces.length;
  pieces.forEach(({b,w,h,l,expiry,color},i)=>{
   dummy.position.copy(b.translation());dummy.quaternion.copy(b.rotation());
   dummy.scale.set(w,h,l).multiplyScalar(Math.min(1,(expiry-t)*2));dummy.updateMatrix();
   chips.setMatrixAt(i,dummy.matrix);chips.setColorAt(i,color);
  });
  chips.instanceMatrix.needsUpdate=chips.instanceColor.needsUpdate=true;
 };
}
export function arena(scene,c){
 const {score}=c.arena,scatter=debris(scene,c.arena),poses=new Map();
 const cube=new T.BoxGeometry(),tire=new T.TorusGeometry(.464,.166,8,24).rotateX(Math.PI/2);
 function box(col,x,y,z,w,h,l,a=0,lit=false,geo=cube){
  const id=col+':'+lit+':'+geo.id;
  if(!poses.has(id))poses.set(id,{geo,mat:lit?new T.MeshBasicMaterial({color:col}):new T.MeshLambertMaterial({color:col}),list:[]});
  const obj=new T.Object3D();obj.rotation.y=a;obj.position.set(x,y,z);obj.scale.set(w,h,l);obj.updateMatrix();poses.get(id).list.push(obj.matrix);
 }
 for(const [x,z,k] of [[-134,74,0],[-126,-85,1],[-88,-58,0],[-24,75,1],[108,237,0],[-170,-154,1],[114,-213,1],[-32,191,0],[68,45,1]]){
  for(let i=0;i<=k;i++){
   const y=i*2.54+1.26,col=i?0xe46221:k?0x135578:0xa43e21;
   box(col,x,y,z,2.6,2.51,10);
   for(const d of [-1,1]){
    for(let j=0;j<23;j++)box(col,x+d*1.3,y,z+j*.43-4.7,.12,2.39,.19);
    for(const h of [-1,1])box(0x172435,x+d*1.34,y+h*1.23,z,.1,.1,10);
    for(const b of [-1,1])box(0x97a9b2,x+b*.58,y,z+d*5,.07,2.4,.08);
    box(0xffb454,x,y+.95,z+d*5.06,2.2,.075,.04,0,true);
   }
  }
  for(let j=0;j<5;j++)for(let i=0;i<=j%3+2;i++)box(i===2?0xf14e23:0x121726,x+(j%2)*.8,.16+i*.34,z+7+j*1.24,1,1,1,0,false,tire);
 }
 const crowd=canvas(2048,512,ctx=>{
  let seed=14567;const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let y=0;y<13;y++)for(let x=0;x<117;x++){
   const px=18*x+rand()*5,py=37*y+27+rand()*5;
   if(x%24<2||rand()<.07)continue;
   ctx.fillStyle=['#3d4b69','#693d66','#7c2c25','#8a725a','#285f77','#777f99','#245172','#353750','#19233f'][Math.floor(rand()*9)];
   ctx.fillRect(px-7,py,14,24);
   ctx.fillStyle='#b87b66';ctx.fillRect(px-4,py-9,9,10);
   ctx.fillStyle='#141529';ctx.fillRect(px-5,py-10,11,6);
   if(rand()<.22){ctx.fillStyle=rand()>.4?'#fbb95e':'#9fefff';ctx.fillRect(px+6,py-19,3,18)}
  }
 });
 crowd.wrapS=T.RepeatWrapping;crowd.repeat.x=7;
 const beams=[],haze=[];
 const shaftGeo=new T.PlaneGeometry(1,1);
 const beamMat=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color()}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform vec3 tint;void main(){float x=(p.x-.5)/(.052+.4*p.y);gl_FragColor=vec4(tint,.52*exp(-5.*x*x)*pow(1.-p.y,1.6));}'});
 for(let side=0;side<4;side++){
  const rot=side*tau/4,len=side%2?600:400,edge=side%2?200:300;
  const at=(x,y,z)=>new V(x,y,z-edge).applyAxisAngle(Y,rot);
  const crowdWall=screen(scene,crowd,len,20.2,...at(0,8.1,-7.1).toArray(),rot);
  crowdWall.rotateX(-.98);crowdWall.material.alphaTest=.42;crowdWall.material.transparent=false;
  for(let i=0;i<10;i++){
   const p=at(len*((i+.5)/10-.5),14,-.2);
   const mesh=new T.Mesh(shaftGeo,beamMat.clone());mesh.material.uniforms.tint.value.setHex(i%2?0x66dcff:0xff5833);
   mesh.scale.set(35,95,1);scene.add(mesh);beams.push({mesh,p,rot,i});
   const m=new T.Sprite(new T.SpriteMaterial({map:soft,color:i%2?0x609cde:0xd57a90,depthWrite:false,opacity:.21,blending:T.AdditiveBlending}));
   scene.add(m);haze.push([m,p,i]);
  }
 }
 const display=canvas(1024,256,()=>{}),ctx=display.image.getContext('2d');
 for(const k of [-1,1]){
  box(0x172335,0,25,303*k,74,19,.85);
  screen(scene,display,72,18,0,25,302*k,k<0?0:Math.PI);
  for(const h of [-1,1])box(h<0?0x20ddff:0xff6436,0,25+h*9.21,302*k,73,.25,.35,0,true);
 }
 for(const {x,z,r,color} of courses){
  for(const d of [-5.5,5.5])for(let j=0;j<90;j++){
   if(d>0&&j%3===2)continue;
   const a=j*tau/90;
   box(color,x+(r+d)*Math.cos(a),.017,z+(r+d)*Math.sin(a),.34,.018,(r+d)*tau/89,-a,true);
  }
 }
 for(const {x,z,dx,dz,color} of gates){
  const a=Math.atan2(dx,dz);
  for(const k of [-1,1]){
   box(0x132340,x+dz*k*6.9,2.6,z-dx*k*6.9,.48,5.2,.48,a);
   box(color,x+dz*k*6.6,2.65,z-dx*k*6.6,.13,5.2,.55,a,true);
  }
  box(color,x,5.3,z,14,.3,.51,a,true);
 }
 for(const {geo,mat,list} of poses.values()){
  const mesh=new T.InstancedMesh(geo,mat,list.length);
  list.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));scene.add(mesh);
 }
 const hud=document.createElement('div');hud.id='airScore';
 const award=document.createElement('strong'),record=document.createElement('small');
 hud.append(record,award);document.getElementById('hud').append(hud);
 let stamp=-1;
 return ()=>{
  scatter();
  const t=score.time;
  beams.forEach(({mesh,p,rot,i})=>{
   mesh.rotation.set(-.26,rot,.58*Math.sin(t*.49+i*3),'YXZ');
   mesh.position.copy(p).addScaledVector(Y.clone().applyQuaternion(mesh.quaternion),47.5);
  });
  for(const [m,p,i] of haze){
   const u=(i*.293+t*.103)%1;
   m.position.copy(p);m.position.y=4+18*u;m.scale.setScalar(38+31*u);m.material.opacity=Math.sin(u*Math.PI)*.35;
  }
  if(Math.floor(t*6)===stamp)return;
  stamp=Math.floor(t*6);
  const title=score.gateTimer?'KAPI   +'+score.bonus:score.air>.22?'UÇUŞ   '+score.air.toFixed(1)+' sn   /   '+Math.round(score.distance)+' m':
   score.timer?(score.clean?'TEMİZ İNİŞ':'İNİŞ')+'   +'+score.last:'';
  record.textContent='EN İYİ UÇUŞ   '+score.best;award.textContent=title;
  ctx.fillStyle='#09152c';ctx.fillRect(0,0,1024,256);ctx.fillStyle='#7be9ff';ctx.font='bold 38px Arial';
  ctx.fillText('STUNT    /    04                                  REKOR    '+score.best,42,59);
  ctx.fillStyle='#fff4ce';ctx.font='italic 900 119px Arial';ctx.fillText(title||Math.round(Math.abs(c.speed)*3.6)+' KM/H',32,193,955);
  ctx.fillStyle='#ff6236';ctx.fillRect(0,238,1024*((t*.18)%1),18);
  ctx.fillStyle='#00142666';for(let y=0;y<256;y+=5)ctx.fillRect(0,y,1024,2);display.needsUpdate=true;
 };
}
