import {coatDesign} from './custom-car.mjs?v=8ea934e8b0e3';
import {damage} from './damage.mjs?v=8ea934e8b0e3';
import {climate} from './climate.mjs?v=8ea934e8b0e3';
import * as T from 'three';
import {CSM} from '../vendor/golden/CSM.js';
import {download,pictures} from './transfers.mjs?v=8ea934e8b0e3';
import {HDRLoader} from '../vendor/golden/HDRLoader.js';
import {woodland} from './woodland.mjs?v=8ea934e8b0e3';
import {county} from './county.mjs?v=8ea934e8b0e3';
import {goldenPost} from './golden-post.mjs?v=8ea934e8b0e3';
import {reflective} from './surfaces.mjs?v=8ea934e8b0e3';
import {fleet} from './touring.mjs?v=8ea934e8b0e3';

const base='./assets/golden/';
export async function goldenHour(scene,camera,renderer,open=false,rain=false){
 scene.userData.goldenPost=goldenPost(renderer,scene,camera);
 const root=new T.Group(),loader=new T.TextureLoader(),images={},clock={value:0};
 const sun=new T.Vector3(.26,.212,-.94).normalize();
 const [hdr,woods]=await download([base+'sun.hdr',base+'woods.bin'],'Gökyüzü ve ağaçlar indiriliyor');
 const href=URL.createObjectURL(hdr);
 const sky=await new HDRLoader().loadAsync(href).finally(()=>URL.revokeObjectURL(href));
 sky.mapping=T.EquirectangularReflectionMapping;
 // Rotate the HDRI's brightest texel (1228,477) to the direction of the sun.
 const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(.807,.106,.583).normalize(),sun);
 const skyRot=new T.Euler().setFromQuaternion(rotation);
 const dome=new T.Mesh(new T.SphereGeometry(1450,36,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{weather:{value:new T.Vector4(1,0,0,0)},sky:{value:sky},orient:{value:new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(rotation.clone().invert()))}},
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec4 weather;uniform sampler2D sky;uniform mat3 orient;varying vec3 dir;
   float n(vec2 p){
    vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
   }
   float value(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(n(i),n(i+vec2(1,0)),f.x),mix(n(i+vec2(0,1)),n(i+1.),f.x),f.y);
   }
   float clouds(vec2 q){
    float f=0.,a=.5;
    for(int i=0;i<7;i++){f+=a*value(q);q=mat2(1.84,.92,-.92,1.84)*q+3.4;a*=.5;}
    return f;
   }
   void main(){
    vec3 d=normalize(orient*dir);
    vec2 uv=vec2(.5+atan(d.z,d.x)*.15915494,.5+asin(d.y)*.31830988);
    vec3 c=texture2D(sky,uv).rgb;
    vec3 v=normalize(dir);
    vec2 p=v.xz*vec2(1.86,2.08)/max(.065,v.y+.127);
    float cloud=clouds(p+7.28),mask=smoothstep(.38,.60,cloud)*smoothstep(-.025,.07,v.y);
    float facing=max(0.,dot(v,normalize(vec3(.26,.212,-.94))));
    float glow=pow(facing,11.),hot=pow(facing,590.);
    vec3 skyColor=mix(vec3(.95,.50,.24),vec3(.13,.24,.43),smoothstep(.02,.42,v.y));
    skyColor+=min(c,vec3(2.))*.048+vec3(.82,.55,.28)*glow;
    vec3 tint=mix(vec3(1.38,.45,.18),vec3(.74,.24,.22),smoothstep(.41,.55,cloud));
    tint=mix(tint,vec3(.252,.181,.232),smoothstep(.51,.69,cloud));
    gl_FragColor=vec4(mix(skyColor,tint*(.74+.39*glow),mask)+vec3(4.,2.4,.8)*hot,1.);
    float altitude=smoothstep(-.02,.48,v.y);
    vec3 peach=mix(vec3(1.25,.425,.188),vec3(.145,.084,.255),altitude);
    vec3 sunset=mix(peach,tint*(1.13+.7*glow),mask)+vec3(1.,.37,.22)*glow;
    float disk=dot(v,normalize(vec3(.91,.097,.415)));
    sunset+=vec3(6.,2.3,.72)*smoothstep(.99932,.9995,disk)+vec3(.78,.26,.06)*pow(max(.0,disk),38.);
    vec3 moon=mix(vec3(.088,.068,.185),vec3(.008,.012,.042),altitude);
    moon+=vec3(.113,.112,.21)*mask*.44+vec3(.46)*step(.998,n(floor(p*195.)))*altitude*(1.-mask);
    moon+=vec3(1.7,2.,3.)*smoothstep(.9996,.99972,facing)+vec3(.21,.24,.51)*pow(facing,65.);
    vec3 noon=mix(vec3(.56,.83,1.),vec3(.034,.31,.84),altitude);
    noon=mix(noon,vec3(1.45,1.49,1.56),mask*.91)+vec3(4.)*hot;
    ${open?`vec3 afternoon=mix(vec3(1.12,.782,.38),vec3(.145,.383,.696),altitude);
    vec3 goldCloud=mix(vec3(1.34,1.09,.69),vec3(.49,.53,.59),smoothstep(.4,.73,cloud));
    gl_FragColor.rgb=mix(afternoon,goldCloud,mask*.84)+vec3(1.05,.64,.22)*glow+vec3(4.,3.2,1.46)*hot;`:''}
    gl_FragColor.rgb=gl_FragColor.rgb*weather.x+sunset*weather.y+moon*weather.z+noon*weather.w;
    ${rain?'gl_FragColor.rgb=gl_FragColor.rgb*vec3(.091,.15,.26)+vec3(.36,.114,.027)*glow*exp(-abs(v.y)*13.);':''}
   }`}));
 // Shade clouds only where the opaque road, trees and traffic leave sky visible.
 dome.renderOrder=1000;root.add(dome);
 const jobs=[];
 function texture(key,url,srgb=false){
  jobs.push({key,url,srgb});
 }
 const sets={leaf:'forest_leaves_03',dry:'forest_leaves_04',grass:'leafy_grass',wall:'concrete_wall_007',
  brick:'red_brick_03',stone:'rock_face_03',road:'asphalt_02'};
 for(const [key,name] of Object.entries(sets)){
  for(const type of ['diff','nor_gl','rough']){
   if(open&&(key==='leaf'||key==='dry')&&type!=='diff')continue;
   texture(key+type,(key==='road'||key==='stone'?'./assets/surfaces/':base)+name+'_'+type+'_1k.jpg',type==='diff');
  }
 }
 for(const [key,name] of Object.entries({barkdiff:'oak_color_1k',barknor_gl:'oak_normal_1k',barkrough:'oak_roughness_1k',
  firdiff:'fir_tree_01_twig_diff_1k',firnor_gl:'fir_tree_01_twig_nor_gl_1k',firrough:'fir_tree_01_twig_arm_1k',alpha:'fir_alpha'}))
  texture(key,base+name+'.jpg',key.endsWith('diff'));
 for(const name of ['oak','ash','aspen'])texture(name,base+name+'_color.png',true);
 const data=await woods.arrayBuffer();
 const textures=await pictures(jobs.map(job=>job.url),loader);
 jobs.forEach(({key,srgb},i)=>{
  const t=textures[i];
  if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;images[key]=t;
 });
 scene.add(root);
 const csm=new CSM({camera,parent:root,cascades:2,maxFar:122,mode:'practical',shadowMapSize:1536,
  lightDirection:sun.clone().negate(),lightIntensity:rain?.66:4.8,lightMargin:100,lightFar:420,shadowBias:-.00016});
 for(const l of csm.lights){l.color.setHex(0xffd299);l.shadow.normalBias=.033}
 const skyLight=new T.HemisphereLight(rain?0xb4cefc:0xffefd6,0x92674e,rain?.49:.68);root.add(skyLight);
 const fog=new T.FogExp2(rain?0x536279:0xe9bb82,rain?.006:.0047);
 function material(key,props={},fn){
  const Surface=props.clearcoat?T.MeshPhysicalMaterial:T.MeshStandardMaterial;
  const m=new Surface({map:images[key+'diff'],normalMap:images[key+'nor_gl'],
   normalScale:new T.Vector2(.58,.58),roughnessMap:images[key+'rough'],roughness:.96,envMapIntensity:.18,...props});
  csm.setupMaterial(m);
  if(fn){
   const init=m.onBeforeCompile;
   m.onBeforeCompile=function(s){init.call(this,s);fn(s)};
   m.customProgramCacheKey=()=>fn.toString();
  }
  return m;
 }
 const kit={scene,dome,skyLight,rain,material,root,clock,images,sun};
 const regional=climate(kit,fog,csm);
 const trees=woodland(kit,data,renderer);
 const road=open?await (await import('./atlas-view.mjs?v=8ea934e8b0e3')).landscape(kit,trees,fog,csm):county(kit,trees);
 const cars=fleet(kit,open?(await import('./maps/atlas.mjs?v=8ea934e8b0e3')).cityCars:undefined);
 const players=new WeakSet();
 function finishCar(car){
  if(players.has(car))return;
  players.add(car);
  car.traverse(mesh=>{
   const m=mesh.material;
   if(!mesh.isMesh||!['Glacier','Glass','Rubber'].includes(m?.name))return;
   const glass=m.name==='Glass',rubber=m.name==='Rubber';
   const coat=new T.MeshPhysicalMaterial({color:m.color,side:T.DoubleSide,metalness:glass?.42:rubber?0:.68,roughness:glass?.13:rubber?.83:.25,
    clearcoat:rubber?0:.48,clearcoatRoughness:.064,envMapIntensity:rubber?.035:glass?.21:.29,
    normalMap:images.wallnor_gl,normalScale:new T.Vector2(.005,.005),roughnessMap:images.wallrough});
   coat.roughness=glass?.19:rubber?.86:.34;
   csm.setupMaterial(coat);
   const initial=coat.onBeforeCompile;
   coat.onBeforeCompile=function(s){
    initial.call(this,s);
    s.vertexShader='varying vec3 panel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=position;');
    s.uniforms.dirt={value:images.drydiff};
    s.fragmentShader='varying vec3 panel;uniform sampler2D dirt;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float soil=texture2D(dirt,panel.xy*.53+panel.z*.22).r;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.15,.08),min(.26,soil*.78)*(1.-smoothstep(.13,.81,panel.y)));
    `);
   };
   if(glass)reflective(coat,'.61');
   if(!glass&&!rubber){
    reflective(coat,'1.08');
    const capture=coat.onBeforeCompile;
    coat.onBeforeCompile=function(s,r){
     capture.call(this,s,r);
     s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      seen=textureCube(localCube,reflDir,-1.15).rgb;
      float highlight=pow(max(0.,dot(reflDir,normalize(vec3(.26,.212,-.94)))),1300.);
      vec3 base=diffuseColor.rgb;
      float energy=dot(outgoingLight,vec3(.26,.62,.12));
      float broad=energy/(.38+energy);
      float horizon=smoothstep(-.045,.04,reflDir.y);
      vec3 env=seen/(.52+seen);
      float fresnel=.19+.48*pow(fEdge,2.);
      vec3 coatTint=base*(.16+1.1*broad)*(.7+.52*env.g);
      vec3 mirror=pow(env,vec3(1.55))*(.65+base*.52)*(.48+.8*horizon);
      outgoingLight=coatTint+mirror*fresnel+highlight*vec3(1.65,1.22,.78);
      #include <opaque_fragment>`);
    };
    coat.customProgramCacheKey=()=>'gold-lacquer';
   }
   if(m.name==='Glacier'&&car.userData.dent)damage(coat,car.userData.dent);
   if(m.name==='Glacier')coatDesign(coat,car.userData.design);
   mesh.userData.sunlit=coat;
  });
 }
 const previous=new T.Euler();
 return {
  quality(q){
   csm.maxFar=q.shadow;csm.updateFrustums();
   const pixels=q.detail<.5?512:q.detail<1?1024:1536;
   for(const {shadow} of csm.lights)if(shadow.mapSize.x!==pixels){
    shadow.mapSize.setScalar(pixels);shadow.map?.dispose();shadow.map=null;
   }
  },
  show(on){
   root.visible=on;
   if(on){
    scene.background=null;scene.environment=sky;scene.backgroundIntensity=.72;scene.environmentIntensity=rain?.25:.64;
    scene.backgroundRotation.copy(skyRot);scene.environmentRotation.copy(skyRot);scene.fog=fog;
    for(const obj of scene.children)if(obj.name==='Coupe')finishCar(obj);
   }else{
    scene.background=scene.environment=null;scene.backgroundRotation.copy(previous);scene.environmentRotation.copy(previous);
   }
  },
  update(c,now){
   dome.position.copy(camera.position);camera.updateMatrixWorld();clock.value=now*.001;
   if(Math.abs(camera.fov-(this.fov||0))>.8||camera.aspect!==this.aspect){
    csm.updateFrustums();this.fov=camera.fov;this.aspect=camera.aspect;
   }
   if(!open){
    if(c.look!==undefined)regional({theme:c.look});
    else{
     dome.material.uniforms.weather.value.set(1,0,0,0);
     skyLight.color.set(rain?0xb4cefc:0xffefd6);skyLight.intensity=rain?.49:.68;
     fog.density=rain?.006:.0047;fog.color.set(rain?0x536279:0xe9bb82);
     for(const l of csm.lights){l.color.set(0xffd299);l.intensity=rain?.66:4.8}
    }
   }
   csm.update();road(c);trees.update(c);cars(c);
  }
 };
}
