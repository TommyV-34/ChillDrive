// Progress belongs to one explicitly named asset group. Percentages use
// decoded body bytes. Without reliable lengths display bytes only.
export async function download(paths,title){
 const box=document.getElementById('loading');
 if(!box)return Promise.all(paths.map(async path=>{
  const response=await fetch(path);
  if(!response.ok)throw Error('İndirme başarısız '+path);
  return response.blob();
 }));
 const label=document.createElement('label'),meter=document.createElement('progress');
 meter.max=1;meter.setAttribute('aria-label',title);
 box.classList.add('transfer');box.replaceChildren(label,meter);
 let received=0,total=0,headers=0,known=true;
 function show(){
  const counted=known&&headers===paths.length&&total>0;
  if(counted)meter.value=received/total;
  if(globalThis.ui&&ui.durum()==='yukle')ui.yukleme(counted?meter.value:0,title);
  label.textContent=title+' · '+(received/1e6).toFixed(1).replace('.',',')+' MB'+
    (counted?' · %'+Math.min(100,Math.floor(received*100/total)):'');
 }
 show();
 try{
  return await Promise.all(paths.map(async path=>{
   const response=await fetch(path);
   if(!response.ok)throw Error('İndirme başarısız '+path);
   const size=Number(response.headers.get('content-length'));
   if(!size||response.headers.get('content-encoding'))known=false;
   total+=size;headers++;
   const chunks=[],reader=response.body.getReader();
   for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    chunks.push(value);received+=value.byteLength;show();
   }
   return new Blob(chunks,{type:response.headers.get('content-type')||'application/octet-stream'});
  }));
 }finally{if(meter.parentNode===box){box.classList.remove('transfer');box.textContent='Dosyalar hazırlanıyor…'}}
}
export async function pictures(urls,loader){
 const blobs=await download(urls,'Dokular indiriliyor');
 return Promise.all(blobs.map(async b=>{
  const url=URL.createObjectURL(b);
  try{return await loader.loadAsync(url)}
  finally{URL.revokeObjectURL(url)}
 }));
}
