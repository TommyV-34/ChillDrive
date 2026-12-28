// One ordered ladder, shared by the presets and the frame-time controller.
export const levels=[1,.9,.8,.7,.6,.6,.58,.55,.52].map((scale,i)=>({
 scale,ao:i<5,detail:i<2?1:i<6?.65:.28,shadow:i<2?122:i<6?83:38,msaa:i<8,
 name:i<2?'Yüksek':i<6?'Orta':'Düşük',dpr:i<2?1.5:i<6?1.25:1
}));
export function governor(change){
 const modes={auto:0,high:0,medium:2,low:8};
 let mode,index,last,elapsed=0,frames=0,good=0;
 function apply(next){
  index=next;elapsed=frames=good=0;change(levels[next]);
 }
 return {
  select(value,initial){
   mode=Object.hasOwn(modes,value)?value:'auto';last=0;apply(mode==='auto'?(modes[initial]??0):modes[mode]);return mode;
  },
  sample(ms){
   if(mode!=='auto'||document.hidden||ms<=0||ms>1000)return;
   last+=ms;elapsed+=ms;frames++;
   if(elapsed<2000)return;
   const mean=elapsed/frames;
   elapsed=frames=0;
   // A vsync-bound 60 Hz display should not continually probe the next step.
   good=mean<13.8?good+1:0;
   if(last<3000)return;
   if(mean>17.4&&index<levels.length-1){apply(index+1);last=0}
   else if(good>=3&&index>0){apply(index-1);last=0}
  }
 };
}

export function chooseQuality(times){
 if(times.length<20)return 'low';
 const sorted=times.slice().sort((a,b)=>a-b);
 const p75=sorted[Math.floor(sorted.length*.75)];
 return p75<=17.8?'high':p75<=26?'medium':'low';
}
// Sample the actual selected scene. Exclude shader warm-up and hidden tabs.
export async function benchmark(render,display){
 let start,previous;
 const times=[];
 while(true){
  await new Promise(requestAnimationFrame);
  const now=performance.now();
  if(document.hidden){start=previous=undefined;times.length=0;continue}
  start??=now;
  if(now-start>=3400)return chooseQuality(times);
  if(now-start>400&&previous!==undefined)times.push(now-previous);
  previous=now;
  display(Math.ceil((3400-(now-start))/1000));
  render(now);
 }
}
