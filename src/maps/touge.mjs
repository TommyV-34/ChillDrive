// Zirveden dalgakirana: yol ve arazi okuyucu. Bagimsiz, three veya rapier gerektirmez.
export function touge(json,buffer){
 const {x,y,z,w,b,adim:ds}=json,n=x.length-1,length=n*ds;
 const [nx,nz]=new Uint32Array(buffer,0,2),[x0,z0,cell,unit]=new Float32Array(buffer,8,4),h=new Int16Array(buffer,24,nx*nz);
 const clamp=(v,a,c)=>Math.min(c,Math.max(a,v));
 const tx=[],tz=[];
 for(let i=0;i<=n;i++){const p=Math.max(0,i-1),q=Math.min(n,i+1),u=x[q]-x[p],v=z[q]-z[p],l=Math.hypot(u,v);tx.push(u/l);tz.push(v/l)}
 // s: baslangictan metre, d: merkezden saga metre
 function pose(s,d=0){
  const u=clamp(s/ds,0,n-1e-6),i=Math.floor(u),f=u-i,m=(a)=>a[i]+(a[i+1]-a[i])*f;
  let dx=m(tx),dz=m(tz);const l=Math.hypot(dx,dz);dx/=l;dz/=l;
  return {x:m(x)-d*dz,y:m(y),z:m(z)+d*dx,dx,dz,heading:Math.atan2(dx,-dz),slope:(y[i+1]-y[i])/ds,width:m(w),section:b[i],s,d};
 }
 const grid=new Map(),key=(a,c)=>Math.floor(a/40)*4096+Math.floor(c/40);
 for(let i=0;i<=n;i++){const k=key(x[i],z[i]);(grid.get(k)??grid.set(k,[]).get(k)).push(i)}
 // hint verilirse once yakinindaki yola bakar: ust uste kivrilan tokalarda yanlis kola atlamaz.
 function project(px,pz,hint){
  let best=Infinity,at=0;
  const test=i=>{if(i<0||i>=n)return;const u=x[i+1]-x[i],v=z[i+1]-z[i],t=clamp(((px-x[i])*u+(pz-z[i])*v)/(u*u+v*v),0,1),e=(px-x[i]-t*u)**2+(pz-z[i]-t*v)**2;if(e<best){best=e;at=i+t}};
  if(hint!==undefined){const c=Math.round(hint/ds);for(let i=c-20;i<=c+20;i++)test(i)}
  if(best>400){const a=Math.floor(px/40),c=Math.floor(pz/40);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const k of grid.get((a+i)*4096+c+j)||[]){test(k-1);test(k)}}
  if(best===Infinity)for(let i=0;i<n;i+=4)test(i);
  const p=pose(at*ds);p.d=(pz-p.z)*p.dx-(px-p.x)*p.dz;p.dist=Math.sqrt(best);return p;
 }
 function heightAt(px,pz){
  const u=clamp((px-x0)/cell,0,nx-1.001),v=clamp((pz-z0)/cell,0,nz-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*nx+i;
  return ((h[k]*(1-f)+h[k+1]*f)*(1-g)+(h[k+nx]*(1-f)+h[k+nx+1]*f)*g)*unit;
 }
 return {...json,length,pose,project,heightAt,grid:{nx,nz,x0,z0,cell,unit,h}};
}
