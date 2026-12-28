import * as T from 'three';

// Build the cutout textures once. The same bough is used for the distant
// silhouette and for individual branches on trees close to the road.
export function pines(random){
 function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d');
 }
 const b=canvas(512,256);
 b.lineCap='round';
 function stroke(x,y,u,v,width,color){
  b.beginPath();b.moveTo(x,y);b.lineTo(u,v);
  b.lineWidth=width;b.strokeStyle=color;b.stroke();
 }
 const greens=['#284738','#3a6048','#4b7358','#658363','#819070'];
 function twig(x,y,a,size,depth){
  const u=x+Math.cos(a)*size,v=y+Math.sin(a)*size;
  stroke(x,y,u,v,depth?3:1.75,depth?'#524434':'#42614a');
  const n=depth?10:26;
  for(let i=0;i<n;i++){
   const t=.08+.91*(i+random())/n;
   const dir=a+(i%2?1:-1)*(.32+.86*random());
   const px=x+(u-x)*t,py=y+(v-y)*t;
   if(depth)twig(px,py,dir,(18+random()*36)*(1.1-.42*t),0);
   else{
    const l=5+random()*12;
    stroke(px,py,px+Math.cos(dir)*l,py+Math.sin(dir)*l,1.8,greens[Math.floor(random()*5)]);
   }
  }
 }
 for(let i=0;i<32;i++){
  const t=i/32,x=8+423*t,y=123+32*Math.sin(t*Math.PI);
  stroke(x,y,x+13,123+32*Math.sin((t+.03)*Math.PI),10-8*t,'#554431');
  twig(x,y,(i%3?.68:-.54)*(-1)+random()*.53-.36,(63+random()*57)*(1-.57*t),1);
 }
 const f=canvas(512,1024);
 f.fillStyle='#493529';f.fillRect(250,76,12,948);
 const positions=[],uv=[],indices=[];
 function branch(y,r,a,tilt){
  const start=positions.length/3;
  for(const [t,h] of [[0,-1],[1,-1],[1,1],[0,1]]){
   positions.push(Math.cos(a)*t*r,y+t*tilt+h*r*.25,Math.sin(a)*t*r);
   uv.push(t,(h+1)/2);
  }
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 for(let i=0;i<96;i++){
  const t=i/96,y=.14+t*.84,r=(.115+.127*random())*(1-.92*t**1.24);
  const tilt=r*(.64*t-.44+random()*.52);
  branch(y,r,i*2.4+random()*.68,tilt);
  f.save();f.translate(256,1024*(1-y));f.scale(i%2?1:-1,1);
  f.rotate(-Math.atan2(tilt,r));f.drawImage(b.canvas,0,-r*256,r*1024,r*512);
  f.restore();
 }
 const limbs=new T.BufferGeometry();
 limbs.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 limbs.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 limbs.setIndex(indices);limbs.computeVertexNormals();
 const crown=new T.PlaneGeometry(.5,1).translate(0,.5,0);
 function foliage(ctx,alphaTest){
  const map=new T.CanvasTexture(ctx.canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest,alphaToCoverage:true});
 }
 return {limbs,crown,branchMat:foliage(b,.32),pineMat:foliage(f,.38)};
}
