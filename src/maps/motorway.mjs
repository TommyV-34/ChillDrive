const track=[],grade=.008,count=4000;
const parts=[
 // Length, heading amplitude and district. End tangents match at each join.
 [1600,.42,'Sahil'],[1600,-.64,'Körfez Viyadüğü'],[1600,.32,'Merkez'],
 [1600,-.43,'Kuleler'],[1600,.28,'Avrasya Tüneli']
];
let x=0,y=86,z=0;
for(const [leg,[metres,amplitude,district]] of parts.entries()){
 for(let i=0;i<metres/2;i++){
  const t=2*i/metres;
  const cycles=leg===2?4:1,phase=t*Math.PI*cycles;
  const heading=(leg===2?metres/(150*8*Math.PI):amplitude)*Math.sin(phase*2)*Math.sin(phase)**2;
  const dx=Math.sin(heading),dz=-Math.cos(heading);
  const tunnel=leg===4||track.length<70;
  track.push({heading,dx,dz,x,y,z,width:9.5,leg,district,guard:true,tunnel,cliff:1,safe:true});
  x+=2*dx;z+=2*dz;y-=2*grade;
 }
}
for(let i=0;i<count;i++)track[i].k=(track[(i+1)%count].heading-track[i].heading)/2;
export const motorway={track,count,start:85,grade,portal:{x,y:y-86,z},name:'Otoyol'};
