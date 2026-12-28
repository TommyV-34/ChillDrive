import {stock,plateText,validMods,limits,options} from './mods.mjs?v=2386f2d4c934';
const fields=[
 ['Jant',['Fabrika','Türbin','Çatal','Işın','Yıldız']],
 ['Arka kanat',['Yok','Dudak','Köprü','Pist']],
 ['Ön tampon',['Standart','Keskin']],
 ['Duruş',['Standart','Alçak']],
 ['Cam',['Şeffaf','Füme']],
 ['Alt ışık',['Kapalı','Buz','Pembe','Mor','Amber','Limon']],
 ['Boya',['Mat','Metalik','Sedef']],
 ['Kaplama',['Yok','İkiz','Kesit','Dalga','Nabız','Tutulma','Sırt']]
];
const $=id=>document.getElementById(id);
const palettes=[
 ['#086e7c','#ffb832','#e7f4e8','#ebd3a3'],['#4d32bd','#ebf9f2','#ee3e72','#eeeeff'],
 ['#e83c33','#fcde86','#1c2434','#4e5564'],['#ee8236','#232539','#dbf3ff','#e4bd78'],
 ['#c6dddf','#23396f','#f3345a','#454a52'],['#15332a','#f4db9b','#ff633a','#c19867']
];
export function shop(models,active,swatch,fallback){
 const store=models.map((_,i)=>{
  try{
   const x=JSON.parse(localStorage.getItem('chill.trim.'+i));
   if(validMods(x?.parts)&&/^#[a-f0-9]{6}$/.test(x.body))return x;
  }catch{}
  return {body:fallback,parts:{...stock}};
 });
 const pane=$('parts'),controls=options.map((key,i)=>{
  const label=document.createElement('label');label.textContent=fields[i][0];
  const el=document.createElement('select');el.id='mod-'+key;
  fields[i][1].forEach((name,n)=>el.add(new Option(name,n)));
  el.onchange=()=>apply({[key]:+el.value});label.append(el);pane.append(label);return el;
 });
 const inputs=['rim','ink','accent'].map((key,i)=>{
  const label=document.createElement('label');label.textContent=['Jant','Desen 1','Desen 2'][i];
  const el=document.createElement('input');el.type='color';el.id='mod-'+key;
  el.oninput=()=>apply({[key]:el.value});label.append(el);$('tones').append(label);return el;
 });
 const plate=$('plate');
 plate.oninput=()=>apply({plate:plateText(plate.value)});
 function sync(save=false){
  const i=active(),s=store[i],m=s.parts;
  models[i].color(s.body);models[i].custom(m);swatch(s.body);
  controls.forEach((el,j)=>el.value=m[options[j]]);
  inputs.forEach((el,j)=>el.value=m[['rim','ink','accent'][j]]);
  if(plate.value!==m.plate)plate.value=m.plate;
  if(save)try{localStorage.setItem('chill.trim.'+i,JSON.stringify(s))}catch{}
 }
 function apply(patch,base){
  const s=store[active()];s.parts={...s.parts,...patch};
  if(base)s.body=base;sync(true);
 }
 $('randomParts').onclick=()=>{
  const pick=n=>Math.floor(Math.random()*n);
  const [body,ink,accent,rim]=palettes[pick(palettes.length)];
  const patch={rim,ink,accent};
  options.forEach((k,i)=>patch[k]=pick(limits[i]+1));
  apply({...patch,design:1+pick(6),wheel:1+pick(4)},body);
 };
 $('factory').onclick=()=>apply(stock,'#ff6539');
 function toggle(edit){
  $('garage').classList.toggle('edit',edit);
  $('driveOptions').hidden=edit;$('trim').hidden=!edit;
  $('trimBtn').setAttribute('aria-pressed',edit);$('routeBtn').setAttribute('aria-pressed',!edit);
 }
 $('trimBtn').onclick=()=>toggle(true);$('routeBtn').onclick=()=>toggle(false);
 sync();
 return {sync,paint:hex=>apply({},hex),parts:()=>store[active()].parts};
}
