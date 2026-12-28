export function board(parent){
 const panel=document.createElement('aside'),notice=document.createElement('strong');
 panel.className='raceRank';notice.className='raceCall';parent.append(panel,notice);
 let last=0,prior=0,until=0,final=false,ending=false;
 function flash(msg,ms=1650){notice.textContent=msg;until=performance.now()+ms}
 function show(list,mine,points,meters,wrong,lap){
  const now=performance.now();
  if(!list){panel.hidden=notice.hidden=true;prior=until=0;final=ending=false;return}
  if(now-last<90)return;
  last=now;panel.hidden=false;
  const rank=list.indexOf(mine)+1;
  if(prior>rank)flash(rank+'. sıraya çıktın');
  if(meters<=500&&!final){flash('Son 500 m');final=true}
  if(lap&&!ending){flash('Son tur');ending=true}
  if(wrong)flash('Ters yön',400);
  prior=rank;notice.hidden=now>until;
  panel.replaceChildren();
  for(const [i,p] of list.entries()){
   const row=document.createElement('div'),gap=document.createElement('b');
   row.textContent=(i+1)+'　'+p.name;
   const delta=points?points(p)-points(mine):p.time&&mine.time?(mine.time-p.time)/1000:(p.metres-mine.metres)/Math.max(8,mine.speed||0);
   gap.textContent=p.out?'Ayrıldı':p===mine?'Sen':(delta>0?'+':'')+(points?Math.round(delta).toLocaleString('tr-TR')+' p':delta.toFixed(1)+' sn');
   row.append(gap);if(p===mine)row.className='me';panel.append(row);
  }
 }
 show();return show;
}
