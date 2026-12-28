import {staticCells} from './maps/static-cells.mjs?v=8ea934e8b0e3';
import {vergeMask,divider,cargo} from './ring-detail.mjs?v=8ea934e8b0e3';
import {reflective} from './surfaces.mjs?v=8ea934e8b0e3';
import * as T from 'three';
import {buildCity} from './city.mjs?v=8ea934e8b0e3';
import R from '../vendor/rapier/rapier.mjs';
import {body} from './traffic-body.mjs?v=8ea934e8b0e3';
import {climate} from './climate.mjs?v=8ea934e8b0e3';
import {regions,zone} from './maps/regions.mjs?v=8ea934e8b0e3';
import {classic} from './maps/routes.mjs?v=8ea934e8b0e3';
import {waterfront} from './maps/strait.mjs?v=8ea934e8b0e3';
import {country} from './maps/country.mjs?v=8ea934e8b0e3';
import {roadside,fixedBox} from './maps/ring.mjs?v=8ea934e8b0e3';
import {heightAt,tiles,xyz,faces,tags,guards,tileKey} from './maps/atlas.mjs?v=8ea934e8b0e3';
import {list,roads,nodes,pose,half,rail,pavement,nearestRoad,junction,district,projectPeak,ease} from './maps/routes.mjs?v=8ea934e8b0e3';

const pi=Math.PI,V=T.Vector3,rand=i=>{const n=Math.sin(i*12.568)*17278.393;return n-Math.floor(n)};

