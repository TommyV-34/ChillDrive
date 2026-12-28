const dir='./assets/motor/';
export async function motorRig(ctx,out,buses){
 if(!ctx.audioWorklet)return null;
 const get=async file=>{
  const res=await fetch(dir+file);
  if(!res.ok)throw Error(file);
  return res;
 };
 const keys=['patlama-1','patlama-2','patlama-3','patlama-seri','tahliye-kisa','tahliye-uzun'];
 const [settings,,...clips]=await Promise.all([get('motor-ayar.json').then(r=>r.json()),ctx.audioWorklet.addModule(dir+'motor-worklet.js'),
  ...keys.map(async key=>ctx.decodeAudioData(await (await get(key+'.wav')).arrayBuffer()))]);
 const ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*.32),ctx.sampleRate);
 for(let ch=0;ch<2;ch++){
  const x=ir.getChannelData(ch);let low=0,high=0;
  for(let i=0;i<x.length;i++){
   low+=(Math.random()*2-1-low)*(1-Math.exp(-23876/ctx.sampleRate));
   high+=(low-high)*(1-Math.exp(-1131/ctx.sampleRate));
   x[i]=.02*(low-high)*Math.exp(-i/ctx.sampleRate/.062);
  }
  for(const [delay,a] of [[0,1],[.0042,.42],[.0117,.17],[.0163,.15],[.0271,.1],[.0384,.08]])x[Math.round(delay*ctx.sampleRate)]=a;
 }
 const echo=ctx.createConvolver();echo.normalize=false;echo.buffer=ir;echo.connect(out);
 let failed=false;
 function channel(dest=echo,kat=4){
  let node,key;
  return {
   play(name,type,rpm,load,level){
    if(failed||type==='Eski')return false;
    const ayar=settings[name][type==='Açık'?'acik':'tok'];
    try{
     if(!node){
      node=new AudioWorkletNode(ctx,'chill-motor',{numberOfInputs:0,outputChannelCount:[2],processorOptions:{ayar,tohum:1,kat}});
      node.onprocessorerror=()=>{failed=true;this.stop()};
      node.connect(dest);
     }else if(key!==ayar)node.port.postMessage({ayar});
     key=ayar;
     node.port.postMessage({devir:rpm,yuk:load,kis:level});
     return true;
    }catch{failed=true;this.stop();return false}
   },
   stop(){if(node){node.port.postMessage({dur:true});node.disconnect();node=null}}
  };
 }
 let variant=0;
 function event(shift,turbo,pop){
  function hit(i,amount,target){
   const source=ctx.createBufferSource(),g=ctx.createGain();
   source.buffer=clips[i];g.gain.value=amount;source.connect(g).connect(target);source.start();
  }
  if(pop)hit(shift?variant++%3:3,shift?.30:.10,buses.pop);
  if(turbo)hit(shift?4:5,shift?.05:.10,buses.turbo);
 }
 return {channel,event};
}
