export function choices(parent,preset='005',locked=false){
 const f=document.createElement('div');
 f.className='courseOptions';
 f.innerHTML='<label>Parkur<select id="circuit"><option>Kızılkent · Liman</option><option>Boğaz · İskele</option><option>Hoshiyama · Tepe</option><option>Mavi Kıyı · Koy</option></select></label><label>Zorluk<select id="master"><option>Rahat</option><option>Usta</option></select></label><label>Bot<select id="bots">'+Array.from({length:8},(_,i)=>'<option>'+i+'</option>').join('')+'</select></label>';
 const controls=[...f.querySelectorAll('select')];
 controls.forEach((el,i)=>{el.selectedIndex=+preset[i];el.disabled=locked});
 parent.append(f);return {el:f,value:()=>controls.map(e=>e.selectedIndex).join(''),select:i=>controls[0].selectedIndex=i};
}
export function changeMap(config,profile){
 if(!/^[0-3][01][0-7]$/.test(config))return;
 sessionStorage.setItem('chill.next',JSON.stringify({config,action:profile.action,code:profile.code}));
 if(profile.action!=='solo')history.replaceState(null,'','#'+profile.code);
 location.reload();
}
