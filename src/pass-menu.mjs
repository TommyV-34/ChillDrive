export function passChoices(after){
 const el=document.createElement('div');
 el.className='courseOptions passSetup';
 function select(id,title,list,index=0){
  const label=document.createElement('label'),field=document.createElement('select');
  field.id=id;list.forEach(s=>field.add(new Option(s)));field.selectedIndex=index;
  label.append(title,field);el.append(label);return field;
 }
 const mode=select('passMode','İniş',['Serbest iniş','Drift puanı','Arkadaşlarla iniş','Bot yarışı']);
 const traffic=select('passTraffic','Karşı trafik',['Kapalı','Açık']);
 const bots=select('passBots','Rakip',[0,1,2,3,4,5],3);
 const level=select('passLevel','Zorluk',['Rahat','Normal','Usta'],1);
 after.after(el);
 const sync=()=>{
  el.hidden=!document.querySelector('[data-harita=touge][aria-current=true]:not([hidden])');
  for(const f of [bots,level])f.parentElement.hidden=mode.selectedIndex!==3;
  if(!el.hidden){
   const button=document.getElementById('basla');
   button.textContent=mode.selectedIndex===2||document.querySelector('#sur .baslik').textContent.startsWith('Oda')?'Odayı kur':'Başla';
  }
 };
 mode.onchange=sync;
 return {sync,value:()=>[mode,traffic,bots,level].map(e=>e.selectedIndex).join('')};
}
