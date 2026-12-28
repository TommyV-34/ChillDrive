import {buildings} from './maps/blocks.mjs?v=8ea934e8b0e3';
import * as T from 'three';
import R from '../vendor/rapier/rapier.mjs';
import {tileKey} from './maps/atlas.mjs?v=8ea934e8b0e3';
import {roads,pose,project} from './maps/routes.mjs?v=8ea934e8b0e3';

const pi=Math.PI,half=pi/2,up=new T.Vector3(0,1,0),height=z=>40-(z-870)*35/1140;
const seed=n=>{const x=Math.sin(n*17.521+52)*83512;return x-Math.floor(x)};
const shops=['KARANFİL','UFUK  KİTAP','MAVİ FIRIN','SAATÇİ','KÖŞE KAHVE','KIVILCIM','PLAK EVİ','DOKUMA','GÜN ÇİÇEK','DURAK  12','ATÖLYE','TAMİR'];
const inks=['#984127','#164353','#9d271c','#2e3838','#2c5843','#bb792d','#282d51','#694233'];
function art(id){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const g=canvas.getContext('2d');
 g.fillStyle=inks[id%8];g.fillRect(0,0,1024,1024);
 if(id<12){
  g.fillStyle='#d1ac6a';g.fillRect(0,58,1024,18);g.fillRect(0,948,1024,18);
  g.scale(1,4);g.fillStyle='#fff3cd';g.textAlign='center';
  g.font=(id%3===0?'bold 124px Georgia':'bold 134px Segoe UI');g.fillText(shops[id],512,172,943);
 }else if(id===12){
  g.fillStyle='#f4dcac';g.fillRect(0,0,1024,1024);
  for(let y=0;y<1024;y+=6){
   g.fillStyle=y%18?'#ae3c1d':'#d15021';g.fillRect(0,y,1024,6);
  }
  g.fillStyle='#f5db9a';g.beginPath();g.arc(512,360,332,0,2*pi);g.fill();
  for(const x of [260,505,750]){
   g.fillStyle='#263e3d';g.beginPath();g.moveTo(x,198);g.lineTo(x+205,615);g.lineTo(x-210,615);g.fill();
  }
  g.fillStyle='#fff6d6';g.textAlign='center';g.font='900 139px Segoe UI';g.fillText('SONBAHAR',512,850,975);
 }else{
  for(let i=0;i<12;i++){
   g.fillStyle=['#f4b962','#243945','#cb532f','#21726f','#f4d299'][i%5];
   g.beginPath();g.arc(660*Math.sin(i*2)+520,520+480*Math.cos(i*5),395-i*17,0,pi*2);g.fill();
  }
  for(let k=0;k<52;k++){g.fillStyle='#42231d44';g.fillRect(0,k*20,1024,2)}
 }
 return canvas;
}
async function assets(){
 const base='./assets/city/';
 const [{files,parts},buffer]=await Promise.all([fetch(base+'parts.json').then(r=>r.json()),fetch(base+'parts.bin').then(r=>r.arrayBuffer())]);
 const size=1024,count=files.length+14,bytes=size*size*4;
 const pixels=new Uint8Array(bytes*count);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 const sources=await Promise.all(files.map(f=>new T.ImageLoader().loadAsync(base+f)));
 for(let i=0;i<count;i++){
  g.drawImage(sources[i]||art(i-files.length),0,0,size,size);
  pixels.set(g.getImageData(0,0,size,size).data,i*bytes);
 }
 const tex=new T.DataArrayTexture(pixels,size,size,count);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;
 tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
 const models={};
 for(const [name,{v,i}] of Object.entries(parts)){
  const data=new T.InterleavedBuffer(new Float32Array(buffer,...v),10);
  const geom=new T.BufferGeometry();
  for(const [key,n,at] of [['position',3,0],['normal',3,3],['uv',2,6],['sheet',2,8]])
   geom.setAttribute(key,new T.InterleavedBufferAttribute(data,n,at));
  geom.setIndex(new T.BufferAttribute(new Uint32Array(buffer,...i),1));models[name]=geom;
 }
 return {models,tex,sign:files.length};
}
function cityMaterial(material,tex){
 return material('wall',{map:null,normalMap:null,roughnessMap:null,roughness:.77,side:T.DoubleSide},s=>{
  s.uniforms.sheets={value:tex};
  s.vertexShader='attribute vec2 sheet;varying vec4 page;varying vec3 loc;flat varying float unit;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   page=vec4(uv,sheet);loc=(instanceMatrix*vec4(position,1.)).xyz;
   unit=fract(dot(instanceMatrix[3].xyz,vec3(.3162,.743,.178)));
  `);
  s.fragmentShader='uniform highp sampler2DArray sheets;varying vec4 page;varying vec3 loc;flat varying float unit;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 albedo=texture(sheets,page.xyz).rgb;
   float kind=floor(page.w+.5);
   if(kind==3.)albedo=vec3(1.);
   if(kind==4.)albedo=texture(sheets,vec3(page.xy*vec2(1.5,1.6),page.z)).rgb*.52;
   float groundY=40.-(loc.z-870.)*35./1140.;
   float foot=smoothstep(-.18,1.35,loc.y-groundY);
   diffuseColor.rgb*=albedo*(.45+.55*foot);
  `).replace('#include <opaque_fragment>',`
   if(kind==1.||kind==5.){
    vec3 look=normalize(loc-cameraPosition);
    vec3 ray=reflect(look,inverseTransformDirection(normal,viewMatrix));
    vec3 sky=mix(vec3(.052,.079,.098),vec3(.54,.64,.69),smoothstep(-.1,.55,ray.y));
    float sun=pow(max(0.,dot(ray,normalize(vec3(.26,.212,-.94)))),17.);
    vec3 reflection=sky*(.45+.33*sin(11.*ray.x+ray.z*16.+ray.y*8.))+vec3(1.,.58,.25)*sun;
    float glow=step(.799,unit);
    vec3 room=vec3(1.15,.55,.157)*(.36+.24*sin(loc.x*3.+loc.z*4.)+.24*cos(loc.y*2.));
    if(kind==5.){
     vec2 panel=vec2(loc.x+loc.z,loc.y-groundY);
     vec2 back=panel+vec2(look.x+look.z,look.y)*1.62;
     float ceiling=smoothstep(2.2,2.9,back.y);
     float shelf=fract(back.y*1.65);
     float row=floor(back.y*1.65);
     float divider=step(.945,fract(back.x*.43));
     float book=fract(sin(dot(vec2(floor(back.x*7.),row),vec2(8.51,51.6)))*4521.);
     vec3 fill=mix(vec3(.29,.11,.043),vec3(1.07,.62,.29),ceiling);
     if(shelf<.1||divider>.1)fill=vec3(.036,.023,.016);
     else if(shelf<book*.5+.31&&fract(back.x*7.)>.062&&row<4.)
      fill=mix(vec3(.035,.058,.052),vec3(.58,.24,.057),book);
     vec2 bulb=vec2(fract(back.x*.49)-.5,back.y-2.52);
     float glowLamp=1.-smoothstep(.05,.185,length(bulb));
     float beam=(1.-smoothstep(.01,.53,abs(bulb.x)))*(1.-smoothstep(.1,1.82,abs(bulb.y)));
     room=fill*(.85+beam*.94)+vec3(2.2,1.32,.54)*glowLamp;
     glow=.72+.26*step(.5,unit);
     reflection*=.72+.21*sin(panel.x*2.3);
    }
    outgoingLight=reflection*.77+room*glow+.016*albedo;
   }
   if(kind==2.)outgoingLight+=vec3(1.65,.97,.43);
   if(kind==6.){
    vec3 ink=texture(sheets,vec3(gl_FrontFacing?page.x:1.-page.x,page.y,page.z)).rgb;
    outgoingLight=ink*(.49+.37*min(1.,length(outgoingLight)));
   }
   #include <opaque_fragment>
  `);
 });
}
function skin(g,layer,kind,repeatX=1,repeatY=1){
 const uv=g.attributes.uv,values=[];
 for(let i=0;i<uv.count;i++){
  values.push(layer,kind);
  uv.setXY(i,uv.getX(i)*repeatX,(1-uv.getY(i))*repeatY);
 }
 g.setAttribute('sheet',new T.Float32BufferAttribute(values,2));return g;
}
export async function buildCity(kit,trees){
 const {models,tex,sign}=await assets();
 const {root,material}=kit,mat=cityMaterial(material,tex);
 const group=new T.Group();root.add(group);
 // Static long shadows outside the near cascade. The sun vector matches golden.mjs.
 const map=document.createElement('canvas');map.width=3072;map.height=2048;
 const shadeMap=map.getContext('2d');shadeMap.fillStyle='#fff';shadeMap.fillRect(0,0,map.width,map.height);
 shadeMap.scale(3,3);shadeMap.translate(-1200,-1024);
 kit.cityShade=new T.CanvasTexture(map);kit.cityShade.flipY=false;
 function cast(x,z,h,r){
  const endX=x-1.226*h,endZ=z+4.434*h;
  shadeMap.strokeStyle='rgba(30,25,25,.46)';shadeMap.lineWidth=r;
  shadeMap.beginPath();shadeMap.moveTo(x,z);shadeMap.lineTo(endX,endZ);shadeMap.stroke();
  return [endX,endZ];
 }
 const board=skin(new T.BoxGeometry(),sign+12,6);
 const cube=skin(new T.BoxGeometry(),0,3),glass=skin(new T.PlaneGeometry(),0,5);
 const tube=skin(new T.CylinderGeometry(1,1,1,10),0,3);
 const ball=skin(new T.SphereGeometry(1,10,6),0,3);
 const steel=0x334043,ivory=0xead7b4,brass=0xbc833b,red=0xac3f28;
 const posters=Array.from({length:14},(_,i)=>skin(new T.PlaneGeometry(),sign+i,6));
 const skyline=Array.from({length:4},(_,i)=>skin(new T.PlaneGeometry(),i,4));
 const walls=skin(new T.PlaneGeometry(),8,4);
 const items=new Map(),fixed=[],loose=[],parked=[];
 const o=new T.Object3D();
 let range=115;
 function put(g,x,y,z,a=0,w=1,h=1,l=1,color=0xffffff,rx=0,rz=0){
  if(typeof g==='string')g=models[g];
  if(!items.has(g))items.set(g,[]);
  o.position.set(x,y,z);o.scale.set(w,h,l);o.rotation.set(rx,a,rz,'YXZ');o.updateMatrix();
  const part={x,z,m:o.matrix.clone(),color:new T.Color(color),range};
  items.get(g).push(part);return part;
 }
 const box=(x,y,z,w,h,l,col,a=0,rx=0,rz=0)=>put(cube,x,y,z,a,w,h,l,col,rx,rz);
 function line(p,q,w,color){
  const a=new T.Vector3(...p),b=new T.Vector3(...q),v=a.clone().lerp(b,.5);
  const t=box(v.x,v.y,v.z,w,a.distanceTo(b),w,color);
  o.quaternion.setFromUnitVectors(up,b.sub(a).normalize());o.updateMatrix();t.m.copy(o.matrix);
 }
 const rigid=(x,y,z,w,h,d,a=0)=>fixed.push({x,y,z,w,h,d,a});
 function move(part,x,y,z,w,h,d,a,mass){
  const initial=new T.Matrix4().makeRotationY(a).setPosition(x,y,z);
  loose.push({part,x,y,z,w,h,d,a,mass,local:initial.invert().multiply(part.m)});
 }
 function tree(x,z,h,n){
  const [xx,zz]=cast(x,z,h*.68,.19);
  shadeMap.fillStyle='rgba(60,48,41,.17)';
  for(let i=0;i<98;i++){
   const a=i*2.4,b=Math.sqrt(i/98)*h*.39;
   shadeMap.beginPath();
   shadeMap.ellipse(xx+Math.cos(a)*b,zz+Math.sin(a)*2.3*b,.45+seed(i*n)*.97,1.3+seed(i+7)*1.45,.28,0,pi*2);shadeMap.fill();
  }
  trees.plant(tileKey(x,z),{x,y:height(z)-.15,z},h,[1,3,8,7,5,0][Math.abs(Math.floor(n))%6],seed(n)*pi*2,1.17);
 }
 const shadow=new T.MeshBasicMaterial({color:0x170f15,transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const cv=document.createElement('canvas');cv.width=cv.height=128;
 const ctx=cv.getContext('2d'),grad=ctx.createRadialGradient(64,64,1,64,64,63);
 grad.addColorStop(0,'#000');grad.addColorStop(.56,'#0008');grad.addColorStop(1,'#0000');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);shadow.map=new T.CanvasTexture(cv);
 const shade=new T.PlaneGeometry().rotateX(-half);
 function ao(x,z,w,d,y=height(z)+.06,a=0){put(shade,x,y,z,a,w,1,d,0xffffff,.0307)}

 const colors=[0xe7a77c,0xac6253,0xd49e72,0xede1c1,0xb89076,0x98a3a2,0xf1d7a4,0xa5bac8,0xaba290,0xbd735a,0xe9c293,0x90867a];
 function building(x,z,w,d,levels,n,zone){
  const brick=zone!=='centre'||n%5===2,west=zone==='west',east=zone==='east';
  const y=height(z),h=levels*3+1.2,tone=colors[n%12],prefix=brick?'b':'u';
  const full=n===1||zone==='centre'&&levels>=11;
  const far=full?2050:620;
  rigid(x,y+h*.5-1,z,w,h+2,d);
  shadeMap.fillStyle='#989898';shadeMap.beginPath();
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])shadeMap.lineTo(x+w*u*.5,z+d*v*.5);
  shadeMap.lineTo(x-w*.5-h*1.226,z+d*.5+h*4.434);
  shadeMap.lineTo(x+w*.5-h*1.226,z+d*.5+h*4.434);
  shadeMap.lineTo(x+w*.5,z+d*.5);shadeMap.fill();
  shadeMap.strokeStyle='#424242';shadeMap.lineWidth=2;
  shadeMap.strokeRect(x-w/2,z-d/2,w,d);
  range=far;
  box(x,y+h-.15,z,w+.65,.42,d+.65,0x817668);
  box(x,y+h+.13,z,w,.32,d,steel);
  range=300;
  for(let i=0;i<3;i++){
   const a=x+seed(n+i)*w*.64-w*.32,b=z+seed(n+41+i)*d*.64-d*.32;
   box(a,y+h+.88,b,3.2,1.56,2.2,0xb6b29f);
   for(let k=0;k<5;k++)box(a,y+h+.4+k*.23,b+1.12,2.92,.105,.08,steel);
  }
  if(n%3===0){
   put(tube,x-6,y+h+2.7,z,0,2.12,4,2.12,0x7f5542);
   for(const v of [1,2.5,4.35])put(tube,x-6,y+h+v,z,0,2.18,.12,2.18,steel);
   for(const v of [-1,1])box(x-6+v,y+h+.47,z,.21,1.1,.25,steel);
  }
  for(let k=0;k<2;k++)box(x+5+k*2,y+h+1.23,z+6,1,3+k,1,0x81452e);
  if(n%2===1){
   const mast=full?17:6;
   range=far;box(x,y+h+mast/2,z,.19,mast,.19,steel);
   for(let i=0;i<3;i++)box(x,y+h+mast-2-i*.68,z,3-i*.52,.075,.08,steel);
   put(ball,x,y+h+mast,z,0,.3,.32,.3,red);
  }
  for(let side=0;side<4;side++){
   const a=side*half,dx=Math.cos(a),dz=-Math.sin(a),nx=-dz,nz=dx;
   const width=side%2?d:w,depth=side%2?w:d,cols=width/3;
   const X=(u,v=0)=>x+dx*u+nx*(depth/2+v),Z=(u,v=0)=>z+dz*u+nz*(depth/2+v);
   const face=(g,u,b,v,sx=1,sy=1,sz=1,col=0xffffff,rx=0)=>put(g,X(u,v),b,Z(u,v),a,sx,sy,sz,col,rx);
   const trim=(u,b,v,sx,sy,sz,col)=>face(cube,u,b,v,sx,sy,sz,col);
   const avenue=side%2&&Math.abs(X(0)-1700)<23;
   const high=zone==='centre'&&levels>=8;
   range=far;
   face(high?skyline[n%4]:brick?walls:skyline[n%4],0,y+h*.5-.88,-.32,width,h+2,1,brick&&!high?0xd6b8a4:tone);
   trim(0,y+.06,-.245,width,2.36,.34,0x534b46);
   if(high){
    for(let l=5;l<levels;l+=3)trim(0,y+l*3+1,-.08,width+.12,.35,.84,ivory);
    for(let j=-1;j<=1;j++)trim(j*(width*.5-.24),y+h/2,0,.47,h,.74,0x877f6f);
   }
   range=145;
   for(let j=-1;j<=1;j++)ao(X(j*width*.3),Z(j*width*.3),side%2?6:width*.74,side%2?width*.74:6);
   const floors=high?4:levels;
   const store=avenue||!east&&(side%2===0||n%3===1);
   const id=(n+side*3)%12,accent=[red,0x286058,0xd09c42,0x303f51,0x7c2737,0x2b555d][id%6];
   for(let k=0;k<cols;k++){
    const u=(k+.5)*3-width/2;
    const base=height(Z(u))+.04;
    range=88;
    for(let l=1;l<floors;l++){
     const b=y+1.13+3*l;
     const key=(k+Math.floor(n/4)+Math.floor(l/(2+n%3)))%4;
     if(k===0||k===cols-1){
      if(k===0)face(prefix+'k',u,b,0);
     }else{
      const tile=east?'b4':prefix+(key%3+1);
      face(tile,u,b,0,1,1,1,brick?0xffe3c5:tone);
      if(!east&&l%2===1&&(k+n)%4===0){
       trim(u,b+.04,.69,3,.17,1.58,0xa39480);
       trim(u,b+1.08,1.36,3,.085,.07,steel);
       for(let f=-4;f<=4;f++)trim(u+f*.34,b+.53,1.36,.043,1.06,.043,steel);
      }
     }
     if(l===floors-1&&!high)face(prefix+'c',u,b+2.86,.035);
     if(l===1||l%3===0)face(prefix+'t',u,b-.09,.08);
    }
    range=118;
    if(k%2===0)ao(X(u,.46),Z(u,.46),side%2?5.7:10,side%2?10:5.7,height(Z(u,.46))+.119);
    if(!store){
     if(east&&k%4===1&&k+1<cols)face('garage',u+1.5,base,.02,1,(y+4.2-base)/3);
     else if(!(east&&k%4===2))face(prefix+(k%4===0?'d':'w'),u,base,.025,1,(y+4.2-base)/3,1,0xeed7ae);
     if(east&&k===4){
      face(posters[13],u,y+5.68,.32,11.5,2.58);
      face(posters[10+n%2],u,y+3.49,.34,8,.82);
     }
     continue;
    }
    const door=k%4===1,shut=k%5===3&&id%3===0;
    trim(u,y+3.73,0,3.02,1.14,.48,0x423732);
    trim(u-1.41,base+1.58,.13,.22,3.46,.38,0x584235);
    if(shut){
     for(let j=0;j<13;j++)trim(u,base+.17+j*.224,.09,2.78,.215,.13,j%2?0x89837c:0x66666a);
    }else{
     face(glass,u,base+1.56,.145,2.82,3.11);
     for(const f of [-.7,.67])trim(u+f,base+1.49,.203,.062,3,.084,steel);
     trim(u,base+2.44,.21,2.92,.082,.09,steel);
     trim(u,base+.2,.21,2.95,door?.14:.43,.17,steel);
     if(door){
      trim(u+.49,base+1.25,.32,.065,.69,.09,brass);
      trim(u,base+.035,.45,1.56,.1,.84,0xb9ad9b);
     }else for(const f of [-.9,0,.9])trim(u+f,base+.4,.19,.86,.12,.15,steel);
    }
    if(k%3===1&&k+1<cols)face(posters[(id+Math.floor(k/3))%10],u,y+3.7,.5,8.46,.72);
    if(!shut&&k%4!==3){
     const baseY=y+3.28;
     face(cube,u,baseY-.24,.93,3,.12,1.72,accent,.31);
     trim(u,baseY-.62,1.72,3,.25,.09,accent);
     for(const f of [-1.03,0,1.03])face(cube,u+f,baseY-.178,.93,.16,.025,1.73,ivory,.31);
     trim(u,baseY-.11,.11,3,.28,.18,steel);
    }
   }
   if(!high&&side===(n%2?0:2)){
    range=88;
    for(let i=1;i<floors;i++){
     const b=y+1.13+i*3;
     face('deck',-4,b-.35,.95,1,.5,1);
     face('rail',-4,b,.95);
     if(i>1)face('stairs',-4,b-3,.95,1,.97,1);
    }
    face('ladder',-5,y+1.4,1.76,1,.55,1);
   }
   range=180;
   trim(0,y+4.14,.11,width+.34,.13,.61,0xa69273);
   if(!high)trim(0,y+h-.16,.18,width+.38,.23,.7,0xb3a990);
  }
 }
 buildings(building);

 function fence(x,z,len,a){
  range=145;
  const y=height(z),xx=d=>x+Math.cos(a)*d,zz=d=>z-Math.sin(a)*d;
  box(x,y+.28,z,len,.64,.47,0xa4977b,a);
  for(const h of [.67,1.68,1.87])box(x,y+h,z,len,.06,.063,steel,a);
  for(let n=0;n<=len;n+=.31){
   const d=n-len/2;
   box(xx(d),y+1.28,zz(d),.043,1.53,.045,steel,a);
  }
  for(let n=0;n<=len;n+=4){
   const d=n-len/2;
   box(xx(d),y+1,zz(d),.44,2.1,.43,0x8b7d6c,a);
   box(xx(d),y+2.1,zz(d),.57,.14,.54,ivory,a);
  }
  rigid(x,y+.9,z,len,1.9,.44,a);
 }
 function parkCar(x,z,a,n){
  const y=height(z);
  const q=new T.Quaternion().setFromEuler(new T.Euler(.0307,a,0,'XYZ'));
  parked.push({id:4000+parked.length,kind:'car',height:1.5,width:1.9,extent:4.5,rand:n,signal:0,braking:false,
   p:new T.Vector3(x,y+.78,z),q,delta:0});
  rigid(x,y+.75,z,1.86,1.45,4.5,a);
 }
 const street=(x,z,a,n,big=false)=>{
  cast(x,z,big?6.63:4.8,.17);
  const y=height(z)+.12;
  range=148;
  const tall=big||n%3===0;
  if(tall){ // Twin pennants on the main street.
   box(x,y+3.29,z,.14,6.72,.14,steel);
   put('lamp2',x,y+5.62,z,a,1.32,1,1.4);
   const t=Math.cos(a),u=-Math.sin(a);
   if(n%2||big)for(const side of [-1,1]){
    put(posters[12],x+t*side*.58,y+4.37,z+u*side*.58,a,.98,2.12);
    for(const dy of [3.27,5.46])box(x+t*side*.58,y+dy,z+u*side*.58,1.18,.065,.08,brass,a);
   }
  }else put('lamp1',x,y,z,a,1.12,1.21,1.12);
  rigid(x,y+2.32,z,.22,4.66,.22);
  ao(x,z,1.65,1.6,y+.025);
 };
 function prop(type,x,z,a=0){
  range=88;
  const [w,h,d,mass]=({bench:[1.93,.89,.54,25],bin:[.63,.93,.6,10],barrier:[1.56,.83,.63,39],board:[.83,1.16,.33,7]})[type];
  const y=height(z)+.155;
  const obj=type==='board'?put(board,x,y+h/2,z,a,w,h,d):put(type,x,y,z,a,type==='bench'?1.65:1);
  move(obj,x,y+h/2,z,w,h,d,a,mass);
 }
 function shelter(x,z,side){
  const y=height(z)+.16;
  range=136;
  box(x,y+3.1,z,2.66,.23,6.6,0x235052);
  for(const d of [-2.9,0,2.9])box(x+side*.9,y+1.5,z+d,.15,3,.14,steel);
  put(glass,x+side*.97,y+1.64,z,half,5.92,2.55);
  put(posters[9],x-side*1.36,y+2.98,z,-side*half,4,.55);
  prop('bench',x,z,-side*half);
 }
 // Street furniture stays out of intersection throats and the centre of each passage.
 for(const vertical of [true,false]){
  for(let i=0;i<(vertical?5:4);i++)for(let j=0;j<(vertical?3:4);j++){
   const axis=vertical?1350+i*175:1150+i*140,start=vertical?1150+j*140:1350+j*175;
   const length=vertical?140:175,big=vertical&&i===2,a=vertical?half:0;
   const road=vertical?(big?roads.cadde:roads['x'+axis]):roads['z'+axis];
   const w=road.width/2;
   for(const side of [-1,1]){
    const at=(s,d)=>vertical?[axis+side*d,start+s]:[start+s,axis+side*d];
    const n=11*i+7*j+side+25;
    for(const s of [19,49,length-49,length-19]){
     const [x,z]=at(s,w+1.35);
     street(x,z,vertical?0:half,n+s,big);
    }
    for(let s=13;s<length-12;s+=big?12:14){
     if(Math.abs(s-length/2)<7||vertical&&Math.abs(s-49)<4)continue;
     const [x,z]=at(s,w+3.75);
     tree(x,z,9.8+seed(s*n)*6,n+s);
     ao(x,z,5.4,5.5,height(z)+.13);
    }
    const face=vertical?-side*half:side===1?pi:0;
    if(i===0||vertical&&i===4||!vertical&&i===3){
     if((i===0&&side===-1||i!==0&&side===1)){
      for(let q=8;q<length;q+=10){
       const [x,z]=at(q,w+9+seed(n+q)*7);
       tree(x,z,10+seed(x+z)*6,q);
      }
     }
     for(const t of [28,length-28])fence(...at(t,w+6.4),21,a);
    }
    const [hx,hz]=at(31,w+.87);
    range=100;
    put('hydrant',hx,height(hz)+.13,hz,face,1.19,1.24,1.19);
    const [ux,uz]=at(length-24,w+1.72);
    put('utility',ux,height(uz)+.14,uz,face,1.32,1.23,1.2);
    prop('bin',...at(44,w+1.07),face);
    prop('bench',...at(length-39,w+1.22),face);
    prop('board',...at(26,w+1.87),face);
    if(big&&j===0)shelter(...at(105,w+2),side);
    if(!big&&n%3!==0)parkCar(...at(36,w+5.53),a+half,n);
    if(!vertical||i===4){
     let prev=null;
     for(let s=14;s<=length-8;s+=32){
      const [x,z]=at(s,w+5.9),y=height(z);
      box(x,y+4.68,z,.19,9.5,.19,0x58473c);
      rigid(x,y+4.6,z,.2,9.3,.2);
      box(x,y+8.6,z,2.3,.13,.15,steel,a+half);
      if(prev)for(const offset of [-.85,.85]){
       let last;
       for(let k=0;k<=6;k++){
        const [u,v]=at(s-32+32*k/6,w+5.9+offset);
        const p=[u,height(v)+8.71-.72*Math.sin(k*pi/6),v];
        if(last)line(last,p,.038,0x241d1d);
        last=p;
       }
      }
      prev=true;
     }
    }
   }
  }
 }
 // Loading bays flank the court, leaving both crossing centre lines clear.
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
  if(i===2&&j===1||j===2&&(i===1||i===2))continue;
  const x=1350+i*175,z=1220+j*140;
  for(const d of [-1,1])for(const t of [24,55,118,148]){
   const a=x+t,b=z+9.4*d,y=height(b);
   if((t===24||t===118)&&d===1)parkCar(a,b,half,t+i+3*j);
   else{
    box(a,y+.38,b,3.5,.8,3.3,0x80654d);
    tree(a,b,7+seed(a)*4,t+j);
    rigid(a,y+.4,b,3.5,.8,3.3);
    ao(a,b,6.5,5.1);
   }
   street(a+7,z+8.5*d,half,1);
   prop('bin',a+8.2,z+8.5*d);
  }
 }
 // South plaza, fountain and autumn garden.
 range=260;
 for(const [x,z] of [[1620,1500],[1785,1500]]){
  for(const side of [-1,1])for(let k=0;k<4;k++){
   const a=x-56+k*37,b=z+side*52;
   fence(a,b,32,0);
   tree(a,b-side*5,15,k+side+11);tree(a+12,b-side*6,11,k+4);
   prop('bench',a,b-side*9,side===1?pi:0);
  }
 }
 const lawn=skin(new T.PlaneGeometry(),0,3);
 // Low hedges around the gardens, with breaks at the pedestrian paths.
 for(const side of [-1,1])for(const x of [1614,1786]){
  for(let i=-32;i<=32;i++){
   const a=x+i*2,b=1500+side*46;
   const y=height(b);
   if(Math.abs(i)<4)continue;
   put(ball,a,y+.65,b,0,1.85,.66+seed(i)*.71,1.46,i%2?0x727327:0x55622b);
   if(i%3===0)ao(a,b,7,5);
  }
  for(let i=0;i<5;i++){
   const b=1450+24*i,a=x+side*70;
   tree(a,b,10+seed(i)*5,i+3);ao(a,b,7,6);
  }
 }
 // Pavement trees around the open works yard and eastern garage lots.
 for(const x of [1719,1855,1926,1999])for(let i=0;i<8;i++){
  const z=1307+i*14;
  if(Math.abs(z-1360)>9&&(x<1875||i%2===0))tree(x,z,9+seed(x*i)*5,i+5);
 }
 for(const z of [1161,1301,1441]){
  fence(1942,z,23,0);fence(1979,z,20,0);
  for(let i=0;i<4;i++)parkCar(1931+i*6,z+6,half,45+i);
 }
 for(let i=0;i<4;i++){
  const x=1750+(i%2)*74,z=1477+Math.floor(i/2)*46;
  put(lawn,x,height(z)+.079,z,0,61,37,1,0x829241,-half+.0307);
  for(let j=0;j<10;j++)tree(x+51*seed(i*20+j)-25,z+32*seed(i+j*17)-16,10+seed(j)*6,j+i);
 }
 range=255;
 const sy=height(1500);
 put(tube,1614,sy+.34,1500,0,9,.95,9,0xc6b59b);
 put(tube,1614,sy+.85,1500,0,8.45,.08,8.45,0x4e9894);
 for(let i=0;i<4;i++)put(tube,1614,sy+1+i*1.37,1500,0,4-i,.34,4-i,ivory);
 put(tube,1614,sy+3,1500,0,.89,5,.89,0x928069);
 put(ball,1614,sy+6,1500,0,1.4,1.4,1.4,brass);
 rigid(1614,sy+.4,1500,17,.84,17);
 for(let i=0;i<4;i++)for(const x of [1717,1858]){
  prop('barrier',x,1316+6*i,half);
 }
 for(let j=0;j<3;j++){
  const z=1183+j*140;
  for(let i=0;i<8;i++){
   const x=1928+3.55*i,y=height(z);
   if(i%3===1){
    put('car',x,y,z,0);rigid(x,y+.72,z,1.83,1.45,4.48);
   }else if(i!==3)parkCar(x,z,pi,i*13+j);
   box(x-1.75,y+.055,z,.097,.038,5.7,ivory,0,.0307);
  }
 }
 for(const x of [1362,1513,1537,1687,1713,1863,1887,2038])for(let j=0;j<3;j++){
  const z=1150+j*140;
  if((x===1713||x===1863)&&j===1)continue;
  for(const d of [24,116])fence(x,z+d,16,half);
 }

 // Static cells are culled before submitting instances, while loose props keep
 // their Rapier transform even if they have been pushed off the pavement.
 const pools=[];
 for(const [g,parts] of items){
  const cells=new Map();
  for(const part of parts){
   const key=Math.floor(part.x/32)*100+Math.floor(part.z/32);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(part);
  }
  const m=new T.InstancedMesh(g,g===shade?shadow:mat,parts.length);
  m.receiveShadow=g!==shade;m.castShadow=g!==shade&&g!==glass;
  m.frustumCulled=false;m.count=0;m.setColorAt(0,new T.Color());
  group.add(m);
  pools.push({m,cells:[...cells.values()].map(parts=>({x:parts[0].x,z:parts[0].z,max:Math.max(...parts.map(p=>p.range))+50,parts}))});
 }
 const quat=a=>new T.Quaternion().setFromAxisAngle(up,a);
 let prevX=0,prevZ=0,angle=999,detail=1;
 return c=>{
  if(!c.blocks){
   c.blocks=fixed.map(({x,y,z,w,h,d,a})=>c.sim.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setRotation(quat(a))));
   c.parkedCars=parked;
  }
  group.visible=Math.abs(c.x-1700)<2100&&Math.abs(c.z-1360)<1800;
  let dirty=detail!==c.detail||Math.abs(c.x-prevX)+Math.abs(c.z-prevZ)>5||Math.abs(c.yaw-angle)>.17;
  for(const obj of loose){
   const {part,x,y,z,w,h,d,a,mass}=obj;
   if(!obj.b&&Math.abs(c.x-x)+Math.abs(c.z-z)<90){
    obj.b=c.sim.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(quat(a)).setCcdEnabled(true));
    // The portable divider has a wide concrete foot and a narrow upper rail.
    if(mass===39){
     c.sim.createCollider(R.ColliderDesc.cuboid(w/2,.115,d/2).setTranslation(0,.115-h/2,0).setMass(24).setFriction(.87),obj.b);
     c.sim.createCollider(R.ColliderDesc.cuboid(w/2,(h-.23)/2,d*.26).setTranslation(0,.115,0).setMass(15).setFriction(.76),obj.b);
    }else c.sim.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setMass(mass).setFriction(.72),obj.b);
    obj.b.sleep();
   }
   if(!obj.b||obj.b.isSleeping()&&!obj.awake)continue;
   obj.awake=!obj.b.isSleeping();dirty=true;
   const p=obj.b.translation();
   part.m.makeRotationFromQuaternion(obj.b.rotation()).setPosition(p.x,p.y,p.z).multiply(obj.local);
   part.x=p.x;part.z=p.z;
  }
  if(!dirty)return;
  detail=c.detail??1;
  prevX=c.x;prevZ=c.z;angle=c.yaw;
  const dx=Math.sin(angle),dz=-Math.cos(angle);
  for(const {m,cells} of pools){
   m.count=0;
   for(const cell of cells){
    if((cell.x-c.x)**2+(cell.z-c.z)**2>cell.max**2)continue;
    for(const p of cell.parts){
     const x=p.x-c.x,z=p.z-c.z;
     const range=p.range<500?p.range*detail:p.range;
     if(x*x+z*z>range*range||(detail<1||p.range<500)&&(x*dx+z*dz< -33||Math.abs(x*dz-z*dx)>65+Math.max(0,x*dx+z*dz)*1.55))continue;
     m.setMatrixAt(m.count,p.m);m.setColorAt(m.count++,p.color);
    }
   }
   m.visible=m.count>0;
   for(const attr of [m.instanceMatrix,m.instanceColor])if(attr&&m.visible){
    attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;
   }
  }
 };
}
