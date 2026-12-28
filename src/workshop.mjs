import * as T from 'three';

// A stationary set, viewed from the open end of a service bay.
export function studio(renderer,models,current){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.05,70);
 const parent=current().root.parent;
 const set=new T.Group();scene.add(set);
 scene.background=new T.Color(0x0b111d);scene.fog=new T.FogExp2(0x101622,.043);
 const cube=new T.BoxGeometry(),batches=new Map();
 function box(color,x,y,z,w,h,l,lit=false,a=0){
  const id=color+':'+lit;
  if(!batches.has(id))batches.set(id,{mat:lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.62}),poses:[]});
  const o=new T.Object3D();o.position.set(x,y,z);o.rotation.z=a;o.scale.set(w,h,l);o.updateMatrix();batches.get(id).poses.push(o.matrix);
 }
 const iron=0x212d40,blue=0x6fddff,white=0xe5f8ff,copper=0xff682d;
 box(0x142031,0,4,8,36,12,.25);
 for(let j=-6;j<=6;j++){
  const x=j*2.45;
  box(iron,x,3.4,7.48,.25,7,.41);
  for(let y=0;y<8;y++)box(y===2?0x895135:0x334154,x+1.225,.24+.51*y,7.706,2.39,.49,.16);
  box(blue,x+1.23,4.3,7.63,2.36,1.36,.15,true);
  for(let k=0;k<=5;k++)box(iron,x+k*.49,4.3,7.51,.04,1.38,.18);
  box(iron,x+1.22,4.3,7.46,2.45,.06,.08);
  if(j%2===0)box(white,x,2.64,7.15,.065,2.73,.12,true);
 }
 for(let i=0;i<13;i++)box(i%2?iron:0x303846,0,.185+i*.308,7.12,6.4,.296,.21);
 for(const k of [-1,1]){
  box(iron,3.28*k,2.24,6.83,.32,4.6,.37);
  box(copper,3.12*k,2.24,6.61,.052,4.13,.067,true);
  box(iron,k*4.8,2.5,3.4,.4,5,.42);
  box(white,k*4.76,2.6,3.17,.075,3.7,.08,true);
  for(let j=0;j<7;j++)box(j%2?iron:copper,k*4.8,.06+.13*j,3.16,.4,.105,.05,false,-k*.24);
  for(let j=0;j<3;j++){
   const x=k*(5.8+j*2.4);
   box(0x081324,x,.64,5.68,2.33,1.35,.84);
   box(0x8496a0,x,1.35,5.68,2.42,.06,1);
   for(let y=0;y<6;y++){
    box(0x913131,x,.14+y*.21,5.22,2.23,.196,.05);
    box(0x8293a3,x,.18+y*.21,5.16,1.6,.024,.066);
   }
   for(let n=0;n<9;n++)box(n%3?iron:copper,x-.96+n*.22,1.51,5.53,.14,.23+.17*Math.sin(n*26)**2,.19);
   box(white,x,2.68,5.29,2.05,.045,.09,true);
  }
  for(let i=0;i<10;i++){
   const x=(i-4)*2;
   box(iron,x,4.77,k*2.74,2,.13,.24);
   box(iron,x,5.54,k*2.74,2,.13,.24);
   box(iron,x,5.15,k*2.74,.083,2.11,.087,false,1.2);
  }
  box(white,0,4.61,k*2.74,8.8,.035,.22,true);
  box(white,k*2.6,4.54,0,.26,.034,5.8,true);
 }
 // Slatted shutter with a painted bay number and diffused work lights.
 const sign=document.createElement('canvas');sign.width=1536;sign.height=768;
 const g=sign.getContext('2d');
 const wash=g.createLinearGradient(0,0,1536,0);
 for(const [at,col] of [[0,'#6a3c33'],[.16,'#292e3a'],[.58,'#1e2837'],[.92,'#304555'],[1,'#254d5b']])wash.addColorStop(at,col);
 g.fillStyle=wash;g.fillRect(0,0,1536,768);
 g.font='italic 950 260px Arial';g.fillStyle='#b3c9cb';g.fillText('04',608,338);
 for(let i=0;i<13;i++){
  g.fillStyle=i===1?'#ff824a':'#9faeb4';g.fillRect(0,95+48*i,1536,2);
  g.fillStyle='#0f1823';g.fillRect(0,97+48*i,1536,6);
 }
 for(const k of [-1,1])for(let i=0;i<6;i++){
  g.save();g.translate(768+k*(251+i*45),217);g.transform(1,0,-.47,1,0,0);
  g.fillStyle=i===0?'#ff7943':'#889da4';g.fillRect(-10,-12,21,29);g.restore();
 }
 const decal=new T.CanvasTexture(sign);decal.colorSpace=T.SRGBColorSpace;
 const shutter=new T.Mesh(new T.PlaneGeometry(6.08,3.04),new T.MeshBasicMaterial({map:decal}));
 shutter.rotation.y=Math.PI;shutter.position.set(0,1.69,6.97);set.add(shutter);
 box(iron,0,3.36,6.74,6.6,.23,.39);
 for(let i=0;i<4;i++)box(white,-2.25+i*1.5,3.36,6.52,1.41,.051,.05,true);
 const bulb=document.createElement('canvas');bulb.width=bulb.height=128;
 const p=bulb.getContext('2d'),falloff=p.createRadialGradient(64,64,0,64,64,64);
 for(const [v,a] of [[0,1],[.1,.45],[.36,.12],[1,0]])falloff.addColorStop(v,'rgba(255,255,255,'+a+')');
 p.fillStyle=falloff;p.fillRect(0,0,128,128);
 const halo=new T.CanvasTexture(bulb);
 function shine(col,x,y,z,w,h){
  const lamp=new T.Sprite(new T.SpriteMaterial({map:halo,color:col,transparent:true,opacity:.59,depthWrite:false,blending:T.AdditiveBlending}));
  lamp.position.set(x,y,z);lamp.scale.set(w,h,1);set.add(lamp);
 }
 shine(blue,0,3.33,6.38,11,.91);
 for(const side of [-1,1]){
  shine(copper,side*3.105,2.16,6.45,.75,7.1);
  shine(blue,side*4.76,2.2,3.07,.9,7.4);
 }
 const wheel=new T.TorusGeometry(.362,.126,12,40),rubber=new T.MeshStandardMaterial({color:0x121722});
 for(const x of [-5.75,4.02,5.9])for(let j=0;j<(x>5?5:3);j++){
  const tyre=new T.Mesh(wheel,rubber);tyre.position.set(x+.038*j,.107+.247*j,4.37);tyre.rotation.x=1.57;set.add(tyre);
 }
 for(const {mat,poses} of batches.values()){
  const mesh=new T.InstancedMesh(cube,mat,poses.length);poses.forEach((p,i)=>mesh.setMatrixAt(i,p));set.add(mesh);
 }
 const floor=new T.Mesh(new T.PlaneGeometry(42,40),new T.ShaderMaterial({
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   varying vec2 p;
   float noise(vec2 q){return fract(sin(dot(q,vec2(124.21,17.33)))*43758.541);}
   void main(){
    float r=length(p),t=atan(p.y,p.x);
    float tanLine=abs(fract(t*12./3.141593)-.5);
    float seam=abs(r-3.14);
    vec3 col=mix(vec3(.105,.144,.178),vec3(.052,.077,.115),smoothstep(2.,8.,r));
    float gr=noise(floor(p*145.));
    vec2 grid=abs(fract(p*.64)-.5);
    col+=vec3(.12,.47,.73)*exp(-abs(p.x+4.73+gr*.2)*3.3)*.59;
    col+=vec3(.97,.32,.085)*exp(-abs(abs(p.x)-3.16+gr*.16)*4.)*.53;
    col*=.73+.4*gr;
    if(min(grid.x,grid.y)<.0025&&r>3.1)col*=.32;
    if(r<3.13)col=mix(vec3(.051,.062,.084),vec3(.24,.27,.30),.3*gr+.4*smoothstep(.5,2.9,r));
    if(r>2.84&&r<3.06)col*=tanLine<.014?.23:1.22;
    col+=.31*exp(-abs(r-2.81)*126.);
    col+=vec3(1.,.4,.132)*(.99*exp(-seam*69.)+.34*exp(-seam*5.));
    gl_FragColor=vec4(col,1.);
   }`
 }));
 floor.rotation.x=-Math.PI/2;floor.position.y=-.011;set.add(floor);
 const envCanvas=document.createElement('canvas');envCanvas.width=1024;envCanvas.height=512;
 const ctx=envCanvas.getContext('2d');
 ctx.fillStyle='#1f2b39';ctx.fillRect(0,0,1024,512);
 for(let i=0;i<8;i++){
  ctx.fillStyle=i%2?'#d3f5ff':'#fff9e9';ctx.fillRect(i*128,134,112,19);ctx.fillRect(i*128,164,112,4);
  ctx.fillStyle=i%3?'#73dbff':'#ff7130';ctx.fillRect(i*128,189,9,79);
 }
 const env=new T.CanvasTexture(envCanvas);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
 const restored=new Map();
 function attach(m){
  if(!m)return;
  scene.add(m.root);m.root.traverse(o=>{
   if(!o.isMesh||!o.material.envMap||restored.has(o.material))return;
   restored.set(o.material,o.material.envMap);o.material.envMap=env;
  });
 }
 models.forEach(attach);
 const key=new T.DirectionalLight(0xfff4e2,3.35);key.position.set(-4,6,-4);
 const rim=new T.DirectionalLight(0x8de4ff,4.04);rim.position.set(3,3,4);
 const warm=new T.PointLight(0xff6633,51,11);warm.position.set(-3,1.55,1.3);
 const fill=new T.PointLight(0x8edfff,71,12);fill.position.set(3,3.5,-2);
 scene.add(key,rim,warm,fill,new T.HemisphereLight(0xd4eaff,0x948176,1.28));
 const grab=document.getElementById('garaj');
 let handle,angle=.89,last=performance.now(),hold=0,drag=false;
 grab.onpointerdown=e=>{if(e.target.closest('button,input,select'))return;drag=e.clientX;grab.setPointerCapture(e.pointerId)};
 grab.onpointermove=e=>{if(drag!==false){angle+=(drag-e.clientX)*.009;drag=e.clientX;hold=performance.now()+5700}};
 grab.onlostpointercapture=()=>{drag=false};
 function frame(now){
  if(!['ana','garaj','sur','arkadas','ayar'].includes(ui.durum())||window.playing&&ui.durum()!=='garaj'){
   handle=requestAnimationFrame(frame);return;
  }
  const a=innerWidth/innerHeight,small=innerWidth<=740;
  cam.position.set(0,small?1.72:1.82,small?-6.7:-7.6);
  cam.lookAt(0,.72,0);
  cam.aspect=a;cam.fov=small?Math.max(42,46/a):Math.max(29,69/a);
  cam.setViewOffset(innerWidth,innerHeight,small?0:-innerWidth*.17,small?innerHeight*.267:0,innerWidth,innerHeight);
  cam.updateProjectionMatrix();
  if(drag===false&&now>hold)angle+=Math.min(50,now-last)*.00016;
  last=now;
  for(const model of models)if(model){
   if(model.root.parent!==scene)attach(model);
   model.root.visible=model===current();
  }
  current().root.rotation.y=angle;
  renderer.render(scene,cam);handle=requestAnimationFrame(frame);
 }
 frame(last);
 return ()=>{
  cancelAnimationFrame(handle);const root=current().root;root.visible=true;parent.add(root);
  for(const [mat,previous] of restored){mat.envMap=previous;mat.needsUpdate=true}
  env.dispose();decal.dispose();halo.dispose();set.traverse(o=>{o.dispose?.();o.geometry?.dispose();o.material?.dispose()});
 };
}
