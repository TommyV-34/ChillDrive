const host=globalThis.parent?.fullDrive?parent:globalThis;
export function roomLink(code=''){
 const hash=code?'#'+code:'';
 for(const w of new Set([window,host]))w.history.replaceState(null,'',w.location.pathname+w.location.search+hash);
}
export function fullscreen(){
 const active=()=>!!host.document.fullscreenElement;
 const pause=document.getElementById('pauseUI');
 function refresh(){
  const fallback=active()&&!host.escapeLocked;
  pause.textContent=fallback?'Ⅱ  Backspace':'Ⅱ';
  pause.title=fallback?'Menü · Tam ekranda Backspace kullan':'Menü · Esc veya Backspace';
  pause.setAttribute('aria-keyshortcuts',fallback?'Backspace':'Escape Backspace');
  for(const el of document.querySelectorAll('[data-full]')){
   el.textContent=active()?'Tam ekrandan çık · F':'Tam ekran · F';
   el.setAttribute('aria-pressed',String(active()));
  }
 }
 const change=()=>host.fullDrive?.(true);
 document.addEventListener('click',e=>{if(e.target.closest('[data-full]'))change()});
 addEventListener('keydown',e=>{
  if(e.code!=='KeyF'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||
     e.target.isContentEditable||e.target.matches?.('input:not([type=range]),textarea,select'))return;
  e.preventDefault();change();
 });
 addEventListener('drive-lock',refresh);
 addEventListener('drive-screen',e=>{
  refresh();
  if(!e.detail&&ui.durum()==='oyun')ui.ac('esc');
 });
 new MutationObserver(refresh).observe(document.getElementById('ayarIc'),{childList:true});
 refresh();
}
