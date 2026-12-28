import * as T from 'three';
import {sizes} from './traffic.mjs?v=8ea934e8b0e3';
export const palette=[0xb9b8b4,0xebeeef,0x202022,0x636769,0x184673,0xcccac6,0x484e54,0xf6f4e9,0x94322a,0x929497,0x282a30,0x426152,0xc6c5c1,0x767b7c,0x454443,0xf0eddf,0x9da2a5];
const black=0x171719,glass=0x101924,silver=0xb8b7b1;
// Smooth transverse sections with shared edges from sill to roof centre.
// Glass and pillars use the same vertices, including the tapered D-pillar.
export function body(type,near){
 const far=near==='far';if(far)near=false;
 const [w,baseLength,h]=sizes[type==='suv'||type==='hatch'?'car':type];
 const van=type==='van',bus=type==='bus',truck=type==='truck',suv=type==='suv',sedan=type==='car';
 const tall=van||bus||truck;
 const l=type==='hatch'?3.96:sedan?4.57:suv?4.35:baseLength;
 const half=w*.5,end=l*.5,front=-end,rear=truck?-3.61:end,length=rear-front;
 const radius=bus||truck?.46:van?.382:suv?.367:.333;
 const axles=truck?[-5.38,-2.85,3.6,4.68,5.76]:[-l*(bus?.296:.316),l*(bus?.27:.316)];
 const [deck,top,start,cap,tail,finish]={
  car:[.885,1.347,.273,.446,.649,.845],hatch:[.967,1.514,.196,.388,.814,.965],
  suv:[1.113,1.743,.237,.382,.835,.973],van:[1.24,2.32,.141,.267,.901,.981],
  bus:[1.38,h,.006,.042,.965,.996],truck:[1.37,3.24,.015,.129,.854,.945]
 }[type];
 let lensRegion=false;
 const lenses=[],finishes=[],indices=[],pos=[],normal=[],uv=[],colors=[],mask=[],paint=new T.Color();
 function vertex(pt,n,t,c,light=0){
  // Finish ID is constant across each triangle. Keep one instanced draw per LOD.
  finishes.push(lensRegion&&light?6:c==null?1:c===glass?2:c===silver||c===0x444345?3:
   c===0xaaa9a5||c===0xc5c2b7||c===0xc3bfb0?4:light?5:0);
  if(lensRegion){
   const k=Math.abs(t[0]),startX=suv||van?.54:truck?.63:.425;
   const rise=sedan?.17*(k-.45):type==='hatch'?.21*(k-.56):0;
   const base=suv?.61:truck?.39:bus?.47:sedan?.65:.638;
   const high=suv?.865:truck?.59:bus?.65:sedan?.802:.835;
   lenses.push((k-startX)/(.95-startX),(t[1]-rise-base)/(high+.035-base));
  }else lenses.push(-2,-2);
  pos.push(...pt);normal.push(...n);uv.push(...t);
  paint.set(c??0xffffff);colors.push(...paint.toArray());mask.push(c==null?1:0,light);
 }
 function part(geo,c,x,y,z,rx=0,rz=0){
  const g=geo,offset=pos.length/3;
  if(g.index)for(const i of g.index.array)indices.push(offset+i);
  else for(let i=0;i<g.attributes.position.count;i++)indices.push(offset+i);
  g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);
  const a=g.attributes;
  for(let i=0;i<a.position.count;i++)vertex([a.position.getX(i),a.position.getY(i),a.position.getZ(i)],
   [a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i)],[a.uv.getX(i),a.uv.getY(i)],c,c===0xd8281b?.72:0);
 }
 // Normals are averaged before splitting by finish. Index order controls the outward face.
 function patch(us,vs,point,finish,flip=false){
  const p=[],idx=[],surfaces=[],stride=vs.length;
  for(let i=0;i<us.length;i++)for(let j=0;j<stride;j++){
   p.push(...point(us[i],vs[j]));
   if(i*j===0)continue;
   const a=i*stride+j,b=a-stride;
   if(flip)idx.push(b-1,b,a,a,a-1,b-1);else idx.push(b-1,a-1,a,a,b,b-1);
   surfaces.push(finish((us[i]+us[i-1])/2,(vs[j]+vs[j-1])/2));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  const normals=g.attributes.normal.array,shared=new Map();
  for(let k=0;k<idx.length;k++){
   const i=idx[k],s=surfaces[Math.floor(k/6)];
   // Keep paint/lamp borders sharp but reuse vertices inside each finish.
   const key=i+':'+s[0]+':'+(s[1]||0);
   if(shared.has(key)){indices.push(shared.get(key));continue}
   indices.push(pos.length/3);shared.set(key,pos.length/3);
   vertex(p.slice(i*3,i*3+3),normals.subarray(i*3,i*3+3),[us[Math.floor(i/stride)],vs[i%stride]],s[0],s[1]);
  }
 }
 const range=(n,f=i=>i)=>Array.from({length:n+1},(_,i)=>f(i/n));
 const sort=a=>[...new Set(a.map(n=>+n.toFixed(6)))].sort((a,b)=>a-b);
 const width=u=>half*(1-(tall?.085:.144)*(Math.pow(1-u,30)+Math.pow(u,32))-.019*Math.sin(u*Math.PI)**2);
 const belt=u=>deck-(bus||truck?.028:.11)*Math.exp(-u*6)-.042*Math.pow(u,15)+.02*Math.sin(Math.PI*u);
 const pillars=bus?range(9,i=>.055+i*.887):[van?.302:.526,...(sedan||truck?[]:[van?.718:.774])];
 const seams=bus?[.046,.141,.64,.74]:truck?[.17,.83]:[start+.02,pillars[0],sedan?.77:.82];
 const stations=range(near?30:7);
 if(near)for(const u of seams)stations.push(u-.006/length,u+.006/length);
 for(const t of [start,cap,tail,finish,...pillars]){
  const step=t===start||t===finish?.066/length:.039/length;
  if(near)stations.push(t,t-step,t+step);else if(!bus||[start,cap,tail,finish].includes(t))stations.push(t);
 }
 const r=radius+.058;
 for(const z of axles)for(const d of range(near?16:4,i=>Math.cos(i*Math.PI)))
  stations.push((z+d*r-front)/length);
 const us=far?[0,start,cap,tail,finish,1]:sort(stations.filter(n=>n>=0&&n<=1));
 const ends=[];
 const rows=far?[2,8,11,12,18]:near?[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]:[0,2,4,6,9,11,12,16,18];
 const pillar=(u)=>pillars.some(p=>Math.abs(u-p)<.038/length);
 for(const side of [-1,1]){
  const sections=us.map(u=>{
   const z=front+u*length,b=belt(u),a=width(u);
   const d=Math.min(...axles.map(v=>Math.abs(z-v)));
   const lip=d<r?radius+Math.sqrt(r*r-d*d):.163+.03*Math.pow(2*u-1,4);
   const flare=.028*Math.max(0,1-(d/(r*1.5))**2);
   const raw=Math.max(0,Math.min(1,(u-start)/(cap-start),(finish-u)/(finish-tail)));
   const t=raw+.135*Math.sin(Math.PI*raw);
   const crown=(tall?.038:.074)*Math.sin(Math.PI*(u-start)/(finish-start))*t;
   const rise=t*(top-b-.079)+.018*Math.sin(t*Math.PI)+crown,roof=b+.07+rise;
   const narrow=t*(tall?.083:.177),s=a*(.94-narrow);
   return [[a*.67,lip-.018],[a*.95,lip-.016],[a*.992+flare,lip],[a+flare,lip+.03],
    [a*.966+flare*.65,lip+(b-lip)*.27],[a*.989+flare*.36,lip+(b-lip)*.78],[a*1.002,b-.04],[a*.997,b-.011],
    [a*.968,b+.004],[a*.944,b+.017],[a*.938,b+.034],
    [a*(.938-narrow*.1),b+.036+rise*.09],[a*(.938-narrow*.90),b+.034+rise*.90],
    [s,b+.033+rise*.96],[s*.989,roof-.028],[s*.939,roof-.004],
    [s*.89,roof+.004],[s*.56,roof+.03],[0,roof+.044]].map(([x,y])=>[side*x,y,z]);
  });
  if(side>0)ends.push(sections[0],sections.at(-1));
  const lookup=new Map(us.map((u,i)=>[u,sections[i]]));
  patch(us,rows,(u,j)=>lookup.get(u)[j],(u,j)=>{
   if(j<1)return [black];
   if(near&&j>3&&j<10&&seams.some(v=>Math.abs(u-v)<.005/length))return [0x29252a];
   if(near&&j>6&&j<7&&suv)return [0x413d37];
   if(j<3&&(suv||van||bus))return [0x2c2b2b];
   if(u>start&&u<finish){
    if(j>9&&j<10)return [tall?black:silver];
    if(j>10&&j<13){
     if(u<start+.07/length||u>finish-.1/length||u>tail+.02&&u>finish-.18/length)return [null];
     return [pillar(u)||j<11||j>12?black:glass];
    }
    if(j>=(far?14:16)&&((u>start+.03/length&&u<cap-.03/length)||(u>tail+.03/length&&u<finish-.03/length)))return [glass];
   }
   return [null];
  },side>0);
  if(near){
   if(suv){
    for(const at of [-.38,.48,1.25])part(new T.BoxGeometry(.082,.088,.155),black,side*.554,top+.041,at);
    part(new T.CylinderGeometry(.034,.034,1.88,10),0x444345,side*.554,top+.097,.458,Math.PI/2);
    part(new T.BoxGeometry(.068,.018,1.83),silver,side*.554,top+.123,.458);
    part(new T.BoxGeometry(.075,.087,1.78),black,side*.9,.232,0);
   }
   const at=front+length*(start+(cap-start)*.73);
   part(new T.SphereGeometry(1,12,7).scale(.152,.074,.105),null,side*(half+.098),deck+.103,at);
   part(new T.CylinderGeometry(.032,.036,.244,8),black,side*half,deck+.064,at,0,-side*1.27);
   for(const u of seams.slice(1)){
    if(bus||truck)continue;
    const z=front+u*length-.135;
    part(new T.SphereGeometry(1,10,5).scale(.026,.025,.086),silver,side*width(u)*.992,belt(u)-.076,z);
   }
  }
 }
 // Sculpt the bumper, lamps, grille and chrome into one continuous end surface.
 for(const sign of [-1,1]){
  const back=sign>0,z=back?rear:front,b=belt(+back),a=width(+back);
  const edgePoints=ends[+back];
  const xs=near?sort([0,.006,.036,.074,.098,.162,.235,.28,.355,.425,.54,.63,.79,.83,.888,.915,.95,1].flatMap(u=>[-u,u])):far?[-1,-.425,0,.425,1]:[-1,-.91,-.75,-.53,-.425,0,.425,.53,.75,.91,1];
  const rim=edgePoints.slice(2,9);
  const bottom=rim[0][1],span=rim.at(-1)[1]-bottom;
  const rowsY=rim.map(p=>(p[1]-bottom)/span);
  const ys=near?[.176,.212,.237,.262,.32,.39,.414,.47,.501,.515,.562,.59,.61,.638,.65,.685,.706,.74,.772,.802,.835,.865,.886,.93,1]:far?[.176,.65,.866,1]:[.176,.262,.39,.515,.61,.706,.802,.865,1];
  lensRegion=near&&!back;
  patch(xs,ys,(x,v)=>{
   const k=Math.abs(x),edge=k*k*k;
   const f=T.MathUtils.clamp((v-.176)/.824,0,1),outline=edgePoints.slice(8);
   const topX=k*outline[0][0];
   const i=Math.max(1,outline.findIndex(([px])=>px<=topX+1e-6));
   const [x0,y0]=outline[i-1],[x1,y1]=outline[i];
   const topY=y0+(y1-y0)*(x0-topX)/(x0-x1);
   const hi=Math.max(1,rowsY.findIndex(t=>t>=f-1e-7)),lo=hi-1;
   const rimX=rim[lo][0]+(f-rowsY[lo])*(rim[hi][0]-rim[lo][0])/(rowsY[hi]-rowsY[lo]);
   const arch=(v>.59&&v<.97?Math.sin(Math.PI*(v-.59)/.38):0)*.042;
   const y=bottom+(topY-bottom)*f+arch*(k-.4)*(1-k**6);
   const lip=(suv?.104:sedan?.092:.079)*(v<.47?1:.65);
   const inset=v>.6&&v<.89?(k<.425?.054:.019):v===.47?.048:0;
   return [x*rimX,y,z+sign*(lip-inset)*(1-edge)*(1-f**10)];
  },(x,v)=>{
   const k=Math.abs(x);
   if(far&&v>.65&&v<.87&&k>.42)return back?[0xde1515,.94]:[0xfff8dd,1.2];
   if(back&&truck)return [null];
   if(near&&v>.212&&v<.237&&k>.63&&k<.86)return [back?0x9f1b13:0xb7b5a9];
   if(v<.262||v>.32&&v<.39&&k<.915)return [black];
   if(v>.39&&v<.414&&k<.915)return [suv?0x484b4d:0x242328];
   if(near&&v>.47&&v<.501)return [black];
   if(back&&k<.28&&v>.47&&v<.61){
    if(k>.235||v<.501||v>.59)return [black];
    if(near&&v>.515&&v<.562&&k>.006&&(k<.036||k>.074&&k<.098||k>.14&&k<.162))return [0x4a423c];
    return [0xeee1cc,.18];
   }
   if(back&&v>.638&&v<.65&&k<.355)return [silver];
   if(!back&&near){
    // Reflector cups and a narrow light guide behind a curved lens.
    const startX=suv?.54:van?.54:truck?.63:.425;
    const rise=sedan?.17*(k-.45):type==='hatch'?.21*(k-.56):0;
    const y=v-rise;
    const base=suv?.61:truck?.39:bus?.47:sedan?.65:.638;
    const high=suv?.865:truck?.59:bus?.65:sedan?.802:.835;
    if(k>=startX&&k<.95&&y>base&&y<high+.035){
     if(k>.915||y<base+.023)return [0x1a1d21];
     if(y>high)return [0xf6f6dd,.82];
     if(k>.888)return [0xef9735,.38];
     const rim=Math.hypot((k-(k<.69?.602:.79))/.093,(y-(high+base)*.5)/((high-base)*.47));
     if(rim<.64)return [0xd7e8f1,.66];
     return rim<1.1?[0x788b9f,.21]:[0x344153,.09];
    }
    const width=suv?.54:sedan?.425-.19*(v-.61):van?.5:truck?.63:bus?.355:.355;
    const low=suv?.56:sedan?.61:truck?.47:.65;
    if(k<width&&v>low&&v<(suv?.886:bus?.74:.835)){
     const rib=suv?k>.235&&k<.28||k>.074&&k<.098||k>.425:v>.74&&v<.772||v>.65&&v<.685;
     return rib?[0x363b41]:[0x0c1014];
    }
    if(v>.501&&v<.59&&k<(sedan?.915:suv?.54:.79))return [0x191d20];
    if(suv&&v<.47&&k<.54)return [0x535454];
    return [null];
   }
   if(!back&&v>.47&&v<.59&&k<.86)return [v>.515?black:0x393636];
   if(back){
    const high=suv||van||bus;
    if(high&&k>.79&&k<.915&&v>.515&&v<.802)
     return k>.83&&k<.888&&v>.562?[0xde1515,.94]:[0x451011];
    if(k<.425&&v>.802&&v<.835&&!high)return [0x631017,.27];
    if(k>.425&&k<.95&&v>.685&&v<.886){
     if(k>.915||v<.706||v>.865)return [0x341419];
     if(v>.802||k>.83||v<.74&&k>.54)return [0xd70c12,1.05];
     return k>.63&&k<.79&&v<.772?[0xffdec9,.14]:[0x631010,.38];
    }
   }else if(k>.425&&k<.95&&v>.65&&v<.886){
    if(k>.915||v<.706||v>.865)return [0x272933];
    if(v>.802||k>.86)return [0xfff8dd,1.52];
    return k>.54&&k<.79&&v>.74?[0xc0ccde,.46]:[0x262738];
   }
   if(!back&&k<.425&&v>.61&&v<.865)return [v>.802||v<.65?0x3a4349:0x141517];
   if(back&&van&&k<.006&&v>.414)return [black];
   return [null];
  },sign<0);
  lensRegion=false;
 }
 part(new T.BoxGeometry(w*.74,.082,length-.08),black,0,.204,(rear+front)/2);
 if(truck){
  const profile=range(far?8:near?20:10,t=>t*2*Math.PI),form=x=>Math.abs(x)<1e-7?0:Math.sign(x)*Math.abs(x)**.105;
  patch(range(far?1:near?20:4),profile,(u,t)=>[half*form(Math.cos(t)),2.27+1.356*form(Math.sin(t)),-2.74+9.22*u],
   (u,t)=>[near&&Math.cos(t)>.93&&Math.round(u*68)%2===0?0xaaa9a5:0xc5c2b7],true);
  for(const side of [-1,1])patch(far?[-1,1]:[-1,-.95,-.84,-.54,-.5,-.04,.04,.5,.54,.84,.95,1],far?[0,1]:[0,.08,.14,.19,.91,1],
   (x,v)=>[half*x,.916+2.706*v,1.87+side*4.61],(x,v)=>Math.abs(x)>.95||Math.abs(x)<.05||v<.08?[black]:[Math.abs(Math.abs(x)-.52)<.03?silver:0xc3bfb0],side<0);
  part(new T.BoxGeometry(2.27,.27,9.14),black,0,.785,1.87);
  part(new T.BoxGeometry(1.32,.24,2.98),black,0,.488,-3.08);
  if(near){
   part(new T.CylinderGeometry(.5,.37,.18,18),0x444345,0,.632,-2.33);
   for(const side of [-1,1]){
    part(new T.CylinderGeometry(.236,.236,.794,14),silver,side*.849,.49,-3.16,Math.PI/2);
    part(new T.BoxGeometry(.087,.13,8.94),0x444345,side*1.17,.873,1.87);
   }
  }
  for(const s of [-1,1])part(new T.BoxGeometry(.48,.16,.048),0xd8281b,s*.84,.72,6.442);
 }
 for(const side of [-1,1])for(const z of axles){
  const x=side*(half-.118);
  if(far){
   part(new T.CircleGeometry(radius,7).rotateY(side*Math.PI/2),black,side*half,radius,z);
   continue;
  }
  part(new T.CylinderGeometry(radius,radius,.221,near?24:8),black,x,radius,z,0,Math.PI/2);
  if(!near){part(new T.CircleGeometry(radius*.61,8).rotateY(side*Math.PI/2),silver,side*half,radius,z);continue}
  part(new T.CylinderGeometry(radius+.032,radius+.032,.08,10),0x101114,side*(half-.277),radius+.005,z,0,Math.PI/2);
  const rim=side*(half-.003);
  part(new T.CylinderGeometry(radius*.674,radius*.674,.013,truck?12:24),0x444345,rim,radius,z,0,Math.PI/2);
  part(new T.TorusGeometry(radius*.646,.015,truck?3:5,truck?12:22).rotateY(Math.PI/2),silver,rim,radius,z);
  const spokes=sedan?9:suv?5:bus||truck?6:van?8:7;
  for(let j=0;j<spokes;j++){
   const t=j*2*Math.PI/spokes;
   part(new T.BoxGeometry(.022,radius*.56,suv?.068:.034),silver,rim,radius+.34*radius*Math.cos(t),z+.34*radius*Math.sin(t),t);
  }
  part(new T.CylinderGeometry(.059,.059,.035,12),silver,rim,radius,z,0,Math.PI/2);
 }
 const g=new T.BufferGeometry();
 for(const [key,values,size] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',colors,3],['mask',mask,2]])
  g.setAttribute(key,new T.Float32BufferAttribute(values,size));
 g.setAttribute('lens',new T.Float32BufferAttribute(lenses,2));
 g.setAttribute('finish',new T.Float32BufferAttribute(finishes,1));
 g.setIndex(indices);
 return g;
}
