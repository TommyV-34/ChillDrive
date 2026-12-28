import R from '../../vendor/rapier/rapier.mjs';
export function buildings(building){
 // Block openings line up across the 175 × 140 m grid.
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
  const x=1350+175*i,z=1150+140*j;
  if(i===2&&j===1||j===2&&(i===1||i===2))continue;
  for(let row=0;row<2;row++)for(let k=0;k<4;k++){
   const n=i*13+j*23+k*7+row*19+1;
   const zone=i===3?'east':i===0?'west':'centre';
   if(i===3&&(k===1||k===2&&j===1))continue;
   const tall=i===1&&k===3||i===2&&k===0;
   const levels=zone==='east'?2+n%2:zone==='west'?4+n%3:tall?9+n%4:5+n%5;
   building(x+[31,67,108,144][k],z+35+70*row,k===1||k===2?33:30,42,levels,n,zone);
  }
 }
}
export function addBuildings(c){
 const blocks=[];
 buildings((x,z,w,d,levels)=>{
  const h=levels*3+1.2,y=40-(z-870)*35/1140;
  blocks.push(c.sim.createCollider(R.ColliderDesc.cuboid(w/2,h/2+1,d/2).setTranslation(x,y+h/2-1,z)));
 });
 return blocks;
}
