import * as T from 'three';
import {rand} from './maps/scenery.mjs?v=8ea934e8b0e3';

// Use two crossing planes per trellis panel. Their height follows both
// end posts, even on the steep plots beside the aqueduct.
function foliage(material,map){
 // A card represents a cluster of leaves. Tilt both faces toward the sky
 // after Three flips backface normals. Preserve a little diffuse transmission.
 return material('foliage',{map,normalMap:null,roughnessMap:null,roughness:1,
  side:T.DoubleSide,alphaTest:.39,alphaToCoverage:true,envMapIntensity:.08},s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
    normal=normalize(normal*.55+mat3(viewMatrix)*vec3(0.,.84,0.));
  `).replace('#include <opaque_fragment>',`
    outgoingLight=max(outgoingLight,diffuseColor.rgb*vec3(.32,.46,.29));
    #include <opaque_fragment>
  `);
 });
}
function vineyard(root,rows,material){
 const sheet=document.createElement('canvas');sheet.width=768;sheet.height=192;
 const g=sheet.getContext('2d');
 const branch=(x,y,u,v,w)=>{
  g.strokeStyle='#564025';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 };
 for(let i=0;i<32;i++){
  const x=24*i+11,y=66+rand(i)*35;
  branch(x,78,x+30,y,5);
  for(let j=0;j<55;j++){
   const k=i*55+j,u=x+91*rand(k)-44,v=y+rand(k+6)*109-54;
   g.fillStyle=['#445923','#577122','#77923a','#a8ad45','#354621'][k%5];
   g.beginPath();
   for(let q=0;q<10;q++){
    const angle=q*Math.PI/5+rand(k)*3,r=q%2?7:14;
    g.lineTo(u+Math.cos(angle)*r,v+Math.sin(angle)*r);
   }
   g.fill();
  }
  if(i%3!==1)continue;
  for(let m=0;m<5;m++)for(let n=0;n<=4-m;n++){
   const u=x+(n-2)*5+m*2.4,v=y+22+m*5+rand(n)*3;
   g.fillStyle='#40294b';g.beginPath();g.arc(u,v,3.6,0,Math.PI*2);g.fill();
   g.fillStyle='#b18eaa';g.fillRect(u-1,v-2,1.8,1.5);
  }
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),foliage(material,map),rows.length*2);
 const m=new T.Matrix4(),up=new T.Vector3(0,1,0);
 rows.forEach(([a,b],i)=>{
  const x=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z),z=x.clone().cross(up).normalize();
  for(const side of [1,-1]){
   const y=up.clone().multiplyScalar(1.55).addScaledVector(z,side*.85);
   m.makeBasis(x,y,x.clone().cross(y).normalize());
   m.setPosition((a.x+b.x)/2,(a.y+b.y)/2+1.23,(a.z+b.z)/2);
   mesh.setMatrixAt(2*i+(side>0?1:0),m);
  }
 });
 mesh.receiveShadow=true;root.add(mesh);
}
export function flowers(root,rows,sails,vines,material){
 if(vines?.length)vineyard(root,vines,material);
 const vertices=[];
 for(const {x,z,h,yaw} of sails){
  for(const d of [1,-1]){
   const put=(u,v)=>vertices.push(x+Math.sin(yaw)*u,v,z+Math.cos(yaw)*u);
   put(d*.42,4);put(d*.42,h*(d>0?.98:.81));put(d*h*.32,5.2);
  }
 }
 const gSail=new T.BufferGeometry();
 gSail.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 root.add(new T.Mesh(gSail,new T.MeshBasicMaterial({side:T.DoubleSide,color:0xfff1d0})));
 const sheet=document.createElement('canvas');sheet.width=sheet.height=256;
 const g=sheet.getContext('2d');
 for(let i=0;i<64;i++){
  const x=27+201*rand(i),y=56+rand(i+47)**2*144;
  for(let k=0;k<46;k++){
   const n=i*46+k;
   g.fillStyle=(k<33?['#345627','#45612c','#71833a']:['#9f1846','#f55286','#dd296b'])[n%3];
   g.beginPath();g.ellipse(x+45*rand(n)-22,y+51*rand(n+23)-23,k<33?6:4,3,rand(n)*6,0,Math.PI*2);g.fill();
  }
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),foliage(material,map),rows.length);
 const o=new T.Object3D();
 rows.forEach(({x,y,z,yaw,w,h},i)=>{
  o.position.set(x,y,z);o.rotation.set(0,yaw,.1*Math.sin(i));o.scale.set(w,h,1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
 });
 mesh.receiveShadow=true;root.add(mesh);
}
