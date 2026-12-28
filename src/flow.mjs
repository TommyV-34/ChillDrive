// A platoon travels through the portal as a unit. One continuous lane is
// reserved through each bend in the passing corridor, including lane swaps.
const wrap=(x,n)=>(x%n+n)%n,clamp=x=>Math.max(0,Math.min(1,x));
export const mix32=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);return Math.imul(n^(n>>>16),0x45d9f3b)>>>0};
const cache=new Map();
export function schedule(seed){
 if(cache.has(seed))return cache.get(seed);
 const cells=[],sections=[];
 let id=0,type=mix32(seed)%3;
 while(cells.length<32){
  const k=cells.length,rand=mix32(seed+573*k+53),left=32-k;
  const n=left<=3?left:left===4?2:2+(rand&1);
  type=(type+1+(rand>>>5&1))%3;
  const density=[4,8,12][type];
  sections.push({start:k*250,length:n*250,density});
  for(let j=0;j<n;j++){
   const index=cells.length,cell=[];
   const gap=[0,1,2,3,2,1,0,1][(index+(seed&7))%8];
   const next=[0,1,2,3,2,1,0,1][(index+1+(seed&7))%8];
   const previous=[0,1,2,3,2,1,0,1][(index+7+(seed&7))%8];
   const allowed=[0,1,2,3].filter(l=>l!==gap&&l!==next);
   const pairs=density/2,period=250/pairs;
   for(let row=0;row<pairs;row++){
    const open=[0,1,2,3].filter(l=>l!==gap);
    const r=mix32(seed+index*97+row*79);
    const lanes=row===0?open.filter(l=>l!==previous):row===pairs-1?allowed:open.filter((_,i)=>i!==r%3);
    for(const lane of lanes){
     const rand=mix32(seed+id*319);
     const spare=open.find(l=>!lanes.includes(l));
     const shift=row>0&&row<pairs-1&&Math.abs(lane-spare)===1&&rand%4===0&&
      lane===lanes.find(l=>Math.abs(l-spare)===1)?spare-lane:0;
     const variant=(rand>>>6)%16;
     const kind=variant===0?'truck':variant===1?'bus':variant<5?'van':'car';
     cell.push({id:id++,lane,rand,shift,kind,at:(row+.5)*period+(rand%13)-6});
    }
   }
   cells.push({cars:cell,gap,density});
  }
 }
 const data={sections,cells};
 if(cache.size>=10)cache.delete(cache.keys().next().value);
 cache.set(seed,data);return data;
}
export function corridor(seed,time,s){
 return schedule(seed).cells[wrap(Math.floor((s-seed%157-25*time)/250),32)];
}
export function highwayFlow(seed,time,s,back,ahead,sizes,list){
 const cells=schedule(seed).cells,base=seed%157+25*time;
 for(let i=Math.floor((s-back-base)/250);i<=Math.floor((s+ahead-base)/250);i++){
  const group=cells[wrap(i,32)];
  for(const car of group.cars){
   const {id,lane,rand,shift,kind,at}=car;
   const phase=time*.38+rand%101;
   const pos=i*250+base+at+4*Math.sin(phase),delta=pos-s;
   if(delta< -back||delta>ahead)continue;
   const [width,extent,height]=sizes[kind];
   const seconds=wrap(time+rand,21)-10,sign=seconds<0?1:-1;
   const u=clamp((4-Math.abs(seconds))/2);
   const x=-6+4*(lane+shift*u*u*(3-2*u)),sideSpeed=sign*shift*12*u*(1-u);
   const signal=seconds>=-4.9&&seconds< -2||seconds>=1.1&&seconds<=4?sign*shift:0;
   list.push({id,x,delta,pos,sideSpeed,signal,kind,width,extent,height,rand,speed:25+1.52*Math.cos(phase)});
  }
 }
}
