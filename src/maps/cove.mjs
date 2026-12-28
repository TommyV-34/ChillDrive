import {roads,pose,half,project,pavement,junction,ease} from './routes.mjs?v=8ea934e8b0e3';
import {riviera} from './riviera.mjs?v=8ea934e8b0e3';
import {rand} from './scenery.mjs?v=8ea934e8b0e3';
const pi=Math.PI;
export function inCove(r,s){
 return r===roads.halka?s>=4632&&s<=5232:r===roads.kiyi&&s<=300;
}

// The coast is cut only into unpaved terrain. Preserve every vertex
// belonging to a road, including shared shoulder and intersection edges.
export function inlet(xyz,faces,tags){
 const paved=new Uint8Array(xyz.length/3);
 for(let i=0;i<faces.length;i++)if(tags[Math.floor(i/3)])paved[faces[i]]=1;
 for(let i=0;i<xyz.length;i+=3){
  const x=xyz[i],z=xyz[i+2];
  if(paved[i/3]||x<3340||z<1130||z>1910)continue;
  const a=project(roads.halka,x,z,1490,1830),b=project(roads.kiyi,x,z,0,153);
  const ring=inCove(a.r,a.s),coast=inCove(b.r,b.s);
  if(!ring&&!coast||a.dist<17||b.dist<6.8||a.dist>350&&b.dist>200)continue;
  const edge=Math.min(a.dist-17,b.dist-(b.d>0?22:7));
  const cut=Math.min(ease(edge/16),ease((a.s-4632)/50),ease((5232-a.s)/50));
  if(a.d<0&&cut>0){
   const shore=ease((b.dist-30)/77);
   const band=(1-(1-shore)*ease((b.s-270)/39))*ease((1910-z)/72)*ease((350-a.dist)/72);
   xyz[i+1]+=(-7-xyz[i+1])*cut*band;
   if(b.d>0&&b.dist<24&&b.s<299)xyz[i+1]+=(b.y-xyz[i+1])*ease((22-b.dist)/6);
  }else if(ring&&a.d>17&&a.d<128){
   const lift=ease((a.d-22)/73)*ease((128-a.d)/31)*ease((a.s-4632)/46)*ease((5232-a.s)/48);
   xyz[i+1]+=lift*38;
  }
 }
}

