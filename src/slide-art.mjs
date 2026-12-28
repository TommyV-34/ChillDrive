import * as T from 'three';
export function arena(scene,path){
 const {id,width,L,at,k}=path,night=id===2,sea=id%2===1;
 const band=[0xf88736,0x48ced1,0xf4398e,0x1285db][id],cream=0xffeedc;
 scene.fog=new T.FogExp2([0xf8b784,0xf69d7d,0x202448,0xa9d8f4][id],.0032);
 const dome=new T.Mesh(new T.SphereGeometry(1120,36,24),new T.ShaderMaterial({
  side:T.BackSide,uniforms:{h:{value:scene.fog.color},sky:{value:new T.Color([0x3e6990,0x744274,0x05041b,0x2586cd][id])}},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 sky,h;varying vec3 v;
  void main(){vec3 p=normalize(v);float s=max(0.,dot(p,normalize(vec3(.46,.13,-.83))));
   vec3 c=mix(h,sky,smoothstep(-.04,.51,p.y));
   c+=vec3(1.,.73,.47)*pow(s,41.)*.42+vec3(2.)*smoothstep(.9987,.9989,s);
   gl_FragColor=vec4(c,1.);}`}));
 scene.add(dome,new T.HemisphereLight(night?0x91adff:0xfff6dd,0x66504a,night?1.1:1.55));
 const sun=new T.DirectionalLight(night?0x6976ff:0xffd399,night?.76:2.26);
 sun.position.set(104,90,-190);scene.add(sun);
 function plane(g,m,y){
  const mesh=new T.Mesh(g,m);mesh.rotation.x=-Math.PI/2;mesh.position.y=y;scene.add(mesh);return mesh;
 }
 plane(new T.PlaneGeometry(1800,1500),new T.MeshLambertMaterial({color:sea?0x127b99:0x514649}),-.25);
 const ribbon=[],edge=[],tones=[],uv=[];
 const count=Math.ceil(L/1.2);
 for(let i=0;i<count;i++){
  const s=i*L/count,b=(i+1)*L/count;
  const active=Math.abs(k(s))>.013;
  for(const [l,r,col] of [[-width/2,width/2,active?0x393e4a:0x25282f],[-width/2-6.6,-width/2,0x54505a],[width/2,width/2+6.6,0x54505a]]){
   for(const [t,d] of [[s,l],[s,r],[b,l],[s,r],[b,r],[b,l]]){
    const p=at(t,d);ribbon.push(p.x,0,p.z);uv.push(d,t);tones.push(...new T.Color(col).toArray());
   }
  }
 }
 const geo=new T.BufferGeometry();
 for(const [key,a,n] of [['position',ribbon,3],['color',tones,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(a,n));
 const pavement=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 pavement.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 road;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroad=uv;');
  sh.fragmentShader='varying vec2 road;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float d=abs(road.x),w=${(width/2).toFixed(1)};
   float grain=fract(sin(dot(floor(road*39.),vec2(13.31,83.99)))*13758.);
   diffuseColor.rgb*=.8+.42*grain;
   diffuseColor.rgb*=1.-.39*exp(-12.*abs(abs(d-2.8+.42*sin(road.y*.077))-.9));
   vec3 lit=vec3(${new T.Color(band).toArray().map(x=>x.toFixed(3)).join(',')});
   if(abs(d-w)<.39)diffuseColor.rgb=mix(lit,vec3(.84),step(1.5,mod(road.y,3.)));
   else if(d>w&&mod(d+road.y*.47,3.6)<.38)diffuseColor.rgb+=.104;
   else if(d<w&&vColor.b>.052)diffuseColor.rgb+=lit*(.11+.26*exp(-abs(d-w)));
   if(road.y<1.75&&d<w-.38)diffuseColor.rgb=vec3(.085+.69*mod(floor(road.x*2.)+floor(road.y*2.),2.));
  `);
 };
 scene.add(new T.Mesh(geo,pavement));
 const batches=new Map(),cube=new T.BoxGeometry(),tyre=new T.CylinderGeometry(.49,.49,.34,10),cone=new T.ConeGeometry(1,1,12);
 const obj=new T.Object3D(),random=i=>Math.abs(Math.sin(i*257.45));
 function part(col,x,y,z,w,h,l,yaw=0,g=cube,lit=false){
  const key=g.id+' '+lit;
  if(!batches.has(key))batches.set(key,{g,lit,parts:[]});
  obj.position.set(x,y,z);obj.rotation.y=yaw;obj.scale.set(w,h,l);obj.updateMatrix();
  batches.get(key).parts.push([obj.matrix.clone(),new T.Color(col)]);
 }
 for(const [j,a] of path.walls.entries()){
  const n=Math.max(1,Math.ceil(a.length/.94));
  for(let u=0;u<n;u++)for(let h=0;h<3;h++){
   const t=((u+.5)/n-.5)*a.length;
   part(h===1&&j%4<2?band:h===2&&j%5===0?cream:0x151523,a.x+Math.sin(a.yaw)*t,.17+h*.34,a.z+Math.cos(a.yaw)*t,1,1,1,0,tyre);
  }
 }
 // Keep spectator stands on the exterior of the circuit.
 for(let s=0,i=0;s<L;s+=16,i++){
  const a=at(s,-width*.5-11),rot=-a.heading;
  if(i%4===1){
   part(0x344253,a.x,6,a.z,.22,12,.22);part(0xfff9de,a.x,12,a.z,.68,1.65,3.6,rot,cube,true);
  }
  if(i%13<4){
   for(let j=0;j<6;j++){
    const p=at(s,-width*.5-12-j);
    part(j%2?steel:band,p.x,j*.67,p.z,1.35,1.1,16,rot);
    for(let k=0;k<22;k++){
     const q=at(s+(k-11)*.69,-width*.5-12-j);
     const h=j*.67+1;
     part([band,cream,0x3b6576,0xcd4144][(j*k+i)%4],q.x,h,q.z,.39,1,.42,rot);
     part(0xa97855,q.x,h+.55,q.z,.27,.29,.27,rot);
    }
   }
  }else if(id===0){
   for(let j=0;j<i%4+1;j++)part([band,steel,0x17585e,0xb84721][(i+j)%4],a.x,1.45+j*3,a.z,3.6,2.94,13,rot);
  }else if(id===3){
   part(cream,a.x,4,a.z,10,9,12,rot);part(0xbd5637,a.x,10,a.z,9,4,9,rot,cone);
   const p=at(s,-width*.5-6);part(band,p.x,5,p.z,.42,2,9,rot);
  }
 }
 if(id===1){
  for(const x of [-130,178]){
   for(const j of [-1,1])part(0xb9341a,x,33,-240+10*j,4,80,4);
   part(cream,x,62,-240,6,3,25);
  }
  part(steel,30,23,-240,810,4,18);
  for(let x=-320;x<=414;x+=5){
   const y=36+.00141*(x-24)**2;
   part(cream,x,(23+y)/2,-230,.23,y-23,.28);
  }
 }
 for(let i=0;i<88;i++){
  const a=i*.0714,x=170+384*Math.cos(a),z=-50+347*Math.sin(a),h=22+random(i)*94;
  if(id===2||id===1||i%3===0){
   part(0x283046,x,h/2,z,24,h,26);
   for(let j=8;j<h;j+=7)part(night?(j%3?band:0x38cfff):0xb9ac9e,x,j,z,24.1,.61,26.1,0,cube,night);
  }
 }
 for(const {g,lit,parts} of batches.values()){
  const group=new T.InstancedMesh(g,lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),parts.length);
  parts.forEach(([m,c],i)=>{group.setMatrixAt(i,m);group.setColorAt(i,c)});scene.add(group);
 }
 return cam=>dome.position.copy(cam.position);
}
const steel=0x344350;
