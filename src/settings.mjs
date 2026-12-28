import {defaults} from './drive.mjs?v=2386f2d4c934';

export const rows=[
 ['power','Güç','Gaz verdiğinde ne kadar hızlı ivmeleneceğini belirler.',60,145],
 ['grip','Tutuş','Artırınca lastikler virajda yolu daha sıkı tutar.',65,135],
 ['drift','Drift eğilimi','Drift sırasında arka tutuşun azalma miktarını ayarlar.',60,145],
 ['steering','Direksiyon','Aynı tuş basışında dönüş açısını değiştirir.',65,135],
 ['recovery','Toparlanma','Gazı kesince kaymanın ne hızla biteceğini ayarlar.',60,165],
 ['smooth','Direksiyon yumuşatma','Artırınca tuş hareketleri daha yavaş aktarılır.',50,180],
 ['counter','Otomatik kontra','Kayarken ön tekerlere ters yön desteği verir.',0,125],
 ['spinAssist','Spin sönümleme','Dönüş hızına karşı dengeleyici tork uygular.',0,165],
 ['blur','Bulanıklık','70 km/sa üzerinde kenarlardaki hız izlerini ayarlar. 0 kapatır.',0,160],
 ['camera','Kamera','Artırınca takip kamerası arabadan uzaklaşır.',85,145],
];

export const driftDefaults={...defaults,grip:90,drift:134,steering:88,recovery:81,smooth:132,camera:145};
const legacyKey='kiyi.mountain.grip2';
const key=drift=>'kiyi.settings.v1.'+(drift?'drift':'normal');

function read(storage,name,base){
 const values={...base};
 let saved;
 try{saved=JSON.parse(storage.getItem(name))}catch{return values}
 for(const [id,,,min,max] of rows){
  const n=saved?.[id];
  if(Number.isInteger(n)&&n>=min&&n<=max)values[id]=n;
 }
 return values;
}

export function createSettings(storage){
 const normal=read(storage,key(false),defaults);
 let drift=read(storage,key(true),driftDefaults);
 // Preserve the old profile in memory even when the browser refuses writes.
 try{
  if(storage.getItem(key(true))===null&&storage.getItem(legacyKey)!==null){
   drift=read(storage,legacyKey,driftDefaults);
   storage.setItem(key(true),JSON.stringify(drift));
   storage.removeItem(legacyKey);
  }
 }catch{}
 const profile=active=>active?drift:normal;
 const mixed={...normal};
 return {
  profile,
  reset(active){Object.assign(profile(active),active?driftDefaults:defaults)},
  save(active){storage.setItem(key(active),JSON.stringify(profile(active)))},
  // Use the existing 240 Hz mode transition, including reversals mid-transition.
  blend(mode){
   if(mode<.00001)return normal;
   if(mode>.99999)return drift;
   for(const [id] of rows)mixed[id]=normal[id]+(drift[id]-normal[id])*mode;
   return mixed;
  }
 };
}