const villas=[
 // bays, floors, entrance, recessed wing, balcony, tiled eaves
 [5,2,1,0,2,false],[6,3,4,2,1,true],[4,2,2,1,0,true],[5,3,0,3,3,false],
 [7,2,3,2,4,true],[4,3,1,0,1,false],[6,2,0,4,2,false],[5,2,3,1,0,true]
];
const blues=[0x155583,0x157776,0x234576,0x1d729e],lime=0xf3e5c9;
export function village(kit,ground){
 const {frame,out}=kit;
 out.bloom=[];out.canvasSails=[];
 for(const [s,d] of [[4770,114],[4810,193],[4894,165],[4990,92],[5055,119],[5097,60],[5145,87],[5120,108],[5176,147]]){
  const p=pose(roads.halka,s,-d);
  if(ground(p.x,p.z,0)>0)continue;
  const yaw=-p.heading+.31,f=frame(p.x,0,p.z,yaw);
  const h=31+rand(s)*14;
  f.form('cone','enamel',0xe7f1ee,0,.82,0,3,3,10,0,0,pi);
  f.form('cube','enamel',0x165272,0,1,0,5.82,.71,17);
  f.post(0xc3c1ab,0,h/2,0,.19,h);
  out.canvasSails.push({x:p.x,z:p.z,h,yaw});
 }
 for(let s=34;s<296;s+=6){
  const p=pose(roads.kiyi,s,-14-rand(s)*5),f=frame(p.x,p.y,p.z,-p.heading);
  for(let j=0;j<3;j++){
   const k=rand(s+j);
   f.form('rock','limestone',j===1?0x837d6d:0xa59b89,-5*j,-8.8-10*j-k*3,0,4.3+k*2.17,6+3*k,5+k*4,1.5*k,.1+k*.22,.43);
  }
 }
 // A broken ledge below the headland, with pockets of stone pine.
 for(let i=0;i<72;i++){
  const s=46+i*3.24,k=rand(3*i),d=22+k*5;
  const p=pose(roads.kiyi,s,d),h=ground(p.x,p.z,p.y),f=frame(p.x,h,p.z,-p.heading);
  if(h<3)continue;
  f.form('rock','limestone',0x988e7a,0,-3.6,0,3.4+2*k,4+2*k,5,k,.52,k*.45);
  if(i%3===0)out.trees.push([{x:p.x,y:h-.5,z:p.z},i,5+k*6,10+(i/3)%3,.93]);
 }
 for(let i=0;i<100;i++){
  const s=5194+rand(i)*37,d=-24-rand(197+i)*124;
  const p=pose(roads.halka,s,d),h=ground(p.x,p.z,p.y);
  if(h<1)continue;
  out.trees.push([{x:p.x,y:h-1,z:p.z},i,6+rand(i+135)*10,10+i%3,1.13]);
 }
 for(const s of [4638,4646,5211,5223,5230]){
  for(let j=0;j<7;j++){
   const p=pose(roads.halka,s+rand(j)*4,-21-j*4);
   out.trees.push([{x:p.x,y:ground(p.x,p.z,p.y),z:p.z},j,11+rand(s+j)*6,10+(j%3),1.2]);
  }
 }
 function villa(p,type,level,seed){
  const [n,stories,entry,breakAt,bal,roof]=villas[type];
  const farm=p.r===roads.bag,tiled=farm||roof,floors=farm?2:stories;
  const width=n*2,depth=8,H=3*floors,blue=farm?[0x475741,0x703c29,0x295a55][type%3]:blues[type%4];
  const yaw=-p.heading-pi/2,base=Math.max(p.y,ground(p.x,p.z,p.y))+.24;
  const f=frame(p.x,base,p.z,yaw),origin=f.pt();
  for(const dx of [-width/2,0,width/2])for(const dz of [2,-4,-depth]){
   const q=f.pt(dx,0,dz),a=pavement(q.x,q.z);
   if(a.dist<half(a.r,a.s)+1)return;
  }
  const put=(name,x,y,z,w=1,h=1,l=1,color=lime,turn=0,range=136,rx=0)=>{
   out.bulvar.items.push({...f.pt(x,y,z),name,w,h,l,color,yaw:yaw+turn,range,rx,rz:0,origin});
  };
  const trim=(color,...args)=>f.form('cube','enamel',color,...args);
  const wall=farm?0xdec5a1:[0xfff4da,0xf2efe4,0xffe8c7,0xf2e4d6][(seed+level)%4];
  if(farm){
   f.form('cube','limestone',0xd6b68f,0,1.51,-3.93,width+.13,3.04,7.8);
   for(const d of [-1,1])f.form('cube','limestone',0xb29871,d*width/2,H/2,.09,.49,H,.37);
  }
  const join=breakAt?breakAt*2-width/2:-width/2;
  for(let j=0;j<n;j++){
   const x=2*j+1-width/2,z=j<breakAt?-.96:0;
   for(let k=0;k<floors;k++){
    const y=3*k;
    if(!k&&j===entry){
     put('DoorFrame_'+['Trim','Wooden','Metal_Single'][type%3],x,y,z);
     put('Door_'+(type%3+1),x+.5,y+.02,z-.11,1,1.03,1,blue);
     trim(blue,x,2.78,z+.31,2,.13,.88);
     continue;
    }
    put(['Trim_Window','Brick_Window_Trim_Single','Brick_Window_Square_Single'][(j===0?type+1:type)%3],x,y,z,1,1,1,wall);
    for(const d of [-1,1])trim(blue,x+d*.79,y+1.64,z+.25,.33,1.64,.09,d*.19);
    trim(lime,x,y+.76,z+.26,1.84,.11,.43);
   }
   put('Cornice_Trim_Center',x,H,z,1,.68,1,wall,0,255);
   if(tiled)put('Roof_Slate_Center',x,H+.52,z,1,.53,.85,0xce603b,0,255);
   else trim(wall,x,H+.33,z,2,.46,.24);
  }
  for(const u of [-1,1]){
   const edge=u*width/2;
   for(let j=0;j<2;j++){
    const z=-2-4*j;
    put('Brick_Plain_3',edge,-.4,z,2,floors+.14,1,wall,u*pi/2,350);
    for(let k=0;k<floors;k++){
     put('Brick_Inset_Window_Curved',edge+u*.28,k*3,z,1,1,1,wall,u*pi/2);
     for(const side of [-1,1])trim(blue,edge+u*.55,k*3+1.61,z+side*1.35,.09,1.65,.55);
    }
   }
   trim(wall,edge,H+.32,-depth/2,.18,.54,depth);
  }
  if(breakAt)trim(wall,join,H/2,-.48,.18,H,.98);
  const bx=bal*2+2-width/2,bz=bal<breakAt?-.96:0;
  for(let k=1;k<floors;k++){
   const h=k*3;
   trim(lime,bx,h,bz+.71,4.21,.22,1.58);
   for(let j=-5;j<=5;j++)trim(blue,bx+j*.38,h+.53,bz+1.49,.048,.96,.055);
   trim(blue,bx,h+1.04,bz+1.49,4.05,.089,.1);
   for(const u of [-1,1])trim(blue,bx+2*u,h+1,bz+.76,.08,.1,1.47);
   if(!level)out.bloom.push({...f.pt(bx,h+.49,bz+1.62),yaw,w:3.7,h:1.35,seed});
  }
  put('Brick_Plain_3',0,0,-depth,n,floors,1,wall,pi,445);
  for(let j=0;j<n;j+=2)for(let k=0;k<floors;k++){
   const x=2*j+1-width*.5;
   put('Trim_Window',x,3*k,-depth-.25,1,1,1,wall,pi,256);
   for(const d of [-1,1])trim(blue,x+d*.78,3*k+1.68,-depth-.53,.29,1.45,.085);
  }
  put('Roof_4x4',0,H+.12,-4,n/2,1,2,tiled?0xd36642:wall,0,445);
  put('distance',0,0,-.99,width,H,1,wall,0,-136);
  put('shade',0,.035,1,width*1.24,4.8,1,0xffffff,0,90,-pi/2);
  if(type%3!==1){
   trim(lime,width*.26,H+.85,-3,1.1,1.8,.81);
   trim(0xa44428,width*.26,H+1.8,-3,1.25,.22,.98);
  }
  const lift=level?14:4.2;
  f.form('cube','limestone',0xd7c5ac,0,-lift/2,-2.8,width+.44,lift,10.67);
  f.hull(width,H+lift,depth,0,(H-lift)/2,-depth/2);
  if(!level){
   for(const side of [-1,1]){
    const edge=entry*2+1-width/2+side*1.6;
    if(Math.abs(edge)<width/2){
     trim(blue,edge,.5,2.34,.16,1.06,.22);
     trim(lime,edge,1.07,2.34,.27,.12,.32);
    }
   }
   const u=(type%2?1:-1)*(width/2-.65);
   out.bloom.push({...f.pt(u,2.31,.61),yaw,w:2.02,h:5.2,seed});
   for(let i=0;i<3;i++)trim(0xeedbc1,entry*2+1-width/2,-.12-i*.15,2.7+i*.27,2.41,.19,.31);
  }
 }
 riviera(kit,ground,villa);
 for(const r of [roads.halka,roads.kiyi]){
  const start=r.loop?4632:0,end=r.loop?5232:300,w=half(r,start);
  for(let s=start+2;s<end;s+=4){
   if(junction(r,s,3))continue;
   const p=pose(r,s,w+1.74),f=frame(p.x,p.y,p.z,-p.heading);
   f.form('cube','limestone',0xded3c1,0,-.27,0,3.48,.76,4.16,0,Math.atan(p.slope));
   f.form('cube','enamel',lime,-1.6,.1,0,.22,.18,4.12,0,Math.atan(p.slope));
   if(s%24<4){
    f.form('cube','limestone',0xb49e82,1.1,.38,-1.23,.83,.64,2.32);
    out.bloom.push({...f.pt(1.05,.88,-1.23),yaw:-p.heading-pi/2,w:2.63,h:.83,seed:s});
    f.post(0x204251,1,2.56,0,.09,5.26);
    f.box(0x1e3441,1,5.16,0,.48,.12,.48);
    f.form('cube','light',0xffebbf,1,4.89,0,.33,.48,.33);
   }
  }
  if(r.loop)for(let i=0;i<61;i++){
   const s=4639+i*9.7;
   if(junction(r,s,4))continue;
   const p=pose(r,s,19.7),f=frame(p.x,p.y,p.z,-p.heading);
   if(i%3===1)continue;
   f.form('cube','limestone',0xbba17f,0,.32,0,.58,1.04,9.78,0,Math.atan(p.slope));
   f.form('cube','enamel',0xe5d9c4,0,.878,0,.68,.112,9.81,0,Math.atan(p.slope));
   f.hull(.58,1.1,9.78,0,.32,0);
   for(const j of [-3,0,3])out.trees.push([f.pt(.34,.39,j),i+j,1.1+rand(i+j)*1.3,10,1.72]);
  }
  for(let level=0;level<(r.loop?4:1);level++){
   const stride=level?21:16;
   for(let i=0,s=start+8+(level%2)*7;s<end;s+=stride,i++){
    const dist=w+(level?8+level*18:6.9),p=pose(r,s,dist),seed=i+level*73;
    if((level||r.loop||s<235)&&!junction(r,s,8)&&rand(seed+6)>.16)
     villa(p,(i*3+level*5)%8,level,seed);
    if(junction(r,s,2))continue;
    for(const u of [0,1]){
     const a=pose(r,s+(u?6:-7),dist-(level?4:2.52)),q=pavement(a.x,a.z);
     if(q.dist<half(q.r,q.s)+2)continue;
     const id=10+(seed+u)%3;
     const h=(id===11?12:id===12?9:5)+rand(seed+u)*3;
     out.trees.push([{x:a.x,y:ground(a.x,a.z,a.y)-.23,z:a.z},seed+u,h,id,1]);
    }
   }
  }
 }
}
