import {cloth,discover,meet,pairKey,weather,type Yard,type Errand,type Print} from './yard.ts';
import {costs,earnWish,newWishes,type Wishes} from './wishes.ts';
import type {CatId} from './types.ts';
import {recruitMilestones,type Growth} from './growth.ts';

// On the way to the next five-level stop, an eligible cat may visit without being recruited.
export function passingCat(n:number,owned:CatId[]){
  const i=recruitMilestones.findIndex(k=>k<=n&&n<k+5);
  const id=(i+2) as CatId;
  if(i>=0&&!owned.includes(id))return id;
}

export const titles=[
  '鼻尖沾花粉','叶下的来客','追花的小脚印',
  '毛线绕尾巴','解开蝴蝶结','谁藏了线头',
  '第一次摇铃','风里有回声','窗边的金蝶',
  '睡着的小爪子','借我半边枕头','窝里藏着星星',
  '守灯的小猫','萤火落檐下','接住一颗星',
  '漂回的花瓣','船上的鱼信','满载星光',
  '第一次碰鼻尖','两只猫的恶作剧','一起看流星','八猫全家福'
];
export const tales=[
  '鼻尖沾了花粉，打了个小喷嚏','叶子底下，躲着一只金蝶','绕着花盆跑，留下几朵小梅花',
  '毛线绕了三圈，缠在尾巴上','一抖小爪子，结就散开了','掀开线团，里面藏着一根羽毛',
  '不用招手，已经会自己摇铃了','爪子放下了，风还在替它摇','铃声把窗外的金蝶引来了',
  '睡熟了，爪子还搭在窝沿上','挪了挪屁股，空出半边枕头','暖垫下藏了一颗纸星星',
  '小灯亮了一夜，等到你啦','灯下多了几只小萤火虫','伸出爪子，接住一点星光',
  '船头捎来一片花瓣','小鱼回信了，落款是一串泡泡','小船晃呀晃，星光洒了一地'
];
export const temper=['追着线头打滚','探进花丛翻找','等你转身才靠近','绕到背后扑过来','抱着软垫不放','跟着铃声踩拍子','蹬着窗沿追光','打个哈欠又睡了'];
export function duet(a:CatId,b:CatId){
  switch(pairKey(a,b)){
    case '02':return '小橘抢了线头，墨墨悄悄追上来';
    case '01':return '花花找到了金蝶，小橘扑了个空';
    case '67':return '银豆追着星星跑，糯糯只睁一只眼';
    case '34':return '阿狸绕到身后，团团抱紧了靠垫';
    case '15':return '花花一拨铃，点点跟着跳了两下';
  }
}
export function collect(y:Yard,p:Print){
  if(y.prints?.some(v=>v.kind===p.kind))return y;
  return {...y,prints:[...y.prints??[],p]};
}
export function groupPrint(y:Yard,when:string,cat:CatId){
  return collect(y,{cat,slot:4,kind:21,when,sky:weather(when,y.season).season});
}
export function playTogether(y:Yard,day:string,cat:CatId,mate:CatId,tier:number){
  const fresh=meet(y,cat,mate,day);
  if(fresh===y)return y;
  const sky=weather(day,y.season).season;
  const kind=tier===3?20:tier>=1&&duet(cat,mate)?19:18;
  return collect(fresh,{cat,mate,when:day,slot:kind===20?4:1,kind,sky});
}
// A cat's own errand never occupies the player's single reserved action.
export function revealVisit(y:Yard,day:string){
  const t=y.task??y.seed;
  if(!t||t.when>=day)return;
  const style=t.style??Math.max(0,cloth(y,t.slot));
  const sky=weather(day,y.season);
  // Mix weeks separately so alternating two styles can't cancel the day change.
  const days=Math.floor(Date.parse(t.when)/86400000);
  const roll=days+Math.floor(days/7)+sky.mood+sky.season+style+t.cat+Number(t.mate!==undefined);
  // The third print for each corner comes from choosing an errand, never from an unattended win.
  const alternatives=y.task?3:2;
  const base=t.slot*3;
  let kind=base+((roll%alternatives)+alternatives)%alternatives;
  // A familiar corner can still surprise a player who returns on the same weekday.
  for(let i=1;i<alternatives&&y.prints?.some(p=>p.kind===kind);i++){
    const candidate=base+(kind-base+i)%alternatives;
    if(!y.prints.some(p=>p.kind===candidate)){kind=candidate;break;}
  }
  const next=discover(y.task?y:{...y,task:t,seed:undefined},day);
  if(!next)return;
  return collect({...next,printedDay:day,lastPrint:kind},{...t,when:day,sky:sky.season,style,kind});
}
export function seed(y:Yard,day:string,slot:number,cat:CatId,mate?:CatId,style=Math.max(0,cloth(y,slot))):Errand {
  return {when:day,slot,cat,style,...(slot===3&&mate!==undefined&&cat!==mate?{mate}:{})};
}
type Book={wishes?:Wishes;yard?:Yard;owned:CatId[];growth:Growth};
// Run once per successful non-rescue settlement on the draft, before the single save.
export function bringHome(p:Book,n:number,cat:CatId){
  const w=p.wishes??=newWishes(),day=p.growth.day;
  const automatic=w.target===undefined;
  const target=w.tracks.findIndex((r,i)=>r.length<costs[i]);
  if(automatic&&target>=0)w.target=target;
  const gain=earnWish(w,n);
  if(automatic)delete w.target;
  const old=p.yard??{};
  const returned=!old.task&&old.seed&&old.seed.when<day?revealVisit(old,day):undefined;
  let y=returned??old;
  const story=!!p.growth.dailyLevels.length&&day>(y.pageDay??'')&&day>(w.played??'');
  let planted=false;
  if(story){
    const pages=y.chapters??0;
    y={...y,chapters:pages+1,pageDay:day};
    if(!y.task&&!y.seed&&(!y.last||y.last.when<day)){
      const mate=y.pair?.find(i=>i!==cat)??p.owned.find(i=>i!==cat);
      y.seed=seed(y,day,pages%6,cat,mate);planted=true;
    }
  }
  p.yard=p.owned.length===8?groupPrint(y,day,cat):y;
  return {gain,automatic,story,returned:!!returned,planted};
}
// Sixteen permanent items. No score, hints, time, or companion attributes are changed.
export const collections=['樱雨窗纱','流萤纱灯','桂香花架','雪夜星灯',
  '橘子绒窝','花瓣软垫','月影藤篮','枫叶绒窝','云朵软垫','铃铛藤篮','银星绒窝','糯米软垫',
  '扑金蝶','追流星','顶花球','拨风铃'];
export function fitting(y:Yard,id:number,tickets:number,owned:CatId[]){
  if(owned.length!==8||!Number.isInteger(id)||id<0||id>=collections.length)return;
  const prop=id<4?'theme':id<12?'bed':'toy',index=id<4?id:id<12?id-4:id-12;
  const cost=((y.collection??0)&(1<<id))?0:prop==='theme'?12:prop==='bed'?6:8;
  const equipped=y[prop]===index;
  return {cost,equipped,canBuy:tickets>=cost,
    next:{...y,collection:(y.collection??0)|(1<<id),[prop]:equipped?undefined:index},
    tickets:tickets-cost};
}
