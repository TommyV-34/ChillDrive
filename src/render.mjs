import {wake} from './wake.mjs?v=8ea934e8b0e3';
import {environment} from './surfaces.mjs?v=8ea934e8b0e3';
import * as T from 'three';
import {pigments} from './model.mjs?v=8ea934e8b0e3';
import {worlds} from './drive.mjs?v=8ea934e8b0e3';

export function output(canvas,scene,camera){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)});
 target.samples=2;
 const breeze=wake(scene);
 const captures=[environment(),environment()];
 const previous=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const bloomA=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
 const bloomB=bloomA.clone();
 const bloom=new T.Scene(),blur=new T.ShaderMaterial({
  uniforms:{source:{value:null},stride:{value:new T.Vector2()},extract:{value:false}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   varying vec2 v;
   uniform sampler2D source;
   uniform vec2 stride;
   uniform bool extract;
   vec3 tap(vec2 uv){
    vec3 c=texture2D(source,uv).rgb;
    return extract?min(c,vec3(4.))*smoothstep(.37,1.2,max(c.r,max(c.g,c.b))):c;
   }
   void main(){
    vec2 opp=stride*vec2(1.,-1.);
    vec3 c=tap(v)*.24+.19*(tap(v+stride)+tap(v-stride)+tap(v+opp)+tap(v-opp));
    gl_FragColor=vec4(c,1.);
   }`});
 bloom.add(new T.Mesh(new T.PlaneGeometry(2,2),blur));
 const lut=new Uint8Array(16**3*4);
 for(let i=0;i<4096;i++){
  const r=i%16/15,g=(i>>4)%16/15,b=(i>>8)/15,l=.29*r+.6*g+.11*b;
  const grade=[.91*r+.09*l+.035*(1-l),.943*g+.046*l+.013*(1-l),.81*b+.084*l+.015*(1-l)];
  lut.set([...grade.map(v=>255*Math.min(1,v)),255],i*4);
 }
 const grade=new T.Data3DTexture(lut,16,16,16);
 grade.minFilter=grade.magFilter=T.LinearFilter;grade.needsUpdate=true;
 const uniforms={velocity:{value:null},grade:{value:grade},sunUV:{value:new T.Vector3()},haloMap:{value:bloomA.texture},eye:{value:camera.position},beam:{value:new T.Vector3()},beamDir:{value:new T.Vector3()},colorMap:{value:target.texture},depthMap:{value:target.depthTexture},
  pigments:{value:pigments},previousScene:{value:null},lastVP:{value:new T.Matrix4()},bodyCenter:{value:new T.Vector3()},
  openWorld:{value:false},adaptation:{value:0},exposure:{value:0},strength:{value:0},
  inverseVP:{value:new T.Matrix4()},pixel:{value:new T.Vector2()},origin:{value:new T.Vector3()},
  theme:{value:0},motion:{value:0},age:{value:0},initialSpeed:{value:0},newStyle:{value:0},night:{value:0},beamFade:{value:1},frame:{value:0}};
 const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const shader=new T.ShaderMaterial({uniforms,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 v;
   uniform highp sampler3D grade;
   uniform vec3 sunUV;
   uniform bool openWorld;
   uniform sampler2D colorMap,depthMap,haloMap,velocity;
   uniform vec3 eye,beam,beamDir;
   uniform mat4 inverseVP,lastVP;
   uniform float exposure,strength,adaptation;
   uniform vec3 bodyCenter,pigments[6];
   uniform vec2 pixel;
   uniform vec3 origin;
   uniform sampler2D previousScene;
   uniform float age,initialSpeed,newStyle,frame,night,beamFade,motion,theme;
   float hash(vec2 p){
    vec3 a=fract(p.xyx*.1031);
    a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
   }
   float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
   vec3 at(vec2 uv){return pow(max(texture2D(colorMap,uv).rgb,vec3(0.)),vec3(.454545));}
   float gray(vec2 uv){float l=lum(at(uv));return l/(1.+l*1.32);}
   float outlines(vec2 uv,float radius){
    vec2 x=vec2(pixel.x,0.)*radius,y=vec2(0.,pixel.y)*radius;
    vec2 slope=vec2(gray(uv+x)-gray(uv-x),gray(uv+y)-gray(uv-y));
    return length(slope);
   }
   float relief(vec2 uv,vec2 dir){
    float a=texture2D(depthMap,uv+dir).r;
    float b=texture2D(depthMap,uv-dir).r;
    return abs(a-b)/max(.00005,2.-a-b);
   }
   void main(){
    vec2 p=gl_FragCoord.xy;
    float depth=texture2D(depthMap,v).x;
    vec4 world=inverseVP*vec4(v*2.-1.,depth*2.-1.,1.);
    vec3 ray=world.xyz/world.w-eye;
    float len=length(ray);
    vec3 c=texture2D(colorMap,v).rgb;
    // Reproject the surface through the previous camera. Keep the car and
    // the centre of the road sharp, rejecting samples across depth edges.
    vec2 streak=vec2(0.);
    if(strength>0.){
     vec3 local=world.xyz/world.w-bodyCenter;
     float mask=smoothstep(2.7,3.2,length(local));
     float periphery=smoothstep(.165,.54,length((v-vec2(.5,.55))*vec2(1.14,1.)));
     vec4 last=lastVP*vec4(world.xyz/world.w,1.);
     vec2 delta=(last.xy/max(.1,last.w)*.5+.5-v)*exposure;
     bool moving=false;
     if(theme==5.){
      vec3 traffic=texture2D(velocity,v).rgb;
      moving=traffic.z>0.&&abs(traffic.z-1./world.w)<.03+.002*traffic.z;
      if(moving)delta=(traffic.xy-v)*exposure;
     }
     streak=delta*min(1.,(theme==5.?.103:.037)/max(.00001,length(delta)))*mask*periphery*strength;
     if(newStyle<.5&&length(streak/pixel)>1.){
      float sum=1.;
      int taps=theme==5.?int(clamp(length(streak/pixel)*.40,8.,24.)):8;
      for(int i=1;i<=taps;i++){
       vec2 tap=v+streak*((float(i)-.45)/float(taps)-.5);
       float tapDepth=texture2D(depthMap,tap).x;
       float diff=abs(tapDepth-depth)/max(.0001,1.-depth);
       float weight=1.-smoothstep(.045,.21,diff);
       if(theme==5.){
        float z=texture2D(velocity,tap).b;
        bool carPixel=z>0.&&abs(z*(1.-tapDepth)-.12)<.004;
        if(carPixel!=moving)weight=0.;
       }
       c+=texture2D(colorMap,tap).rgb*weight;sum+=weight;
      }
      c/=sum;
     }
    }
    c+=texture2D(haloMap,v).rgb*.33;
    // Integrate scattering only up to the surface visible in this pixel.
    float scatter=0.;
    float ds=min(len,63.)/9.;
    if(night*beamFade>0.)for(int j=0;j<9;j++){
     vec3 s=eye-beam+ray*((float(j)+hash(p))*ds/len);
     float h=max(.001,length(s));
     scatter+=smoothstep(.831,.999,dot(beamDir,s)/h)*exp(-h*.063)*ds;
    }
    c+=night*beamFade*scatter*vec3(.0038,.0045,.0051);
    if(theme==3.){
     vec3 d=normalize(ray);
     float s=atan(d.z,d.x)+d.y*.22-.018*sin(frame*.041);
     float shaft=pow(.5+.5*sin(s*22.+1.2*sin(s*13.)),5.)+.32*pow(.5+.5*sin(s*85.),7.);
     c+=vec3(.044,.185,.174)*shaft*smoothstep(3.,33.,len)*smoothstep(-.63,.32,d.y);
    }
    float valley=smoothstep(15.,178.,len)*smoothstep(.02,.27,-ray.y/len);
    c=mix(c,vec3(.076,.105,.187),.24*valley*night);
    vec3 linearColor=c;
    // Luminance shoulder retains the hue of emissive lights.
    c=c*1.28/(1.+c*.83);
    vec3 raw=pow(max(c,vec3(0.)),vec3(.454545));
    float vignette=1.-.29*dot(v-.5,v-.5);
    vec3 result=raw*vignette;
    if(theme==5.){
     vec2 toSun=sunUV.xy-v;
     float nearSun=exp(-length(toSun*vec2(1.77,1.))*3.4);
     float shaft=0.;
     for(int j=0;j<12;j++){
      vec2 q=v+toSun*(float(j)+hash(p))*.066;
      shaft+=smoothstep(.99925,.99985,texture2D(depthMap,q).x);
     }
     linearColor+=vec3(1.,.62,.26)*nearSun*(.006*shaft+.085*smoothstep(6.,260.,len));
     float visible=step(0.,sunUV.z)*step(sunUV.z,1.)*step(max(abs(sunUV.x-.5),abs(sunUV.y-.5)),.5);
     visible*=smoothstep(.9997,.99994,texture2D(depthMap,sunUV.xy).r);
     vec2 ghost=(v-.5+.48*(sunUV.xy-.5))*vec2(1.77,1.);
     float circle=1.-smoothstep(.035,.093,length(ghost));
     if(openWorld)circle*=smoothstep(3.1,3.6,length(world.xyz/world.w-bodyCenter));
     linearColor+=visible*(vec3(.15,.22,.19)*circle+.42*vec3(1.,.67,.32)*pow(nearSun,3.));
     float haze=smoothstep(44.,620.,len)*exp(-max(0.,eye.y+ray.y)*.008)*step(depth,.99996);
     linearColor=mix(linearColor,vec3(.82,.65,.47),.18*haze);
     vec3 x=max(vec3(0.),linearColor*(.88+.27*adaptation)-.025);
     vec3 film=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
     result=texture(grade,clamp(pow(film,vec3(.5)),0.,1.)*.9375+.03125).rgb;
     result+=.16*(result-.5)*result*(1.-result);
     result*=1.-.38*dot(v-.5,v-.5);
     result=mix(result,vec3(.98,.88,.71),.072*smoothstep(.61,.93,lum(result)));
     result=max(vec3(.092,.074,.058),result);
     float luma=lum(result);
     float toe=smoothstep(.085,.22,luma)*(1.-smoothstep(.24,.42,luma));
     float mids=smoothstep(.36,.51,luma)*(1.-smoothstep(.54,.78,luma));
     result=mix(vec3(luma),result,.85)+.048*toe-.064*mids+.028*smoothstep(.72,.86,luma)+(hash(p)-.5)*.014;
    }
    float style=newStyle;
    if(style>.001){
     float grain=hash(p);
     vec2 b=floor(p/3.)+frame;
     float grit=hash(b);
     vec2 jitter=vec2(grit,hash(b+12.))-.5;
     vec2 uv=v+jitter*pixel*(1.35+motion);
     float drag=min(1.,length(streak/pixel)*.065);
     float thin=outlines(uv,.86);
     float thick=outlines(uv,2.+grit);
     float tail=0.;
     if(drag>.01)for(int j=1;j<=6;j++)
      tail=max(tail,outlines(uv+streak*float(j)*.142,1.12)*(1.-.09*float(j)));
     float ridge=(1.-smoothstep(180.,640.,len))*max(relief(uv,vec2(pixel.x*1.35,0.)),relief(uv,vec2(0.,pixel.y*1.35)));
     float ink=smoothstep(.029,.138,thin)+.49*smoothstep(.081,.245,thick);
     ink=max(ink,smoothstep(.038,.16,ridge)*.93);
     ink+=drag*smoothstep(.056,.20,tail)*.82;
     float l=gray(uv);
     float shadow=(1.-smoothstep(.044,.128,l))*(1.-smoothstep(50.,170.,len));
     float hatch=smoothstep(.62,.88,sin(p.x*.86+p.y*.57+grit*1.9+grain));
     float crossHatch=smoothstep(.69,.9,sin(p.x*.49-p.y*1.13+grain*1.44+grit));
     float stroke=clamp(ink*(.78+motion*.47+grit*.22)+shadow*(.1+hatch*.44+crossHatch*.32*shadow),0.,1.);
     vec3 paper=vec3(1.,.968,.878)-.039*grain-.012*hash(floor(p/2.));
     vec3 sketch=mix(paper,vec3(.083,.071,.059)+.105*grain,stroke);
     float id=texture2D(colorMap,v).a;
     if(id>=1.99){
      int slot=clamp(int(round(id))-2,0,5);
      float grainLine=smoothstep(.15,.86,sin(p.x*.89+p.y*1.24+grain*1.63)+.55*grit);
      paper=mix(paper,pigments[slot],.2+.27*grainLine+.09*grain);
      sketch=mix(paper,vec3(.083,.071,.059)+.105*grain,stroke);
     }
     float red=smoothstep(.26,.46,raw.r-max(raw.g,raw.b))*smoothstep(.45,.69,raw.r)*(1.-step(.994,depth));
     float halo=smoothstep(.13,.53,raw.r-max(raw.g,raw.b))*(1.-step(.988,depth));
     sketch=mix(sketch,vec3(.93,.026,.043),halo*.35);
     sketch=mix(sketch,vec3(.96,.024,.041),red);
     result=mix(result,sketch,style);
    }
    float dist=depth>.99998?510.+v.y*270.:length(world.xyz/world.w-origin);
    if(age>=0.){
     vec4 old=texture2D(previousScene,v);
     float reach=age*(initialSpeed+5.)+pow(age,3.)*52.+pow(age,8.)*2.5;
     float band=.045+.045*reach;
     float gap=min(dist,old.a)-reach;
     float ring=exp(-abs(gap)/band*2.);
     result=mix(result,old.rgb,smoothstep(-band,band,gap))+ring*vec3(1.,.835,.56)*.84;
    }
    gl_FragColor=vec4(result,age< -1.5?dist:1.);
   }`});
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
 let level={scale:1,msaa:true,ao:true};
 function resize(){
  const w=innerWidth,h=innerHeight;
  const scale=Math.min(devicePixelRatio,level.dpr??1.5)*level.scale;
  renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false);
  for(const b of [bloomA,bloomB])b.setSize(Math.ceil(canvas.width/4),Math.ceil(canvas.height/4));
  previous.setSize(canvas.width,canvas.height);
  target.setSize(canvas.width,canvas.height);uniforms.pixel.value.set(1/canvas.width,1/canvas.height);
  camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 addEventListener('resize',resize);resize();
 let cadence=0,lastDistrictReflection=-Infinity,shadowTime=-Infinity;
 function pass(car,world,night,now,first){
  const kent=car.open&&car.x<1200&&!car.wave;
  const race=car.open&&car.race&&!car.wave&&world===5;
  const reduced=level.detail<1,low=level.detail<.5;
  const reuse=(reduced||kent||race)&&scene.matrixWorldAutoUpdate;
  const force=resetId!==car.resetId||car.wave||now<=shadowTime;
  const refresh=force||(reduced?now-shadowTime>=(low?180:82):kent?now-shadowTime>=(level.msaa?49:90):level.msaa||cadence++%6===0);
  if(refresh)shadowTime=now;
  // Freeze world transforms between the reflection, colour, velocity and rear passes.
  if(reuse){scene.updateMatrixWorld();scene.matrixWorldAutoUpdate=false}
  // Each update draws one face of the secondary 128 px reflection probe.
  // Keep reflection and shadow work on different frames where possible.
  const due=now-lastDistrictReflection;
  const capture=reduced?!low&&!refresh&&due>=140:kent?(!refresh&&due>=(level.msaa?80:108))||due>110:race?refresh&&due>=16:refresh;
  if(force||capture){
   captures[first?1:0](renderer,scene,car);
   lastDistrictReflection=now;
  }
  renderer.shadowMap.autoUpdate=!!refresh;
  const gold=world===5?scene.userData.goldenPost:null;
  const buffer=gold?gold.target:target;
  if(gold)buffer.setSize(target.width,target.height);
  renderer.setRenderTarget(buffer);renderer.render(scene,camera);
  // The traffic velocity pass needs only the previous positions, never fresh shadows.
  renderer.shadowMap.autoUpdate=!race&&!reduced;
  uniforms.colorMap.value=gold?gold.run(uniforms,level.ao,reduced):buffer.texture;
  renderer.shadowMap.autoUpdate=true;
  uniforms.depthMap.value=buffer.depthTexture;
  uniforms.velocity.value=gold?gold.motion.texture:null;
  for(let i=0;i<3;i++){
   blur.uniforms.source.value=i===0?uniforms.colorMap.value:i===1?bloomA.texture:bloomB.texture;
   blur.uniforms.stride.value.set((.5+i)/bloomA.width,(.5+i)/bloomA.height);
   blur.uniforms.extract.value=i===0;
   renderer.setRenderTarget(i===1?bloomB:bloomA);renderer.render(bloom,ortho);
  }
  renderer.setRenderTarget(first?previous:gold&&level.msaa?gold.graded:null);
  uniforms.previousScene.value=first?null:previous.texture;
  const yaw=car.yaw+(-6*car.front+Math.sin(car.slip)*11)/27;
  uniforms.beamDir.value.set(Math.sin(yaw),-.112,-Math.cos(yaw)).normalize();
  uniforms.beam.value.set(car.x+2.4*Math.sin(car.yaw),car.y+.69,car.z-2.4*Math.cos(car.yaw));
  if(car.park){
   uniforms.beamDir.value.set(-6*car.front,-3,-27).normalize().applyQuaternion(car.q);
   uniforms.beam.value.set(0,.2,-2.4).applyQuaternion(car.q).add(car);uniforms.beam.value.y+=.49;
  }
  uniforms.inverseVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
  const wave=car.wave;
  if(wave)uniforms.origin.value.set(wave.x,wave.y,wave.z);
  uniforms.age.value=first?-2:wave?wave.age:-1;
  uniforms.initialSpeed.value=wave?.speed||0;
  uniforms.motion.value=Math.min(1,Math.abs(car.speed)/32);
  if(world===5)uniforms.sunUV.value.set(.26,.212,-.94).multiplyScalar(1000).add(camera.position).project(camera).multiplyScalar(.5).addScalar(.5);
  uniforms.theme.value=world;
  uniforms.newStyle.value=worlds[world].paper;
  uniforms.frame.value=Math.floor(now*0.011);uniforms.night.value=night;
  uniforms.beamFade.value=car.park&&!car.grounded?1-T.MathUtils.smoothstep(car.airTime,0,.125):1;
  renderer.render(post,ortho);
  if(gold&&!first&&level.msaa)gold.finish();
  if(reuse)scene.matrixWorldAutoUpdate=true;
 }
 let previousTime=0,resetId=-1;
 const lastCamera=new T.Vector3();
 function draw(car,now,blur,prepare){
  const dt=(now-previousTime)*.001;
  uniforms.openWorld.value=!!car.open;
  uniforms.adaptation.value=breeze(car,camera,Math.max(0,Math.min(dt,.08)));
  const valid=dt>0&&dt<.12&&car.resetId===resetId&&!car.fall&&lastCamera.distanceTo(camera.position)<8;
  uniforms.exposure.value=valid?.021/dt:0;
  uniforms.strength.value=valid?blur*.01*T.MathUtils.smoothstep(Math.abs(car.speed)*3.6,70,car.traffic&&!car.drift?290:140):0;
  if(car.world===5)uniforms.strength.value*=1.44;
  uniforms.bodyCenter.value.set(car.x,car.y+.65,car.z);
  if(car.wave)pass(car,car.wave.from,prepare(car.wave.from,true),now,true);
  pass(car,car.world,prepare(car.world),now,false);
  uniforms.lastVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  lastCamera.copy(camera.position);resetId=car.resetId;previousTime=now;
 }
 async function prime(car){
  const textures=new Set();
  scene.traverse(o=>{
   if(!o.material)return;
   for(const mat of [].concat(o.material)){
    for(const t of Object.values(mat))if(t?.isTexture&&!t.isRenderTargetTexture&&t.image)textures.add(t);
   }
  });
  for(const t of textures)renderer.initTexture(t);
  const rt=scene.userData.goldenPost?.target??target;
  renderer.setRenderTarget(rt);
  await renderer.compileAsync(scene,camera);
  // Also upload invisible districts and generate depth programs while loading.
  // A 1px scissor keeps fragment work out of this geometry pass.
  const saved=[];
  if(scene.userData.goldenPost){
   scene.traverse(o=>{
    if((o.isGroup||o.isMesh)&&!o.userData.alternateLightRig){
     saved.push([o,o.visible,o.frustumCulled,o.count]);
     if(o.isInstancedMesh&&!o.count&&o.instanceMatrix.count)o.count=1;
     o.visible=true;o.frustumCulled=false;
    }
   });
   renderer.setScissor(0,0,1,1);renderer.setScissorTest(true);
   try{
    renderer.render(scene,camera);
    // Cubemap capture has different shader variants (notably foliage).
    captures[0](renderer,scene,car);
   }
   finally{
    renderer.setScissorTest(false);
    for(const [o,v,f,n] of saved){o.visible=v;o.frustumCulled=f;if(o.isInstancedMesh)o.count=n}
   }
  }
  renderer.setRenderTarget(null);
 }
 return Object.assign(draw,{renderer,prime,quality(q){
  level=q;cadence=0;shadowTime=-Infinity;
  for(const rt of [target,scene.userData.goldenPost?.target]){
   if(!rt)continue;
   const samples=q.msaa?(rt===target?2:4):0;
   if(rt.samples!==samples){rt.dispose();rt.samples=samples}
  }
  resize();
 }});
}
