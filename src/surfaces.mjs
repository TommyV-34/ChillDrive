import {length,highway} from './track.mjs?v=8ea934e8b0e3';
import * as T from 'three';
const loader=new T.TextureLoader();
function texture(asset,type,scale){
 const t=loader.load('./assets/surfaces/'+asset+'_'+type+'_1k.jpg');
 t.wrapS=t.wrapT=T.RepeatWrapping;
 t.repeat.set(...scale);
 t.anisotropy=6;
 if(type==='diff')t.colorSpace=T.SRGBColorSpace;
 return t;
}
function stone(asset,scale,strength){
 const material=new T.MeshStandardMaterial({
  map:texture(asset,'diff',scale),normalMap:texture(asset,'nor_gl',scale),
  roughnessMap:texture(asset,'rough',scale),side:T.DoubleSide,
  normalScale:new T.Vector2(strength,strength)});
 return material;
}
// The wall strips are in world coordinates. Project in metres so both steep
// faces and overhangs keep the same texel density through a bend.
function triplanar(s){
 // Widen the low-intensity fringe of the headlights on rock.
 const lights=T.ShaderChunk.lights_pars_begin.replace(
  'return smoothstep( coneCosine, penumbraCosine, angleCosine );',
  'return smoothstep(coneCosine, penumbraCosine, angleCosine) * exp(9.0*(angleCosine-1.0));');
 s.fragmentShader=s.fragmentShader.replace('#include <lights_pars_begin>',lights);
 const varying='varying vec3 rockPos;\n';
 s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\nrockPos=position*.218;');
 s.fragmentShader=varying+s.fragmentShader.replace('#include <map_fragment>',`
  vec3 weights=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
  weights*=weights; weights*=weights;
  weights/=dot(weights,vec3(1.));
  vec2 ux=rockPos.zy, uy=rockPos.xz, uz=rockPos.xy;
  diffuseColor.rgb*=texture2D(map,ux).rgb*weights.x+
    texture2D(map,uy).rgb*weights.y+texture2D(map,uz).rgb*weights.z;`)
 .replace('#include <roughnessmap_fragment>',`
  float roughnessFactor=roughness*dot(weights,vec3(texture2D(roughnessMap,ux).g,
    texture2D(roughnessMap,uy).g,texture2D(roughnessMap,uz).g));`)
 .replace('#include <normal_fragment_maps>',`
  vec2 nx=texture2D(normalMap,ux).xy*2.-1.;
  vec2 ny=texture2D(normalMap,uy).xy*2.-1.;
  vec2 nz=texture2D(normalMap,uz).xy*2.-1.;
  vec3 gradient=vec3(0.,nx.yx)*weights.x+vec3(ny.x,0.,ny.y)*weights.y+vec3(nz,0.)*weights.z;
  vec3 slope=mat3(viewMatrix)*gradient;
  normal=normalize(normal+(slope-normal*dot(normal,slope))*normalScale.x);`);
}
// A tile covers 10 × 40 metres. Overlapping soft lobes form irregular pools.
function puddles(){
 const canvas=document.createElement('canvas');
 canvas.width=256;canvas.height=1024;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#000';ctx.fillRect(0,0,256,1024);
 let seed=72;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<13;i++){
  const x=24+rand()*208,y=rand()*1024;
  for(let j=0;j<4;j++){
   const dx=x+(rand()-.5)*41,dy=y+(rand()-.5)*72;
   const a=17+rand()*38,b=27+rand()*53,angle=rand()-.5;
   for(const shift of [-1024,0,1024]){
    ctx.save();ctx.translate(dx,dy+shift);ctx.rotate(angle);ctx.scale(a,b);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'#fff');g.addColorStop(.55,'#ffffffc0');g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
   }
  }
 }
 const t=new T.CanvasTexture(canvas);
 t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 return t;
}
export const reflections={value:null};
export function reflective(mat,amount){
 const previous=mat.onBeforeCompile;
 mat.onBeforeCompile=function(s,r){
  previous.call(this,s,r);
  s.uniforms.localCube=reflections;
  s.fragmentShader='uniform samplerCube localCube;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 reflDir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec3 seen=textureCube(localCube,reflDir,roughnessFactor*3.).rgb;
   if(any(isnan(seen))||any(isinf(seen)))seen=vec3(0.);
   float fEdge=clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=seen*(.09+.91*pow(fEdge,3.))*${amount};
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>amount;
}
export function surfaces(rain=false){
 const rock=stone('rock_face_03',[1,1],.91);
 rock.onBeforeCompile=triplanar;
 const pools=puddles();
 const soil=stone('brown_mud_03',[.24,1.65],.8);
 // Quantize longitudinal texture frequencies to whole cycles per lap.
 const repeats=length/10;
 const periodic=f=>Math.round(f*repeats)/repeats;
 const asphalt=stone('asphalt_02',[2.4,periodic(2.4)],.37);
 asphalt.color.set(0xa1a3ac);
 asphalt.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 paintUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npaintUV=uv;');
  s.uniforms.pools={value:pools};
  s.fragmentShader='uniform sampler2D pools; varying vec2 paintUV;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   ${highway?`totalEmissiveRadiance+=vec3(.07,.046,.027)*pow(.5+.5*cos(paintUV.y*2.618),4.);`:''}
   float xRoad=abs(paintUV.x-.5);
   float aa=min(.014,fwidth(xRoad));
   float paint=1.-smoothstep(.005,.007+aa,abs(xRoad-.458));
   float center=1.-smoothstep(.004,.006+aa,abs(xRoad-.009));
   ${highway?`
   float metres=xRoad*19.;
   paint=1.-smoothstep(.055,.09+aa*10.,abs(metres-8.));
   center=(1.-smoothstep(.058,.09+aa*10.,abs(metres-4.*round(metres/4.))))*step(metres,6.)*step(mod(paintUV.y*10.,10.),4.);
   `:''}
   float wear=smoothstep(.012,.099,diffuseColor.r);
   vec2 basin=paintUV*vec2(1.,.25);
   vec2 warp=vec2(texture2D(pools,basin*vec2(1.,2.)+.35).r,
                  texture2D(pools,basin+vec2(-.13,.4)).r)-.5;
   float wet=${rain?1:0}.*smoothstep(.15,.96,texture2D(pools,basin+warp*vec2(.043,.012)).r);
   diffuseColor.rgb*=1.-wet*.32;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.79,.68),paint*(.49+.51*wear));
   diffuseColor.rgb=mix(diffuseColor.rgb,${highway?'vec3(.88,.88,.9)':'vec3(.9,.49,.078)'},center*(.53+.47*wear));`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(max(.63,roughnessFactor),.33,wet);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(mix(normal,nonPerturbedNormal,.86*wet));`);
 };
 if(rain)reflective(asphalt,'(.012+.255*wet)');
 return {rock,soil,asphalt};
}
// Refresh one face per frame. This keeps the rough, moving reflections local
// without six extra full scene passes on every display refresh.
export function environment(){
 const rt=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const camera=new T.CubeCamera(.24,1600,rt);
 reflections.value=rt.texture;
 let face=0;
 return (renderer,scene,c)=>{
  const car=scene.getObjectByName('Coupe');
  car.visible=false;
  camera.position.set(c.x,c.y+1.31,c.z);
  camera.updateMatrixWorld();
  renderer.shadowMap.autoUpdate=false;
  if(!face){camera.coordinateSystem=renderer.coordinateSystem;camera.updateCoordinateSystem()}
  reflections.value=null;
  const i=face++%6;
  rt.texture.generateMipmaps=i===5;
  renderer.setRenderTarget(rt,i);
  renderer.render(scene,camera.children[i]);
  renderer.shadowMap.autoUpdate=true;
  reflections.value=rt.texture;car.visible=true;
 };
}
