import * as T from 'three';
import {track} from './track.mjs?v=2386f2d4c934';
import {classic} from './maps/routes.mjs?v=2386f2d4c934';
import {bridges} from './maps/ring.mjs?v=2386f2d4c934';

export function roof(c,x,z){
 if(c.open){
  const a=c.near;
  if(a.r.name==='kiyi'){
   const s=a.s+(x-a.x)*a.dx+(z-a.z)*a.dz;
   return s>=260&&s<=336||s>=1124&&s<=1212;
  }
  if(a.r.name==='dag')return x>=1988&&x<=2332;
  if(classic&&a.r.loop){
   const s=a.s+(x-a.x)*a.dx+(z-a.z)*a.dz;
   return bridges.some(b=>Math.abs(s-b.s)<b.length*.5+.4);
  }
  return false;
 }
 if(c.traffic&&c.world===5)return Math.abs((2*c.index)%1000-614)<10;
 return !!track?.[c.index]?.tunnel;
}
// Streaks and spray share a single streaming buffer per effect. Lights leave
// broken, grazing streaks on the actual road plane, aligned with the viewer.
export function rain(scene,cam){
 const rand=i=>{const v=Math.sin(i*745.3)*54843;return v-Math.floor(v)};
 const drops=new T.BufferGeometry(),attr=new T.BufferAttribute(new Float32Array(3400*3),3);
 drops.setAttribute('position',attr.setUsage(T.DynamicDrawUsage));
 const lines=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xcddef2,opacity:.21,transparent:true,depthWrite:false}));
 lines.frustumCulled=false;scene.add(lines);
 // Overlapping translucent ribbons, tapered toward the contact patch.
 const veil=new T.PlaneGeometry(1,1,1,10);
 const mist=new T.InstancedMesh(veil,new T.ShaderMaterial({
  uniforms:{time:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 st;
  void main(){
   st=uv;
   vec3 p=vec3(position.x*(.23+uv.y),pow(uv.y,.74),uv.y);
   gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);
  }`,
  fragmentShader:`uniform float time;varying vec2 st;
  void main(){
   float t=st.y;
   float rib=sin(93.*st.x+4.*sin(4.*t-time*11.)-t*7.);
   float mist=sin(st.x*32.+t*13.-time*21.);
   float a=sin(3.14159*st.x)*smoothstep(0.,.16,t)*(1.-smoothstep(.13,1.,t));
   gl_FragColor=vec4(.69,.78,.86,a*a*(.127+.032*mist+.027*rib));
  }`
 }),256);
 mist.frustumCulled=false;scene.add(mist);
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=256;
 const ctx=canvas.getContext('2d');
 for(let y=0;y<256;y++){
  const t=y/256,w=(.35+.65*rand(y))*47;
  const g=ctx.createLinearGradient(48-w,0,48+w,0);
  for(const k of [0,.25,.5,.75,1])g.addColorStop(k,'rgba(255,255,255,'+((1-Math.abs(2*k-1))**2*Math.sin(t*Math.PI)**1.7*(.26+.74*rand(y+3)))+')');
  ctx.fillStyle=g;ctx.fillRect(0,y,96,1);
 }
 const glow=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),256);
 glow.frustumCulled=false;scene.add(glow);
 const o=new T.Object3D(),tint=new T.Color(),v=new T.Vector3(),up=new T.Vector3(0,1,0),normal=up.clone();
 let n,clock;
 function car(a,siren=false){
  if(a.dormant||Math.hypot(cam.position.x-a.x,cam.position.z-a.z)>82||glow.count>248)return;
  const yaw=a.yaw,dx=Math.sin(yaw),dz=-Math.cos(yaw);
  const speed=Math.min(1,Math.abs(a.speed||0)*.038);
  if(a.grounded===0||a.airTime>.08)return;
  normal.copy(up);
  if(a.normal?.y>.6)normal.copy(a.normal);
  else if(a.q)normal.applyQuaternion(a.q);
  if(normal.y<.6)return;
  const elevation=(x,z)=>a.y+.069-((x-a.x)*normal.x+(z-a.z)*normal.z)/normal.y;
  const streak=(side,length,w,h,col,power)=>{
   const x=a.x+dx*length-dz*side,z=a.z+dz*length+dx*side;
   o.position.set(x,elevation(x,z),z);
   o.quaternion.setFromUnitVectors(up,normal);
   o.rotateY(Math.atan2(cam.position.x-x,cam.position.z-z));
   o.scale.set(w,1,h);o.updateMatrix();
   glow.setMatrixAt(glow.count,o.matrix);
   glow.setColorAt(glow.count++,tint.set(col).multiplyScalar(power));
  };
  for(const side of [-1,1]){
   streak(side*.77,4,2.2,8,0xffe5b3,.85);
   streak(side*.68,-3,1.15,4.7,0xff1608,.8+1.7*(a.brake||0));
   if(siren)streak(side*1.55,-.95,2.45,8,side>0?0x007dff:0xff1133,Math.sin(clock*24)*side>.1?2.5:.18);
   if(!speed)continue;
   for(let i=0;i<4&&n<256;i++){
    const s=side*(.78+.055*i),x=a.x-dx*1.42-dz*s,z=a.z-dz*1.42+dx*s;
    o.position.set(x,elevation(x,z)+.008,z);
    o.quaternion.setFromUnitVectors(up,normal);o.rotateY(-yaw+side*(.03+.05*i));
    o.scale.set(.29+.13*i,(.22+.12*i)*speed, (.5+4.6*speed)*(1-.085*i));
    o.updateMatrix();mist.setMatrixAt(n++,o.matrix);
   }
  }
 }
 return {update(c,now,friends){
  clock=now*.001;glow.count=n=0;
  c.covered=roof(c,c.x,c.z);
  let j=0;
  for(let i=0;i<1700;i++){
   const x=cam.position.x+(rand(i)-.5)*36,z=cam.position.z+(rand(i+8456)-.5)*36;
   if(roof(c,x,z))continue;
   const y=cam.position.y+((rand(i+3100)+clock*1.62)%1-.5)*11;
   attr.setXYZ(j++,x,y,z);attr.setXYZ(j++,x+.042,y-.22,z+.037);
  }
  attr.needsUpdate=true;drops.setDrawRange(0,j);
  car(c);
  for(const u of c.law?.units||[])car(u,!!c.law.level);
  for(const f of friends||[])car(f);
  for(const o of c.fleet?.values()||[]){
   const p=o.b.translation(),q=o.b.rotation();
   v.set(0,0,-1).applyQuaternion(q);
   car({x:p.x,y:p.y-o.v.height/2,z:p.z,q,yaw:Math.atan2(v.x,-v.z),speed:o.v.speed,brake:o.v.brake});
  }
  mist.count=n;mist.instanceMatrix.needsUpdate=true;mist.material.uniforms.time.value=clock;
  glow.instanceMatrix.needsUpdate=true;
  if(glow.instanceColor)glow.instanceColor.needsUpdate=true;
 }};
}
