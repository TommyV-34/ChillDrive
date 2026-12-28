export const courses=[{x:22,z:-239,r:25.5,color:0x4be6fe},{x:-31,z:-244,r:24,color:0xff6954}];
export const gates=courses.flatMap(({x,z,r,color},i)=>[0,1,2,3].map(j=>{
 const a=(j+(i?.5:0))*Math.PI/2;
 return {x:x+r*Math.cos(a),z:z+r*Math.sin(a),dx:-Math.sin(a),dz:Math.cos(a),color};
}));
export const piles=[
 ['carton',-120,237],['water',-110,123],['sign',-81,-131],['wood',-56,-170],
 ['sign',-48,228],['wood',-37,114],['carton',94,188],['water',116,122],
 ['wood',-161,3],['carton',-156,-75],['water',42,154],['sign',152,5],
 ['wood',9,223],['water',-10,19],['carton',-54,-57],['sign',90,-115]
].map(([kind,x,z])=>({kind,x,z}));

export function playStunts(c,storage){
 const key='chill.air.best';
 let best=0;
 try{const n=Number(storage?.getItem(key));if(Number.isSafeInteger(n)&&n>=0&&n<1e6)best=n}catch{}
 const score={best,last:0,air:0,distance:0,clean:false,bonus:0,timer:0,gateTimer:0,gates:0,broken:0,time:0,landings:0};
 const objects=piles.map(p=>({...p,gone:0,hit:0}));
 let last=c.resetId,flight,x=c.x,z=c.z,lock=-1;
 const used=new Float32Array(gates.length);
 function tick(dt){
  score.time+=dt;
  score.timer=Math.max(0,score.timer-dt);score.gateTimer=Math.max(0,score.gateTimer-dt);
  const moved=Math.hypot(c.x-x,c.z-z);
  if(c.resetId!==last||moved>6){
   flight=null;score.air=score.timer=score.gateTimer=0;x=c.x;z=c.z;last=c.resetId;
  }
  for(const obj of objects){
   const ax=obj.x-c.x,az=obj.z-c.z;
   if(obj.gone){
    if(score.time>=obj.gone&&ax*ax+az*az>20)obj.gone=0;
   }else if(c.y<2.72&&c.y>-.6&&Math.abs(c.speed)>1.1&&ax*ax+az*az<25){
    const sin=Math.sin(c.yaw),cos=Math.cos(c.yaw);
    if(Math.abs(ax*sin-az*cos)<2.86&&Math.abs(ax*cos+az*sin)<2.64){
     obj.gone=score.time+15;obj.hit++;obj.speed=c.speed;obj.direction=c.course;score.broken++;
    }
   }
  }
  if(!c.grounded){
   if(!flight)flight={x,z,age:0};
   flight.age+=dt;
   if(flight.age>.22){score.air=flight.age;score.distance=Math.hypot(c.x-flight.x,c.z-flight.z)}
  }else if(c.grounded>=2&&flight){
   if(flight.age>=.38&&score.distance>3){
    const q=c.q,up=1-2*(q.x*q.x+q.z*q.z);
    score.clean=up>.92&&Math.abs(c.slip)<.37&&Math.abs(c.turn)<1.25;
    score.last=Math.floor((flight.age*240+score.distance*9)*(score.clean?1.5:1));
    score.landings++;score.timer=4;
    if(score.last>score.best){
     score.best=score.last;
     try{storage?.setItem(key,String(score.best))}catch{}
    }
   }
   score.air=0;flight=null;
  }
  let bonus=0;
  if(c.grounded>=2&&Math.abs(c.y)<.7&&c.speed>6&&Math.abs(c.slip)>.21&&Math.abs(c.slip)<1.31&&c.z< -172){
   for(let i=0;i<gates.length;i++){
    if(used[i]>score.time||lock===i)continue;
    const g=gates[i],ax=c.x-g.x,az=c.z-g.z;
    if(Math.abs(ax*g.dz-az*g.dx)>6.55)continue;
    const old=(x-g.x)*g.dx+(z-g.z)*g.dz,next=ax*g.dx+az*g.dz;
    if(old*next>0||Math.abs(old-next)<dt*3)continue;
    used[i]=score.time+2;lock=i;score.gates++;score.gateTimer=1.5;bonus=score.bonus=350;
    break;
   }
  }
  x=c.x;z=c.z;return bonus;
 }
 return {tick,objects,score};
}
