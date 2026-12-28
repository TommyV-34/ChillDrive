import * as T from 'three';
import {roadPose} from './track.mjs?v=8ea934e8b0e3';
// The first nine meshes are seeded oak, ash and aspen pairs from ez-tree.
// Last pair is the clustered trunk and sampled twig canopy of fir_tree_01 C.
export function woodland({root,images,material,clock},data,renderer){
 let offset=0;
 function read(){
  const [size,count]=new Uint32Array(data,offset,2);offset+=8;
  const a=new T.InterleavedBuffer(new Float32Array(data,offset,size),8);offset+=4*size;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0));
  g.setAttribute('normal',new T.InterleavedBufferAttribute(a,3,3));
  g.setAttribute('uv',new T.InterleavedBufferAttribute(a,2,6));
  g.setIndex(new T.BufferAttribute(new Uint32Array(data,offset,count),1));offset+=4*count;
  return g;
 }
 const palette=[0xb96e26,0xd3a440,0x885225,0xb58a2e,0xaf6b28,0x979548,0xbb892e,0x7d8a44,0xdab965,0x6d7b49,0x789064,0x537049,0x43663d];
 const tree=[],pose=new T.Object3D();
 const bark=material('bark',{color:0x947764});
 function instances(g,m,capacity,shadow){
  const a=new T.InstancedMesh(g,m,capacity);
  a.castShadow=shadow;a.receiveShadow=shadow;a.frustumCulled=false;a.count=0;root.add(a);return a;
 }
 const bake=new T.Scene(),camera=new T.OrthographicCamera(-9,9,16,-2,.1,70);
 const hemi=new T.HemisphereLight(0xffefdf,0xaf7458,1.45),sun=new T.DirectionalLight(0xffdfa9,2.6);
 sun.position.set(1,1,1);bake.add(hemi,sun);
 camera.position.z=30;
 const billboard=new T.PlaneGeometry(18,18).translate(0,7,0);
 const before=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
 renderer.setClearAlpha(0);
 const originals=Array.from({length:10},()=>[read(),read()]);
 for(let i=0;i<13;i++){
  const id=[5,9,0][i-10]??i;
  const [trunk,leaf]=originals[id].map(m=>i<10?m:m.clone()),fir=id===9;
  if(i>=10)for(const g of [trunk,leaf]){
   const v=g.attributes.position;
   for(let k=0;k<v.count;k++){
    const y=v.getY(k);
    const spread=i===11?.41+.29*y/14:i===12?1.44:1.24;
    v.setXYZ(k,v.getX(k)*spread,i===12?y+Math.max(0,Math.min(1,y/6))*(14-y)*.45:y,v.getZ(k)*spread);
   }
  }
  const map=images[['oak','ash','aspen','firdiff'][Math.floor(id/3)]];
  const tint=new T.Color(palette[i]);
  const props={map,side:T.DoubleSide,alphaTest:fir?.42:.29,alphaToCoverage:true,alphaMap:fir?images.alpha:null};
  const leaves=material(fir?'fir':'grass',{...props,normalScale:new T.Vector2(.16,.16),color:tint},s=>{
   s.uniforms.breeze=clock;
   s.uniforms.sunward={value:new T.Vector3(.26,.212,-.94).normalize()};
   s.vertexShader='varying float crownLight;uniform vec3 sunward;uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 crown=position-vec3(0.,8.6,0.);
    float edge=smoothstep(.62,4.8,length(crown));
    float facing=dot(normalize(mat3(instanceMatrix)*crown),sunward);
    crownLight=.28+.39*edge+.45*smoothstep(4.,14.,position.y)+.41*max(0.,facing);
    transformed.x+=.075*sin(breeze*1.6+position.y*1.7+instanceMatrix[3].x*.4)*smoothstep(2.,11.,position.y);
    `);
   s.fragmentShader='varying float crownLight;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec4 foliage=texture2D(map,vMapUv);
    diffuseColor*=vec4(vec3(.27+dot(foliage.rgb,vec3(.64,1.45,.45))),foliage.a);
   `).replace('#include <opaque_fragment>',`
    outgoingLight=(outgoingLight+diffuseColor.rgb*(.09+.28*max(0.,-normal.z)))*crownLight;
    #include <opaque_fragment>
   `);
  });
  const stem=new T.Mesh(trunk,new T.MeshLambertMaterial({map:images.barkdiff,color:0x927257}));
  const crown=new T.Mesh(leaf,new T.MeshLambertMaterial({...props,color:tint}));
  crown.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
   'vec4 t=texture2D(map,vMapUv);diffuseColor*=vec4(vec3(.13+dot(t.rgb,vec3(.64,1.45,.45))),t.a);')};
  const rt=new T.WebGLRenderTarget(512,512,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter});
  bake.add(stem,crown);renderer.setRenderTarget(rt);renderer.render(bake,camera);bake.remove(stem,crown);
  stem.material.dispose();crown.material.dispose();
  const sprite=new T.MeshBasicMaterial({map:rt.texture,side:T.DoubleSide,alphaTest:.35,alphaToCoverage:true});
  tree.push([instances(trunk,bark,96,true),instances(leaf,leaves,96,true),instances(billboard,sprite,600,false)]);
 }
 renderer.setRenderTarget(before);renderer.setClearAlpha(alpha);
 const sites=new Map(),nearby=new Map();
 const angleCache={};let lastDetail;
 let skip=0,lastReset,prevX=Infinity,prevZ=Infinity,prevYaw=0;
 return {
  add(tile,s,d,h,id,rot,ground){
   if(!sites.has(tile))sites.set(tile,[]);
   sites.get(tile).push({p:roadPose(s,d,ground),h,id,rot});
  },
  plant(tile,p,h,id,rot,spread=1){
   if(!sites.has(tile))sites.set(tile,[]);
   const item={p,h,id,rot,spread};
   sites.get(tile).push(item);
   const key=Math.floor(p.x/96)*10000+Math.floor(p.z/96);
   if(!nearby.has(key))nearby.set(key,[]);
   nearby.get(key).push(item);
  },
  drop(tile){sites.delete(tile)},
  update(c){
   const detail=c.detail??1,kent=c.open&&c.x<1200;
   const changed=lastDetail!==detail||detail<1&&c.sight.moved(angleCache);
   lastDetail=detail;
   if(!changed&&kent&&lastReset===c.resetId&&(prevX-c.x)**2+(prevZ-c.z)**2<2.25&&Math.abs(c.yaw-prevYaw)<.026)return;
   prevX=c.x;prevZ=c.z;prevYaw=c.yaw;
   if(!changed&&!kent&&detail<1&&lastReset===c.resetId&&skip++%5)return;
   lastReset=c.resetId;
   for(const group of tree)for(const m of group)m.count=0;
   const sx=Math.sin(c.yaw),sz=Math.cos(c.yaw);
   let cells=sites.values();
   if(c.open&&detail<1){
    cells=[];
    const range=520*detail;
    for(let i=Math.floor((c.x-range)/96);i<=Math.floor((c.x+range)/96);i++)
     for(let j=Math.floor((c.z-range)/96);j<=Math.floor((c.z+range)/96);j++){
      const rows=nearby.get(i*10000+j);if(rows)cells.push(rows);
     }
   }
   for(const rows of cells)for(const {p,h,id,rot,spread=1} of rows){
    const dx=p.x-c.x,dz=p.z-c.z;
    if(kent&&p.x<1200&&dx*dx+dz*dz>(detail<1?115**2:230**2))continue;
    const dist=Math.sqrt(dx*dx+dz*dz);
    if(dist>520*detail)continue;
    if(detail<1){
     if(!c.sight.sees(p.x,p.z,16)||dist>30&&Math.abs(rot*57)%1>(detail<.5?.48:.8))continue;
    }else if(dist>32&&(c.open?dx*sx-dz*sz<-16:c.z<p.z-8))continue;
    const [wood,leaves,card]=tree[id];
    pose.position.set(p.x,p.y,p.z);pose.scale.set(h*spread/14,h/14,h*spread/14);
    const angle=Math.atan2(dx,dz);
    // Tiny roadside shrubs have the same source triangle count as a full oak.
    // Use the baked canopy below three metres, and a single card in Low.
    if((!kent||h>=3.2)&&dist<(kent?(detail<1?10:26):c.open?37:54)*detail+rot*2&&wood.count<96){
     pose.rotation.y=rot;pose.updateMatrix();
     wood.setMatrixAt(wood.count++,pose.matrix);leaves.setMatrixAt(leaves.count++,pose.matrix);
    }else{
     if(card.count>=600)continue;
     pose.rotation.y=angle;pose.updateMatrix();card.setMatrixAt(card.count++,pose.matrix);
     if((!kent||detail===1)&&dist<142*detail&&card.count<600){pose.rotation.y=angle+1.15;pose.updateMatrix();card.setMatrixAt(card.count++,pose.matrix)}
    }
   }
   for(const group of tree)for(const m of group){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
  }
 };
}
