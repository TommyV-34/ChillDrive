import * as T from 'three';

// Shared by the sea plane and every building. Reserve space between the
// last row of houses and the surf, including at the mouths of the bays.
export const shore=`
float inland(vec2 p){
 vec2 q=p-vec2(227.,-190.);
 float edge=(1.-length(q/vec2(547.,432.)))*445.;
 return edge+55.*sin(.016*q.x+.007*q.y)+38.*sin(.023*q.y-.006*q.x)
   +14.*sin(.049*q.x+.032*q.y);
}
vec2 streets(vec2 p){return mat2(.8,.6,-.6,.8)*p;}
float district(vec2 p){
 return .5+.24*sin(.017*p.x+.009*p.y)+.26*cos(.023*p.y-.004*p.x);
}
`;
export function town(uniforms){
 const mat=new T.ShaderMaterial({uniforms,vertexShader:shore+`
  varying vec3 pos,face;
  flat varying float id;
  void main(){
   vec2 center=instanceMatrix[3].xz;
   vec4 p=instanceMatrix*vec4(position,1.);
   if(inland(center)<48.||district(center)<.25)p.y-=45.;
   id=float(gl_InstanceID);
   face=normal;
   pos=p.xyz;
   gl_Position=projectionMatrix*modelViewMatrix*p;
  }`,fragmentShader:`
  varying vec3 pos,face;
  flat varying float id;
  uniform float night;
  float hash(vec3 p){
   p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
  }
  void main(){
   float tone=hash(vec3(id,.35,.74));
   vec3 color=mix(vec3(.084,.077,.092),vec3(.19,.208,.25),tone);
   if(face.y>.5){
    color+=mix(vec3(.073,.059,.046),vec3(.067,.084,.135),tone);
   }else{
    color*=.58+.23*face.x;
    vec2 grid=vec2(dot(pos.xz,vec2(-face.z,face.x))*.29,pos.y*.316);
    float on=hash(vec3(floor(grid),id));
    vec2 window=abs(fract(grid)-.5);
    float pane=(1.-smoothstep(.16,.29,max(window.x,window.y)));
    vec3 light=mix(vec3(1.45,.846,.365),vec3(.74,.91,1.08),step(.91,tone));
    color+=night*pane*step(.64,on)*light;
   }
   color+=vec3(.23,.18,.12)*(1.-night);
   color=mix(color,vec3(.147,.19,.27),smoothstep(240.,920.,gl_FragCoord.z/gl_FragCoord.w)*.88);
   gl_FragColor=vec4(pow(color,vec3(2.2)),1.);
  }`});
 const blocks=[];
 let seed=57;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=-12;i<=19;i++)for(let j=-16;j<=15;j++){
  if(rand()<.18)continue;
  const x=(i+.5)*40,z=(j+.5)*40;
  const h=6+3*Math.floor(rand()**2*7);
  const m=new T.Matrix4().makeRotationY(Math.atan2(.6,.8));
  m.scale(new T.Vector3(13+rand()*14,h,12+rand()*16));
  m.setPosition(.8*x+.6*z,h*.5,-.6*x+.8*z);
  blocks.push(m);
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,blocks.length);
 blocks.forEach((m,i)=>mesh.setMatrixAt(i,m));
 return mesh;
}