// Indexed surface shared with Rapier. Attach lane coordinates to the same triangle,
// including junctions, so there is never a second piece of asphalt underneath.
function surface(t,road,ground,group){
 const edges=[],fields=[],map=new Map(),pts=[],idx=[];
 for(const i of t.tris){
  const code=tags[i/3];
  if(!code){
   for(let j=i;j<i+3;j++){
    const k=faces[j]*3;
    if(!map.has(k)){map.set(k,pts.length/3);pts.push(xyz[k],xyz[k+1],xyz[k+2])}
    idx.push(map.get(k));
   }
   continue;
  }
  const a=faces[i]*3,b=faces[i+1]*3,f=faces[i+2]*3;
  const x=(xyz[a]+xyz[b]+xyz[f])/3,z=(xyz[a+2]+xyz[b+2]+xyz[f+2])/3;
  const p=pavement(x,z),w=half(p.r,p.s);
  const lanes=p.r.loop?(p.s<p.r.south?3:2):['cadde','bulvar'].includes(p.r.name)?2:1;
  const style=code===100?0:p.r===roads.toprak?-1:junction(p.r,p.s)?4:
   [roads.kule,roads.yokus].includes(p.r)?-2:[roads.neon1,roads.neon2].includes(p.r)?-3:
   [roads.koy,roads.bag].includes(p.r)?-4:lanes;
  for(const k of [a,b,f]){
   const u=xyz[k]-p.x,v=xyz[k+2]-p.z;
   edges.push(xyz[k],xyz[k+1],xyz[k+2]);
   fields.push(v*p.dx-u*p.dz,p.s+u*p.dx+v*p.dz,w,style);
  }
 }
 for(const [positions,m] of [[pts,ground],[edges,road]])if(positions.length){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  if(m===ground)g.setIndex(idx);
  else g.setAttribute('lane',new T.Float32BufferAttribute(fields,4));
  const uv=[];
  for(let j=0;j<positions.length;j+=3)uv.push(positions[j]/6,positions[j+2]/6);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const o=new T.Mesh(g,m);o.receiveShadow=true;group.add(o);
 }
}
function surfacesFor({material,images,cityShade,rain}){
 function cityLight(s){
  if(!classic)return;
  s.uniforms.cityOcclusion={value:cityShade};
  s.fragmentShader='uniform sampler2D cityOcclusion;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 groundPos=vMapUv*6.;
   if(groundPos.x>1320.&&groundPos.x<2080.&&groundPos.y>1130.&&groundPos.y<1595.){
    float baked=texture2D(cityOcclusion,(groundPos-vec2(1200.,1024.))/vec2(1024.,682.6667)).r;
    outgoingLight*=mix(vec3(.32,.36,.46),vec3(1.42,1.34,1.2),baked*baked);
   }
   #include <opaque_fragment>
  `);
 }
 const road=material('road',{side:T.DoubleSide,normalScale:new T.Vector2(.34,.34),roughness:.74},s=>{
  cityLight(s);
  s.vertexShader='attribute vec4 lane;varying vec4 route;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroute=lane;');
  s.fragmentShader='varying vec4 route;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 a=route.xy;
   float w=route.z,lanes=round(route.w);bool nightlife=lanes==-3.;
   float sand=texture2D(map,vMapUv*2.6).r,stone=texture2D(map,vMapUv*.72).r;
   float wet=${rain?1:0}.*smoothstep(.28,.58,.22*sin(a.y*.2)+.23*sin(a.x*1.8+a.y*.1)+.13+stone);
   float pitch=(w-.36)/max(lanes,1.);
   float across=abs(a.x);
   float d=abs(mod(across,pitch)-pitch*.5);
   float rut=1.-smoothstep(.09,.39,abs(d-1.));
   vec3 tar=vec3(.119,.111,.107)*(.49+min(1.4,sand*4.4+stone*2.))*(1.-.28*rut-.21*wet);
   float crack=abs(mod(a.y+.057*sin(8.*a.x)+a.x*.21+stone*.35,46.)-23.);
   tar*=.55+.45*smoothstep(.001,.034,crack);
   float repair=smoothstep(.82,.9,sin(a.y*.29))*step(abs(a.x-1.9),1.45);
   tar*=1.-.24*repair;
   float aa=clamp(fwidth(a.x),.012,.21);
   float stripe=1.-smoothstep(.05,.063+aa,pitch*.5-d);
   float edge=1.-smoothstep(.06,.075+aa,abs(across-w+.36));
   float centre=1.-smoothstep(.042,.065+aa,abs(across-.095));
   float mark=max(edge,max(centre,stripe*step(mod(a.y,9.),3.)*step(.5,across)));
   if(lanes<0.)tar=vec3(.42,.194,.073)*(.52+2.4*stone+2.5*sand)*(1.-.27*rut);
   if(lanes==-2.){
    vec2 cell=a*vec2(3.,5.);cell.x+=mod(floor(cell.y),2.)*.5;
    vec2 seam=abs(fract(cell)-.5);
    tar=vec3(.31,.26,.19)*(.7+stone+sand)*(.52+.48*(1.-smoothstep(.38,.51,max(seam.x,seam.y))));
   }
   if(lanes==-3.){lanes=1.;tar=vec3(.045,.051,.069)*(.73+stone);wet=.95;}
   if(lanes==-4.)tar=mix(vec3(.194,.18,.15)*(stone+1.),vec3(.56,.46,.322)*(.55+stone),smoothstep(w-.59,w-.46,across));
   if(lanes==0.)tar=vec3(.42,.382,.32)*(.72+stone)*(.68+.32*step(.032,min(fract(vMapUv.x*4.),fract(vMapUv.y*4.))));
   if(lanes>0.&&lanes<4.)tar=mix(tar,across<.33?vec3(.93,.57,.1):vec3(.8,.79,.68),mark*.94);
   vec2 pos=vMapUv*6.;
   if(${classic?'true':'false'}&&pos.x>1339. &&pos.x<2061.&&pos.y>1138.&&pos.y<1582.){
    vec2 q=mod(pos-vec2(1350.,1150.)+vec2(87.5,70.),vec2(175.,140.))-vec2(87.5,70.);
    bool vertical=abs(q.x)<abs(q.y);
    float span=vertical?abs(q.x):abs(q.y),s=vertical?q.y:q.x;
    float width=vertical&&abs(pos.x-1700.)<9.?8.:6.;
    float along=abs(s)-(!vertical&&abs(pos.x-1700.)<19.?2.:0.);
    if(span<width-.4&&along>8.&&along<11.4&&fract(span*.86)<.54)tar=mix(tar,vec3(.73,.70,.56),.83);
    if(span<width-.25&&along>12.&&along<12.4)tar=vec3(.74,.7,.61);
    if(along>12.&&span>width-.55&&span<width)tar*=.44+.44*smoothstep(.02,.105,fract(s*1.42));
    if(along>12.&&span>width-.86&&span<width-.12&&mod(s,18.)<1.4)tar*=.23+.38*step(.61,fract(s*12.));
    float ring=length(vec2(span-2.1,mod(s+20.,40.)-20.));
    if(ring<.44)tar=vec3(.04,.035,.034)*(.7+.44*step(.45,fract(ring*15.)));
    if(lanes==0.){
     float joints=step(.044,fract(s*.89))*step(.034,fract(span*.83));
     tar=vec3(.43,.362,.254)*(.73+stone*1.65)*(.55+.45*joints);
    }
    float pocket=length(vec2(span-width-1.28,mod(s+10.,20.)-10.));
    if(span>width-1.)tar*=.63+.37*smoothstep(.1,1.62,pocket);
    float band=abs(span-width+.2);
    if(along>11.&&band<1.6){
     vec2 q=pos*8.;
     float r=fract(sin(dot(floor(q),vec2(42.19,23.66)))*4537.);
     float litter=(.6+.4*cos(1.2*s)+.2*sin(4.3*s))*(1.-smoothstep(.12,1.52,band));
     vec2 leaf=fract(q)-.5;
     leaf.y+=leaf.x*(r-.5)*1.7;
     float mask=(1.-smoothstep(.28,.48,length(leaf*vec2(.86,1.4))))*step(1.-litter*.84,r);
     tar=mix(tar*(1.-.47*litter),mix(vec3(.25,.071,.013),vec3(.81,.45,.073),fract(r*13.)),mask);
    }
   }
   if(!${classic?'true':'false'}&&pos.y>900.&&pos.y<2318.&&abs(pos.x-min(680.,600.+(pos.y-900.)/15.))<9.01){
    float along=dot(pos-vec2(600.,900.),normalize(vec2(1.,15.)));
    float span=abs(dot(pos-vec2(600.,900.),normalize(vec2(-15.,1.))));
    float crossDist=min(abs(abs(along-1163.)-12.),min(abs(abs(along-301.)-12.),abs(abs(along-601.36)-12.)));
    if(crossDist<1.66&&fract(span*.96)<.53)tar=mix(tar,vec3(.74,.71,.62),.79);
    if(crossDist>2.3&&crossDist<2.64&&span<8.7)tar=mix(tar,vec3(.78,.75,.65),.7);
   }
   diffuseColor.rgb=tar;
  `).replace('#include <roughnessmap_fragment>', rain?'float roughnessFactor=lanes<1.?.68:mix(.29,.14,wet);':'float roughnessFactor=lanes<1.?.87:mix(.81,.4,wet);');
 });
 if(!classic){
  const base=road.onBeforeCompile;
  road.onBeforeCompile=function(s,r){
   base.call(this,s,r);
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    if(nightlife){
     float line=abs(abs(a.x)-3.15)+.14*sand;
     float glint=exp(-1.44*line)*(.4+.64*stone)*(.65+.35*sin(a.y*.49));
     vec3 hue=mix(vec3(.06,.37,1.),vec3(1.,.04,.28),smoothstep(-.35,.35,sin(a.y*.224)*sign(a.x)));
     outgoingLight+=hue*glint;
    }
    #include <opaque_fragment>`);
  };
 }
 reflective(road,rain?'(.42+.38*wet)*step(1.,lanes)':'(.36*wet*step(1.,lanes))');
 const ground=material('grass',{side:T.DoubleSide,normalScale:new T.Vector2(.38,.38)},s=>{
  cityLight(s);
  s.uniforms.rock={value:images.stonediff};s.uniforms.leaf={value:images.leafdiff};
  s.uniforms.wall={value:images.walldiff};s.uniforms.verge={value:classic?null:vergeMask()};
  s.vertexShader='varying vec3 place;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplace=position;');
  s.fragmentShader='uniform sampler2D rock,leaf,wall,verge; varying vec3 place;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 p=place.xz;
   vec3 grass=texture2D(map,vMapUv).rgb;
   vec3 c=grass*vec3(1.16,.93,.59)+vec3(.074,.071,.022);
   float border=23.*sin(p.x*.022)+17.*sin(p.y*.05+p.x*.043);
   if(${classic?'true':'false'}){
   float forest=(1.-smoothstep(724.,921.,p.y+border))*(1.-smoothstep(1450.,1730.,p.x+border));
   float mountain=(1.-smoothstep(715.,867.,p.y+border))*smoothstep(1430.,1730.,p.x+border);
   c=mix(c,texture2D(leaf,vMapUv*1.4).rgb*.74,forest);
   vec3 cliff=texture2D(rock,vMapUv+vec2(.19,.24)*place.y).rgb*.93+vec3(.12,.10,.08);
   cliff*=.71+.29*smoothstep(.0,.14,fract(place.y*.87+cliff.r));
   c=mix(c,cliff,mountain);
   float furrow=p.x*.48+p.y*.14;
   float field=(1.-smoothstep(485.,650.,p.x))*smoothstep(685.,825.,p.y)*(1.-smoothstep(1460.,1510.,p.y));
   float straw=.5+.5*cos(furrow*6.2832)*(1.-smoothstep(.12,.7,fwidth(furrow)));
   c=mix(c,vec3(.51,.306,.081)*(.52+.42*straw+1.4*grass.r),field);
   if(place.y<4.2)c=mix(vec3(.54,.39,.219),vec3(.81,.67,.45),grass.g);
   if((p.x>1320.&&p.x<2080.&&p.y>1130.&&p.y<1595.)||(p.x>2390.&&p.x<3160.&&p.y>1290.&&p.y<1610.)||distance(p,vec2(2490.,190.))<50.)c=.17+texture2D(wall,vMapUv).rgb*.43;
   if(p.x>1320.&&p.x<2080.&&p.y>1130.&&p.y<1595.){
    vec2 seam=fract(p*.69);
    float grout=smoothstep(.004,.035,min(seam.x,seam.y));
    c=(.12+texture2D(wall,vMapUv*1.44).rgb*.89)*vec3(1.18,1.,.85)*(.67+.33*grout);
    if(p.x>1543.&&p.x<1680.&&p.y>1446.&&p.y<1556.){
     float radius=distance(p,vec2(1614.,1500.));
     c*=mix(vec3(.89,.61,.43),vec3(1.35,1.26,1.),step(.17,fract(radius*.17)));
    }
   }
   }else{
    if(p.x>0.&&p.x<1200.&&p.y>650.&&p.y<2450.){
     vec3 mask=texture2D(verge,vec2(p.x,p.y-650.)/vec2(1280.,1800.)).rgb;
     vec3 meadow=(.42+grass.r*1.62)*mix(vec3(.085,.126,.026),vec3(.265,.243,.06),smoothstep(.08,.48,grass.g));
     vec3 track=(.66+grass.g)*vec3(.126,.114,.089);
     float ribbon=mask.r-mask.g;
     c=mix(c,mix(meadow,mask.r>.8?track:meadow*.25,smoothstep(.1,.38,ribbon)),mask.r);
    }
    float mainSt=p.x<401.?1700.-(p.x-230.)*.61:p.x<585.?1596.-(p.x-401.)*.42:p.x<777.?1519.-(p.x-585.)*.29:p.x<978.?1463.-(p.x-777.)*.167:1429.+max(0.,p.x-1056.)*.18;
    float works=p.x<748.?2102.-.127*(p.x-350.):p.x<912.?2049.-(p.x-748.)*.72:1931.-(p.x-912.)*1.56;
    if((p.x>332.&&p.x<1060.&&abs(p.y-works)<39.)||(p.y>=903.&&p.y<2300.&&abs(p.x-min(680.,600.+(p.y-900.)/15.))<30.)||(p.x>210.&&p.x<1200.&&abs(p.y-mainSt)<34.)){
     vec2 joint=abs(fract(p*.8)-.5);
     c=(vec3(.19,.17,.15)+texture2D(wall,vMapUv).rgb*.44)*(.68+.32*smoothstep(.005,.033,.5-max(joint.x,joint.y)));
    }
    vec3 crag=texture2D(rock,vMapUv+vec2(.07,.18)*place.y).rgb;
    c=mix(c,crag*.69+.08,smoothstep(2440.,2620.,p.x)*(1.-smoothstep(720.,1010.,p.y)));
    float japan=smoothstep(2250.,2650.,p.x)*(1.-smoothstep(800.,1200.,p.y));
    c*=mix(vec3(1.32,.94,.61),vec3(.81,1.06,.95),smoothstep(1040.,1360.,p.x));
    c=mix(c,c*vec3(1.48,1.26,.76)+.08,smoothstep(2480.,2800.,p.x)*(1.-japan));
    if(p.x>2640.&&p.y>1000.){
     vec3 weights=pow(abs(inverseTransformDirection(vNormal,viewMatrix)),vec3(3.));
     weights/=max(.0001,dot(weights,vec3(1.)));
     vec3 rockTiles=texture2D(rock,place.zy*.144).rgb*weights.x+texture2D(rock,place.xy*.144).rgb*weights.z+texture2D(rock,place.xz*.144).rgb*weights.y;
     float contour=.63+.28*smoothstep(.0,.23,fract(place.y*.52+rockTiles.g*.61));
     vec3 clifftop=(vec3(.037,.035,.032)+rockTiles*vec3(.71,.8,.85))*contour;
     vec3 herbs=(grass*.71+.092)*vec3(.84,1.09,.57);
     c=mix(c,mix(clifftop,herbs,smoothstep(.46,.9,weights.y)*smoothstep(4.,12.,place.y)),smoothstep(2640.,2800.,p.x)*smoothstep(1000.,1150.,p.y));
    }
    if(place.y<3.)c=mix(vec3(.66,.47,.29),c,smoothstep(.1,3.,place.y));
   }
   diffuseColor.rgb=c;
  `);
 });
 return {road,ground};
}
function label(text,color='#15544d'){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const g=canvas.getContext('2d');g.fillStyle=color;g.fillRect(0,0,512,128);
 g.strokeStyle='#fff6d8';g.lineWidth=5;g.strokeRect(6,6,500,116);
 g.fillStyle='#fff8e8';g.font='bold 58px Arial';g.textBaseline='middle';g.textAlign='center';g.fillText(text,256,67,475);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map});
}
export async function landscape(kit,trees,fog,sun){
 const city=classic?await buildCity(kit,trees):()=>{};
 const {material,root,images}=kit,{road,ground}=surfacesFor(kit);
 const solids=[];
 const blocks=new Map(),pose3=new T.Object3D(),batches=new Map();
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),cone=new T.CylinderGeometry(.56,1,1,16),ball=new T.DodecahedronGeometry(1,1);
 const slat=new T.PlaneGeometry(1,1),sail=new T.ConeGeometry(1,1,4).rotateY(pi/4);
 const materialRock=material('stone',{roughness:.91});
 const stone=material('wall',{roughness:.86}),metal=material('wall',{metalness:.42,roughness:.54}),brick=material('brick',{}),light=new T.MeshBasicMaterial({toneMapped:false});
 const facade=material('wall',{},s=>{
  s.vertexShader='varying vec3 block;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   block=(position+.5)*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`);
  s.fragmentShader='varying vec3 block;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 t=fract(vec2((block.x+block.z)/3.,block.y/3.3));
   float glass=step(.16,t.x)*step(t.x,.86)*step(.29,t.y)*step(t.y,.89);
   vec3 glassColor=mix(vec3(.023,.053,.08),vec3(.25,.34,.4),t.y);
   if(${classic?'false':'true'}){
    float curtain=step(.52,fract(sin(dot(floor(vec2((block.x+block.z)/3.,block.y/3.3)),vec2(78.13,16.25)))*6812.));
    glassColor=mix(glassColor,vec3(.58,.37,.18),.56*curtain);
    glass*=smoothstep(.012,.04,abs(t.x-.51));
   }
   if(block.y<3.3)glassColor*=vec3(2.7,1.8,.94);
   diffuseColor.rgb=mix(diffuseColor.rgb*(.71+.29*step(.058,t.y)),glassColor,glass);
  `);
 });
 const acoustic=material('wall',{roughness:.76},s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float grain=texture2D(map,vMapUv*vec2(2.,1.)).r;
   float ribs=.5+.5*sin(vMapUv.y*144.);
   outgoingLight+=vec3(.052,.09,.122)*(.62+1.64*grain+.16*ribs);
   #include <opaque_fragment>`);
 });
 const tower=material('wall',{metalness:.34,roughness:.28,envMapIntensity:.57,normalMap:null},s=>{
  const inputs='varying vec3 pane,building; varying float phase;\n';
  s.vertexShader=inputs+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pane=(position+.5)*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   building=(instanceMatrix*vec4(position,1.)).xyz;
   phase=fract(instanceMatrix[3].x*.017);
  `);
  s.fragmentShader=inputs+s.fragmentShader.replace('#include <opaque_fragment>',`
   float dist=distance(cameraPosition,building);
   vec2 cell=vec2((pane.x+pane.z)/(1.64+phase),pane.y/3.26);
   vec2 edge=abs(fract(cell)-.5);
   vec2 aa=min(fwidth(cell)*.46,vec2(.18));
   vec2 windowMask=1.-smoothstep(vec2(.465,.38)-aa,vec2(.475,.395)+aa,edge);
   float on=step(.961,fract(sin(dot(floor(cell),vec2(2.13,7.98))+phase)*3728.));
   vec3 sky=mix(vec3(.032,.063,.102),vec3(.19,.33,.47),smoothstep(0.,92.,pane.y));
   sky+=vec3(.104,.073,.053)*sin(pane.y*.2+phase*11.)*.33;
   vec3 paneColor=sky+min(outgoingLight*.28,vec3(.4))+on*vec3(.91,.42,.078);
   vec3 frame=min(outgoingLight*.46,vec3(.25))+.084;
   outgoingLight=mix(frame,paneColor,windowMask.x*windowMask.y);
   outgoingLight=mix(outgoingLight,vec3(.34,.315,.29),.35*smoothstep(155.,495.,dist));
   #include <opaque_fragment>`);
 });
 const steel=0x374657,white=0xf8e5c8,red=0xc53e24,orange=0xff922f;
 function group(x,z){
  const id=tileKey(x,z);
  if(!blocks.has(id)){const o=new T.Group();root.add(o);blocks.set(id,o)}
  return blocks.get(id);
 }
 const distant=new Map(),plain=new T.MeshLambertMaterial({color:0x93835e,side:T.DoubleSide});
 for(const t of tiles.values()){
  surface(t,road,ground,group(t.x,t.z));
  const g=new T.BufferGeometry(),pts=[];
  for(const i of t.tris)for(let j=i;j<i+3;j++){
   const k=faces[j]*3;
   pts.push(xyz[k],xyz[k+1],xyz[k+2]);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();
  const hill=new T.Mesh(g,plain);hill.visible=false;hill.matrixAutoUpdate=hill.matrixWorldAutoUpdate=false;root.add(hill);distant.set(t.id,hill);
 }
 const landmarks=new T.Group();root.add(landmarks);
 let far=false,custom=false;
 function add(g,m,color,x,y,z,w,h,l,rot=0,rx=0,rz=0){
  // Solid walls use the dimensions and transform of the visible building.
  if(!custom&&g===cube&&(m===facade||h>=2.9&&w>=10&&l>=3||h>=6&&w>=1&&l>=4&&l<5)){
   const a=pavement(x,z);
   if(a.dist>half(a.r,a.s)+.7){
    const rotY=new T.Quaternion().setFromAxisAngle(new V(0,1,0),rot);
    solids.push(R.ColliderDesc.cuboid(w/2,h/2,l/2).setTranslation(x,y,z).setRotation(rotY).setFriction(.32));
   }
  }
  const parent=far?landmarks:group(x,z),key=parent.id+'/'+m.id+'/'+g.id;
  if(!batches.has(key))batches.set(key,{parent,g,m,parts:[]});
  pose3.position.set(x,y,z);pose3.rotation.set(rx,rot,rz,'YXZ');pose3.scale.set(w,h,l);pose3.updateMatrix();
  const part={matrix:pose3.matrix.clone(),color:new T.Color(color)};
  batches.get(key).parts.push(part);return part;
 }
 const box=(...a)=>add(cube,stone,...a);
 function beam(a,b,w,col,m=metal){
  const dir=new V().subVectors(b,a);
  const o=add(cube,m,col,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,w,dir.length(),w);
  pose3.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize());pose3.updateMatrix();o.matrix.copy(pose3.matrix);
 }
 
 function sign(p,text,dir=1,color){
  const mesh=new T.Mesh(slat,label(text,color));
  mesh.position.set(p.x,p.y+3.27,p.z);mesh.rotation.y=-p.heading+(dir<0?pi:0);
  mesh.scale.set(5.8,1.45,1);group(p.x,p.z).add(mesh);
  box(steel,p.x,p.y+1.12,p.z,.16,3.68,.16);
 }
 if(classic)for(const n of nodes){
  for(const a of n.arms)for(const dir of [-1,1]){
   const r=a.r,s=a.s-43*dir;
   if(!r.loop&&(s<0||s>r.length))continue;
   const other=n.arms.find(p=>p!==a);
   const side=other.s<other.r.length*.5?1:-1;
   const right=(a.dx*other.dz-a.dz*other.dx)*side*dir>0;
   const local=other.r.name!=='cadde'&&district(other.r,other.s)==='Şehir';
   const name=local?(n.z>=1430?'Meydan':n.x>1700?'Sanayi':n.x<1700?'Çınarlı':'Merkez'):other.r.name==='toprak'?'Toprak yol':district(other.r,other.s);
   const text=right?name+'  ↗':'↖  '+name;
   sign(pose(r,s,dir*(half(r,s)+(local?1.12:3.8))),text,dir);
  }
 }
 const centre=guards.filter(t=>t.a.r===roads.bulvar&&t.median);
 const lawn=material('grass',{color:0x94a84a});
 for(const [i,{a,b}] of centre.entries()){
  const mid=pose(a.r,a.s+2);
  for(const d of [-.35,.35]){
   const p=pose(a.r,mid.s,d);
   add(cube,stone,0xdcd3b9,p.x,p.y+.127,p.z,.136,.28,4.02,-mid.heading,Math.atan(mid.slope));
  }
  add(cube,lawn,0xb6d869,mid.x,mid.y+.145,mid.z,.58,.16,4.01,-mid.heading,Math.atan(mid.slope));
  for(let j=0;j<4;j++){
   const v=pose(a.r,a.s+.5+j);
   if(i%4!==1||j===0)tree({...v,y:v.y-.12},i%3?7:5,i+j,.83+rand(i+j)*.37,1.2);
  }
  for(const dir of [1,-1])if(dir===1?centre[i-1]?.b.s!==a.s:centre[i+1]?.a.s!==b.s){
   const v=dir===1?a:b;
   add(tube,stone,0xe9dcb6,v.x,v.y+.123,v.z,.414,.28,.414);
  }
 }
 const concrete=divider();
 for(const {a,b,median} of guards){
  if(!classic&&median&&a.r===roads.halka&&zone(a)===0){
   const p=pose(a.r,a.s+2),yaw=-p.heading,grade=Math.atan(p.slope);
   add(concrete,stone,0xe1dbcd,p.x,p.y,p.z,1,1,1,yaw,grade);
   add(cube,stone,0x756f62,a.x,a.y+.38,a.z,.26,.83,.059,yaw,grade);
   if(a.s%12===0){
    add(cube,metal,0x242c31,p.x,p.y+.706,p.z,.38,.223,.254,yaw,grade);
    add(cube,light,0xffb02e,p.x,p.y+.71,p.z,.393,.142,.27,yaw,grade);
   }
   if(Math.sin(a.s*.045)>.63)for(const j of [-1,0,1]){
    const q=pose(a.r,p.s+j);
    tree({...q,y:q.y+.38},a.s%8?1:4,a.s+j,1.06+rand(a.s+j)*.5,.94);
   }
   continue;
  }
  if(median&&a.r===roads.bulvar)continue;
  const p=new V(a.x,a.y+.54,a.z),q=new V(b.x,b.y+.54,b.z);
  if(!classic&&a.r===roads.halka&&zone(a)===3&&median){
   const m=pose(a.r,a.s+2);
   add(concrete,stone,0xb9b2a1,m.x,m.y,m.z,1,1,1,-m.heading,Math.atan(m.slope));
   if(a.s%16===0)add(cube,light,0xf9ddc2,a.x,a.y+.63,a.z,.384,.158,.118,-a.heading);
   continue;
  }
  if(!classic&&zone(a)===3&&(a.r===roads.kiyi||a.r===roads.halka))beam(p,q,.215,0xe5edf1,metal);
  else beam(p,q,median?.68:.29,classic?(median?0x9e9992:0xbcbbb3):regions[zone(a)].rail);
  box(steel,a.x,a.y+.31,a.z,.14,.93,.14);
  if(!median&&(classic||zone(a)!==3))add(cube,light,orange,a.x,a.y+.78,a.z,.21,.13,.19);
 }
 function tree(p,id,i,h,spread=1){
  trees.plant(tileKey(p.x,p.z),p,h,id,rand(i)*pi*2,spread);
 }
 if(classic)for(const r of list)for(let s=8;s<r.length;s+=8){
  if(r.loop&&s<=4350)continue;
  const area=district(r,s),w=half(r,s);
  for(const side of [-1,1]){
   const i=s+side*39;
   if(area==='Orman'||area==='Otoyol'||area==='Kasaba'&&rand(i)<.38){
    const forest=area==='Orman';
    for(let k=0;k<(forest?4:1);k++){
     const p=pose(r,s+rand(i+k)*4,side*(w+(forest?1.2:5)+rand(i+15*k)*(forest?1.4:9)+k*6));
     const a=nearestRoad(p.x,p.z);
     if(a.dist<half(a.r,a.s)+.9||junction(r,s,6))continue;
     p.y-=1;
     tree(p,forest?(k%3===2?9:6+(s/8+k)%3):Math.floor(rand(i)*9),i+k,forest?12+rand(i)*7:10+rand(i)*9,forest?1.8:1);
     if(forest&&k<3){
      const q=pose(r,s+4,side*(w+3+k*4));q.y-=.6;
      tree(q,6+k,i-3,4+rand(i)*3,1.6);
     }
    }
   }
   if(area==='Otoyol'&&s%56===0&&!junction(r,s,6)){
    const p=pose(r,s,side*(w+1));
    box(steel,p.x,p.y+5,p.z,.21,11,.21);
    box(steel,p.x+side*p.dz*1.85,p.y+10.42,p.z-side*p.dx*1.85,4,.16,.36,-p.heading);
   }
   if(area==='Dağ'&&Math.abs(s-projectPeak)>62&&!junction(r,s,10)){
    const p=pose(r,s,side*(w+5+rand(i)*4));
    if(side*p.dx<0&&!(p.x>1980&&p.x<2340)){
     const count=3+Math.floor(rand(i)*5);
     for(let k=0;k<count;k++)add(ball,materialRock,0xbfae99,p.x-side*p.dz*k*.66,p.y+1.86*k,p.z+side*p.dx*k*.66,4.8,1.85,6.4,rand(i+k)*2,.07,.12);
    }
    else if(!rail(r,s)){
     const post=pose(r,s,side*(w+.5));box(white,post.x,post.y+.31,post.z,.11,.94,.11);
    }
   }
  }
 }
 // Atlantic frontage. Leave the outer promenade open to the sea.
 const ring=roads.halka;
 const water=new T.Mesh(new T.PlaneGeometry(7200,3600),new T.ShaderMaterial({
  uniforms:{time:kit.clock},vertexShader:'varying vec3 sea;void main(){sea=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(sea,1.);}',
  fragmentShader:`varying vec3 sea;uniform float time;
  void main(){
   vec3 d=normalize(sea-cameraPosition);
   float ripple=sin(sea.z*2.3+sin(sea.x*.52+time)*2.+time)+sin(sea.z*5.1+sea.x*.96+time*2.);
   float glint=pow(max(.0,1.-abs(d.x-.24+ripple*.022)),18.);
   vec3 ocean=mix(vec3(.015,.23,.31),vec3(.55,.38,.25),smoothstep(.953,1.,1.+d.y));
   if(sea.x>2640.&&sea.z>1000.)ocean=mix(vec3(.015,.35,.42),vec3(.043,.24,.36),smoothstep(.82,1.,1.+d.y));
   gl_FragColor=vec4(ocean+vec3(1.,.84,.52)*glint*pow(max(.0,ripple*.5),5.)+.037*ripple,1.);
  }`}));
 water.rotation.x=-pi/2;water.position.set(1720,0,classic?2630:1180);root.add(water);
 const lamps=[0,1,2].map(()=>{const l=new T.PointLight(0xffe1ad,0,14);root.add(l);return l});
 let tunnelLights=()=>{for(const l of lamps)l.intensity=0};
 if(classic){
 function palm(p,i){
  const h=9+rand(i)*6;
  const a=new V(p.x,p.y-.97,p.z),b=new V(p.x+rand(i)*2-1,p.y+h,p.z);
  beam(a,b,.38,0x8c6139,stone);
  for(let j=0;j<12;j++){
   const t=j*pi/6+i,r=3.2+rand(i+j)*2;
   const q=new V(b.x+Math.cos(t)*r,b.y+1+Math.cos(j*4.2)*1.5,b.z+Math.sin(t)*r);
   const col=[0x68752b,0x394e24,0x7e842b][j%3];
   for(let k=0;k<5;k++){
    const w=(k+.5)/5,l=Math.sin(pi*w)*1.1+.13;
    add(ball,stone,col,b.x+(q.x-b.x)*w,b.y+(q.y-b.y)*w+Math.sin(w*pi)*1.32,b.z+(q.z-b.z)*w,.75,.14,l*.59,-t,0,.65*Math.cos(w*pi));
   }
  }
 }
 for(let s=ring.south+6;s<ring.length-32;s+=23){
  if(Math.abs(s-5530)<15||junction(ring,s,10))continue;
  for(const side of [-1,1])palm(pose(ring,s,side*12),s+side);
 }
 far=true;
 const beacon=pose(ring,5530,-89);
 const {x:bx,z:bz}=beacon;
 for(let i=0;i<62;i++){
  const p=pose(ring,5530+rand(i)*6,-10-i*1.33);
  add(ball,materialRock,0x645e57,p.x,rand(i)*1.4,p.z,4,2.3,4.6,i);
 }
 for(let i=0;i<6;i++)add(cone,stone,i%2?red:white,bx,3.2+i*6,bz,5-i*.42,6.1,5-i*.42);
 add(tube,metal,steel,bx,36.6,bz,5,.8,5);
 add(tube,light,0xffedaf,bx,39,bz,3,4,3);
 add(sail,metal,red,bx,43,bz,5,4,5);
 // Hillside tunnel and observation platform.
 far=false;
 const tunnel=[];
 for(let s=0;s<roads.dag.length;s+=4){
  const a=pose(roads.dag,s);
  if(a.x<2000||a.x>2320)continue;
  tunnel.push(s);
  for(const d of [-6,6]){
   const p=pose(roads.dag,s,d);
   box(0x797471,p.x,p.y+3,p.z,1.2,8,4.48,-a.heading);
   for(const h of [.5,1.5,4.45]){
    const ends=[-2,2].map(t=>{
     const q=pose(roads.dag,s+t,d*.89);return new V(q.x,q.y+h,q.z);
    });
    beam(...ends,h===1.5?.09:.22,h===1.5?0xe19a37:steel,h===1.5?light:metal);
   }
   const q=pose(roads.dag,s,d*.6);
   box(steel,q.x,q.y+5.93,q.z,.5,.28,4.5,-a.heading);
   if(s%8===0)add(cube,light,0xffecc2,q.x,q.y+5.68,q.z,.51,.25,3.5,-a.heading);
  }
  box(0x686262,a.x,a.y+7.8,a.z,14,2.8,4.53,-a.heading);
  const radius=8+rand(s)*9;
  add(ball,materialRock,0x887b67,a.x,a.y+8.7+radius,a.z,14,radius,8,s*.33);
 }
 for(const s of [tunnel[0],tunnel.at(-1)]){
  const p=pose(roads.dag,s);
  box(0x9c9389,p.x,p.y+8.42,p.z,21,4.4,6,-p.heading);
  for(const side of [-1,1]){
   const q=pose(roads.dag,s,side*7.9);
   box(0xb1a99c,q.x,q.y+2.6,q.z,5.2,10,5.9,-p.heading);
   for(let k=0;k<8;k++){
    const f=pose(roads.dag,s,side*5.72);
    box(k%2?0xffb52a:0x262633,f.x,f.y+k*.49+.25,f.z,.85,.5,6.13,-p.heading);
   }
  }
 }
 tunnelLights=function(a){
  const shaft=a.r===roads.dag&&a.s>tunnel[0]-16&&a.s<tunnel.at(-1)+16;
  for(let i=0;i<3;i++){
   const s=8*(Math.round(a.s/8)+i-1);
   const lamp=lamps[i];
   lamp.intensity=shaft&&s>=tunnel[0]&&s<=tunnel.at(-1)?88:0;
   if(lamp.intensity){
    const p=pose(roads.dag,s);
    lamp.position.set(p.x,p.y+5.1,p.z);
   }
  }
 }
 const peak=pose(roads.dag,projectPeak,-28);
 function lattice(x,y,z,h,col,span){
  for(let i=0;i<4;i++)for(let j=0;j<10;j++){
   const pt=(k,n)=>new V(x+Math.cos(pi*.5*k)*span*(1-.06*n),y+n*h*.1,z+Math.sin(pi*.5*k)*span*(1-.06*n));
   beam(pt(i,j),pt(i,j+1),.45,col);beam(pt(i,j),pt(i+1,j+1),.23,j%2?white:col);
   beam(pt(i,j),pt(i+1,j),.27,white);
  }
 }
 far=true;
 lattice(peak.x,peak.y-4,peak.z,77,red,5);
 add(tube,metal,white,peak.x,peak.y+82,peak.z,.33,22,.33);
 add(ball,light,0xff2415,peak.x,peak.y+93,peak.z,1.05,1.05,1.05);
 // Leave the centre of the turnout clear.
 for(const side of [-1,1]){
  const p=pose(roads.dag,projectPeak+side*13,19);
  box(0x7e5734,p.x,p.y+.57,p.z,3.5,.19,1,-p.heading);
  for(const i of [-1,1])box(steel,p.x+i,p.y+.25,p.z,.15,.6,.48);
 }
 for(let i=-5;i<=5;i++){
  const p=pose(roads.dag,projectPeak+i*4,34);
  box(steel,p.x,p.y+.57,p.z,.14,1.24,.14);
  box(steel,p.x,p.y+1.09,p.z,4.4,.12,.12,-p.heading+pi/2);
 }
 sign(pose(roads.dag,projectPeak-27,9),'Seyir terası  ↗');
 far=false;
 // Village walls and traffic signals.
 const walls=[0xbda894,0x785547,0xd7cbb6,0x70889b,0xa9825d,0x506070];
 for(const n of nodes)if(district(n.main.r,n.main.s)==='Şehir'){
  for(const side of [-1,1]){
   const x=n.x+side*10,z=n.z+side*10,y=n.main.y;
   box(steel,x,y+2.6,z,.19,5.6,.19);
   box(0x201d18,x,y+5,z,.83,2.36,.73);
   const redPhase=side>0;
   for(let i=0;i<3;i++){
    const active=i===(redPhase?0:2);
    add(tube,light,active?(redPhase?0xff3420:0x3ddd98):0x161a1d,x,y+5.67-i*.66,z,.255,.8,.255,0,pi/2);
   }
  }
 }
 // Cargo yards and an unfinished city block.
 function crane(x,y,z,a,col){
  far=true;
  lattice(x,y-3,z,47,col,4);
  const pt=(d,h)=>new V(x+Math.cos(a)*d,y+h,z+Math.sin(a)*d);
  for(const h of [43,46])beam(pt(-15,h),pt(49,h),.65,col);
  for(let i=-15;i<49;i+=4)beam(pt(i,43),pt(i+4,46),.39,col);
  for(const d of [-15,0,44])beam(pt(d,46),pt(0,58),.34,col);
  beam(pt(37,43),pt(37,19),.15,steel);
  const q=pt(-11,43);
  box(steel,q.x,q.y-2,q.z,7,4,6);box(white,x,y+41,z,5,5,5);
  far=false;
 }
 crane(1757,25,1342,.5,orange);
 for(let i=0;i<5;i++){
  box(0x97877a,1780,26+i*4,1367,34,.61,40);
  for(let j=-1;j<=1;j++)for(const k of [-1,1])box(0xc8bfb2,1780+14*k,28+i*4,1367+j*17,.7,4.1,.7);
 }
 sign(pose(roads.cadde,465,-12),'↖  Şantiye');
 for(let i=0;i<5;i++)crane(2450+i*143,6,1515+70*(i%2),-.99,0xe47c26);
 for(let i=0;i<22;i++)for(let j=0;j<10;j++){
  const x=2410+i*34,z=1298+j*29,a=nearestRoad(x,z);
  if(a.dist<20||j===6||i%5===1)continue;
  const h=[0xb44024,0x217482,0x33465c,0xcea749,0x829295];
  for(let k=0;k<1+Math.floor(rand(i+j)*3);k++){
   const y=(a.dist>56?6:a.y)+1.5+k*3;
   for(let f=0;f<3;f++){
    const col=h[(i+j+k+f)%5];
    box(col,x,y,z+3.1*f,13,3,3);
    for(const d of [-5.9,5.9])box(white,x+d,y,z+3.1*f, .18,3.1,3.1);
   }
  }
 }
 for(let i=0;i<6;i++){
  const x=2290+i*125,z=1252;
  box(0xb3ac93,x,12,z,94,19,52);box(steel,x,22,z,96,1.1,53);
  for(let j=-2;j<=2;j++)box(0x40545b,x+j*16,10,z+26,12,9,.7);
 }
 sign(pose(roads.liman,578,10),'Konteyner  ↗');
 // Farm belt, pitched roofs, grain tower and a small roadside service station.
 for(const r of [roads.kasaba,roads.koprulu,roads.toprak])for(let s=35;s<r.length-20;s+=37){
  for(const d of [-1,1]){
   const n=s*d;
   if(junction(r,s,22)||rand(n)<(r===roads.toprak?.72:.32))continue;
   const p=pose(r,s,d*(18+rand(n)*9));
   if(nearestRoad(p.x,p.z).dist<15)continue;
   const h=4+rand(n+1)*3;
   add(cube,facade,walls[Math.floor(rand(n+3)*5)],p.x,p.y+h*.5-1,p.z,12,h+2,11,-p.heading);
   add(sail,brick,0xa84d2a,p.x,p.y+h+2.6,p.z,10,4.3,10,-p.heading);
   tree(pose(r,s+12,d*9),Math.floor(rand(n)*9),n,10);
  }
 }
 for(let i=0;i<26;i++){
  const p=pose(roads.kasaba,332+i*2,57);
  box(i%2?0xa2942c:0xb57c28,p.x,p.y-.35,p.z,60,1.2,1.86,-p.heading);
 }
 const barn=pose(roads.kasaba,412,25);
 box(red,barn.x,barn.y+4,barn.z,27,10,14);
 add(sail,metal,steel,barn.x,barn.y+11,barn.z,21,6,12);
 lattice(517,25,1187,19,steel,4);
 add(tube,stone,white,517,46,1187,4.6,8,4.6);
 add(sail,metal,red,517,52,1187,7,4,7);
 }
 const belt=classic?country(heightAt,roadside(heightAt)):waterfront(heightAt);
 const life=classic?null:(await import('./life.mjs?v=8ea934e8b0e3')).streetscape(kit,belt);
 const street=classic?null:await (await import('./downtown.mjs?v=8ea934e8b0e3')).downtown(kit,belt.bulvar);
 custom=true;
 for(const p of belt.solids)solids.push(fixedBox(p));
 if(belt.bloom)(await import('./bougainvillea.mjs?v=8ea934e8b0e3')).flowers(root,belt.bloom,belt.canvasSails,belt.vines,material);
 const enamel=new T.MeshLambertMaterial();
 const limestone=material('stone',{normalMap:null,roughnessMap:null,roughness:.97},s=>{
  s.vertexShader='varying vec3 shore;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshore=(instanceMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 shore;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 q=shore*.32;
   vec3 w=pow(abs(inverseTransformDirection(vNormal,viewMatrix)),vec3(4.));
   w/=max(.001,dot(w,vec3(1.)));
   vec3 tile=w.x*texture2D(map,q.zy).rgb+w.y*texture2D(map,q.xz).rgb+w.z*texture2D(map,q.xy).rgb;
   diffuseColor.rgb*=tile*.88+.165;`);
 });
 // Broken limestone shelves with short ledges and offset fracture planes.
 const shelf=new T.CylinderGeometry(.39,.54,1,9,5,false,Math.PI/7);
 const pos=shelf.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const s=1+.09*Math.sin(32*y)+.085*Math.cos(16*x-9*z+7*y);
  pos.setXYZ(i,x*s+.07*y,y+.08*x-.05*z,z*s+.046*Math.sin(14*y));
 }
 shelf.computeVertexNormals();
 const shapes={cube,tube,cone,sail,shelf,rock:ball},mats={limestone,enamel,cargo:cargo(),wet:material('wall',{roughness:.16,metalness:.28}),stone,brick,metal,light,facade,acoustic,tower,cliff:materialRock,straw:material('grass',{})};
 for(const {g,m,col,x,y,z,w,t,l,yaw,rx,rz,far:visible} of belt.parts){
  far=!!visible;add(shapes[g],mats[m],col,x,y,z,w,t,l,yaw,rx,rz);
 }
 far=false;
 for(const [a,b,w,col,visible] of belt.lines){far=!!visible;beam(a,b,w,col)}
 far=false;
 for(const [p,i,h,type=9,spread=.74+rand(i)*.54] of belt.trees)tree(p,type,i,h,spread);
 for(const {x,y,z,w,t,yaw,txt,color,dir,vertical} of belt.signs){
  const face=new T.Mesh(slat,label(txt,color));
  face.position.set(x,y,z);face.rotation.y=yaw+(dir<0?pi:0);
  face.scale.set(w,t,1);if(vertical)face.rotateZ(Math.PI/2);group(x,z).add(face);
 }
 const truck=body('truck',true),paint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
 for(const p of belt.trucks)add(truck,paint,0xffffff,p.x,p.y,p.z,1,1,1,p.yaw);
 custom=false;
 // Terrain, road furniture and streamed tiles have immutable world transforms.
 // Bake once, including sign placement, and skip the recursive matrix walk.
 for(const group of [landmarks,...blocks.values()]){
  group.updateMatrixWorld(true);
  group.updateMatrixWorld=()=>{};
 }
 // Keep one instance of each material/shape pair for shader warm-up. Build
 // the other distant buffers in idle slices, prioritising approaching tiles.
 const pending=new Map(),primed=new Set();
 function build({parent,g,m,parts}){
  const mesh=new T.InstancedMesh(g,m,parts.length);
  mesh.matrixAutoUpdate=false;
  parts.forEach((a,i)=>{mesh.setMatrixAt(i,a.matrix);mesh.setColorAt(i,a.color)});
  mesh.castShadow=mesh.receiveShadow=m!==light;parent.add(mesh);
  mesh.updateMatrixWorld(true);mesh.computeBoundingSphere();
  // Immutable source arrays let us return to full detail without regenerating the tile.
  mesh.userData.original={mat:mesh.instanceMatrix.array.slice(),col:mesh.instanceColor.array.slice(),far:parent===landmarks,road:m===metal||m===light||m===enamel||g===concrete||m===stone&&g===cube||m===lawn};
 }
 function trim(o,c){
  for(const mesh of o.children){
   const src=mesh.userData.original;
   if(!src){if(mesh.geometry===slat)mesh.visible=c.detail===1||c.sight.sees(mesh.position.x,mesh.position.z,16);continue}
   const {mat,col,far,road}=src,a=mesh.instanceMatrix,b=mesh.instanceColor;
   if(c.detail===1){
    if(src.trimmed){
     a.array.set(mat);b.array.set(col);mesh.count=a.count;mesh.visible=true;
     a.clearUpdateRanges();b.clearUpdateRanges();a.needsUpdate=b.needsUpdate=true;src.trimmed=false;src.live=null;
    }
    continue;
   }
   src.trimmed=true;
   const low=c.detail<.5;
   const live=src.live??=new Int32Array(a.count).fill(-1);
   let n=0,dirty=false;
   for(let j=0;j<a.count;j++){
    const i=j*16,x=mat[i+12],z=mat[i+14];
    const r=Math.max(Math.abs(mat[i]),Math.abs(mat[i+2]),Math.abs(mat[i+8]),Math.abs(mat[i+10]),Math.abs(mat[i+5]));
    const range=road?362:far?(low?365:620):(low?110:206);
    if((x-c.x)**2+(z-c.z)**2>(r+range)**2||!c.sight.sees(x,z,14+r))continue;
    if(live[n]===j){n++;continue}
    dirty=true;live[n]=j;
    for(let k=0;k<16;k++)a.array[n*16+k]=mat[i+k];
    for(let k=0;k<3;k++)b.array[n*3+k]=col[j*3+k];
    n++;
   }
   dirty||=mesh.count<n;
   mesh.count=n;mesh.visible=!!n;
   if(n&&dirty)for(const attr of [a,b]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
   }
  }
 }
 for(const b of batches.values()){
  const key=b.m.id+'/'+b.g.id;
  if(classic||b.parent===landmarks||!primed.has(key)){build(b);primed.add(key);continue}
  if(!pending.has(b.parent))pending.set(b.parent,[]);
  pending.get(b.parent).push(b);
 }
 batches.clear();
 let streaming=false;
 function stream(car){
  const idle=globalThis.requestIdleCallback||((cb)=>setTimeout(cb,16));
  function slice(){
   const end=performance.now()+1.4;
   do{
    let best,dist=Infinity;
    for(const o of pending.keys()){
     const t=o.userData.center;
     const d=t?(t.x-car.x)**2+(t.z-car.z)**2:0;
     if(d<dist){dist=d;best=o}
    }
    if(!best)return;
    const parts=pending.get(best);
    build(parts.pop());
    if(!parts.length)pending.delete(best);
   }while(performance.now()<end);
   if(pending.size&&car.detail===1)idle(slice,{timeout:100});else streaming=false;
  }
  idle(slice,{timeout:100});
 }
 // Sparse roof and mound silhouettes remain in the distance.
 const palette={'Otoyol':[0xffd299,.0023,4.5],'Şehir':[0xffe5b9,.0028,4.8],'Orman':[0xd7d9ab,.0102,2.45],'Sahil':[0xffdfae,.0017,5.1],'Dağ':[0xffcdaf,.00155,4.4],'Kasaba':[0xffcc88,.0029,4.6],'Liman':[0xffc598,.0024,4.2]};
 const tone=new T.Color();
 const sky=classic?null:climate(kit,fog,sun);
 const heading={};
 let last=0,seenX=Infinity,seenZ=Infinity,detail;
 return c=>{
  if(!c.structures){
   c.structures=staticCells(c.sim,solids);c.structures(c);
  }
  city(c);street?.(c);life?.(c);
  tunnelLights(c.near);
  if(!classic||[ring,roads.liman,roads.rihtim].includes(c.near.r)){
   const d=p=>(p.x-c.x)**2+(p.z-c.z)**2;
   let i=0;
   for(const p of belt.lights.filter(p=>d(p)<3600).sort((a,b)=>d(a)-d(b)).slice(0,3)){
    const l=lamps[i++];l.position.set(p.x,p.y-.35,p.z);l.intensity=p.intensity;if(!classic)l.color.setHex(c.near.r.name.startsWith('neon')?(i%2?0xf3387a:0x26a8ff):0xffad68);
   }
  }
  const region=district(c.near.r,c.near.s);
  if(detail!==c.detail||(c.x-seenX)**2+(c.z-seenZ)**2>(c.detail<1?49:16)||c.detail<1&&c.sight.moved(heading)){
  detail=c.detail;
  trim(landmarks,c);
  seenX=c.x;seenZ=c.z;
  for(const [id,o] of blocks){
   const t=tiles.get(id);
   // Road tiles extend 200 m either side of the centre. Measure to their
   // closest edge so an approaching bend is never cut by a tile boundary.
   if(!t)o.visible=true;
   else if(detail===1)o.visible=(t.x-c.x)**2+(t.z-c.z)**2<(!classic&&c.x<1200&&t.x<1200?393:880)**2;
   else o.visible=c.sight.sees(t.x,t.z,300)&&Math.max(0,Math.abs(t.x-c.x)-200)**2+Math.max(0,Math.abs(t.z-c.z)-200)**2<(detail<.5?340:495)**2;
   if(pending.has(o)){
    o.userData.center=t;
    if(o.visible){pending.get(o).forEach(build);pending.delete(o)}
   }
   if(o.visible)trim(o,c);
   if(detail===1&&o.visible&&c.x<1200&&!classic)for(const mesh of o.children){
    if(!mesh.isInstancedMesh||!mesh.boundingSphere)continue;
    const b=mesh.boundingSphere,dx=b.center.x-c.x,dz=b.center.z-c.z;
    mesh.visible=dx*dx+dz*dz<(b.radius+235)**2;
   }
   if(t){const hill=distant.get(id);hill.visible=!o.visible&&detail===1&&(classic||c.x>=1200||Math.abs(t.x-c.x)<1600&&Math.abs(t.z-c.z)<1600)}
  }
  }
  if(!streaming&&pending.size&&c.detail===1){streaming=true;stream(c)}
  if(sky){sky(c);if(c.near.r===roads.gecit)fog.density+=.0014*ease(c.near.s/120)*ease((roads.gecit.length-c.near.s)/120);return}
  const [col,density,intensity]=palette[region];
  const f=last===c.resetId?.034:1;last=c.resetId;
  fog.density+=((classic?density:.00103)*(kit.rain?1.42:1)-fog.density)*f;
  fog.color.lerp(tone.set(kit.rain?0x536279:region==='Orman'?0x9c9d79:region==='Dağ'?0xb3bdc6:0xe9bb82),f);
  for(const light of sun.lights){light.intensity+=(intensity*(kit.rain?.13:1)-light.intensity)*f;light.color.lerp(tone.set(col),f)}
 };
}
