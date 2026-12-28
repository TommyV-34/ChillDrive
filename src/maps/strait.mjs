import {hoshi} from './hoshi.mjs?v=7b3f56962545';
import {inCove,village} from './cove.mjs?v=7b3f56962545';
import {coast} from './kiyi.mjs?v=7b3f56962545';
import {redCity} from './kizil.mjs?v=7b3f56962545';
import {bogaz} from './bogaz.mjs?v=7b3f56962545';
import {zone,regions,blend,neighbourhood} from './regions.mjs?v=7b3f56962545';
import {list,pose,roads,junction,half} from './routes.mjs?v=7b3f56962545';
import {scenery,steel,ivory,rand} from './scenery.mjs?v=7b3f56962545';
export function waterfront(ground){
 const kit=scenery(ground),{out,frame,site}=kit;
 const ring=roads.halka;
 for(const r of [ring,roads.ekspres]){
  for(let s=0;s<r.length;s+=6){
   const p=pose(r,s);
   if(r===ring?(p.x<1575||p.x>2125):junction(r,s,12))continue;
   const f=frame(p.x,p.y,p.z,-p.heading),w=r.width;
   f.box(steel,0,-1.06,0,w,1.95,6.32,0,Math.atan(p.slope));
   if(s%48===0){
    const h=p.y+14;
    if(r!==ring||p.z>1700)for(const d of [-1,1])f.box(0xbfb29e,d*w*.28,-h/2-1,0,2.8,h,3.9);
   }
  }
 }
 for(const s of [2545,2935]){
  const p=pose(ring,s),f=frame(p.x,p.y,p.z,-p.heading);
  for(const d of [-1,1]){
   f.box(0x983e24,18*d,36,0,4.6,204,6).far=true;
   f.hull(4.6,204,6,18*d,36);
  }
  for(const h of [44,125])f.box(ivory,0,h,0,40,5,5).far=true;
 }
 for(let i=0;i<24;i++){
  const z=1270+rand(i)*163,h=40+rand(i+261)*128;
  const f=frame(2220+i*15,18,z,i);
  f.form('cube','tower',0xd8b693,0,h/2,0,23,h,19).far=true;
 }
 for(const r of list){
  for(let s=43;s<r.length-18;s+=31){
   if(inCove(r,s))continue;
   if(r===roads.bulvar||r===roads.sanayi||r===roads.cadde8||r===roads.cadde5&&s<1029)continue;
   const p=pose(r,s),id=zone(p),d=s%2?1:-1,w=half(r,s);
   if((r.loop&&p.x>1560&&p.x<2130)||r===roads.ekspres)continue;
   const side=site(r,s,d*(w+2),.48,.48,true);
   if(!side)continue;
   const reg=regions[id];
   if(s%4===3){
    side.post(reg.pole,0,3.4,0,.12,8.4);
    side.line([0,7.46,0],[-1.75*d,8,0],.13,reg.pole);
    side.form('cube','light',id===2?0xff8833:ivory,-1.85*d,8,0,1,.14,.52);
    side.hull(.26,8,.26);
   }
   const weights=blend(p);let index=0,k=rand(s*3);
   while(index<3&&k>weights[index])k-=weights[index++];
   if(id===3)continue;
   const garden=site(r,s,d*(w+9+rand(s)*9));
   garden?.tree(s,6+rand(s+22)*8,regions[index].trees[s%4],.72+rand(s)*.53);
  }
  if(!r.loop)for(const dir of [1,-1]){
   const s=dir>0?58:r.length-58,p=pose(r,s),reg=regions[zone(p)];
   if(inCove(r,s))continue;
   const f=site(r,s,dir*(r.width/2+3.4),4.55,.3,true);
   if(!f)continue;
   f.post(reg.pole,0,1,0,.12,3.9);f.hull(.25,3.9,.25);
   f.sign(neighbourhood[r.name],0,2.83,0,4.55,1.05,reg.board,dir<0?Math.PI:0);
  }
 }
 bogaz(kit,ground);
 hoshi(kit,ground);
 coast(kit,ground);
 redCity(kit,ground);
 village(kit,ground);
 return out;
}
