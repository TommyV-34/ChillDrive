// ChillDrive motor sesi. Kayit yok: her silindir ayri patlar, egzoz borusunda yankilanir.
// Girdi: port.postMessage({devir,yuk,kis}). Cikis: stereo. processorOptions: {ayar,tohum,kat}.
// kat 4: oyuncunun arabasi. kat 2: diger arabalar, yaklasik yari islemci.
const TAPS=48;
function kaiser(OS){const h=new Float64Array(TAPS),b=8,fc=.92/OS;const I0=x=>{let s=1,t=1;for(let k=1;k<25;k++){t*=(x/(2*k))**2;s+=t}return s};let sum=0;
 for(let i=0;i<TAPS;i++){const m=i-(TAPS-1)/2,x=Math.PI*fc*m,w=I0(b*Math.sqrt(1-(2*i/(TAPS-1)-1)**2))/I0(b);h[i]=(m===0?fc:Math.sin(x)/(Math.PI*m))*w;sum+=h[i]}for(let i=0;i<TAPS;i++)h[i]/=sum;return h}
const FIR={4:kaiser(4),2:kaiser(2)};
class Hat{constructor(s,fs){this.n=Math.ceil(s*fs)+4;this.b=new Float64Array(this.n);this.i=0;this.lp=0}
 oku(d){let p=this.i-d;if(p<0)p+=this.n;const k=p|0,f=p-k;return this.b[k]*(1-f)+this.b[k+1===this.n?0:k+1]*f}
 yaz(x){if(++this.i===this.n)this.i=0;this.b[this.i]=x}}
class Biq{constructor(t,f,q,g,fs){const w=2*Math.PI*Math.min(f,fs*.45)/fs,c=Math.cos(w),s=Math.sin(w),al=s/(2*q),A=10**(g/40);let a0;this.z1=this.z2=0;
 if(t===0){a0=1+al;this.b0=(1-c)/2/a0;this.b1=(1-c)/a0;this.b2=this.b0;this.a1=-2*c/a0;this.a2=(1-al)/a0}
 else if(t===1){a0=1+al;this.b0=(1+c)/2/a0;this.b1=-(1+c)/a0;this.b2=this.b0;this.a1=-2*c/a0;this.a2=(1-al)/a0}
 else{a0=1+al/A;this.b0=(1+al*A)/a0;this.b1=-2*c/a0;this.b2=(1-al*A)/a0;this.a1=-2*c/a0;this.a2=(1-al/A)/a0}}
 is(x){const y=this.b0*x+this.z1;this.z1=this.b1*x-this.a1*y+this.z2;this.z2=this.b2*x-this.a2*y;return y}}
