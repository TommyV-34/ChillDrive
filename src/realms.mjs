import * as T from 'three';
import {reflective} from './surfaces.mjs?v=cc18e6ea4e0c';
import {point,highway} from './track.mjs?v=cc18e6ea4e0c';

export const clock={value:0};
const grain=`
float fibre(vec3 p){
 vec3 f=fract(p*173.71);f+=dot(f,f.zxy+23.7);
 return fract((f.x+f.z)*f.y);
}`;
export function surfaceSets(road,wall,soil){
 function make(world,lane){
  const neon=world===2,sea=world===3;
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,flatShading:!lane,
   roughness:neon?.22:.86,metalness:neon?.34:0,
   color:neon?lane?0x251934:0x211443:sea?lane?0x559a99:0x417779:lane?0xb26e4c:0xce7042});
  if(neon&&lane){m.normalMap=road.normalMap;m.normalScale.set(.086,.086)}
  const vary='varying vec3 P; varying vec2 U;\n';
  m.onBeforeCompile=s=>{
   s.uniforms.seconds=clock;
   s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n P=position;U=uv;');
   let code=lane?`
    float edge=abs(U.x-.5);
    float stripe=1.-smoothstep(.006,.009+min(.006,fwidth(U.x)),abs(edge-.46));
    float line=1.-smoothstep(.004,.008+min(.005,fwidth(U.x)),abs(edge-.011));
    ${highway?`
    float metres=edge*19.;
    stripe=1.-smoothstep(.055,.11,abs(metres-8.));
    line=(1.-smoothstep(.055,.11,abs(metres-4.*round(metres/4.))))*step(metres,6.)*step(mod(U.y*10.,10.),4.);
    `:''}
    vec3 hue=U.x<.5?vec3(1.,.004,.25):vec3(.002,.91,1.);
   `:'';
   if(neon)code+=lane?`
    totalEmissiveRadiance+=hue*(stripe*3.6+.25*exp(-abs(edge-.46)*23.)+.15*pow(edge*2.,2.));
    totalEmissiveRadiance+=vec3(.95,.25,.89)*line*.83;
    diffuseColor.rgb+=.04*hue*pow(edge*2.,3.);
    float pad=mod(U.y*10.+1.,160.)-100.;
    if(pad>=0. && pad<8.){
     float arrow=abs(fract((pad+edge*3.2)*.5)-.5);
     totalEmissiveRadiance+=vec3(.09,1.,.69)*(.33+3.*(1.-smoothstep(.10,.17,arrow)));
    }
   `:`
    vec2 grid=vec2((P.x+P.z)*.23,P.y*.32);
    grid.x+=floor(grid.y)*.5;
    vec2 cell=abs(fract(grid)-.5);
    float gap=max(cell.x,cell.y);
    float panel=fibre(vec3(floor(grid),.7));
    vec3 lamp=mix(vec3(.01,.63,1.),vec3(1.,.006,.36),step(.48,panel));
    totalEmissiveRadiance+=lamp*(smoothstep(.477,.493,gap)*(.24+step(.88,panel))+.025*panel);
   `;
   if(sea)code+=`
    vec2 q=(P.xz+P.y*.51)*1.56;
    q+=sin(q.yx*.58+seconds*.54)*1.4;
    float pool=abs(sin(q.x+seconds*.26)+cos(q.y*.84-seconds*.33)+.55*sin(q.y*1.94-q.x));
    diffuseColor.rgb*=.83+.24*sin(q.x*.4)+fibre(P)*.19;
    totalEmissiveRadiance+=vec3(.035,.21,.21)*exp(-pool*4.6);
   `+(lane?`
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.79,.32),line);
    totalEmissiveRadiance+=stripe*vec3(.17,.86,.63);`:'');
   if(world===4)code+=`
    diffuseColor.rgb*=.83+fibre(P)*.33;
    float seam=abs(fract(U.y*2.)-.5);
    diffuseColor.rgb*=.54+.46*smoothstep(0.,.012,seam);
    diffuseColor.rgb+=.085*exp(-seam*43.);
   `+(lane?`
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.8,.41),max(stripe,line));
    diffuseColor.rgb*=.84+.16*step(.5,U.x);`:`
    diffuseColor.rgb*=.65+.47*fract(floor(P.y*.4)*.67);`);
   s.fragmentShader=vary+'uniform float seconds;\n'+grain+'\n'+s.fragmentShader.replace('#include <map_fragment>',code);
  };
  m.customProgramCacheKey=()=>world+':'+lane;
  if(neon&&lane)reflective(m,'(.25+.66*edge)');
  return m;
 }
 const variants=new Map([[road,[road,road]],[wall,[wall,wall]],[soil,[soil,soil]]]);
 for(let i=2;i<5;i++){
  const face=make(i,false);
  variants.get(road).push(make(i,true));variants.get(wall).push(face);variants.get(soil).push(face);
 }
 return variants;
}

