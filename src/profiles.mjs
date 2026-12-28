function profile(mass,I,P,D,d,lag,gears,idle,limit,grip=1,steering=1,drift=1,smooth=1){
 return {mass,I,P,D,d,lag,gears:[0,...gears.map(k=>k/3.6)],idle,limit,grip,steering,drift,smooth,scale:mass/1340};
}
export const profiles=[
 profile(1340,1,1,9900,.93,0,[66,113,163,214,264,318],903,7000),
 profile(1450,1.1,1.04,14500,.87,.42,[72,121,175,230,286,341],947,8000,1.06,.86,.9,1.1),
 profile(1150,.72,1.13,8300,.95,.18,[60,102,148,196,247,303],1018,7600,1.06,1.05,1,.6),
 profile(1650,1.3,1.3,6300,.95,0,[76,127,177,224,267,304],761,6200,.92,1.06,1.12,1.35)
];
