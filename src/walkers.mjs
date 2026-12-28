import * as T from 'three';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';

function cloneRig(scene){
 const clone=scene.clone(),pairs=new Map();
 function map(a,b){pairs.set(a,b);a.children.forEach((c,i)=>map(c,b.children[i]))}
 map(scene,clone);
 for(const [mesh,copy] of pairs)if(mesh.isSkinnedMesh){
  const skeleton=mesh.skeleton.clone();
  skeleton.bones=mesh.skeleton.bones.map(b=>pairs.get(b));
  copy.bind(skeleton,mesh.bindMatrix);
 }
 return clone;
}

export function walkers(root,material){
 const cloth=material('cloth',{map:null,normalMap:null,roughnessMap:null,vertexColors:true,
  color:0xdedede,roughness:.99,metalness:0,envMapIntensity:.08});
 const loader=new GLTFLoader(),people=[];
 for(let id=0;id<6;id++){
  const pool={objects:[],count:0};people.push(pool);
  loader.load('./assets/people/walk-'+id+'.glb',({scene,animations})=>{
   const height=new T.Box3().setFromObject(scene,true).getSize(new T.Vector3()).y;
   scene.scale.setScalar([1.79,1.66,1.84,1.7,1.76,1.68][id]/height);
   scene.traverse(m=>{
    if(!m.isMesh)return;
    m.material=cloth;m.castShadow=true;m.receiveShadow=true;
   });
   pool.make=()=>{
    const model=cloneRig(scene);root.add(model);
    const mixer=new T.AnimationMixer(model);
    return {model,mixer,actions:['idle','walk'].map(name=>mixer.clipAction(animations.find(a=>a.name===name)))};
   };
  });
 }
 return {
  begin(){for(const p of people)p.count=0},
  put(k,x,y,z,face,walk,t){
   const p=people[k%6];if(!p.make||p.count>=7)return;
   const obj=p.objects[p.count]??=p.make();p.count++;
   const {model,mixer,actions}=obj;
   model.visible=true;model.matrixWorldAutoUpdate=true;model.position.set(x,y+.11,z);model.rotation.y=face+Math.PI;
   if(obj.walk!==walk){mixer.stopAllAction();actions[+walk].play();obj.walk=walk}
   mixer.setTime(t+k*.42);
  },
  finish(){for(const p of people)for(let j=p.count;j<p.objects.length;j++)p.objects[j].model.visible=p.objects[j].model.matrixWorldAutoUpdate=false}
 };
}