// Combine branches, leaves and paper folds into reusable instanced meshes.
function shape(build){
 const pos=[],rgb=[];
 function part(g,color,x,y,z,sx,sy,sz,angle=0){
  const p=g.index?g.toNonIndexed():g;
  p.scale(sx,sy,sz);p.rotateZ(angle);p.translate(x,y,z);
  const a=p.attributes.position,c=new T.Color(color);
  for(let i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));rgb.push(c.r,c.g,c.b)}
 }
 build(part);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
 return g;
}
export function roadside(){
 const kelp=shape(add=>{
  for(let j=-2;j<=2;j++){
   const h=1-.16*Math.abs(j),x=j*.16;
   for(let i=0;i<5;i++){
    const lean=.24*Math.sin(i*1.3+j)-x;
    add(new T.CylinderGeometry(.046,.058,.23,4),i%2?0x21c393:0x178d77,x*i*.18+.036*Math.cos(i+j),(.1+i*.19)*h,j*.04,1,h,.43,lean);
   }
  }
 });
 const coral=shape(add=>{
  function branch(x,y,h,a,d){
   const dx=-Math.sin(a)*h,dy=Math.cos(a)*h;
   add(new T.CylinderGeometry(.082,.136,1,5),d?0xff5562:0xffb056,x+dx/2,y+dy/2,0,h,h,h,a);
   if(d)for(const da of [-.62,.34])branch(x+dx,y+dy,h*.7,a*.48+da,d-1);
  }
  branch(0,0,.39,.12,4);
  branch(-.04,0,.27,.82,3);
  branch(.04,0,.32,-.73,3);
 });
 const pine=shape(add=>{
  add(new T.BoxGeometry(),0x713f36,0,.22,0,.064,.44,.046);
  for(let i=0;i<3;i++){
   const r=.34-.059*i;
   add(new T.ConeGeometry(r,.475,4),[0x087669,0x10ab87,0x88c84d][i],0,.41+i*.18,0,1,1,.72);
  }
 });
 const post=new T.BoxGeometry(),gate=new T.BoxGeometry();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const glow=new T.MeshBasicMaterial({color:new T.Color(3.8,3.8,3.8)});
 const props=new Map([[post,[2,glow]],[gate,[2,glow]],[kelp,[3,mat]],[coral,[3,mat]],[pine,[4,mat]]]);
 function place(i,a,add){
  const w=a.width,s=a.cliff,rot=-a.heading,k=Math.sin(71*i);
  if(i%3===0)for(const j of [-1,1]){
   const col=j===1?0x13faff:0xff117c;
   add(post,col,point(i,j*(w+.26),1.18),.065,2.4,.08,rot);
   if(i%24===0){
    add(gate,col,point(i,j*(w+.44),3.31),.13,6.62,.18,rot);
    add(gate,col,point(i,j*(w+.44)*.5,6.56),w+.44,.13,.18,rot);
   }
  }
  if(i%2===0){
   const side=i%6===0?s:-s,h=1.4+.72*k;
   add(kelp,0xffffff,point(i,side*(w+.45),-.15),h,h*1.5,h,rot+k);
   const u=1.38+.56*k;
   add(coral,0xffffff,point(i,-side*(w+.38),-.09),u,u,u,rot-k);
  }
  if(i%3===0){
   const h=3.5+k*1.3;
   add(pine,i%2?0xffffff:0xf9d762,point(i,-s*(w+.36),-.14),h,h,h,rot+.5);
   if(i%9===0)add(pine,0xffcf67,point(i,s*(w+.48),-.32),2.3,2.5,2.3,rot);
  }
 }
 return {place,props};
}
