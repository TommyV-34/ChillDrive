// Horizontal centreline sampled every two metres. The two tunnel cuts have
// identical tangent, gradient and cross section, so the portal is a translation.
const spacing=2,grade=.072,track=[];
const pi=Math.PI;
let x=0,z=0,y=452,heading=0;
function advance(turn,leg,hairpin=false){
 const i=track.length,dx=Math.sin(heading),dz=-Math.cos(heading);
 track.push({x,y,z,heading,dx,dz,leg,hairpin,k:turn/spacing});
 const mid=heading+turn*.5,ds=turn?spacing*Math.sin(turn/2)/(turn/2):spacing;
 x+=ds*Math.sin(mid);z-=ds*Math.cos(mid);y-=grade*spacing;heading+=turn;
}
const radii=[32,30,34,27,24,32,30,26,31,34,28,32];
for(let leg=0;leg<13;leg++){
 const sign=leg%2?-1:1;
 const periods=leg===0?2:2+(leg%3===1?1:0);
 const amp=leg===0?.394:.25+.096*Math.cos(leg*1.17);
 const base=heading;
 for(let j=0;j<200;j++){
  const t=(j+1)/200;
  const h=base+sign*amp*Math.sin(2*pi*periods*t)*(1-.13*Math.cos(2*pi*t));
  advance(h-heading,leg);
 }
 if(leg===12)break;
 const n=radii[leg];
 for(let j=0;j<n;j++)advance(sign*pi/n,leg,true);
}
const count=track.length,length=count*spacing;
const portal={x,y:y-452,z};
const wrap=i=>(i%count+count)%count;
function at(i){
 const j=wrap(i),q=(i-j)/count,a=track[j];
 return q?{...a,x:a.x+q*portal.x,y:a.y+q*portal.y,z:a.z+q*portal.z}:a;
}
for(let i=0;i<count;i++){
 const a=track[i],dist=Math.min(i,count-i);
 let near=40;
 for(let j=-40;j<=40;j++)if(track[wrap(i+j)].hairpin)near=Math.min(near,Math.abs(j));
 a.width=5+1.5*Math.max(0,1-near/12);
 a.tunnel=dist<=28;
 a.cliff=a.leg%2?-1:1;
 if(a.hairpin)a.cliff=-a.cliff;
 a.guard=!a.tunnel&&(a.hairpin?a.leg%4===2:i%83>62);
 a.safe=!a.tunnel&&near>=22&&Math.abs(a.k)<.018;
}
const start=35;

export const mountain={track,count,grade,start,portal,name:'Dağ İnişi'};
