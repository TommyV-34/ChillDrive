import * as T from 'three';
import {stock,validMods} from './mods.mjs?v=2386f2d4c934';
const neons=[0,0x55f9ff,0xff2176,0xb27aff,0xff962a,0x84ff59];
const shaders=new WeakSet();
export function coatDesign(mat,u){
 if(!u||shaders.has(mat))return;
 shaders.add(mat);
 const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>key+'-graphics';
 mat.onBeforeCompile=function(s,r){
  prev.call(this,s,r);Object.assign(s.uniforms,u);
  s.vertexShader='varying vec3 vinyl;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvinyl=position;');
  s.fragmentShader='varying vec3 vinyl;uniform float pattern,sheenId;uniform vec3 ink1,ink2;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float x=abs(vinyl.x), z=vinyl.z, y=vinyl.y;
   float h=y-.41+.51*max(0.,.7-x), p=0., q=0.;
   float band=abs(x-.212);
   if(pattern==1.){p=.133-band;q=.013-abs(band-.168);}
   if(pattern==2.){
    float slope=h-.12-.145*z;
    p=.104-abs(slope);q=.032-abs(slope+.164);
    if(z>.44&&z<.97){p=.14-abs(z-.65-.29*y);q=.04-abs(z-.47-.29*y);}
   }
   if(pattern==3.){
    float wave=h-.1-.076*sin(3.*z)-.029*cos(z*8.);
    p=.079-abs(wave-.15);q=.13-abs(wave+.084);
    p=max(p,.008-abs(wave+.26));
   }
   if(pattern==4.){
    float a=z-.46*h;float j=fract((a+2.)*3.);
    p=min(.12-abs(h-.24),.085-abs(j-.54));
    q=min(.076-abs(h-.24),.064-abs(j-.74));
    p=max(p,.017-abs(h-.073));q=max(q,.033-abs(h-.431));
   }
   if(pattern==5.){
    float r=length(vec2(z-.34,(h-.28)*1.2));
    p=max(.285-r,.009-abs(r-.335));q=min(.029-abs(h-.28),r-.38);
    q=max(q,min(.25-r,.014-abs(fract(6.*(z+h))-.5)));
   }
   if(pattern==6.){
    float saw=abs(fract(.9*z+.4)-.5);
    float ridge=h-.08-.42*saw;
    p=min(.8-x*.63,-ridge);q=.032-abs(ridge-.044);
    p=max(p,.009-abs(ridge-.123));
   }
   float edge=max(.002,fwidth(h)+fwidth(z)*.25);
   if(pattern>.5){
    diffuseColor.rgb=mix(diffuseColor.rgb,ink1,smoothstep(0.,edge,p));
    diffuseColor.rgb=mix(diffuseColor.rgb,ink2,smoothstep(0.,edge,q));
   }
   if(sheenId>1.5){
    float edgeColor=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),2.);
    diffuseColor.rgb=mix(diffuseColor.rgb,ink2,.64*edgeColor);
   }
  `).replace('outgoingLight=coatTint+mirror*fresnel+highlight*vec3(1.65,1.22,.78);',
   'outgoingLight=coatTint+(mirror*fresnel+highlight*vec3(1.65,1.22,.78))*(sheenId<.5?.14:1.);');
 };
}
const cube=new T.BoxGeometry();
function member(parent,mat,x,y,z,w,h,l,rx=0,rz=0){
 const mesh=new T.Mesh(cube,mat);
 mesh.scale.set(w,h,l);mesh.position.set(x,y,z);mesh.rotation.set(rx,0,rz);parent.add(mesh);return mesh;
}
const designs=new Map();
function spokeGeometry(id){
 if(designs.has(id))return designs.get(id);
 const pts=[],coord=(r,a,d)=>[d,r*Math.cos(a),r*Math.sin(a)];
 const fan=[5,6,7,12,5][id];
 for(let j=0;j<fan;j++)for(const k of id===2||id===4?[-1,1]:[0]){
  const a=Math.PI*2*j/fan,twist=[0,.33,k*.18,.16,k*.23][id];
  const width=[.18,.18,.049,.052,.09][id];
  const p=[coord(.037,a-.32+k*.16,.179),coord(.251,a+twist-width,.157),coord(.251,a+twist+width,.157),coord(.037,a+.32+k*.16,.179)];
  const q=p.map(([x,y,z])=>[x-.023,y,z]);
  for(const corners of [[p[0],p[1],p[2],p[3]],...p.map((v,i)=>[v,q[i],q[(i+1)%4],p[(i+1)%4]])]){
   for(const t of [0,1,2,2,3,0])pts.push(...corners[t]);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();
 designs.set(id,g);return g;
}
export function customize(root,body,wheels,plate,folded,paint,soft,fade,url){
 const u={pattern:{value:0},sheenId:{value:1},ink1:{value:new T.Color()},ink2:{value:new T.Color()}};
 root.userData.design=u;
 const windowTints=new Map();
 for(const [,source,paper] of folded){
  if(source===paint)for(const m of [paint,paper])coatDesign(m,u);
  if(source.name==='Glass')for(const m of [source,paper])windowTints.set(m,m.color.clone());
 }
 for(const w of wheels)for(const m of w.children)if(/Alloy|Forged/.test(m.name)){
  const s=m.material;
  m.material=new T.MeshStandardMaterial({color:s.color,roughness:.27,metalness:.55,envMap:paint.envMap});
 }
 const rim=new T.MeshStandardMaterial({color:0xa6b1b8,roughness:.23,metalness:.69,side:T.DoubleSide,envMap:paint.envMap});
 const dark=new T.MeshStandardMaterial({color:0x1e2630,metalness:.48,roughness:.34,envMap:paint.envMap});
 const trim=new T.MeshStandardMaterial({roughness:.36,metalness:.32,envMap:paint.envMap});
 const kit=new T.Group();kit.name='StreetKit';body.add(kit);
 const inserts=wheels.map((w,i)=>{
  const frame=new T.Group();w.add(frame);frame.scale.x=i%2?1:-1;
  const spokes=new T.Mesh(spokeGeometry(0),rim);frame.add(spokes);
  const edge=new T.Mesh(new T.TorusGeometry(.25,.012,8,48),rim);edge.rotation.y=Math.PI/2;edge.position.x=.161;frame.add(edge);
  const cap=new T.Mesh(new T.CylinderGeometry(.05,.054,.04,16),rim);cap.rotation.z=Math.PI/2;cap.position.x=.166;frame.add(cap);
  return {frame,spokes,original:w.children.filter(o=>/Alloy|Forged/.test(o.name))};
 });
 const wings=[null];
 for(let i=1;i<=3;i++){
  const g=new T.Group();wings.push(g);kit.add(g);
  const z=i===1?2.17:2.04,y=[0,.982,1.164,1.36][i],w=[0,1.68,1.83,2.07][i];
  for(const k of [-1,1]){
   member(g,dark,k*.59,(y+.84)/2,z-.03,.058,y-.81,.134,.14);
   if(i>1)member(g,i===2?dark:trim,k*w*.5,y,z,.026,.15,.32,.18);
  }
  member(g,i===1?trim:dark,0,y,z,w,.046,i===1?.143:.25,.13);
  if(i===3)member(g,trim,0,y+.045,z+.092,w,.024,.064,.25);
 }
 const nose=new T.Group();kit.add(nose);
 member(nose,dark,0,.136,-2.314,1.79,.072,.316);
 member(nose,trim,0,.154,-2.475,1.81,.032,.032);
 for(const k of [-1,1]){
  member(nose,dark,.88*k,.211,-2.254,.067,.21,.385,-.27);
  member(nose,trim,.865*k,.31,-2.279,.11,.055,.25,-.28);
  member(nose,dark,k*.48,.252,-2.401,.028,.266,.044,-.21);
 }
 const glow=new T.Mesh(new T.PlaneGeometry(4.78,6.37),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 glow.rotation.x=-Math.PI/2;glow.position.y=.079;glow.renderOrder=2;root.add(glow);
 const canvas=plate.material.map.image,ctx=canvas.getContext('2d');
 let current;
 const original=[paint.roughness,paint.metalness];
 function apply(spec){
  if(current===spec)return;
  current=validMods(spec)?spec:stock;
  const s=current;
  u.pattern.value=s.design;u.ink1.value.set(s.ink);u.ink2.value.set(s.accent);u.sheenId.value=s.finish;
  for(const [m,base] of windowTints)m.color.copy(base).multiplyScalar(s.tint?.15:1);
  paint.roughness=[.84,original[0],.19][s.finish];paint.metalness=[.09,original[1],.47][s.finish];
  trim.color.copy(u.ink2.value);rim.color.set(s.rim);
  for(const {frame,spokes,original} of inserts){
   frame.visible=!!s.wheel;spokes.geometry=spokeGeometry(s.wheel);
   for(const mesh of original){mesh.visible=!s.wheel;mesh.material.color.copy(rim.color)}
  }
  for(let i=1;i<4;i++)wings[i].visible=i===s.wing;
  nose.visible=!!s.nose;
  glow.visible=!!s.neon;glow.material.color.setHex(neons[s.neon]).multiplyScalar(1.8);
  ctx.fillStyle='#eee9d8';ctx.fillRect(0,0,512,128);ctx.fillStyle='#182130';ctx.textAlign='center';
  ctx.font='900 96px Arial';ctx.fillText(s.plate||url.split('/').pop().split('.')[0].toUpperCase(),256,101,466);
  plate.material.map.needsUpdate=true;
  body.position.y=-s.low*.074;
 }
 apply(stock);
 return {apply,update(shadow){
  body.position.y-=current.low*.074;
  glow.visible=!!current.neon&&shadow.visible;glow.material.opacity=fade.value;
  glow.quaternion.copy(shadow.quaternion);glow.position.y=shadow.position.y+.017;
  kit.visible=fade.value>.48;
  for(const [o,m] of folded){
   const sun=o.userData.sunlit;
   if(!sun)continue;
   if(m===paint){sun.roughness=current.finish===0?.91:.34;sun.color.copy(paint.color)}
   else if(m.name==='Glass')sun.color.copy(m.color);
  }
 }};
}
