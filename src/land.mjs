import {pines} from './pines.mjs?v=7b3f56962545';
import {surfaceSets,roadside,clock} from './realms.mjs?v=7b3f56962545';
import {surfaces} from './surfaces.mjs?v=7b3f56962545';
import * as T from 'three';
import {point,at,wrap,count,spacing} from './track.mjs?v=7b3f56962545';
function seed(s){
 return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
}
// A continuous rocky ridge supports the trees even when viewed from the
// opposite leg of a hairpin.
function ridge(i){
 const h=10.7+1.6*Math.sin(i*.19)+1.1*Math.cos(i*.37);
 return {h,d:.56+.32*h+.58*Math.sin(i*.57+7)};
}
function tuft(){
 const pos=[],rng=seed(158);
 for(let i=0;i<18;i++){
  const a=i*2.4,x=(rng()-.5)*.7,z=(rng()-.5)*.7;
  const dx=.059*Math.cos(a),dz=.059*Math.sin(a);
  pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x+dz*5,.32+rng()*.64,z-dx*5);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
function chevron(sign){
 const art=document.createElement('canvas');
 art.width=384;art.height=256;
 const ctx=art.getContext('2d');
 ctx.fillStyle='#201c22';ctx.fillRect(0,0,384,256);
 ctx.strokeStyle='#ffbd32';ctx.lineWidth=10;ctx.strokeRect(11,11,362,234);
 ctx.translate(192,128);ctx.scale(sign,1);ctx.lineWidth=54;
 for(const x of [-107,18]){
  ctx.beginPath();ctx.moveTo(x,-85);ctx.lineTo(x+91,0);ctx.lineTo(x,85);ctx.stroke();
 }
 const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshStandardMaterial({map,roughness:.7,emissiveMap:map,emissive:0x827656});
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*3.*smoothstep(.005,.24,reflectedLight.directDiffuse.r);
    #include <opaque_fragment>`);
 };
 return mat;
}
export function mountain(scene,rain){
 const signs=[chevron(-1),chevron(1)],board=new T.PlaneGeometry(1.68,1.12);
 const {asphalt:roadMat,rock:wallMat,soil:earth}=surfaces(rain);
 const variants=surfaceSets(roadMat,wallMat,earth);
 const {place,props}=roadside();
 const lamps=Array.from({length:3},()=>{const l=new T.PointLight(0xffb060,0,29,1.82);scene.add(l);return l});
 const bulb=new T.BoxGeometry(),reflector=new T.BoxGeometry();
 const luminous=new T.MeshBasicMaterial({color:new T.Color(12,7,2.6)});
 const prism=new T.MeshStandardMaterial({emissive:0xff7a20,emissiveIntensity:.36});
 prism.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=vec3(8.,3.6,.65)*smoothstep(.06,.75,reflectedLight.directDiffuse.r*2.);
    #include <opaque_fragment>`);
 };
 const concrete=new T.MeshStandardMaterial({color:0x868486,side:T.DoubleSide});
 const {limbs,crown,branchMat,pineMat}=pines(seed(734));
 const solid=new T.MeshLambertMaterial({side:T.DoubleSide});
 const box=new T.BoxGeometry(),grass=tuft(),stem=new T.CylinderGeometry(.48,1,1,6);
 const trunk=stem.clone();
 const block=40,loaded=new Map();
 function build(chunk){
  const start=chunk*block,end=start+block,group=new T.Group();
  group.userData.lights=[];
  group.userData.look=[];
  const rng=seed(wrap(start)+400),batches=new Map(),obj=new T.Object3D();
  function add(geo,color,position,w,h,d,rotation=0,tilt=0){
   obj.position.fromArray(position);obj.scale.set(w,h,d);obj.rotation.set(0,rotation,tilt,'YXZ');obj.updateMatrix();
   if(!batches.has(geo))batches.set(geo,[]);
   batches.get(geo).push([obj.matrix.clone(),new T.Color(color)]);
  }
  function span(i,off,y,w,h,color){
   const a=new T.Vector3(...point(i,off(i),y)),b=new T.Vector3(...point(i+1,off(i+1),y));
   add(box,color,a.clone().lerp(b,.5).toArray(),w,h,a.distanceTo(b)+.018);
   obj.lookAt(b);obj.updateMatrix();batches.get(box).at(-1)[0].copy(obj.matrix);
  }
  function strip(material,section,visible=()=>true){
   const coords=[],uv=[],indices=[];
   for(let i=start;i<=end;i++){
    const row=section(i,at(i)),n=row.length;
    for(let j=0;j<n;j++){
     const [d,y,u]=row[j];
     coords.push(...point(i,d,y));
     uv.push(u??j/(n-1),i*spacing/(material===roadMat?10:5));
     if(j>0&&i>start&&visible(at(i-1))){
      const k=(i-start)*n+j;
      indices.push(k-n-1,k-n,k,k,k-1,k-n-1);
     }
    }
   }
   if(!indices.length)return;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(indices);g.computeVertexNormals();
   const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;group.add(mesh);
   if(variants.has(material))group.userData.look.push([mesh,variants.get(material)]);
  }
  strip(roadMat,(i,a)=>[[-a.width,0],[a.width,0]]);
  for(const side of [-1,1]){
   strip(earth,(i,a)=>[[side*(a.width-.04),-.016],[side*(a.width+.63),-.032]]);
   strip(wallMat,(i,a)=>{
    const {h,d}=ridge(i);
    const row=Array.from({length:10},(_,j)=>{
     const y=h*j/10;
     const dx=.56+.32*y+(.72*Math.sin(i*.57+j)+.48*Math.cos(i*.29-j*1.7))*Math.min(1,y*.43);
     return [side*(a.width+dx),y-.14];
    });
    row.push([side*(a.width+d),h],[side*(a.width+d+2.3),h-.45],
     [side*(a.width+d+2.7),h*.46],[side*(a.width+.56),-.14]);
    return row;
   },a=>!a.tunnel&&a.cliff!==side);
   strip(wallMat,(i,a)=>[[side*(a.width+.56),.01,0],[side*(a.width+1),-5,1],[side*(a.width+9),-52,8]]);
  }
  strip(concrete,(i,a)=>Array.from({length:19},(_,j)=>{
   const theta=Math.PI*Math.min(1,Math.max(0,(j-1)/16));
   return [-(a.width+.45)*Math.cos(theta),j===0||j===18?-.1:2.7+3.5*Math.sin(theta),j*.17];
  }),a=>a.tunnel);
  for(let i=start;i<end;i++){
   const a=at(i),rot=-a.heading,s=a.cliff,w=a.width;
   if(a.tunnel){
    for(const side of [-1,1]){
     span(i,j=>side*(at(j).width+.33),.58,.23,1.18,0x9a9491);
     if(i%5===0)add(bulb,0xffd691,point(i,side*4.75,3.96),.14,.16,2.5,rot);
    }
    continue;
   }
   place(i,a,add);
   for(const offset of [45,27,12,4]){
    const bend=at(i+offset);
    if(!bend.hairpin||at(i+offset-1).hairpin)continue;
    const side=s*(w+.41);
    const arrow=new T.Mesh(board,signs[+(bend.k>0)]);
    arrow.position.fromArray(point(i,side,1.72));arrow.rotation.y=rot;
    group.add(arrow);
    add(stem,0x525762,point(i,side,.8),.074,1.68,.074,rot);
   }
   if(wrap(i)%44===2){
    const side=s,base=side*(w+.23);
    add(stem,0x292a32,point(i,base,3.75),.113,7.55,.113,rot);
    add(box,0x354054,point(i,base-side*.97,7.46),2.02,.095,.1,rot);
    add(box,0x222327,point(i,base-side*2,7.45),.66,.19,1.12,rot);
    add(bulb,0xffffff,point(i,base-side*2,7.335),.55,.066,1,rot);
    group.userData.lights.push({i,pos:point(i,base-side*2,7.14)});
   }
   if(a.guard){
    if(i%2===0)add(reflector,0xffc773,point(i,s*(w+.196),.67),.061,.11,.21,rot);
    span(i,j=>s*(at(j).width+.29),.59,.13,.34,0xaaa9ac);
    add(box,0x62636a,point(i,s*(w+.36),.355),.126,.84,.13,rot);
   }
   if(i%5===0){
    add(box,0xe7e4d9,point(i,s*(w+.29),.45),.12,1,.145,rot);
    add(box,0x2c2630,point(i,s*(w+.29),.774),.127,.216,.153,rot);
    add(reflector,0xffb239,point(i,s*(w+.29),.78),.12,.092,.167,rot);
   }
   if(i%3===0){
    const top=ridge(i);
    const h=8+rng()*11,p=point(i,-s*(w+top.d+1+.52*Math.sin(i*38)),top.h-.74);
    const spin=rng()*6,lean=Math.sin(i*28)*.071;
    const width=h*(1.13+.22*Math.sin(i*57));
    add(trunk,0x362826,[p[0],p[1]+h*.29,p[2]],h*.013,h*.64,h*.013,rot);
    add(limbs,0xffffff,p,width,h,width,spin,lean);
    for(const angle of [spin,spin+Math.PI/2])add(crown,0xffffff,p,width,h,width,angle,lean);
   }
   for(let j=0;j<8;j++){
    const p=point(i,(j<4?-1:1)*(w+.15+rng()*.43),-.068),u=rng()*2;
    p[0]+=u*a.dx;p[2]+=u*a.dz;
    const r=.11+rng()*.28;
    add(grass,0x887348,p,r*1.4,r,r*1.5,rng()*6);
   }
  }
  for(const [geo,batch] of batches){
   const m=new T.InstancedMesh(geo,props.has(geo)?props.get(geo)[1]:geo===limbs?branchMat:geo===crown?pineMat:geo===bulb?luminous:geo===reflector?prism:solid,batch.length);
   batch.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,tint)});
   if(props.has(geo))m.userData.realm=props.get(geo)[0];
   if(geo===grass||geo===trunk)m.userData.realm=0;
   if(geo===limbs)group.userData.branches=m;
   if(geo===crown)group.userData.canopy=m;
   m.castShadow=true;m.receiveShadow=geo!==limbs&&geo!==crown;group.add(m);
  }
  scene.add(group);return group;
 }
 let last=null,lastLamp=-1,current=-1,lod=1;
 return (i,world,now,detail=1)=>{
  clock.value=now*.001;
  const theme=world===1?0:world;
  const id=Math.floor(i/block);
  if(last!==id){
  last=id;
  for(let j=id-3;j<=id+4;j++)if(!loaded.has(j))loaded.set(j,build(j));
  for(const [j,g] of loaded)if(j<id-3||j>id+4){
   g.traverse(m=>{if(m.isInstancedMesh)m.dispose();else if(m.isMesh&&m.geometry!==board)m.geometry.dispose()});
   scene.remove(g);loaded.delete(j);
  }
  }
  if(lastLamp===i&&current===theme&&detail===lod)return;
  lod=detail;
  current=theme;
  for(const [j,g] of loaded){
   for(const [mesh,mats] of g.userData.look)mesh.material=mats[world];
   for(const m of g.children)if(m.userData.realm!==undefined)m.visible=m.userData.realm===theme;
   const branches=g.userData.branches;
   if(branches){
    branches.visible=!theme&&Math.abs((j+.5)*block-i)*spacing<122*detail;
    g.userData.canopy.visible=!theme&&!branches.visible;
   }
  }
  lastLamp=i;
  const nearby=[...loaded.values()].flatMap(g=>g.userData.lights).sort((a,b)=>Math.abs(a.i-i)-Math.abs(b.i-i));
  lamps.forEach((l,j)=>{
   if(nearby[j])l.position.fromArray(nearby[j].pos);
   l.color.set([0xffb060,0xffb060,0xc325ff,0x61fafa,0xffb060][world]);
   l.intensity=nearby[j]?[149,149,198,68,0][world]:0;
  });
 };
}
