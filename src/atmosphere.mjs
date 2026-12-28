import * as T from 'three';
import {count,portal,highway} from './track.mjs?v=cc18e6ea4e0c';
import {scenery,skies} from './scenery.mjs?v=cc18e6ea4e0c';
import {shore,town} from './coast.mjs?v=cc18e6ea4e0c';
import {clamp} from './drive.mjs?v=cc18e6ea4e0c';
const vertexShader=`
varying vec3 w;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 w=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const common=`
uniform float night,clock,region;
uniform vec3 sun;
uniform vec2 valleyOffset;
uniform sampler2D grain;
varying vec3 w;
float noise2(vec2 p){return texture2D(grain,p/256.).r;}
float cloud(vec2 p){
 return .5*noise2(p)+.25*noise2(p*2.07)+.15*noise2(p*4.17)+.10*noise2(p*8.21);
}
vec3 horizon(){return mix(vec3(1.,.679,.489),vec3(.29,.36,.53),night);}
`;
const skyShader=common+skies+`
void main(){
 vec3 d=normalize(w-cameraPosition);
 if(theme>=2.){gl_FragColor=vec4(otherSky(d),1.);return;}
 float y=max(0.,d.y), dist=length(d-sun);
 float solar=exp(-dist*2.35)*(1.-night);
 vec3 top=mix(vec3(.21,.42,.64),vec3(.037,.054,.155),night);
 vec3 mid=mix(vec3(.815,.55,.578),vec3(.12,.19,.36),night);
 vec3 sky=mix(horizon(),mid,smoothstep(0.,.23,y));
 sky=mix(sky,top,smoothstep(.085,.62,y));
 sky+=solar*vec3(.38,.27,.08);
 vec2 uv=d.xz/(y+.035)*vec2(.94,2.4);
 float n=cloud(uv+vec2(clock*.007,1.5));
 float mass=smoothstep(.468,.713,n)*smoothstep(.008,.13,y);
 vec3 clouds=mix(vec3(.64,.399,.48),vec3(1.,.735,.524),solar+1.-smoothstep(.45,.68,n));
 sky=mix(sky,mix(clouds,vec3(.10,.12,.213),night),mass*.76);
 vec2 cell=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)))*229.;
 float st=step(.995,noise2(floor(cell)+.5));
 vec3 moon=normalize(vec3(.32-.00064*clock,.195+.09*sin(clock*.004),-.94));
 float md=length(d-moon);
 float lunar=cloud(d.xy*113.+d.z*8.);
 sky+=night*(vec3(.39,.57,.99)*exp(-md*11.)*.56+vec3(.85,.97,1.16)*(.74+lunar*.56)*(1.-smoothstep(.028,.0286,md)));
 float star=st*(1.-smoothstep(.04,.39,length(fract(cell)-.5)));
 sky+=night*night*star*smoothstep(.04,.36,y);
 sky+=vec3(1.,.66,.195)*(exp(-dist*9.)*.63+exp(-dist*26.)*.74)*(1.-night);
 sky=mix(sky,vec3(1.,.99,.815), (1.-smoothstep(.032,.034,dist))*(1.-smoothstep(.29,.6,night)));
 sky+=night*.066 *cloud(d.xz*9.+d.y*12.);
 float peak=cloud(d.xz*7.2)*.111-.029+cloud(d.xz*31.)*.026;
 peak*=smoothstep(.10,.56,dist);
 if(d.y<peak) sky=mix(horizon(),mix(vec3(.455,.346,.436),vec3(.08,.11,.165),night),.43+peak*3.);
 float nearHill=(cloud(d.xz*11.+2.)-.41)*.157;
 if(d.y<nearHill)sky=mix(horizon(),mix(vec3(.345,.30,.404),vec3(.06,.09,.142),night),.62);
 if(d.y<.002){
  float band=smoothstep(-.015,.002,d.y);
  vec3 farSea=mix(vec3(.362,.335,.389),vec3(.075,.151,.233),night);
  farSea+=vec3(.15,.211,.31)*exp(-abs(d.x-moon.x)*9.)*night*(.3+.7*noise2(vec2(d.x*54.,d.y*1230.)));
  sky=mix(farSea,sky,band);
 }
 if(region==0.)sky*=vec3(1.14,.96,.77);
 if(region==1.)sky=mix(sky,vec3(.96,.34,.24),.45*(1.-y));
 if(region==2.)sky*=vec3(.68,.51,.94);
 if(region==3.)sky=mix(sky,vec3(.17,.62,.97),.63);
 gl_FragColor=vec4(pow(max(sky,vec3(.0)),vec3(2.2)),1.);
}`;
const waterShader=common+shore+`
void main(){
 vec3 ray=normalize(w-cameraPosition);
 vec2 p=w.xz-valleyOffset;
 float d=length(w.xz-cameraPosition.xz);
 float edge=inland(p)+9.*(cloud(p*.13)-.5);
 float land=smoothstep(-1.,2.,edge);
 vec3 sea=mix(vec3(.025,.064,.104),vec3(.28,.39,.5),1.-night);
 float glint=pow(max(0.,dot(normalize(ray.xz),normalize(vec2(.32-.00064*clock,-.94)))),45.);
 sea+=glint*vec3(.34,.39,.48)*smoothstep(.38,.72,noise2(p*vec2(.08,.62)+clock*.4));
 sea+=vec3(.125,.193,.218)*exp(-abs(edge+4.)*.142);
 vec3 ground=vec3(.052,.073,.079)+vec3(.086,.096,.065)*cloud(p*.051);
 ground+=vec3(.14,.106,.069)*(1.-smoothstep(2.,22.,edge));
 vec2 city=streets(p);
 vec2 street=mod(city+20.,40.)-20.;
 float road=1.-smoothstep(2.8,4.2,min(abs(street.x),abs(street.y)));
 float urban=smoothstep(.12,.34,district(p))*smoothstep(8.,26.,edge);
 ground=mix(ground,vec3(.18,.175,.197),urban*road);
 float lamp=length(street-vec2(3.1,-3.1));
 vec3 amber=vec3(1.55,.78,.26);
 ground+=night*urban*amber*(.32*exp(-lamp*.14)+(1.-smoothstep(.36,1.55,lamp)));
 ground+=vec3(.19,.14,.091)*(1.-night);
 vec3 color=mix(sea,ground,land);
 color=mix(color,vec3(.147,.19,.27),smoothstep(240.,920.,d)*.88);
 vec3 farSea=mix(vec3(.362,.335,.389),vec3(.075,.151,.233),night);
 farSea+=vec3(.15,.211,.31)*exp(-abs(ray.x-.32+.00064*clock)*9.)*night*(.3+.7*noise2(vec2(ray.x*54.,ray.y*1230.)));
 color=mix(color,farSea,smoothstep(900.,1510.,d));
 gl_FragColor=vec4(pow(max(color,vec3(0.)),vec3(2.2)),1.);
}`;
export function atmosphere(scene){
 let seed=1237;
 const tex=new T.DataTexture(Uint8Array.from({length:256*256},()=>{
  seed=Math.imul(seed,1664525)+1013904223>>>0;return seed>>>24;
 }),256,256,T.RedFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
 const decorate=scenery(scene);
 const uniforms={region:{value:-1},seconds:{value:0},theme:{value:0},valleyOffset:{value:new T.Vector2()},sun:{value:new T.Vector3()},night:{value:0},grain:{value:tex},clock:{value:0}};
 const sky=new T.Mesh(new T.SphereGeometry(1680,42,20),new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader:skyShader,side:T.BackSide,depthWrite:false}));
 sky.renderOrder=-10;
 const water=new T.Mesh(new T.PlaneGeometry(4200,4200),new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:waterShader}));
 const buildings=town(uniforms);
 scene.add(buildings);
 water.rotation.x=-Math.PI/2;
 const light=new T.DirectionalLight(0xffbf81,3);
 light.castShadow=true;
 Object.assign(light.shadow.camera,{left:-51,right:51,top:47,bottom:-47,near:1,far:260});
 light.shadow.mapSize.set(2048,2048);
 light.shadow.bias=-.00019;light.shadow.normalBias=.032;
 const ambient=new T.HemisphereLight(0xffedee,0xb19cac,1.35);
 scene.add(sky,water,ambient,light,light.target);
 scene.fog=new T.FogExp2(0xffb995,.00355);
 const dusk=new T.Color(0xcc9081),blue=new T.Color(0x293b61);
 return (c,camera,world,now)=>{
  decorate(world,c,now);
  water.visible=world<2;buildings.visible=!highway&&world<2;
  uniforms.theme.value=world;uniforms.seconds.value=now*.001;
  const id=uniforms.region.value=c.look??-1;
  const n=id>=0?[.12,.31,1,0][id]:world===4?0:world===2?1:world===3?.36:1-T.MathUtils.smoothstep(c.time,810,1010);
  const sun=uniforms.sun.value.set(-.306,.112-.293*n,-.946).normalize();
  uniforms.night.value=n;uniforms.clock.value=c.time;
  sky.position.copy(camera.position);
  // Preview the summit panorama through the far tunnel mouth before crossing.
  const preview=T.MathUtils.smoothstep(c.index,count-58,count-13);
  uniforms.valleyOffset.value.set(portal.x*preview,portal.z*preview);
  water.position.set(c.x,highway?c.y-14:T.MathUtils.lerp(Math.max(0,c.y-179),c.y-179,preview),c.z);
  buildings.position.set(portal.x*preview,water.position.y,portal.z*preview);
  scene.fog.color.copy(dusk).lerp(blue,n);
  light.intensity=3.26*(1-clamp(n*1.7))+.87*n;
  light.color.set(0xffbf81).lerp(new T.Color(0x9abfff),n);
  const reach=c.shadowRange<100?32:51;
  const sc=light.shadow.camera;
  if(sc.right!==reach){
   Object.assign(sc,{left:-reach,right:reach,top:reach*47/51,bottom:-reach*47/51});
   sc.updateProjectionMatrix();
  }
  light.target.position.set(Math.round(c.x),Math.round(c.y),Math.round(c.z));
  light.position.copy(light.target.position).addScaledVector(sun,126);
  light.position.x+=n*(81-.06*c.time);
  light.position.y=c.y+23+36*n;
  ambient.intensity=1.48-.58*n;
  ambient.groundColor.set(0xb19cac).lerp(new T.Color(0x5e6483),n);
  ambient.color.set(0xffeeff).lerp(new T.Color(0x96ace1),n);
  scene.fog.density=(highway?[.004,.004,.005,.008,.004]:[.00355,.00355,.006,.023,.0035])[world];
  if(world===2){
   scene.fog.color.set(0x240d42);ambient.color.set(0xa98afa);light.color.set(0x3c92ff);
  }else if(world===3){
   scene.fog.color.set(0x057494);light.color.set(0x8cfff4);light.intensity=3.8;
   ambient.color.set(0x6cebea);ambient.intensity=1.9;
  }else if(world===4){
   scene.fog.color.set(0xffdeb1);light.position.y=c.y+116;
   light.color.set(0xfff5db);light.intensity=3.05;
  }
  if(id>=0){scene.fog.color.set([0xeeaf71,0xf3a18d,0x252047,0x83ceeb][id]);light.color.set([0xffcf90,0xff9251,0x9695ff,0xfffada][id])}
  return n;
 };
}
