import * as T from 'three';
import {at,point,wrap} from './track.mjs?v=7b3f56962545';
import {surfaces} from './surfaces.mjs?v=7b3f56962545';
import {surfaceSets,roadside,clock} from './realms.mjs?v=7b3f56962545';
import {vehicles} from './vehicles.mjs?v=7b3f56962545';

const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,8);
const solid=new T.MeshLambertMaterial(),glow=new T.MeshBasicMaterial({color:new T.Color(3,3,3)});
const tint={value:0};
const towers=new T.MeshLambertMaterial();
towers.onBeforeCompile=s=>{
 s.uniforms.realm=tint;
 s.vertexShader='varying vec2 facade;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  facade=uv*vec2(length(instanceMatrix[0].xyz)*.54,length(instanceMatrix[1].xyz)*.33);
 `);
 s.fragmentShader='uniform float realm;varying vec2 facade;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 cell=fract(facade);
  float h=fract(sin(dot(floor(facade),vec2(54.1,72.37)))*3466.34);
  float win=step(.19,cell.x)*step(.26,cell.y)*step(.48,h);
  vec3 warm=mix(vec3(.94,.47,.17),vec3(.52,.74,1.),step(.73,h));
  if(realm==2.)warm=mix(vec3(1.,.008,.32),vec3(.02,.89,1.),step(.65,h));
  if(realm==3.)warm=vec3(.04,.7,.61);
  if(realm==4.)outgoingLight=outgoingLight*3.+vec3(.49,.2,.07)*win;
  else outgoingLight+=warm*(.8*h*win+.05*cell.y);
  #include <opaque_fragment>
 `);
};
function sign(text,number){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=180;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#005955';ctx.fillRect(0,0,768,180);ctx.strokeStyle='#ecfff4';ctx.lineWidth=5;
 ctx.strokeRect(7,7,754,166);ctx.fillStyle='#eed86a';ctx.fillRect(30,26,127,53);
 ctx.font='bold 34px Arial';ctx.fillStyle='#121e2c';ctx.fillText('O – '+number,41,65);
 ctx.fillStyle='white';ctx.font='bold 51px Segoe UI';ctx.fillText(text,181,69);
 ctx.font='bold 55px Segoe UI';for(let i=0;i<4;i++)ctx.fillText('↓',78+i*190,144);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map});
}
export function expressway(scene,rain){
 const fleet=vehicles(scene),blocks=new Map();
 const {asphalt,rock,soil}=surfaces(rain),roads=surfaceSets(asphalt,rock,soil).get(asphalt);
 const {place,props}=roadside();
 const boards=['Sahil Yolu','Körfez Viyadüğü','Kent Merkezi','Finans Bölgesi','Avrasya Tüneli'].map((s,i)=>sign(s,i+1));
 const plane=new T.PlaneGeometry(14,3.28);
 const light=new T.BoxGeometry(),tower=new T.BoxGeometry();
 const amber=0xffb464,ice=0x71cfff;
 const step=80,unit=new T.Object3D(),axis=new T.Vector3(0,1,0);
 function build(id){
  const group=new T.Group(),batches=new Map(),start=id*step;
  const decks=[];
  function add(g,col,p,x,y,z,yaw=0,tilt=0){
   unit.position.fromArray(p);unit.scale.set(x,y,z);unit.rotation.set(0,yaw,tilt,'YXZ');unit.updateMatrix();
   if(!batches.has(g))batches.set(g,[]);
   batches.get(g).push([unit.matrix.clone(),new T.Color(col)]);
  }
  function girder(i,d,y,span,h,w,col,g=box){
   const p=point(i,d,y),end=new T.Vector3(...point(i+span,d,y));
   const mid=new T.Vector3(...p).lerp(end,.5);
   add(g,col,mid.toArray(),w,h,mid.distanceTo(end)*2+.04);
   unit.lookAt(end);unit.updateMatrix();batches.get(g).at(-1)[0].copy(unit.matrix);
  }
  function cable(a,b){
   const from=new T.Vector3(...a),delta=new T.Vector3(...b).sub(from);
   add(tube,0xffab78,from.addScaledVector(delta,.5).toArray(),.065,delta.length(),.065);
   unit.quaternion.setFromUnitVectors(axis,delta.normalize());unit.updateMatrix();
   batches.get(tube).at(-1)[0].copy(unit.matrix);
  }
  for(const offset of [0,-21]){
   const pos=[],uv=[],idx=[];
   for(let i=start;i<=start+step;i++){
    const j=pos.length/3;
    pos.push(...point(i,offset-9.5),...point(i,offset+9.5));uv.push(0,i*.2,1,i*.2);
    if(j)idx.push(j-2,j-1,j,j,j-1,j+1);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(idx);g.computeVertexNormals();
   const m=new T.Mesh(g,asphalt);m.receiveShadow=true;group.add(m);decks.push(m);
  }
  for(let i=start;i<start+step;i++){
   const a=at(i),k=wrap(i),rot=-a.heading;
   if(i%2===0){
    for(const d of [-30.5,-10.5,9.5]){
     girder(i,d,.42,2,.92,d===-10.5?2.1:.48,0x808994);
     girder(i,d,1,2,.14,d===-10.5?2.15:.26,0xc5cedd);
     if(i%4===0)add(light,d<0?amber:ice,point(i,d,1.13),.23,.08,.17,rot);
    }
    if(a.tunnel){
     girder(i,0,10.3,2,.5,22,0x525468);
     for(const side of [-1,1]){
      girder(i,side*10,5,2,11,.75,0x9093a9);
      girder(i,side*9.56,2.2,2,.23,.08,0x1b93d7,light);
      girder(i,side*6,9.95,2,.12,.42,ice,light);
      if(k%8===0){
       add(box,0x48516d,point(i,side*9.51,5),.4,10,.64,rot);
       add(light,amber,point(i,side*9.25,6),.13,4,.13,rot);
      }
     }
    }
   }
   if(k%12===0&&!a.tunnel){
    const d=k%24===0?-10.2:9.73,side=Math.sign(d);
    add(tube,0x64687b,point(i,d,5),.115,10,.115);
    add(box,0x697385,point(i,d-1.8*side,9.85),4,.16,.22,rot);
    add(light,amber,point(i,d-3.45*side,9.69),1.32,.18,.46,rot);
    if(a.leg===0){
     add(tube,0x464556,point(i,16,4),.26,9,.28);
     for(let j=0;j<10;j++){
      const angle=rot+j*2.4,r=2.9+(j%3)*.4;
      for(let n=0;n<4;n++){
       const d=r*(n+.5)/4;
       const p=point(i,16,8.2+d*.9-d*d*.29);
       p[0]+=Math.cos(angle)*d;p[2]-=Math.sin(angle)*d;
       add(box,j%2?0x287e62:0x18543c,p,r*.31,.12,.28+.42*Math.sin((n+.2)*.9),angle,.9-d*.58);
      }
     }
    }
   }
   if(a.tunnel)continue;
   if(i%6===0)place(i,a,add);
   if(k%120===9||a.leg===2&&k%50===5){
    for(const side of [-1,1])add(box,0x8396a5,point(i,side*9.7,4.8),.34,9.6,.44,rot);
    add(box,0x8894a4,point(i,0,9.1),20,.48,.62,rot);
    const board=new T.Mesh(plane,boards[at(i+70).leg]);
    board.position.fromArray(point(i,0,8.95));board.rotation.y=rot;group.add(board);
   }
   if(a.leg===1){
    if(k%80===0){
     for(const d of [-32,11]){
      add(box,0x9c5958,point(i,d,13),2.2,74,3,rot);
      add(light,0xff3211,point(i,d,50.2),.6,.7,.6,rot);
      for(let j=-7;j<=7;j++)if(j)cable(point(i,d,47),point(i+j*5,d,1.1));
     }
     for(const h of [30,46])add(box,0xb45147,point(i,-10.5,h),45,1.6,2,rot);
    }
    if(k%4===0)girder(i,-10,-.58,4,1,42,0x363944);
   }else if(a.leg===2&&k%55===0){
    add(box,0xa9a2ae,point(i,0,10),100,1.5,10,rot);
    for(const s of [-1,1]){
     add(box,0x596179,point(i,s*11,4.6),2,10,8,rot);
     add(light,ice,point(i,0,9.2),19,.12,.15,rot);
    }
   }
   if(k%14===0){
    for(const side of [-1,1]){
     const far=a.leg<2;
     if(far&&side>0)continue;
     const seed=Math.abs(Math.sin(k*791.2+side*45)),height=16+seed*(a.leg===3?155:54);
     const d=side*(side===1?25:48)+(far?-98:0)+side*(seed*17);
     const width=12+seed*11;
     add(tower,seed>.62?0x385a75:0x455075,point(i,d,height*.5-12),width,height+24,18,rot);
     if(!far){
      add(tower,0x313554,point(i,d,height+3),width*.74,6,15,rot);
      add(light,seed>.5?ice:0xff4466,point(i,d,height),width+.5,.37,18.5,rot);
     }
    }
   }
  }
  for(const [geo,batch] of batches){
   const material=geo===tower?towers:geo===light?glow:props.get(geo)?.[1]||solid;
   const m=new T.InstancedMesh(geo,material,batch.length);
   batch.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)});
   if(props.has(geo))m.userData.realm=props.get(geo)[0];
   group.add(m);
  }
  scene.add(group);
  return {group,decks};
 }
 let last;
 return (c,world,now)=>{
  const id=Math.floor(c.index/step);
  if(id!==last){
   for(let j=id-2;j<=id+4;j++)if(!blocks.has(j))blocks.set(j,build(j));
   for(const [j,{group,decks}] of blocks)if(j<id-2||j>id+4){
    for(const child of group.children)if(child.isInstancedMesh)child.dispose();
    for(const mesh of decks)mesh.geometry.dispose();
    scene.remove(group);blocks.delete(j);
   }
   last=id;
  }
  clock.value=now*.001;tint.value=world;
  for(const {group,decks} of blocks.values()){
   for(const m of decks)m.material=roads[world];
   for(const m of group.children)if(m.userData.realm)m.visible=m.userData.realm===world;
  }
  fleet(c,world);
 };
}
