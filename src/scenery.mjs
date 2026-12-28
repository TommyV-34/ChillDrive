import * as T from 'three';
import {clock} from './realms.mjs?v=2386f2d4c934';
export const skies=`
uniform float theme,seconds;
vec3 otherSky(vec3 d){
 float a=atan(d.z,d.x);
 if(theme==2.){
  vec3 haze=mix(vec3(.14,.003,.082),vec3(.006,.043,.18),.5+.5*sin(a*3.));
  return vec3(.001,.001,.008)+haze*exp(-6.*abs(d.y));
 }
 if(theme==3.){
  float top=smoothstep(-.18,.6,d.y);
  float ripple=cloud(d.xz*3./(max(0.,d.y)+.11)+seconds*.08);
  float rays=pow(.5+.5*sin(a*37.+d.y*2.+sin(d.x*27.+seconds*.34)),6.);
  return mix(vec3(.001,.026,.104),vec3(.045,.78,.71),top)+
     vec3(.19,.54,.51)*(top*ripple+rays*.17*smoothstep(-.36,.7,d.y));
 }
 vec3 paper=mix(vec3(1.1,.89,.56),vec3(.16,.68,.97),smoothstep(-.17,.28,d.y));
 if(d.y<.017+.028*sin(a*20.))paper=vec3(.16,.54,.49);
 if(d.y<-.046)paper=vec3(.08,.42,.68);
 return paper+.038*noise2(d.xy*1400.);
}`;
export function scenery(scene){
 const groups=Array.from({length:3},()=>new T.Group());
 scene.add(...groups);
 let seed=523;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function batch(world,geo,material,n,place){
  const m=new T.InstancedMesh(geo,material,n);
  for(let i=0;i<n;i++){
   const o=new T.Object3D(),color=place(i,o);
   o.updateMatrix();m.setMatrixAt(i,o.matrix);
   if(color!==undefined)m.setColorAt(i,new T.Color(color));
  }
  groups[world-2].add(m);return m;
 }
 const buildings=new T.ShaderMaterial({
  vertexShader:`varying vec3 p; varying vec3 clr;
  void main(){
   vec4 v=instanceMatrix*vec4(position,1.);p=v.xyz;clr=instanceColor;
   gl_Position=projectionMatrix*modelViewMatrix*v;
  }`,fragmentShader:`varying vec3 p;varying vec3 clr;
  void main(){
   vec2 cell=vec2(p.x+p.z,p.y)/4.;
   float band=step(.73,fract(cell.y))*step(.26,fract(cell.x));
   float light=step(.48,fract(sin(dot(floor(cell),vec2(17.1,36.8)))*717.2));
   float strip=step(.961,fract(p.y*.026));
   gl_FragColor=vec4(vec3(.013,.006,.038)+clr*(band*light*.59+strip*.9+.042),1.);
  }`});
 batch(2,new T.BoxGeometry(),buildings,420,(i,o)=>{
  const a=i*2.4,r=560+rand()*490,h=170+rand()**2*220;
  o.position.set(Math.sin(a)*r,h*.5-247,Math.cos(a)*r);o.scale.set(17+rand()*42,h,21+rand()*37);
  return [0xff2081,0x11dcfc,0x554fff,0xff486d][i%4];
 });
 const p=new T.Shape();p.moveTo(-4,0);p.bezierCurveTo(-6,0,-6,3,-3,2.6);
 p.bezierCurveTo(-2,5,.6,4.6,1.4,3);p.bezierCurveTo(3.1,3.9,4.2,2,4.1,1.8);
 p.bezierCurveTo(6,2,6,.1,4,0);p.closePath();
 const cut=new T.ExtrudeGeometry(p,{depth:.36,bevelEnabled:false,curveSegments:7});
 const clouds=[];
 batch(4,cut,new T.MeshLambertMaterial({color:0xfff3d9,emissive:0xffedd3,emissiveIntensity:.62}),35,(i,o)=>{
  const a=i*2.4,r=59+rand()*149,l=r*(.012+rand()*.011);
  o.position.set(Math.sin(a)*r,r*(.04+rand()*.19),Math.cos(a)*r);
  o.rotation.y=a+Math.PI;o.scale.setScalar(l);
  clouds.push([o.position,l,a]);
 });
 batch(4,new T.CylinderGeometry(.064,.064,130,4),new T.MeshBasicMaterial({color:0x785744}),70,(i,o)=>{
  const [v,l,a]=clouds[i>>1],d=(i%2?2:-2)*l;
  o.position.copy(v);o.position.x+=Math.cos(a)*d;o.position.z-=Math.sin(a)*d;o.position.y+=65+l*2;
 });
 const fishMat=new T.MeshStandardMaterial({roughness:.46,metalness:.15});
 fishMat.onBeforeCompile=s=>{
  s.uniforms.seconds=clock;
  s.vertexShader='uniform float seconds; varying vec3 fishPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   fishPos=position;
   vec3 transformed=position;
   transformed.z+=sin(seconds*6.+instanceMatrix[3].x+position.x*3.)*.12*max(.1,-position.x);
  `);
  s.fragmentShader='varying vec3 fishPos;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   float eye=length(fishPos.xy-vec2(.53,.075));
   diffuseColor.rgb*=1.+.34*cos(fishPos.x*15.)*smoothstep(.04,.36,abs(fishPos.z));
   diffuseColor.rgb*=smoothstep(.052,.071,eye);
   diffuseColor.rgb+=.56*exp(-abs(eye-.077)*69.);
  `);
 };
 const fish=new T.SphereGeometry(1,12,8).scale(.83,.37,.2);
 const tail=new T.ConeGeometry(.38,.56,3).rotateZ(-Math.PI/2).translate(-.91,0,0);
 const school=[];
 const body=batch(3,fish,fishMat,156,(i,o)=>{
  const a=Math.floor(i/13)*2.4,r=13+rand()*31;
  o.position.set(r*Math.sin(a)+rand()*8,3+rand()*4+r*.071,r*Math.cos(a)+rand()*7);
  o.rotation.y=a;o.scale.setScalar(.42+rand()*.6);
  school.push([o.position,o.scale.x,a]);
  return [0xffb13c,0x29d6cf,0xdafaff,0xff6b37][Math.floor(i/13)%4];
 });
 const tails=batch(3,tail,fishMat,school.length,(i,o)=>{
  const [pos,scale,a]=school[i];o.position.copy(pos);o.scale.setScalar(scale);o.rotation.y=a;return 0xff9840;
 });

 const dust=new T.BufferGeometry(),pts=[];
 for(let i=0;i<1300;i++)pts.push(rand()*52,rand()*28,rand()*52);
 dust.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const field=new T.Points(dust,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{seconds:clock,theme:{value:2}},
  vertexShader:`uniform float seconds,theme;
   void main(){
    vec3 p=position+vec3(0.,seconds*(theme==2.?-19.:.86),0.);
    p=mod(p-cameraPosition+vec3(26.,14.,26.),vec3(52.,28.,52.))-vec3(26.,14.,26.);
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
    gl_PointSize=clamp((theme==2.?164.:59.)/length(p),1.,27.);
   }`,
  fragmentShader:`uniform float theme;
   void main(){
    vec2 p=gl_PointCoord-.5;
    if(theme==2.)gl_FragColor=vec4(.5,.72,1.,.46*exp(-abs(p.x-p.y*.14)*36.)*(1.-abs(p.y)*2.));
    else if(theme==3.)gl_FragColor=vec4(.6,1.,1.,.53*exp(-12.*dot(p,p)));
    else gl_FragColor=vec4(1.,.68,.19,.8);
   }`}));
 field.frustumCulled=false;scene.add(field);
 return (world,c,now)=>{
  groups.forEach((g,i)=>g.visible=i+2===world);
  field.visible=world>=2;field.material.uniforms.theme.value=world;
  if(world<2)return;
  groups[0].position.set(220,c.y,-184);
  groups[2].position.set(c.x,c.y,c.z);
  // Schools move relative to the ground, wrapping behind the fog.
  const loop=x=>T.MathUtils.euclideanModulo(x+57,114)-57;
  const m=new T.Matrix4();
  school.forEach(([pos,scale,a],i)=>{
   const travel=now*.002+Math.sin(i*34+now*.002)*.33;
   body.getMatrixAt(i,m);
   m.setPosition(c.x+loop(pos.x-c.x+travel*Math.cos(a)),c.y+pos.y+.46*Math.sin(now*.001+i),
     c.z+loop(pos.z-c.z-travel*Math.sin(a)));
   body.setMatrixAt(i,m);tails.setMatrixAt(i,m);
  });
  body.frustumCulled=tails.frustumCulled=false;
  body.instanceMatrix.needsUpdate=tails.instanceMatrix.needsUpdate=true;
 };
}
