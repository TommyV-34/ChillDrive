import * as T from 'three';

// Render rear geometry at 320×80. Composite the cached view after the main
// post pass, without a readback, another shadow pass or a second WebGL context.
export function rearMirror(renderer,scene,c){
 const camera=new T.PerspectiveCamera(31,4,.22,226),v=new T.Vector3();
 const rt=new T.WebGLRenderTarget(320,80,{type:T.HalfFloatType});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{viewMap:{value:rt.texture}},depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D viewMap;
   void main(){
    vec2 p=abs(v-.5)*vec2(4.,1.);
    if(p.x>1.93+v.y*.07)discard;
    vec3 x=texture2D(viewMap,vec2(1.-v.x,v.y)).rgb;
    vec3 color=pow(x/(x+.86),vec3(.47));
    if(p.x>1.89+v.y*.07||p.y>.47)color=vec3(.09,.105,.13);
    gl_FragColor=vec4(color,1.);
   }`
 }));
 quad.frustumCulled=false;
 const ortho=new T.OrthographicCamera(-1,1,1,-1,.1,2);
 let last=-Infinity;
 return (now,enabled)=>{
  const law=c.law;
  if(!enabled||law.phase!=='chase'){law.mirror=null;last=-Infinity;return}
  if(now-last>=1000/20-1e-6){
   last=now;
   camera.position.set(c.x,c.y+1.64,c.z);
   camera.lookAt(v.set(-Math.sin(c.yaw),-.077,Math.cos(c.yaw)).add(camera.position));
   const auto=renderer.shadowMap.autoUpdate,update=scene.matrixWorldAutoUpdate;
   scene.matrixWorldAutoUpdate=false;
   renderer.shadowMap.autoUpdate=false;
   renderer.setRenderTarget(rt);renderer.render(scene,camera);
   renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=auto;scene.matrixWorldAutoUpdate=update;
   law.mirror=camera;
  }
  const w=renderer.domElement.width,h=renderer.domElement.height;
  const width=Math.floor(Math.min(.32*w,h*.424)),height=Math.floor(width/4);
  renderer.setViewport(Math.floor((w-width)/2),h-Math.floor(.04*h+86*h/innerHeight)-height,width,height);
  renderer.autoClear=false;renderer.render(quad,ortho);renderer.autoClear=true;
  renderer.setViewport(0,0,w,h);
 };
}
