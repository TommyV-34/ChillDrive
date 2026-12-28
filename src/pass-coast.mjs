import * as T from 'three';
import {route} from './maps/pass.mjs?v=8ea934e8b0e3';
import {soft} from './model.mjs?v=8ea934e8b0e3';

export function landmarks(scene,c,add,bulbs,scenery){
 function glow(s,d,y,size,color,light=false){
  const p=route.pose(s,d),v=new T.Vector3(p.x,p.y+y,p.z);
  const obj=new T.Sprite(new T.SpriteMaterial({map:soft,color:new T.Color(...color),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  obj.scale.set(size,size*.85,1);obj.position.copy(v);scene.add(obj);scenery.push({obj,s});
  if(light)bulbs.push({s,p:v});
  return obj;
 }
 add('Dome',96,-19,-.8,1.36,.2);
 glow(96,-19,20,3,[3,.12,.07]);
 for(let s=182;s<1610;s+=246)add('Sock',s,8,-.48,1,Math.PI*.34);
 // Assemble a vaulted gallery from short tilted sections, not one straight tube.
 for(let s=route.tunel[0];s<=route.tunel[1];s+=4){
  add('Portal',s,0,0,1,0,Math.atan(route.pose(s).slope));
  if((s-route.tunel[0])%12===0)for(const d of [-5.61,5.61])glow(s,d,4.12,2.75,[3.6,1.57,.33],true);
 }
 for(const s of [6180,6272])for(const side of [-1,1])
  for(let i=0;i<5;i++)add('Rock',s+2*i*(s===6180?1:-1),side*(13+i),-2,3.42+i*.15,i);
 const {x0,z0,cell}=route.grid,verts=[],faces=[];
 for(const [x,z] of route.gol.maske){
  const i=verts.length/3;
  for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])verts.push(x0+(x+a)*cell,route.gol.kot,z0+(z+b)*cell);
  faces.push(i,i+2,i+1,i+2,i+3,i+1);
 }
 const lake=new T.BufferGeometry();lake.setAttribute('position',new T.Float32BufferAttribute(verts,3));lake.setIndex(faces);lake.computeVertexNormals();
 scene.add(new T.Mesh(lake,new T.MeshPhongMaterial({color:0x2b596f,shininess:32,emissive:0x0b2236})));
 for(let s=8020;s<9412;s+=4)for(const side of [-1,1]){
  const v=Math.sin(s*.27+side);
  if(v<-.67)continue;
  const d=side*(route.pose(s).width/2+2.7+v*1.36);
  add('Bamboo',s,d,-.71,[1,.92+v*.28,.87],side===1?0:Math.PI,.04*v);
 }
 for(const s of [8176,8832,9180]){
  add('Torii',s,0,0,[2.47,1.15,1.23],-Math.PI/2);
  for(const side of [-1,1])glow(s-1,side*6.1,2.4,1.6,[4,.94,.11],true);
 }
 // Boats and distant harbour lamps remain at sea level even on the elevated coast road.
 for(let s=9460;s<11990;s+=57){
  for(let j=0;j<3;j++)glow(s+7*j,-132+Math.sin(s)*27,.8-route.pose(s).y,2.36,[1.87,1.47,.78]);
 }
 for(let j=0;j<29;j++){
  const s=12134+j*11,side=j%2?1:-1;
  if(j%9===6)continue;
  const d=side*(10.98+Math.cos(j)*.87);
  add(j%3===0?'Inn':'Shed',s,d,-.52,[1.07,1+Math.sin(j)*.11,1.02+Math.cos(j)*.08],side===1?0:Math.PI);
  if(j%3===0)glow(s,side*7.23,2.43,1.4,[2,1,.36],true);
 }
 for(let s=12478;s<12774;s+=6){
  for(const k of [-1,1])add('Stone',s,k*6.51,-4.4,[1.14,1.6,1.09],k===1?0:Math.PI,Math.atan(route.pose(s).slope)*k);
  if((s-12478)%36===0){
   const d=(s%8?1:-1)*(16+Math.abs(Math.sin(s))*14);
   add('Boat',s,d,-route.pose(s).y,1.31,Math.sin(s)*.89);
   glow(s,d,6.64-route.pose(s).y,1.8,[2.7,1.77,.98]);
  }
 }
 add('Beacon',12770,-11,-1.1,1.06);
 const flash=glow(12770,-11,19.42,12,[5,3.7,1.9]);
 const moon=new T.Mesh(new T.SphereGeometry(22,24,16),new T.MeshBasicMaterial({fog:false,color:0xd4eaff}));
 const veil=new T.Sprite(new T.SpriteMaterial({map:soft,color:0x6786b0,opacity:.54,transparent:true,fog:false,depthWrite:false,blending:T.AdditiveBlending}));
 veil.scale.setScalar(250);scene.add(moon,veil);
 return s=>{
  veil.visible=c.detail>=.5;
  moon.position.set(c.x-225,c.y+137,c.z+840);veil.position.copy(moon.position);
  const clear=route.manzara.some(([a,b])=>s>=a&&s<=b)||s<1684||s>6960&&s<7440||s>12400;
  scene.fog.density=T.MathUtils.lerp(scene.fog.density,clear?.0051:.0082,.045);
  if(flash.visible)flash.material.opacity=.44+.56*Math.pow(.5+.5*Math.sin(performance.now()*.003),5);
 };
}
