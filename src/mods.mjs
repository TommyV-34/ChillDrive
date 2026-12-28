// Visual options only. The motion codec and rigid bodies never read these.
export const stock=Object.freeze({wheel:0,wing:0,nose:0,low:0,tint:0,neon:0,finish:1,design:0,
 rim:'#bdc5cc',ink:'#f4f0dc',accent:'#122439',plate:''});
export const limits=[4,3,1,1,1,5,2,6];
export const options=Object.keys(stock).slice(0,limits.length);
const colors=['rim','ink','accent'];
export const plateText=s=>Array.from(String(s).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'')).slice(0,8).join('');
export function validMods(m){
 return !!m&&options.every((k,i)=>Number.isInteger(m[k])&&m[k]>=0&&m[k]<=limits[i])&&
  colors.every(k=>typeof m[k]==='string'&&/^#[a-f0-9]{6}$/i.test(m[k]))&&
  typeof m.plate==='string'&&m.plate.length<=16&&plateText(m.plate)===m.plate;
}
export function packMods(m){
 if(!validMods(m))m=stock;
 const bytes=[1,...options.map(k=>m[k])];
 for(const name of colors)for(const octet of m[name].slice(1).match(/../g))bytes.push(parseInt(octet,16));
 bytes.push(...new TextEncoder().encode(m.plate));
 return Uint8Array.from([...bytes,check(bytes)]);
}
const check=bytes=>bytes.reduce((x,v)=>(x*37+v)&255,23);
export function unpackMods(b){
 if(!(b instanceof Uint8Array)||b.length<19||b.length>51||b[0]!==1||b.at(-1)!==check(b.subarray(0,-1)))return stock;
 const m={...stock};
 options.forEach((key,i)=>m[key]=b[i+1]);
 colors.forEach((name,i)=>m[name]='#'+Array.from(b.slice(9+3*i,12+3*i),x=>x.toString(16).padStart(2,'0')).join(''));
 try{m.plate=new TextDecoder('utf-8',{fatal:true}).decode(b.slice(18,-1))}catch{return stock}
 return validMods(m)?m:stock;
}
