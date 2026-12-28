function profile(mass,I,P,D,d,lag,gears,idle,limit,grip=1,steering=1,drift=1,smooth=1,extra={}){
 return {mass,I,P,D,d,lag,gears:[0,...gears.map(k=>k/3.6)],idle,limit,grip,steering,drift,smooth,scale:mass/1340,
  // aero: yuksek hiz tutusu, brake: fren, body: govde yatmasi, tail: gazda arka kayma, hook: kalkis cekisi
  // turnin: direksiyonun acilma suresi, calm: yuksek hiz sonumlemesi, shift: vites suresi, slide: drift modunun ayri ayari
  aero:1,brake:1,body:1,tail:0,hook:1,turnin:1,calm:0,shift:1,...extra};
}
export const profiles=[
 // KIYI · V6: dengeli, tahmin edilebilir. Degismedi, digerleri buna gore ayarlandi.
 profile(1340,1,1,9900,0.93,0,[66,113,163,214,264,318],903,7000,1,1,1,1),
 // POYRAZ · cift turbo sirali 6: gec uyanan, 120 ustunde ucan, yuksek hizda ray gibi. Dar yolda agir.
 profile(1500,1.3,1.09,13500,0.87,0.58,[76,130,188,246,302,352],947,8000,0.94,0.82,0.8,1.6,
  {aero:1.16,brake:0.96,body:0.8,turnin:1.35,slide:{grip:1.04,steering:0.84,drift:0.86,smooth:1.25,P:1.1},shift:0.85}),
 // KIVILCIM · turbo 4: en hafif, en cevik, en gec fren. Duz yolda kisa kalir.
 profile(1100,0.6,1.17,5400,1.0,0.12,[54,90,132,176,222,276],1018,7600,1.16,1.22,1.02,0.38,
  {aero:0.88,brake:1.3,body:0.7,tail:0.15,turnin:0.55,hook:1.05,slide:{grip:1.05,steering:1.1,drift:1.02,smooth:0.55,P:1.13},shift:0.6}),
 // BORAN · V8: kalkista en sert. Agir, uzun fren, gazda arkasi acar.
 profile(1700,1.35,1.62,8600,1.24,0,[82,136,186,234,274,304],761,6200,0.9,0.96,1.2,1.0,
  {aero:1.1,brake:0.93,body:1.8,tail:0.13,turnin:1.0,hook:1.15,calm:2,slide:{grip:0.9,steering:1.08,drift:1.16,smooth:1.3,P:1.36},shift:1.7})
];
