import {pose,half,junction,pavement} from './routes.mjs?v=2386f2d4c934';
export const rand=i=>{const t=Math.sin(3.21+i*125.97)*25201.72;return t-Math.floor(t)};
export const steel=0x364456,ivory=0xffedcd,amber=0xffab3e,wood=0x864729,glass=0x264757;
export function scenery(ground,out={parts:[],trees:[],solids:[],lines:[],signs:[],lights:[],trucks:[]}){
 function frame(x,y,z,yaw=0){
  const a=Math.cos(yaw),b=Math.sin(yaw);
  const pt=(u=0,h=0,v=0)=>({x:x+a*u+b*v,y:y+h,z:z-b*u+a*v,yaw});
  function form(g,m,col,u,h,v,w,t,l,turn=0,rx=0,rz=0){
   const p={...pt(u,h,v),g,m,col,w,t,l,yaw:yaw+turn,rx,rz};
   out.parts.push(p);return p;
  }
  const box=(col,...d)=>form('cube','metal',col,...d);
  const post=(col,u,h,v,w,t,l=w)=>form('tube','metal',col,u,h,v,w,t,l);
  function hull(w,h,l,u=0,k=h/2-.45,v=0){out.solids.push({...pt(u,k,v),w,h,l})}
  function sign(txt,u,h,v,w,t,color='#205048',turn=0){out.signs.push({...pt(u,h,v),w,t,yaw:yaw+turn,txt,color,dir:1})}
  function line(p,q,w,col=steel){out.lines.push([pt(...p),pt(...q),w,col])}
  function lamp(u,h,v,intensity=90){out.lights.push({...pt(u,h,v),intensity})}
  function tree(i,h,type,spread=1,u=0,v=0){out.trees.push([pt(u,-.45,v),i,h,type,spread])}
  return {pt,form,box,post,hull,sign,line,lamp,tree};
 }
 function site(r,s,d,w=1,l=1,flat=false,turn=0){
  if(junction(r,s,l/2+3))return;
  const p=pose(r,s,d),yaw=-p.heading+turn,f=frame(p.x,p.y,p.z,yaw);
  for(const k of [-.5,0,.5])for(const j of [-.5,0,.5]){
   const q=f.pt(w*k,0,l*j),a=pavement(q.x,q.z);
   if(a.dist<half(a.r,a.s)+.95)return;
  }
  return flat?f:frame(p.x,ground(p.x,p.z,p.y),p.z,yaw);
 }
 return {frame,site,out};
}
