export const regions=[
 {name:'KIZILKENT',map:'#ff945a',mist:0xf9c087,sun:0xffcf85,ambient:0xffead5,density:.00162,light:4.6,sky:.76,trees:[1,2,4,5],rail:0x9f6842,pole:0x554032,board:'#863522',ground:0xb88638},
 {name:'BOĞAZ',map:'#ffdc89',mist:0xef9f87,sun:0xffb175,ambient:0xffdfd7,density:.00094,light:3.8,sky:.64,trees:[6,0,7,3],rail:0xe2ddd3,pole:0x233341,board:'#185957',ground:0x62753b},
 {name:'HOSHIYAMA',map:'#e489ff',mist:0x24204e,sun:0x879dcc,ambient:0x849cd7,density:.00246,light:1.12,sky:.42,trees:[9,8,9,6],rail:0xff8646,pole:0x333146,board:'#432871',ground:0x283442},
 {name:'MAVİ KIYI',map:'#52d8e4',mist:0xbde6f6,sun:0xfff7e1,ambient:0xc9edff,density:.00124,light:4.6,sky:.96,trees:[6,9,7,8],rail:0xe7dab5,pole:0x716649,board:'#125786',ground:0xdaba80}
];
export const neighbourhood={sanayi:'Çelik Mahallesi',cadde8:'Meşe Caddesi',bulvar:'Merkez',cadde5:'Merkez',avrupa:'İskele',kule:'Kuleyamaç',yokus:'Kuleyamaç',anadolu:'Çınaraltı',cinar:'Çınaraltı',neon1:'Neon Sokağı',neon2:'Neon Sokağı',ekspres:'Gök Ekspres',gecit:'Yıldız Geçidi',kiyi:'Uçurum Yolu',koy:'Beyaz Köy',bag:'Zeytinlik'};
export const zone=({x,z})=>x<1200?0:x>2450&&z<1000?2:x<=2640?1:3;
function smooth(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
export function blend({x,z}){
 const west=1-smooth((x-1040)/320),east=smooth((x-2480)/320);
 const night=smooth((x-2250)/400)*smooth((1200-z)/400);
 return [west,(1-west-east)*(1-night),night,east*(1-night)];
}
export function announcement(parent){
 const last=new Map(),sub=document.createElement('small');
 let previous='',until=0,road,origin,lastS,reset;
 function allow(name,t){
  if(!name||t-(last.get(name)??-Infinity)<60000)return false;
  last.set(name,t);return true;
 }
 return (c,t)=>{
  const {s,r:{name}}=c.near;
  // Measure continuous progress on the same road, in either direction.
  if(road!==name||reset!==c.resetId||Math.abs(s-lastS)>30){
   road=name;reset=c.resetId;origin=s;
  }
  lastS=s;
  const title=regions[zone(c)].name,label=Math.abs(s-origin)>=60?neighbourhood[name]||'':'';
  const key=title+'/'+label;
  if(key!==previous){
   if(t<until&&previous)until=0;
   previous=key;
   const main=allow(title,t),side=allow(label,t);
   if(main||side){
    parent.textContent=main?title:'';
    if(side){sub.textContent=label;parent.append(sub)}
    until=t+3000;
   }
  }
  return until;
 };
}
