import {mountain} from './maps/mountain.mjs?v=8ea934e8b0e3';
import {motorway} from './maps/motorway.mjs?v=8ea934e8b0e3';

export const maps={ open:{name:'Açık Dünya',count:1,start:0,grade:0},mountain,motorway,stunt:{name:'Stunt Alanı',count:1,start:0,grade:0},slides:{name:'Drift Parkurları',count:1,start:0,grade:0,track:[{x:0,y:0,z:0,dx:0,dz:-1}],portal:{x:0,y:0,z:10000}}},spacing=2;
export let descent,track,count,length,grade,start,portal,highway,stunt,open;
export function selectMap(id){
 if(!Object.hasOwn(maps,id))throw Error('Bilinmeyen harita');
 ({track,count,grade,start,portal}=maps[id]);
 descent=id==='touge';length=(count-Number(descent))*spacing;highway=id==='motorway';open=id==='open';stunt=id==='stunt'||open;
}
selectMap('mountain');
export const wrap=i=>descent?Math.min(count-1,Math.max(0,i)):(i%count+count)%count;
export function at(i){
 if(descent&&(i<0||i>=count)){
  const a=track[wrap(i)],ds=(i-wrap(i))*spacing;
  return {...a,x:a.x+a.dx*ds,z:a.z+a.dz*ds,y:a.y-a.grade*ds};
 }
 const j=wrap(i),q=(i-j)/count,a=track[j];
 return q?{...a,x:a.x+q*portal.x,y:a.y+q*portal.y,z:a.z+q*portal.z}:a;
}
export function roadPose(s,offset=0,h=0){
 const i=Math.floor(s/2),u=s/2-i,a=at(i),b=at(i+1);
 const heading=a.heading+(b.heading-a.heading)*u;
 return {x:a.x+(b.x-a.x)*u+offset*Math.cos(heading),y:a.y+(b.y-a.y)*u+h,
  z:a.z+(b.z-a.z)*u+offset*Math.sin(heading),heading};
}
export function point(i,off=0,h=0){
 const a=at(i);
 return [a.x-a.dz*off,a.y+h,a.z+a.dx*off];
}
export function sample(p,index){
 let best=Infinity,j=index;
 for(let i=index-3;i<=index+3;i++){
  const a=at(i),d=(p.x-a.x)**2+(p.z-a.z)**2;
  if(d<best){best=d;j=i}
 }
 let a=at(j);
 const along=(p.x-a.x)*a.dx+(p.z-a.z)*a.dz;
 if(along<0){j--;a=at(j)}
 const b=at(j+1);
 const distance=(p.x-a.x)*a.dx+(p.z-a.z)*a.dz;
 const end=(b.x-p.x)*b.dx+(b.z-p.z)*b.dz;
 const u=Math.max(0,Math.min(1,distance/Math.max(.01,distance+end)));
 const dx=a.dx+(b.dx-a.dx)*u,dz=a.dz+(b.dz-a.dz)*u;
 const offset=(p.z-a.z)*dx-(p.x-a.x)*dz;
 return {index:j+(u>=.5?1:0),offset,dx,dz,y:a.y+(b.y-a.y)*u,
  slope:(a.grade??grade)/Math.max(.5,1-offset*a.k),width:a.width+(b.width-a.width)*u};
}