export class Motor{
 constructor(ayar,sr,tohum=1,kat=4){this.sr=sr;const OS=this.os=kat===2?2:4;this.fs=sr*OS;this.s=(tohum*2654435761)>>>0||1;this.kur(ayar);this.devir=this.dh=900;this.yuk=this.yh=0;this.kis=this.kh=1;this.hL=new Float64Array(TAPS*2);this.hR=new Float64Array(TAPS*2);this.hi=0}
 r(){let s=this.s;s^=s<<13;s^=s>>>17;s^=s<<5;this.s=s>>>0;return this.s/4294967296}
 g(){return (this.r()+this.r()+this.r()+this.r()-2)*1.732}
 kur({p,kazanc}){const fs=this.fs;[this.cyl,this.rasp,this.mlp,this.pipe,this.refl,this.turb,this.emme,this.steep,this.mek,this.esit,this.L1,this.L2,this.tur,this.hump,this.vv,this.can]=p;this.kaz=kazanc;
  this.kol=this.cyl===8?[0,1,1,0,1,0,0,1]:this.cyl===4?[0,0,0,0]:[0,1,0,1,0,1];
  const eski=this.s;this.s=(1234567+this.cyl*77)>>>0;this.ca=[];this.ct=[];for(let i=0;i<8;i++){this.ca.push(1+this.esit*this.g());this.ct.push(.012*this.g())}this.s=eski;
  this.d1=2*this.L1/520*fs;this.d2=2*this.L2/520*fs;this.p1=new Hat(.03,fs);this.p2=new Hat(.03,fs);this.m=[new Hat(.006,fs),new Hat(.006,fs),new Hat(.006,fs)];this.t1=new Hat(.006,fs);this.t2=new Hat(.006,fs);
  this.md=[.00171*fs,.00263*fs,.00407*fs];this.td=[.0031*fs,.0034*fs];this.kLP=1-Math.exp(Math.log(.83)*192000/fs);
  const B=(t,f,q,g=0)=>new Biq(t,f,q,g,fs);this.n1=[B(1,500,.6),B(1,500,.6)];this.n2=[B(0,3600,.6),B(0,3600,.6)];this.tm=[B(0,this.mlp,.62),B(0,this.mlp,.62)];this.res=[B(2,115,1.1,3),B(2,115,1.1,3)];this.hp=[B(1,38,.7),B(1,38,.7)];
  this.i1=B(2,260,1.6,9);this.i2=B(0,2600,.7);this.i3=B(2,620,2,5);this.k1=B(1,2500,.8);this.k2=B(0,9000,.7);
  this.ph=0;this.next=.5;this.k=0;this.r1=[0,0];this.r2=[0,0];this.a1=[0,0];this.hs=[0,0];this.dc=[0,0];this.jt=0;this.me=0;this.nh=0}
 hedef(d,y,k=1){this.dh=d;this.yh=y;this.kh=k}
 // L,R: Float32Array. Devir ve yuk ornek ornek yumusar, kademe duyulmaz.
 uret(L,R,N=L.length,dev,yuk){const fs=this.fs,ad=1-Math.exp(-1/(.012*this.sr)),ay=1-Math.exp(-1/(.02*this.sr)),{cyl,rasp,refl,hump,can}=this,nz=Math.sqrt(fs/192000);
  const OS=this.os,fir=FIR[OS];const x2=Math.exp(-1/(.00016*fs)),mk=Math.exp(-1/(.0012*fs)),dck=2*Math.PI*260/fs;
  for(let n=0;n<N;n++){if(dev){this.devir=dev[n];this.yuk=yuk[n]}else{this.devir+=(this.dh-this.devir)*ad;this.yuk+=(this.yh-this.yuk)*ay}this.kis+=(this.kh-this.kis)*ay;
   const ld=this.yuk,idle=Math.min(1,Math.max(0,(1700-this.devir)/700));this.jt+=(this.g()-this.jt)*(6/this.sr);
   const rpm=this.devir*(1+this.jt*30*(.0016*can+.007*idle)),rn=rpm/7000,adim=rpm/120*cyl/fs,mass=.36+.64*Math.pow(ld,1.15)+.16*idle,x1=Math.exp(-1/((.0011+.0011*(1-Math.min(1,rn)))*fs)),hz=adim/(cyl===4?1.35:2.2);
   const lv=(.46+.54*Math.pow(ld,.8)*(.7+.3*rn)+.55*idle)*this.kaz*this.kis;
   for(let o=0;o<OS;o++){this.ph+=adim;
    if(this.ph>=this.next){const b=this.kol[this.k%cyl];let a=mass*this.ca[this.k%cyl]*(1+(.035*can+.13*idle+.10*(1-ld))*this.g());if(a<0)a=0;const gec=(this.ph-this.next)/(adim*fs);
     this.r1[b]+=a*Math.exp(-gec/.0016);this.r2[b]+=a*Math.exp(-gec/.00022);this.a1[b]=a;this.hs[b]=1e-9;this.k++;this.next=this.k+.5+this.ct[this.k%cyl]+(.006*can+.02*idle)*this.g();this.me+=.5+.5*this.r();
     if(this.k>=840){this.k-=840;this.next-=840;this.ph-=840}}
    let A=0,Q=0,ak=0;for(let b=0;b<(cyl===4?1:2);b++){this.r1[b]*=x1;this.r2[b]*=x2;const blow=this.r1[b]-this.r2[b];let w=0;if(this.hs[b]>0){this.hs[b]+=hz;if(this.hs[b]<1){w=Math.sin(Math.PI*this.hs[b]);w*=w*this.a1[b]}else this.hs[b]=0}
     let x=blow*(1-hump)*2.2+w*hump;ak+=x;const e=x>0?x:0;x+=this.n2[b].is(this.n1[b].is(this.g()*nz))*this.turb*e*Math.sqrt(Math.sqrt(e))*(.35+.65*rn);x+=this.steep*mass*x*Math.abs(x)*.35;if(b)Q=x;else A=x}
    if(cyl===4)Q=A;
    this.p1.lp+=(this.p1.oku(this.d1)-this.p1.lp)*this.kLP;this.p2.lp+=(this.p2.oku(this.d2)-this.p2.lp)*this.kLP;const y1=A-refl*this.p1.lp,y2=Q-refl*this.p2.lp;this.p1.yaz(y1);this.p2.yaz(y2);
    let xm=.72*y1+.28*y2,ym=.28*y1+.72*y2;if(cyl===4)xm=ym=y1;const mm=.5*(xm+ym),[h1,h2,h3]=this.m;const c1=mm+.42*h1.oku(this.md[0]),c2=mm-.36*h2.oku(this.md[1]),c3=mm+.30*h3.oku(this.md[2]);h1.yaz(c1);h2.yaz(c2);h3.yaz(c3);const mf=(c1+c2+c3)/3;
    let l=this.tm[0].is(rasp*xm+(1-rasp)*mf),r=this.tm[1].is(rasp*ym+(1-rasp)*mf);l-=.34*this.t1.oku(this.td[0]);this.t1.yaz(l);r-=.34*this.t2.oku(this.td[1]);this.t2.yaz(r);
    const dl=l-this.dc[0],dr=r-this.dc[1];this.dc[0]+=dl*dck;this.dc[1]+=dr*dck;l=this.hp[0].is(this.res[0].is(.55*l+.9*dl));r=this.hp[1].is(this.res[1].is(.55*r+.9*dr));
    const is=this.i2.is(this.i3.is(this.i1.is(ak*.5+this.g()*nz*.05*ld*(.3+rn)*(.5+ak))));this.me*=mk;const me=this.k2.is(this.k1.is(this.g()*nz*this.me))*this.mek*(.35+.65*rn);
    const z=this.emme*is*(.25+.75*ld)+me;l=(l*this.pipe+z)*lv;r=(r*this.pipe+z)*lv;
    const i=this.hi;this.hL[i]=this.hL[i+TAPS]=l;this.hR[i]=this.hR[i+TAPS]=r;this.hi=i+1===TAPS?0:i+1}
   let a=0,b=0;const q=this.hi;for(let i=0;i<TAPS;i++){a+=fir[i]*this.hL[q+i];b+=fir[i]*this.hR[q+i]}
   L[n]=a;R[n]=b}}
}
if(typeof registerProcessor==='function')registerProcessor('chill-motor',class extends AudioWorkletProcessor{
 constructor(o){super();const p=o.processorOptions||{};this.m=new Motor(p.ayar,sampleRate,p.tohum||1,p.kat);this.acik=true;
  this.port.onmessage=({data:d})=>{if(d.ayar)this.m.kur(d.ayar);if(d.devir!==undefined)this.m.hedef(d.devir,d.yuk,d.kis??1);if(d.dur)this.acik=false}}
 process(_,[o]){this.m.uret(o[0],o[1]||new Float32Array(o[0].length));return this.acik}});
