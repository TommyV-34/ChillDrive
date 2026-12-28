import * as T from 'three';
import {SMAAPass} from '../vendor/golden/postprocessing/SMAAPass.js';

// Only allocate these surfaces when the motorway loads.
export function goldenPost(renderer,scene,camera){
 const smaa=new SMAAPass();smaa.renderToScreen=true;
 const target=new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)});
 const depthMap={value:target.depthTexture};
 const ao=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,format:T.RGFormat,depthBuffer:false,
  minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 const lit=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const motion=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 const graded=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 const base=new T.PlaneGeometry(2,2);
 const screen=(fragmentShader,uniforms)=>new T.Mesh(base,new T.ShaderMaterial({uniforms,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader}));
 const inverseVP={value:new T.Matrix4()},pixel={value:new T.Vector2()},lastVP={value:new T.Matrix4()};
 const occlusion=screen(`
   varying vec2 v;
   uniform vec2 pixel;
   uniform mat4 inverseVP;
   uniform vec3 eye;
   uniform sampler2D depthMap;
   float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
   vec3 pointAt(vec2 uv){
    vec4 pos=inverseVP*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);
    return pos.xyz/pos.w;
   }
   // Integrate the visible arc between two depth horizons in each slice.
   float gtao(vec3 pos,vec3 view,vec3 N,float dist){
    float visibility=0.;
    float radius=clamp(520./dist,4.,82.);
    float a=hash(gl_FragCoord.xy)*1.5708;
    for(int slice=0;slice<2;slice++){
     vec2 stepUV=pixel*vec2(cos(a),sin(a));
     vec3 sliceDir=normalize(pointAt(v+stepUV*2.)-pos+vec3(1e-7));
     vec3 axis=normalize(cross(view,sliceDir)+vec3(1e-7));
     vec3 projected=N-axis*dot(N,axis);
     float cosine=clamp(dot(projected/max(1e-5,length(projected)),view),0.,1.);
     float angle=sign(dot(cross(axis,view),N))*acos(cosine);
     for(int k=-1;k<=1;k+=2){
      float horizon=-1.;
      for(int j=1;j<=4;j++){
       vec3 d=pointAt(v+float(k)*stepUV*(1.+radius*float(j*j)/16.))-pos;
       float len=length(d);
       horizon=max(horizon,mix(dot(view,d)/max(len,.0001),-1.,smoothstep(.31,1.75,len)));
      }
      float h=angle+clamp(float(k)*acos(clamp(horizon,-1.,1.))-angle,-1.5708,1.5708);
      visibility+=length(projected)*.25*(cosine+2.*h*sin(angle)-cos(2.*h-angle));
     }
     a+=1.5708;
    }
    return clamp(visibility*.5,.28,1.);
   }

   void main(){
    vec3 p=pointAt(v),ray=p-eye;
    float d=length(ray);
    vec3 n=normalize(cross(dFdx(ray),dFdy(ray))+vec3(1e-7));
    float a=d<46.?gtao(p,-normalize(ray),n,d):1.;
    gl_FragColor=vec4(a,d,0.,1.);
   }`,{eye:{value:camera.position},pixel,inverseVP,depthMap});
 const filter=screen(`
  varying vec2 v;
  uniform vec2 pixel;
  uniform sampler2D raw,depthMap,ao;
  uniform mat4 inverseVP;
  uniform vec3 eye;
  void main(){
   vec3 color=texture2D(raw,v).rgb;
   vec4 p=inverseVP*vec4(v*2.-1.,texture2D(depthMap,v).r*2.-1.,1.);
   float d=length(p.xyz/p.w-eye);
   if(d<46.){
    float sum=.04,total=.04;
    vec2 uv=(floor(v/(2.*pixel))+.5)*pixel*2.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 q=uv+vec2(x,y)*pixel*2.;
     vec2 a=texture2D(ao,q).rg;
     vec2 off=(q-v)/pixel;
     float w=exp2(-dot(off,off)*.19-abs(a.g-d)*16./max(1.,d*.125));
     sum+=a.r*w;total+=w;
    }
    color*=mix(1.,sum/total,.59*(1.-smoothstep(22.,46.,d)));
   }
   gl_FragColor=vec4(color,1.);
  }`,{raw:{value:target.texture},ao:{value:ao.texture},depthMap,pixel,inverseVP,eye:{value:camera.position}});
 occlusion.frustumCulled=filter.frustumCulled=false;
 const traffic=new T.Scene();traffic.matrixWorldAutoUpdate=false;
 const velocity=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{lastVP},
  vertexShader:`attribute mat4 lastPose; uniform mat4 lastVP; varying vec4 old;varying float z;
   void main(){
    old=lastVP*lastPose*vec4(position,1.);
    vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
    z=-p.z;gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec4 old;varying float z;
   void main(){gl_FragColor=vec4(old.xy/max(.1,old.w)*.5+.5,z,1.);}`});
 traffic.overrideMaterial=velocity;
 return {target,graded,motion,run(uniforms,enabled,reduced){
  const {width:w,height:h}=target;
  if(w!==lit.width||h!==lit.height){
   pixel.value.set(1/w,1/h);smaa.setSize(w,h);
   for(const t of [lit,graded,motion])t.setSize(w,h);
   ao.setSize(Math.ceil(w/2),Math.ceil(h/2));
  }
  inverseVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
  lastVP.value.copy(uniforms.lastVP.value);
  if(uniforms.strength.value>0){
  if(reduced){
   // No light or scenery traversal. Reuse the current fleet matrices without reparenting.
   if(!traffic.children.length)scene.traverse(o=>{if(o.isInstancedMesh&&o.layers.isEnabled(2))traffic.children.push(o)});
   renderer.setRenderTarget(motion);renderer.render(traffic,camera);
  }else{
  const layers=camera.layers.mask;
  camera.layers.set(2);scene.overrideMaterial=velocity;
  renderer.setRenderTarget(motion);renderer.render(scene,camera);
  camera.layers.mask=layers;scene.overrideMaterial=null;
  }
  }
  if(!enabled)return target.texture;
  renderer.setRenderTarget(ao);renderer.render(occlusion,camera);
  renderer.setRenderTarget(lit);renderer.render(filter,camera);
  return lit.texture;
 },finish(){smaa.render(renderer,null,graded)}};
}
