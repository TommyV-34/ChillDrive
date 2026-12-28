import {roads,pose,rail} from './routes.mjs?v=8ea934e8b0e3';
const pi=Math.PI;
const styles=[
 // Upper bay, alternate bay, floors, shop, door, roof, outer piers, masonry.
 ['Brick_Window_CurvedDouble','Brick_Inset_Window',5,0,1,2,1,0xe8b092],
 ['Metal_Window_Half','Metal_FullWindow',9,1,0,1,2,0xb2cddb],
 ['Brick_Window_Trim','Brick_Window_Square_Single',4,2,2,3,0,0xfbdfb1],
 ['Trim_Window','Brick_Window_Trim_Single',6,1,1,2,3,0xe0c995],
 ['Brick_Inset_Window_Curved','Brick_Inset_Window_Curved_Small',4,0,2,0,1,0xd68669],
 ['Brick_RedWhite_DoubleWindow','Metal_Window',7,2,0,1,2,0xd9cebb],
 ['Metal_Window','Brick_Window_CurvedDouble',5,0,0,0,0,0xcb8c64],
 ['Brick_Inset_Window','Brick_RedWhite_DoubleWindow',8,2,1,3,3,0xffeecc],
 ['Brick_Window_Trim_Single','Trim_Window',3,1,2,3,1,0xb97a5d],
 ['Metal_FullWindow','Metal_Window_Half',10,0,0,1,3,0xa5b5b3]
];
const stores=['Metal_FirstFloor_Window','Metal_FullWindow','Trim_FirstFloor_Window_001'];
const doors=['Metal_Single','Trim','Wooden'];
const pillars=['Brick_Column_Small','Brick_Column_TrimBricks','Metal_Column_Center','Trim_Column_Center'];
const cornices=['Brick','Metal','Trim'];
const paint=[0x375761,0x92392b,0xd79443,0x1d4640,0x493d48,0x35415e];
const spans=[[42,134],[142,212],[220,276],[326,412],[418,518],[540,574],[635,717],[730,810],[816,896],[902,994],[1004,1074],[1082,1134],[1194,1276],[1282,1338]];
export function boulevard(kit){
 const {frame,out}=kit,r=roads.bulvar;
 const street=out.bulvar={items:[],parking:[],buildings:[]};
 function place(s,side,d=15){
  const p=pose(r,s,d*side),yaw=-p.heading-side*pi/2;
  const f=frame(p.x,p.y+.128,p.z,yaw);
  f.put=(name,x,y,z,w=1,h=1,l=1,color=0xffffff,turn=0,range=150,rx=0,rz=0)=>{
   const obj={...f.pt(x,y,z),name,w,h,l,color,yaw:yaw+turn,rx,rz,range};
   street.items.push(obj);return obj;
  };
  return f;
 }
 function front(s,d,width,index){
  const type=(index*3+(d>0?1:0))%styles.length;
  const [main,alt,levels,store,frameType,cap,column,tint]=styles[type];
  const shop=(store+Number(d>0))%3,door=(frameType+Number(d>0))%3,roof=(cap+Number(d>0))%4;
  const tall=s>854&&s<900||s>300&&s<350;
  const floors=s>1190?Math.max(2,5-Math.floor((s-1190)/44)):tall?levels+9:levels+Math.floor(index/10)%2;
  const f=place(s,d),depth=12,H=3*floors;
  // All bays of a facade change detail together.
  let jitter=0;
  const origin=f.pt(),put=(...args)=>{const part=f.put(...args);part.origin=origin;if(stores.includes(args[0])&&args[2]===0)part.room=sign%6+6*(jitter++%3)};
  const n=width/2,entry=[1,n-2,Math.floor(n*.5),2][index%4];
  const id=street.buildings.length,sign=(id*7+type)%18;
  street.buildings.push({s,d,width,type,floors,entry,shop,door,roof});
  const left=spans.some(pair=>pair.includes(s+d*width/2))?.25:0;
  const right=spans.some(pair=>pair.includes(s-d*width/2))?.25:0;
  f.hull(width+left+right,H+.5,depth,(right-left)/2,H*.5,-depth*.5);
  // Modules are centred on X. Their finished frontage lies at local z=0.
  for(let j=0;j<n;j++){
   const x=2*j+1-width/2;
   if(j===entry){
    put('DoorFrame_'+doors[door],x,0,0);
    put('Door_'+(1+(index+door)%3),x+.5,.01,-.11,1,1.035,1);
   }else put(stores[shop],x,0,0);
   put('Cornice_'+cornices[roof%3]+'_Center',x,2.93,.06,1,.48,1,0xfff3d9);
   put('Cornice_'+cornices[roof%3]+'_Center',x,H,0,1,1,1);
   if(roof===3)put(j%3===1?'Roof_Slate_Window_1':'Roof_Slate_Center',x,H+.93,0);
  }
  for(let k=1;k<floors;k++){
   const y=3*k;
   for(let j=0;j<n;){
    const bay=k===floors-1||k%4===0&&j%3===1?alt:main;
    const double=bay.startsWith('Brick_Inset_')||['Metal_Window','Brick_RedWhite_DoubleWindow','Brick_Window_CurvedDouble'].includes(bay);
    const cells=double&&j+1<n?2:1;
    put(double&&cells===1?'Brick_Window_Square_Single':bay,2*j+cells-width/2,y,0,1,1,1,tint);
    j+=cells;
   }
   if(k%3===1&&levels>4)put('Prop_ACUnit',width/2-2.95,y+.1,.1,1,1,1,0xe8e1d6,0,71);
  }
  for(let j=0;j<=n;j++)if(j===0||j===n||column>1&&j%3===0){
   put(pillars[column],j*(width-.44)/n-width/2+.22,0,.045,1,floors,1,0xfff7e6);
  }
  // Close the block with the same wall and roof pieces. Tile the side facing each alley.
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const edge=s-side*d*width/2;
   const exposed=spans.some(pair=>pair.includes(edge));
   const wall=side*(width/2-.03),turn=side*pi/2,z=-2-j*4;
   put('Brick_Plain_3',wall,0,z,2,floors,1,tint,turn,540);
   if(!exposed){
    const adjacent=street.plan.find(b=>b.d===d&&Math.abs(b.s-edge+side*d*b.width/2)<.01);
    if(adjacent)for(let k=adjacent.height;k<floors;k++)
     put(j===1?'Brick_Inset_Window':'Brick_RedWhite_DoubleWindow',wall+side*.28,k*3,z,1,1,1,tint,turn,180);
    continue;
   }
   for(let k=0;k<floors;k++){
    if(k>0){
     const part=j===1?'Brick_Inset_Window_Curved':type%2?'Brick_RedWhite_DoubleWindow':'Metal_Window';
     put(part,wall+side*.28,3*k,z,1,1,1,tint,turn,190);
    }else for(const a of [-1,1])put(stores[shop],wall+side*.28,0,z+a,1,1,1,0xffffff,turn,190);
   }
   for(const a of [-1,1]){
    put('Cornice_Trim_Center',wall+side*.28,H,z+a,1,1,1,0xffffff,turn,190);
    put('Cornice_Trim_Center',wall+side*.28,2.94,z+a,1,.48,1,0xffffff,turn,190);
   }
   put('Brick_Column_TrimBricks',wall+side*.38,0,z+1.8,1,floors,1,0xffffff,turn,190);
   if(j===1)put('brand'+((id*7+type)%18),wall+side*.94,3.32,z,7,.99,1,0xffffff,turn,126);
  }
  put('Brick_Plain_3',0,0,-depth,n,floors,1,tint,pi,540);
  put('Roof_4x4',0,H+.18,-6,width/4,1,3,0xffffff,0,540);
  put('Brick_Plain_3',0,-.7,-.12,n,.24,1,tint,0,210);
  // Only a distant representation. It is swapped out for individual bays at 150 m.
  put('distance',0,0,-.05,width,H,1,tint,0,-150);
  const accent=paint[sign%6],panel=entry>n/2?-1:1;
  put('brand'+sign,panel*width*.18,3.22,.64,Math.min(width*.52,9),1.01,1,0xffffff,0,121);
  if(index%3!==1){
   put('Roof_4x4',panel*width*.18,3.02,.83,width*.132,1,.392,accent,0,103,.235);
   put('awning',panel*width*.18,2.63,1.61,width*.53,.34,1,accent,0,103);
  }
  if(index%3===1||index%5===2){
   const u=width*.5-.84;
   for(const y of [4.15,6.9])put('Metal_Column_Center',u,y,.1,.22,.79,.22,0x605a4a,0,108,pi/2);
   for(const side of [-1,1])put('blade'+sign,u+side*.065,5.525,1.43,1.55,2.78,1,0xffffff,side*pi/2,108);
  }
  if(type%3===0){
   const x=-width*.24;
   for(let k=1;k<Math.min(7,floors);k++){
    put('deck',x,k*3-.35,.95,1,.5,1,0xffffff,0,98);
    put('rail',x,k*3,.95,1,1,1,0xffffff,0,98);
    if(k>1)put('stairs',x,k*3-3,.95,1,.97,1,0xffffff,0,98);
   }
   put('ladder',x-1,1.8,1.62,1,.55,1,0xffffff,0,98);
  }
  put('shade',0,.018,1.17,width,2.8,1,0xffffff,0,95,-pi/2);
 }
 street.plan=[];
 for(const side of [-1,1]){
  let i=0;
  for(const [from,to] of spans){
   let s=from;
   while(s<to){
    const w=[16,22,14,20,18,24,16,20][(i+(side>0?3:0))%8];
    const width=to-s<w+12?to-s:w;
    const centre=s+width/2;
    const height=centre>1190?Math.max(2,5-Math.floor((centre-1190)/44)):styles[(i*3+Number(side>0))%10][2]+(centre>854&&centre<900||centre>300&&centre<350?9:Math.floor(i/10)%2);
    street.plan.push({s:centre,d:side,width,i,height});i++;s+=width;
   }
  }
 }
 for(const a of street.plan)front(a.s,a.d,a.width,a.i);
 function park(s,d,offset,turn){
  const f=place(s,d,offset),p=f.pt();
  p.yaw+=turn;p.y-=.126;
  street.parking.push(p);
  const n=(street.parking.length-1)*5%3;
  p.height=[1.743,1.514,1.347][n];p.extent=[4.35,3.96,4.57][n];
  out.solids.push({...p,y:p.y+p.height/2,w:1.85,h:p.height,l:p.extent});
  f.put('shade',0,-.10,0,3.05,5.8,1,0xffffff,turn,94,-pi/2);
 }
 for(const d of [-1,1]){
  for(const [start,end] of [[31,284],[316,523],[535,586],[618,1147],[1179,1380]]){
   const length=end-start,steps=Math.round(length/3);
   for(let i=0;i<steps;i++){
    const s=start+length*(i+.5)/steps,p=pose(r,s);
    const parking=s>70&&s<98||s>934&&s<962||s>1220&&s<1250||s>431&&s<463||s>757&&s<793;
    const f=place(s,d),w=(length/steps+.009)/3;
    const angle=Math.atan(-d*p.slope);
    f.put('Sidewalk_NoCurb_3m',0,0,1.5,w,1,1,0xddd1c4,0,270,0,angle);
    if(!parking)f.put('Sidewalk_Straight_3m',0,0,4.5,w,1,.996,0xe2d8ce,0,270,0,angle);
    if(s>714&&s<732||s>574&&s<638||s<327&&s>280||parking||s>1345)continue;
    if(Math.abs(s-(d===1?565:691))<4)continue;
    const j=i+(d>0?3:0),slot=(j*17+Math.floor(s/25)*7+(d>0?13:0))%11;
    if(j%5===1){
     f.tree(j,9+(j*17%6),[1,2,4,5][(j+i*3+Math.floor(j/5))%4],.98,0,4.42);
     f.hull(.43,5,.43,0,2.5,4.42);
     f.put('shade',0,.025,4.42,2.6,2.55,1,0xffffff,0,81,-pi/2);
    }else if(j%10===3){
     f.put('lamp1',0,0,5,1.3,1.47,1.3);f.hull(.22,5.45,.22,0,2.7,5);
     f.put('Prop_Drain',0,-.103,6.46);
    }else if(slot===4||slot===6){
     f.put('hydrant',0,0,5.18,1.3,1.3,1.3);f.hull(.35,1,.42,0,.49,5.18);
    }else if(slot===3||slot===9){
     f.put('bin',0,0,4.76);f.hull(.78,.92,.55,0,.46,4.76);
    }else if(slot===0||slot===10){
     f.put('bench',0,0,4.15,1.62);f.hull(1.88,.89,.5,0,.445,4.15);
    }
   }
  }
  for(const s of [437,444,457,764,778,786,78,88,941,955,1229,1240])park(s,d,10.55,pi/2);
  for(let j=0;j<3;j++)park(720+j*3.35,d,15.45,0);
  for(const s of [319,581,624]){
   const corner=place(s,d,13);
   corner.put('lamp1',0,0,0,1.4,1.43,1.4);
   corner.hull(.26,5.5,.26,0,2.75,0);
   corner.tree(s,9,1,.92,0,-4);
   corner.hull(.4,5,.4,0,2.5,-4);
  }
  for(const s of [320,580,627,722,726,819]){
   const f=place(s,d,10);
   f.put('Prop_Bollard',0,0,0);f.hull(.23,.89,.23,0,.445);
  }
  for(const s of [287,314,588,615,1149,1177]){
   const f=place(s,d,10.5);
   f.put('Metal_Column_Center',0,0,0,.34,1.68,.34);
   for(const k of [-1,1])f.put('signal',k*.12,4.22,0,.54,1.54,1,0xffffff,k*pi/2,182);
   f.hull(.17,5,.17,0,2.5);
  }
  // Dress the existing railway bridge. All additions sit on its faces.
  const bridge=place(529,d,0);
  bridge.put('station',3.11,9.08,0,15,3.45,1,0xffffff,pi/2,206);
  bridge.put('Cornice_Metal_Center',3.08,6.37,0,10,.96,1,0x635851,pi/2,206);
  for(const side of [-1,1]){
   const pillar=place(529,side,13);
   for(const j of [-1,1])pillar.put('Trim_Column_Center',d*side*3.52,-.3,j*1.17,.87,2.2,.7,0xd6ad83,d*side*pi/2,110);
   pillar.put('Brick_Plain_3',d*side*3.53,0,0,1.46,2.04,1,0xcd8462,d*side*pi/2,110);
  }
  for(let s=1346;s<1390;s+=6){
   const quay=place(s,d,12);
   quay.put('rail',0,0,0,1.27,1,1);
   quay.hull(6,1,1.37,0,.5);
   if(s%12===2){quay.put('lamp1',0,0,1.74,1.33,1.26,1.33);quay.hull(.24,4.8,.24,0,2.4,1.74)}
  }
  const stop=place(d===1?565:691,d,12.4);
  for(const x of [-2.7,2.7]){
   stop.put('Metal_Column_Center',x,0,0,.32,1,.32);
   stop.hull(.16,3,.16,x,1.5);
  }
  stop.put('Roof_4x4',0,3.27,.65,1.5,1,.58,0x34656a);
  stop.put('brand18',0,2.91,1.82,5.9,.48);
  stop.put('timetable',-1.95,1.56,.06,1.19,2.28);
  stop.put('Metal_Column_Center',-1.29,0,0,.2,.96,.2);
  stop.hull(1.45,2.28,.09,-1.95,1.56);
  stop.put('bench',0,0,.43,2);
  stop.hull(2.32,.9,.5,0,.45,.43);
 }
 for(const d of [-1,1]){
  for(const s of [37,283,1141,1187,1370]){
   const end=place(s,d,16);
   end.tree(s,12,4,1,0,0);end.hull(.42,6,.42,0,3);
   end.put('bench',2,0,2,1.6);end.hull(1.86,.89,.5,2,.445,2);
   end.put('lamp1',-2,0,2,1.2,1.4,1.2);end.hull(.22,5,.22,-2,2.5,2);
  }
  for(let j=0;j<6;j++){
   const f=place(1340+j*9,d,17);
   f.post(0x304655,0,4,0,.07,8);
   f.hull(.15,8,.15);
   f.put('pennant',0,6.3,.65,1.24,3,1,0xffffff,Math.PI/2*d,220);
  }
 }
 // Ferry silhouettes beyond the existing ring road, clear of the waterfront.
 for(const [x,z,turn] of [[716,2440,.19],[794,2524,-.24]]){
  const f=frame(x,0,z,turn);
  f.form('tube','metal',0x1e3847,0,1.3,0,32,4,7);
  for(let k=0;k<3;k++){
   f.box(0xffedde,0,4.7+k*3,0,46-k*8,3,11-k);
   for(const d of [-1,1])for(let j=-8+k*2;j<=8-k*2;j++)
    f.box(0x1a3a4b,j*2.6,5+k*3,d*(5.55-k*.5),2.17,1.58,.18);
  }
  for(const d of [-1,1]){
   f.post(0x963a24,d*5,15,0,2,7);f.post(0x172b33,d*5,18,0,2.04,1.6);
   f.post(0xeee4ca,d*19,14,0,.14,20);
   f.line([d*19,21,0],[d*7,12,0],.09);
  }
 }
 for(let s=36;s<1395;s+=43){
  if(Math.abs(s-601)<16)continue;
  place(s,s%2?1:-1,3.6).put('Prop_ManholeCover',0,-.135,0,1,.8,1,0xffffff,0,67);
 }
 for(let s=0;s<r.length-4;s+=4)if(rail(r,s+2)){
  const f=place(s+2,1,0);
  if(s%40===20&&Math.abs(s-529)>32)f.put('lamp1',0,.12,0,1.2,1.55,1.2);
  for(const dir of [1,-1])if(!rail(r,s+2-dir*4)){
   f.put('Metal_Column_Center',dir*1.7,0,0,.16,.48,.16);
   f.put('arrow',dir*1.82,1.49,0,.77,.77,1,0xffffff,dir*pi/2,165);
  }
 }
 return street;
}
