import {Color} from 'three';
import {regions,blend} from './maps/regions.mjs?v=8ea934e8b0e3';
const tones=regions.map(r=>({...r,mist:new Color(r.mist),sun:new Color(r.sun),ambient:new Color(r.ambient)}));
const wet=new Color(0x506786);
export function climate(kit,fog,csm){
 const {dome,skyLight,rain,scene}=kit,weights=dome.material.uniforms.weather.value;
 const sun=new Color(),hemi=new Color();
 function tint(out,c,w){out.r+=c.r*w;out.g+=c.g*w;out.b+=c.b*w}
 return c=>{
  const w=c.theme===undefined?blend(c):regions.map((_,i)=>+(i===c.theme));
  weights.fromArray(w);
  sun.setScalar(0);hemi.setScalar(0);fog.color.setScalar(0);
  let intensity=0,sky=0,density=0;
  for(let i=0;i<4;i++){
   const a=w[i],r=tones[i];
   tint(sun,r.sun,a);tint(hemi,r.ambient,a);tint(fog.color,r.mist,a);
   intensity+=a*r.light;sky+=a*r.sky;density+=a*r.density;
  }
  if(rain)fog.color.lerp(wet,.64);
  fog.density=density*(rain?1.6:1);
  for(const l of csm.lights){l.intensity=intensity*(rain?.27:1);l.color.copy(sun)}
  skyLight.color.copy(hemi);skyLight.intensity=sky*(rain?.66:1.18);
  scene.environmentIntensity=sky*(rain?.45:.9);
 };
}
