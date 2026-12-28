// Only the renderer consumes this state. No simulation or network inputs.
export function viewport(){
 let rear=false,x=0,z=0,fx=0,fz=-1,tan=1;
 return {
  set(camera,mirror=false){
   rear=mirror;
   const q=camera.quaternion;
   x=camera.position.x;z=camera.position.z;
   fx=-2*(q.x*q.z+q.w*q.y);fz=2*(q.x*q.x+q.y*q.y)-1;
   const length=Math.hypot(fx,fz);
   if(length<.3){fx=fz=0;return}
   fx/=length;fz/=length;
   tan=Math.tan(camera.fov*Math.PI/360)*camera.aspect/length+.18;
  },
  moved(cache){
   if(cache.rear===rear&&cache.fx*fx+cache.fz*fz>.994)return false;
   cache.rear=rear;
   cache.fx=fx;cache.fz=fz;return true;
  },
  sees(px,pz,r=6){
   const a=px-x,b=pz-z,d=a*fx+b*fz;
   if(rear&&d<0&&a*a+b*b<(230+r)**2)return true;
   return d>=-r&&Math.abs(a*fz-b*fx)<tan*(d+r)+r;
  }
 };
}

export function diagnostics(renderer){
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 const gpu=(ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))||gl.getParameter(gl.RENDERER)||'GPU bilgisi gizli';
 const label=document.createElement('output');
 label.style.cssText='position:fixed;left:1vw;top:1vh;z-index:90;color:#efffff;background:#071221d9;padding:6px 10px;border-radius:5px;pointer-events:none;font:600 13px/1.45 monospace;white-space:pre-wrap;max-width:72vw';
 label.hidden=true;document.body.append(label);
 if(/swiftshader|microsoft basic render|llvmpipe|softpipe|software rasterizer|lavapipe|\bwarp\b/i.test(gpu)){
  const tip=document.createElement('div');tip.style.cssText=label.style.cssText+';top:20vh;left:50%;transform:translateX(-50%);max-width:34em';
  tip.textContent='Tarayıcı yazılımla çiziyor. Daha yüksek FPS için tarayıcı ayarlarında donanım hızlandırmayı açıp tarayıcıyı yeniden başlat.';
  document.body.append(tip);setTimeout(()=>tip.remove(),9500);
 }
 let frames=0,start=0;
 return (now,q,mode,enabled)=>{
  if(!enabled){label.hidden=true;start=0;return}
  if(!start||now-start>1600){start=now;frames=0;return}
  frames++;
  if(now-start<500)return;
  label.hidden=false;
  label.textContent=Math.round(frames*1000/(now-start))+' FPS · '+(mode==='auto'?'Otomatik / ':'')+q.name+' · '+gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+'\n'+gpu;
  frames=0;start=now;
 };
}
