// Little-endian WebRTC payloads. Keep absolute timestamps at double precision.
const encode=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true});
const long=['time','seq','resetId','joinOrder','roadTime'];
const values=['x','y','z','vx','vy','vz','yaw','turn','speed','front','steer','throttle','brake','slip','skid','rpm','ghost'];
const base=8+8*long.length+4*values.length+8;
function view(bytes){
 if(bytes instanceof ArrayBuffer)return new DataView(bytes);
 if(bytes instanceof Uint8Array)return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
}
export function pack(p){
 const name=encode.encode(p.name);
 const bytes=new Uint8Array(base+name.length),d=view(bytes);
 d.setUint8(0,1);d.setUint8(1,+p.away+2*p.fall+4*(p.vehicle??0));d.setUint16(2,p.index,true);
 d.setUint32(4,p.world*16777216+parseInt(p.color.slice(1),16),true);
 let i=8;
 for(const k of long){d.setFloat64(i,p[k],true);i+=8}
 for(const k of values){d.setFloat32(i,Math.round(p[k]*10000)/10000,true);i+=4}
 for(const n of p.q){d.setInt16(i,Math.round(n*32767),true);i+=2}
 bytes.set(name,i);
 return bytes;
}
export function unpack(bytes){
 const d=view(bytes);
 if(!d||d.byteLength<=base||d.byteLength>base+48||d.getUint8(0)!==1)return;
 const flags=d.getUint8(1),color=d.getUint32(4,true);
 const p={vehicle:flags<16?flags>>2:0,away:!!(flags&1),fall:!!(flags&2),index:d.getUint16(2,true),world:color>>>24,
  color:'#'+(color&0xffffff).toString(16).padStart(6,'0'),q:[]};
 let i=8;
 for(const k of long){p[k]=d.getFloat64(i,true);i+=8}
 for(const k of values){p[k]=d.getFloat32(i,true);i+=4}
 for(let j=0;j<4;j++){p.q.push(d.getInt16(i,true)/32767);i+=2}
 try{p.name=decode.decode(new Uint8Array(d.buffer,d.byteOffset+i,d.byteLength-i))}catch{return}
 return p;
}
// Keyframes retain the validated name, colour and room order. Between
// keyframes transmit motion only. Timestamps and coordinates stay absolute.
const compact=['vx','vy','vz','yaw','turn','speed','front','steer','throttle','brake','slip','skid','rpm','ghost'];
const precision=[200,200,200,4500,400,200,30000,30000,30000,30000,10000,30000,1,10000];
export function motion(p){
 const bytes=new Uint8Array(72),d=view(bytes);
 d.setUint8(0,2);d.setUint8(1,+p.away+2*p.fall+4*p.world);
 d.setUint16(2,p.index,true);d.setUint32(4,p.seq,true);d.setUint32(8,p.resetId,true);
 d.setFloat64(12,p.time,true);d.setUint32(20,Math.round(p.roadTime*1000),true);
 let i=24;
 for(const k of ['x','y','z']){d.setFloat32(i,p[k],true);i+=4}
 for(let j=0;j<compact.length;j++,i+=2)d.setInt16(i,Math.round(p[compact[j]]*precision[j]),true);
 for(const n of p.q){d.setInt16(i,Math.round(n*32767),true);i+=2}
 return bytes;
}
export function readMotion(bytes,last){
 const d=view(bytes);
 if(!d||!d.byteLength||d.getUint8(0)===1)return unpack(bytes);
 if(!last||d.byteLength!==72||d.getUint8(0)!==2)return;
 const flags=d.getUint8(1);
 const p={name:last.name,color:last.color,vehicle:last.vehicle,joinOrder:last.joinOrder,away:!!(flags&1),fall:!!(flags&2),world:flags>>2,
  index:d.getUint16(2,true),seq:d.getUint32(4,true),resetId:d.getUint32(8,true),time:d.getFloat64(12,true),roadTime:d.getUint32(20,true)/1000,q:[]};
 let i=24;
 for(const k of ['x','y','z']){p[k]=d.getFloat32(i,true);i+=4}
 for(let j=0;j<compact.length;j++,i+=2)p[compact[j]]=d.getInt16(i,true)/precision[j];
 for(let j=0;j<4;j++,i+=2)p.q.push(d.getInt16(i,true)/32767);
 return p;
}
const kinds=['car','van','bus','truck'];
export function packWrecks(seq,rows){
 const bytes=new Uint8Array(8+29*rows.length),d=view(bytes);
 d.setFloat64(0,seq,true);
 let i=8;
 for(const [id,kind,...p] of rows){
  d.setUint16(i,id,true);d.setUint8(i+2,kinds.indexOf(kind));i+=3;
  for(let j=0;j<3;j++,i+=4)d.setFloat32(i,p[j],true);
  for(let j=3;j<10;j++,i+=2)d.setInt16(i,Math.round(p[j]*(j<7?32767:200)),true);
 }
 return bytes;
}
export function unpackWrecks(bytes){
 const d=view(bytes);
 if(!d||d.byteLength<37||d.byteLength>240||(d.byteLength-8)%29)return;
 const batch=[];
 for(let i=8;i<d.byteLength;){
  const row=[d.getUint16(i,true),kinds[d.getUint8(i+2)]];i+=3;
  for(let j=0;j<3;j++,i+=4)row.push(d.getFloat32(i,true));
  for(let j=3;j<10;j++,i+=2)row.push(d.getInt16(i,true)/(j<7?32767:200));
  batch.push(row);
 }
 return [d.getFloat64(0,true),batch];
}
