import * as T from 'three';
import {list,roads,pose} from './maps/routes.mjs?v=7b3f56962545';

// Paint only the shoulders of the western arc. Cut out every intersecting street.
export function vergeMask(){
 const c=document.createElement('canvas');c.width=1280;c.height=1800;
 const g=c.getContext('2d');g.translate(0,-650);
 function ribbon(r,a,b,width,color){
  g.beginPath();for(let s=a;s<=b;s+=3){
   const p=pose(r,s);
   g.lineTo(p.x,p.z);
  }
  g.strokeStyle=color;g.lineWidth=width;g.stroke();
 }
 for(const [w,col] of [[210,'#595959'],[148,'#cecece'],[110,'#ffffff'],[73,'#ff4c24'],[66,'#ffffff'],[49,'#9c3f1f'],[44,'#ffffff']])
  ribbon(roads.halka,-925,1978,w,col);
 g.globalCompositeOperation='destination-out';
 for(const r of list)if(r!==roads.halka)ribbon(r,0,r.length,55,'black');
 const tex=new T.CanvasTexture(c);tex.flipY=false;return tex;
}
export function divider(){
 const section=new T.Shape();
 section.moveTo(-.35,-.06);
 for(const [x,y] of [[.35,-.06],[.35,.12],[.18,.39],[.125,.88],[-.125,.88],[-.18,.39],[-.35,.12]])section.lineTo(x,y);
 section.closePath();
 return new T.ExtrudeGeometry(section,{depth:3.963,bevelEnabled:false}).translate(0,0,-1.981);
}
export function cargo(){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1280;
 const ctx=canvas.getContext('2d');
 for(let i=0;i<4;i++){
 ctx.fillStyle='#eceae4';ctx.fillRect(0,0,768,320);
 ctx.font='bold 96px Segoe UI';
 ctx.fillStyle='#526377';ctx.fillRect(48,78,291,144);
 ctx.fillStyle='#fff7df';ctx.fillText(['K  17','BORA','M  41','R  /  6'][i],67,183,245);
 ctx.font='bold 24px monospace';ctx.fillStyle='#39424a';
 ctx.fillText('DOK  '+(28+i*7)+'  /  KK',487,68);ctx.fillText('22 G1',487,94);
 for(let x=18;x<753;x+=24){
  ctx.fillStyle='#0c1c3290';ctx.fillRect(x,14,6,292);
  ctx.fillStyle='#ffffff85';ctx.fillRect(x+6,14,3,292);
 }
 ctx.strokeStyle='#495969';ctx.lineWidth=12;ctx.strokeRect(3,3,762,314);
 ctx.translate(0,320);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const m=new T.MeshLambertMaterial({map});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vMapUv.y=(clamp(vMapUv.y,.006,.994)+mod(float(gl_InstanceID)+floor(instanceMatrix[3].x*3.),4.))*.25;`);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
  'outgoingLight+=diffuseColor.rgb*.62;\n#include <opaque_fragment>');
 };
 return m;
}
