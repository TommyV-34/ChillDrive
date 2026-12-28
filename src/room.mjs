import {turnServers} from './rtc-config.mjs?v=8ea934e8b0e3';

// Keep the four responsive relays from this app's Trystero selection.
// The fifth default endpoint repeatedly rejected WebSocket upgrades (503).
const relays=['wss://no.str.cr','wss://relay.angor.io','wss://relay.nostr.com','wss://relay.snort.social'];
const alphabet='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const version='30.0';
const build=version+'-'+(new URL(import.meta.url).searchParams.get('v')||'dev');
export function newCode(){
 let code='';
 while(code.length<6){
  const [n]=crypto.getRandomValues(new Uint8Array(1));
  if(n<256-256%alphabet.length)code+=alphabet[n%alphabet.length];
 }
 return code;
}
export function normalize(raw){
 const code=String(raw).replace(/[\s-]/g,'').toUpperCase();
 return code.length===6&&[...code].every(x=>alphabet.includes(x))?code:'';
}
export function worldOf(p){
 if(!['open','mountain','touge','motorway','stunt','slides'].includes(p?.map)||typeof p.rain!=='boolean'||
    typeof p.config!=='string'||!(p.map==='touge'?/^[0-3][01][0-5][0-2]$/:/^[0-3][01][0-7]$/).test(p.config))return null;
 return {map:p.map,rain:p.rain,config:p.config};
}
export const invalid='Kod geçersiz. Altı karakterli oda kodunu kontrol et.';
const empty='Oda boş veya bulunamadı. Kodu kontrol et.';
const full='Oda dolu. En fazla 6 kişi katılabilir.';
const mismatch='Yeni sürüm var, sayfayı yenile';
const disconnected='Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.';
// Nostr and same-browser discovery share one Trystero room. Only SDP
// and announcements use these transports. All gameplay uses WebRTC.
function discovery({createTopicStrategy,nostrTopics},offline){
 const browser={};
 return createTopicStrategy({
  init:config=>offline?[browser]:[browser,...nostrTopics.init(config)],
  subscribeTopic(relay,topic,receive,context){
   if(relay!==browser)return nostrTopics.subscribeTopic(relay,topic,receive,context);
   const ch=new BroadcastChannel('kiyi:'+topic);
   ch.onmessage=e=>receive(topic,e.data);
   return ()=>ch.close();
  },
  publishTopic(relay,topic,msg,context){
   if(relay!==browser)return nostrTopics.publishTopic(relay,topic,msg,context);
   const ch=new BroadcastChannel('kiyi:'+topic);ch.postMessage(msg);ch.close();return 1500;
  }
 });
}


// One transport, from the garage through the race. Every active member
// can introduce newcomers even after the original creator has left.
export async function dial(code,action,world,signal,driftTarget){
 if(!normalize(code)||code!==normalize(code))throw Error(invalid);
 const local=new URLSearchParams(location.search).get('local')==='1';
 if(!local&&!navigator.onLine)throw Error(disconnected);
 const rtc=await import('../vendor/trystero-0.27.0.mjs');
 if(signal?.aborted)throw Error('İptal edildi.');
 const join=discovery(rtc,local);
 const room=join({appId:'chilldrive-code',password:code,identity:'none',maxUsers:6,
  maxReceiveBytes:4096,turnConfig:turnServers,...(local?{rtcConfig:{iceServers:[]}}:{relayConfig:{urls:relays}})},code);
 const ask=room.makeAction('ask'),offer=room.makeAction('world');
 let current=action==='host'?worldOf(world):null;
 return new Promise((resolve,reject)=>{
  let settled=false,ready=false,seen=false,repeat;
  const finish=(reason)=>{
   if(settled)return;
   settled=true;
   clearInterval(repeat);clearTimeout(timer);signal?.removeEventListener('abort',cancel);
   if(reason){room.leave().catch(()=>{});reject(Error(reason));return}
   // During the move from free driving to a drift race, late joiners
   // must be directed to the new grid even by peers still on the road.
   resolve({room,code,action,...current,redirect(config){
    const next=worldOf({map:'slides',config,rain:false});
    if(next)current=next;
   }});
  };
  const cancel=()=>finish('İptal edildi.');
  signal?.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>{
   if(!ready||!local&&!navigator.onLine||seen)return finish(disconnected);
   if(action!=='reopen')return finish(empty);
   current=worldOf(world);action='host';finish();
  },local?4500:15000);
  const reply=peerId=>{
   if(current)offer.send({build,...current},{target:peerId}).catch(()=>{});
  };
  const queried=new Map();
  ask.onMessage((data,{peerId})=>{
   if(data!==1||performance.now()-(queried.get(peerId)??-1000)<350)return;
   queried.set(peerId,performance.now());reply(peerId);
  });
  room.onPeerLeave(({peerId})=>queried.delete(peerId));
  room.onPeerJoin(({peerId})=>{
   seen=true;
   if(current)reply(peerId);
   else ask.send(1,{target:peerId}).catch(()=>{});
  });
  offer.onMessage(data=>{
   if(settled||current||!worldOf(data))return;
   if(data.build!==build)return finish(mismatch);
   if(driftTarget&&(data.map!=='slides'||data.config!==driftTarget))return;
   current=worldOf(data);action='join';finish();
  });
  room.onError(e=>{
   if(e.code==='room-full')finish(full);
   if(e.code==='relay-failed')finish(disconnected);
  });
  room.ready.then(()=>{
   if(settled)return;
   ready=true;
   if(current)return finish();
   repeat=setInterval(()=>ask.send(1).catch(()=>{}),850);
  }).catch(()=>finish(disconnected));
 });
}
