import type { CatId } from '../core/cat-collection';
import { catPersonalityCopy,catInteractionCopy,catCatchCopy } from '../copy';
export type CatMoment='greeting'|'combo'|'blocked'|'win'|'pet'|'hint'|'catch';
// 只负责表现；没有得分、误卷、抽取或存档能力。
export const catMotion:Record<CatId,{lean:number;lift:number;duration:number}>={
 orange:{lean:-.045,lift:1.5,duration:1050},calico:{lean:.025,lift:2,duration:680},
 black:{lean:-.07,lift:.5,duration:820},tabby:{lean:.06,lift:5,duration:460},
 british:{lean:.012,lift:.3,duration:1500},siamese:{lean:-.085,lift:3,duration:540},
 american:{lean:0,lift:1.5,duration:650},ragdoll:{lean:.035,lift:.8,duration:1200},
};
// 坐、抬爪和低伏三种落点沿用纸艺立绘的脚位。
export const catCatch:Partial<Record<CatId,{x:number;y:number;shift:number;bow:number}>>={
 orange:{x:.77,y:.82,shift:4,bow:2},calico:{x:.76,y:.74,shift:3,bow:-2},black:{x:.84,y:.85,shift:8,bow:4},
 tabby:{x:.8,y:.84,shift:8,bow:3},british:{x:.77,y:.84,shift:2,bow:1},
};
export function createCatPerformance(){
 let cat:CatId='orange',moment:CatMoment='greeting',at=-Infinity,serial=0,line='';
 const counts:Partial<Record<CatMoment,number>>={};
 function react(id:CatId,next:CatMoment,now:number){
  if(id!==cat){cat=id;at=-Infinity;}
  if(next==='pet'&&moment==='pet'&&now-at<700)return false;
  if(!['win','greeting','pet','hint','catch'].includes(next)&&moment!=='greeting'&&now-at<6000)return false;
  cat=id;moment=next;at=now;serial++;
  const lines=next==='catch'?catCatchCopy[id]:next==='pet'||next==='hint'?catInteractionCopy[id][next]:catPersonalityCopy[id][next],count=counts[next]??0;line=lines[count%lines.length];counts[next]=count+1;return true;
 }
 return {react,reset(id:CatId,now:number){for(const key of Object.keys(counts) as CatMoment[])delete counts[key];at=-Infinity;react(id,'greeting',now);},
  view(now:number,reduced=false){const age=now-at,m=catMotion[cat],pulse=!reduced&&age>=0&&age<m.duration?Math.sin(age/m.duration*Math.PI):0;
   const pet=moment==='pet',catching=moment==='catch',reach=!reduced&&catching&&age>=0&&age<760?Math.sin(age/760*Math.PI):0;
   return {cat,moment,serial,age,line:age>=0&&age<3200?line:'',lean:pulse?m.lean*pulse*(pet?1.7:1)-reach*.065:0,lift:(m.lift+(pet?4:0))*pulse+reach*5,
    squash:pet?.035*pulse:reach*.025,affection:pet&&!reduced&&age>=0&&age<1400?1-age/1400:0};}};
}
