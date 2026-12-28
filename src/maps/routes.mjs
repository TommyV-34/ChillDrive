import {CatmullRomCurve3,Vector3} from 'three';
// Authored coordinates are east, south, elevation.
import {routes as classicRoads} from './classic.mjs?v=cc18e6ea4e0c';
export const classic=typeof location==='undefined'?process.env.CHILL_CLASSIC==='1':new URLSearchParams(location.search).has('classic')||globalThis.classicMap===true;
const routes=classic?classicRoads:{
 halka:[30,[[350,2100,12],[230,1700,18],[310,1250,24],[600,900,30],[1000,770,36],[1330,900,46],[1560,1120,56],[1850,1210,60],[2150,1190,56],[2500,1050,46],[2850,900,40],[3250,950,36],[3510,1200,30],[3560,1530,24],[3350,1850,16],[3000,1990,12],[2600,2060,12],[2250,2200,24],[1850,2290,34],[1450,2230,24],[1050,2310,13],[680,2320,9]]],
 bulvar:[18,[[600,900,30],[620,1200,27],[640,1500,24],[660,1800,19],[680,2060,13],[680,2320,9]]],
 cadde5:[14,[[230,1700,18],[430,1580,21],[640,1500,24],[850,1450,31],[1060,1430,43],[1280,1480,52]]],
 cadde8:[14,[[310,1250,24],[460,1225,26],[620,1200,27],[800,1190,31],[980,1080,35],[1000,770,36]]],
 sanayi:[14,[[350,2100,12],[510,2080,12],[680,2060,13],[850,1990,17],[960,1850,27],[1060,1690,44]]],
 avrupa:[12,[[1450,2230,24],[1545,2090,10],[1590,1900,4],[1560,1710,4],[1590,1520,5],[1530,1360,14],[1410,1200,32],[1330,900,46]]],
 yokus:[8,[[1560,1710,4],[1450,1690,19],[1330,1730,36],[1200,1680,48],[1060,1690,44]]],
 kule:[8,[[1450,2230,24],[1370,2060,24],[1330,1890,31],[1330,1730,36],[1310,1600,46],[1280,1480,52],[1310,1330,46],[1410,1200,32]]],
 anadolu:[12,[[2250,2200,24],[2140,2060,9],[2110,1880,4],[2140,1690,4],[2090,1510,5],[2150,1380,14],[2310,1330,28],[2460,1210,40],[2500,1050,46]]],
 cinar:[8,[[2140,1690,4],[2250,1660,18],[2370,1700,32],[2500,1640,42],[2620,1520,44],[2600,1370,42],[2640,1200,42],[2850,900,40]]],
 ekspres:[14,[[2500,1050,46],[2480,850,54],[2570,680,60],[2790,610,60],[3010,630,60],[3170,760,52],[3250,950,36]]],
 neon1:[10,[[2570,680,60],[2690,770,52],[2850,900,40]]],
 neon2:[10,[[3010,630,60],[2960,770,49],[2850,900,40]]],
 gecit:[9,[[2790,610,60],[2700,480,72],[2540,440,85],[2420,330,99],[2520,200,113],[2720,220,127],[2860,330,140],[3000,270,152],[2980,120,166],[3140,40,178],[3320,90,188],[3420,220,179],[3320,340,166],[3200,430,152],[3290,540,139],[3470,480,126],[3620,540,114],[3600,680,101],[3430,740,89],[3420,870,77],[3580,920,64],[3690,1040,50],[3640,1160,38],[3510,1200,30]]],
 kiyi:[9,[[3560,1530,24],[3710,1610,36],[3790,1770,48],[3690,1910,54],[3780,2050,46],[3680,2200,40],[3500,2170,44],[3390,2290,36],[3210,2230,30],[3060,2330,22],[2870,2270,14],[2720,2200,9],[2600,2060,12]]],
 koy:[7,[[3350,1850,16],[3240,1740,32],[3110,1770,46],[3010,1660,58],[3090,1530,64],[3230,1450,56],[3180,1310,46],[3240,1160,38],[3250,950,36]]],
 bag:[7,[[3010,1660,58],[2880,1720,48],[2750,1640,46],[2620,1520,44]]]
};
export const roads={},nodes=[],list=[];
export const clamp=t=>Math.min(1,Math.max(0,t)),ease=t=>clamp(t)**2*(3-2*clamp(t));
const mod=(a,n)=>((a%n)+n)%n;
const cells=new Map(),cell=(x,z)=>Math.floor(x/40)*1000+Math.floor(z/40);
export function pose(r,s,d=0){
 const u=(r.loop?mod(s,r.length)/r.length:clamp(s/r.length))*r.n;
 const i=Math.min(r.n-1,Math.floor(u)),f=u-i,a=r.pts[i],b=r.pts[i+1];
 const dx=a.dx+(b.dx-a.dx)*f,dz=a.dz+(b.dz-a.dz)*f;
 return {x:a.x+(b.x-a.x)*f-d*dz,z:a.z+(b.z-a.z)*f+d*dx,y:a.y+(b.y-a.y)*f,dx,dz,
  heading:Math.atan2(dx,-dz),r,s,d,slope:(b.y-a.y)/r.step};
}
export function project(r,x,z,start=0,end=r.n){
 let min=Infinity,s=0;
 for(let i=start;i<end;i++){
  const a=r.pts[i],b=r.pts[i+1],u=b.x-a.x,v=b.z-a.z;
  const t=clamp(((x-a.x)*u+(z-a.z)*v)/(u*u+v*v));
  const dist=(x-a.x-t*u)**2+(z-a.z-t*v)**2;
  if(dist<min){min=dist;s=(i+t)*r.step}
 }
 const a=pose(r,s);
 a.d=(z-a.z)*a.dx-(x-a.x)*a.dz;a.dist=Math.sqrt(min);
 return a;
}
export function nearestRoad(x,z){
 let best;
 const local=cells.get(cell(x,z));
 for(const [r,start,end] of local||all){
  const a=project(r,x,z,start,end);
  if(!best||a.dist<best.dist)best=a;
 }
 if(local&&best.dist>65)for(const [r] of all){
  const a=project(r,x,z);
  if(a.dist<best.dist)best=a;
 }
 return best;
}
export function half(r,s){
 if(!classic||!r.loop)return r.width/2;
 return 15-6*ease(Math.min(s-r.south,r.length-s)/30);
}
export function district(r,s){
 if(!classic)return r.loop||r.name==='ekspres'?'Otoyol':({gecit:'Dağ',kiyi:'Sahil',koy:'Kasaba',bag:'Kasaba'})[r.name]||'Şehir';
 if(r.loop)return s<r.south?'Otoyol':'Sahil';
 return ({orman:'Orman',dag:'Dağ',kasaba:'Kasaba',koprulu:'Kasaba',toprak:'Kasaba',liman:'Liman',rihtim:'Liman'})[r.name]||'Şehir';
}
export function junction(r,s,pad=0){
 return r.joints.some(j=>{const d=Math.abs(s-j.s);return Math.min(d,r.loop?r.length-d:d)<j.radius+pad});
}
for(const [name,[width,points]] of Object.entries(routes)){
 const loop=name==='halka',curve=new CatmullRomCurve3(points.map(([x,z,y])=>new Vector3(x,y,z)),loop,'centripetal');
 curve.arcLengthDivisions=points.length*150;
 const length=curve.getLength(),n=Math.ceil(length/3);
 const r={name,loop,width,points,length,n,step:length/n,joints:[],id:list.length,pts:[]};
 roads[name]=r;list.push(r);
 for(let i=0;i<=n;i++){
  const a=curve.getPointAt(i/n),t=curve.getTangentAt(i/n),k=Math.hypot(t.x,t.z);
  r.pts.push({x:a.x,y:a.y,z:a.z,dx:t.x/k,dz:t.z/k});
 }
}
const all=list.map(r=>[r,0,r.n]);
roads.halka.south=classic?project(roads.halka,3350,1480).s:roads.halka.length;
const points=list.flatMap(r=>r.points);
for(const x of [1350,1525,1700,1875,2050])for(const z of [1150,1290,1430,1570])points.push([x,z]);
for(const [x,z] of points){
 if(nodes.some(p=>p.x===x&&p.z===z))continue;
 const arms=list.map(r=>project(r,x,z)).filter(p=>p.dist<.2);
 if(arms.length<2)continue;
 const main=arms.find(a=>a.r.loop)||arms.find(a=>a.r.name==='cadde')||arms[0];
 const node={x,z,arms,main};nodes.push(node);
 for(const a of arms){
  const radius=Math.max(...arms.map(p=>half(p.r,p.s)))+6;
  a.r.joints.push({node,s:a.s,radius});
 }
}
for(const r of list){
 const buckets=new Map();
 for(let i=0;i<=r.n;i++){
  const a=r.pts[i];
  for(const j of r.joints){
   const {main}=j.node;
   if(main.r===r||!main.r.loop)continue;
   const distance=Math.abs(i*r.step-j.s);
   if(distance>240)continue;
   const ring=project(main.r,a.x,a.z);
   if(ring.dist<half(main.r,ring.s)+r.width/2+2){
    j.radius=Math.max(j.radius,distance+5);
    const entry=main.r.joints.find(p=>p.node===j.node);
    const gap=Math.abs(ring.s-main.s);
    entry.radius=Math.max(entry.radius,(classic?gap:Math.min(gap,main.r.length-gap))+6);
   }
   a.y=ring.y+(a.y-ring.y)*ease((ring.dist-24)/36);
  }
  const id=cell(a.x,a.z);
  for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
   const key=id+u*1000+v;
   if(!buckets.has(key))buckets.set(key,[r,Math.max(0,i-1),0]);
   buckets.get(key)[2]=Math.min(r.n,i+1);
  }
 }
 for(const [key,val] of buckets){
  if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push(val);
 }
}
export function rail(r,s){
 if(!classic)return !junction(r,s,7)&&(r.loop||r===roads.bulvar||r===roads.ekspres||r===roads.kiyi||r===roads.gecit&&s%260<162);
 if(junction(r,s,5)||r===roads.dag&&s>r.length-125)return false;
 if(r.loop)return s<r.south&&s>40&&Math.abs(s-1190)>55;
 return r.name==='dag'&&Math.abs(s-projectPeak)>55&&s%310<104;
}
export const projectPeak=classic?project(roads.dag,2490,190).s:project(roads.gecit,3320,90).s;
export const startPose=pose(roads.halka,classic?350:project(roads.halka,1330,900).s+38,6);
// The union of the ribbons includes the wider road at oblique merges.
export function pavement(x,z,a=nearestRoad(x,z)){
 let best=a;
 if(!junction(a.r,a.s,35)||a.r.loop)return a;
 for(const [r,start,end] of cells.get(cell(x,z))||[]){
  if(r===a.r||r.width<a.r.width)continue;
  const p=project(r,x,z,start,end);
  if(p.dist-half(r,p.s)<best.dist-half(best.r,best.s))best=p;
 }
 return best;
}
export function gripAt(x,z){
 const a=pavement(x,z);
 return a.r.name!=='toprak'&&a.dist<half(a.r,a.s)+.25||isPaved(x,z)?1:.75;
}
export const isPaved=(x,z)=>!classic?false:x>1350&&x<2050&&z>1150&&z<1570||x>2390&&x<3160&&z>1290&&z<1610||Math.hypot(x-2490,z-190)<51;
