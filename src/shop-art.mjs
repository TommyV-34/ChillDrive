// Window inserts share one array texture. The storefront ID selects the matching room.
export const shopTypes=['KAHVE','GİYİM','KİTAP','BERBER','MARKET','ATÖLYE'];
export function display(g,i,source){
 g.drawImage(source,0,0,512,512);
 const fill=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const oval=(c,x,y,w,h=w)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()};
 const ink='#27212a',oak='#7e422c',cream='#ffe6aa',colors=['#c85533','#d69042','#2c6666','#efdbac','#3e4355'];
 if(i===5){
  for(let y=0;y<512;y+=16){fill('#4a5358',0,y,512,16);fill('#829099',0,y,512,3);fill('#222c32',0,y+13,512,3)}
  fill(ink,190,367,132,14);return;
 }
 fill('#291e254d',0,0,512,512);
 if(i===0){
  for(const x of [120,340]){
   fill(ink,x,0,6,124);oval(cream,x,141,28);oval('#325044',x,122,47,16);
   fill(oak,x-75,285,54,162);fill(oak,x+37,285,54,162);
   fill(ink,x-10,330,20,137);oval('#c48353',x,330,110,21);
   fill(cream,x-19,295,39,34);oval(cream,x,296,20,6);oval(ink,x,296,14,3);
  }
 }else if(i===1){
  fill(ink,27,131,458,9);
  for(let j=0;j<4;j++){
   const x=74+122*j;fill(cream,x,130,5,45);
   g.beginPath();for(const [a,b] of [[0,170],[-59,211],[-47,257],[-32,241],[-36,384],[39,384],[31,241],[48,259],[61,214]])g.lineTo(x+a,b);
   g.fillStyle=colors[(j+2)%5];g.fill();oval(ink,x,184,16,9);
  }
 }else if(i===3){
  for(const x of [130,368]){
   oval('#d6a968',x,203,94,112);oval('#789496',x,203,80,99);
   fill(ink,x-89,252,178,14);fill(ink,x-15,369,30,81);oval(ink,x,455,82,13);
   oval('#842f26',x,323,79,65);fill('#a34e36',x-81,345,162,44);
   fill('#ede0bd',x-97,337,194,13);
  }
 }else{
  for(let row=0;row<4;row++){
   const y=436-row*87;
   fill(oak,32,y,448,14);fill(ink,32,y+12,448,7);
   if(i===2)for(let j=0;j<24;j++){
    const h=39+((j*23+row*19)%35),x=40+j*18;
    fill(colors[(j*7+row)%5],x,y-h,16,h);fill(cream,x+2,y-14,12,3);
   }else for(let j=0;j<9;j++){
    const x=58+j*49;fill(colors[(row+j)%5],x-17,y-52,34,52);
    fill(cream,x-14,y-38,28,20);fill(ink,x-10,y-59,20,8);
   }
  }
 }
}
export function keepRight(g){
 g.clearRect(0,0,512,128);g.scale(4,1);
 for(const [r,c] of [[62,'#ffffff'],[56,'#106fc4']]){
  g.fillStyle=c;g.beginPath();g.arc(64,64,r,0,7);g.fill();
 }
 g.strokeStyle='white';g.lineWidth=14;g.beginPath();g.moveTo(37,34);g.lineTo(93,90);g.moveTo(94,47);g.lineTo(94,93);g.lineTo(48,93);g.stroke();
}
