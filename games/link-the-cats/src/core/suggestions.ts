import {reached, todayGrowth, type Growth} from './growth.ts';
import {lastStop, stampAt, travelId} from './itinerary.ts';
import {memoryRoutes, type Memories} from './memories.ts';
import {seasonsOf,type Yard} from './yard.ts';
import {skyStop,type Sky} from './scroll.ts';
import {handCount} from './tempo.ts';
import type {CatId, RunState} from './types.ts';
import type {Wishes} from './wishes.ts';

// No run IDs, inputs or timers need to survive a replay.
export interface Suggestions {last:string; recent:number[]; pace:number}
interface Diary {
  sky?:Sky;
  yard?:{season?:number};
  growth:Growth; companion:CatId; memories?:Memories; wishes?:Wishes; suggestions?:Suggestions;
  records:Record<string,{stars:number;stamp?:true;keepsake?:true;paw?:true}>;
}
const dayNumber=(day:string)=>Math.floor(Date.parse(day)/86400000);
const lookback=6;
export function validSuggestions(value:unknown):value is Suggestions{
  if(!value||typeof value!=='object')return false;
  const {last,recent,pace}=value as Suggestions;
  return typeof last==='string'&&/^\d{4}-\d\d-\d\d$/.test(last)&&Number.isFinite(Date.parse(last))&&
    new Date(last).toISOString().slice(0,10)===last&&Number.isInteger(pace)&&Math.abs(pace)<=3&&
    Array.isArray(recent)&&recent.length>0&&recent.length<=lookback&&new Set(recent).size===recent.length&&
    recent.every(n=>Number.isInteger(n)&&n>=1&&n<=lastStop);
}

export function recordPlay(previous:Suggestions|undefined,n:number,state:RunState,day:string):Suggestions{
  let pace=previous?.pace??0;
  const hands=handCount(state);
  // Ignore tiny tutorials, tools counted as pairs, and instant test clears.
  if(hands>=8&&state.elapsedMs>0&&!state.toolUsed){
    const ms=state.elapsedMs/hands;
    const signal=ms<=5000&&(state.peakCombo??0)>=6?1:ms>=5500?-1:0;
    pace=Math.max(-3,Math.min(3,pace+(signal||-Math.sign(pace))));
  }
  const recent=[n,...(previous?.recent??[]).filter(i=>i!==n)].slice(0,lookback);
  return {pace,recent,last:previous&&previous.last>day?previous.last:day};
}

export function canWarmUp(p:Diary,day:string){
  const last=p.suggestions?.last||p.growth.day;
  return reached(p.growth)>=4&&!!last&&dayNumber(day)-dayNumber(last)>=3;
}

// A visit counts even when the player just came back to pet a cat.
export function missesYou(p:Diary&{yard?:Yard;lastBoardDay?:string},day:string){
  if(!canWarmUp(p,day))return false;
  const last=p.lastBoardDay&&p.lastBoardDay>p.growth.day?p.lastBoardDay:p.growth.day;
  if(last&&dayNumber(day)-dayNumber(last)<3)return false;
  for(const log of Object.values(p.yard?.touches??{}))
    if(log&&dayNumber(day)-dayNumber(log.day)<3)return false;
  return true;
}

// Each season points at actual board objectives. Earliest chapters have an
// ordinary replay when none of the seasonal challenges has opened yet.
const seasons:[number,string][][]=[
  [[14,'折纸花'],[19,'折纸花'],[90,'折纸花'],[180,'放纸鸢'],[220,'种四叶草'],[460,'探紫藤'],[840,'接落樱']],
  [[12,'找风铃'],[38,'接露水'],[43,'接露水'],[114,'接露水'],[400,'牵绳摇铃'],[700,'聚萤火']],
  [[44,'初拾枫叶'],[50,'收茶笺'],[240,'采桂沏茶'],[538,'风卷枫叶'],[540,'夹枫叶'],[680,'捡橡果']],
  [[22,'三灯夜行'],[24,'拼好台灯'],[67,'拆星垛'],[398,'灯火夜行'],[620,'踏雪追光'],[780,'滚个雪团'],[960,'采梅花']],
];
const matchRuns=[79,85,91,97,121,169,223,277,331,379,433,487,541,589,643,697,751,799,853,907,961];
const openLayers=[77,83,89,95,119,167,221,269,323,377,431,479,533,587,641,689,743,797,851,899,953];
const choice=(n:number,reason:string)=>({id:travelId(n),n,reason});

export function suggest(p:Diary,day:string,mode:'main'|'review'|'warmup'|'season'|'sky'='main',cat=p.companion):ReturnType<typeof choice>{
  const through=reached(p.growth);
  if(!through||mode==='main'&&through<lastStop)return choice(through+1,'继续闯关');
  const today=todayGrowth(p.growth,day).dailyLevels;
  const {recent=[],pace=0}=p.suggestions??{};
  const index=Math.abs(dayNumber(day));
  const available=(n:number)=>n<=through&&!today.includes(n)&&!recent.includes(n);
  const pick=<T>(options:T[],cursor=index)=>options.length?options[cursor%options.length]:undefined;
  if(mode==='warmup'){
    const easy=[2,3,4,5,6,7,8].filter(n=>n<=through);
    return choice(pick(easy.filter(available))??pick(easy.filter(n=>!today.includes(n)))??2,'找回手感');
  }
  if(mode==='season'){
    const k=p.yard?.season??seasonsOf(day);
    const open=seasons[k].filter(([n])=>n<=through);
    const theme=pick(open.filter(([n])=>available(n)))??pick(open.filter(([n])=>!today.includes(n)));
    if(theme)return choice(...theme);
    const early=Array.from({length:Math.min(through,12)},(_,i)=>i+1);
    return choice(pick(early.filter(available))??pick(early.filter(n=>!today.includes(n)))??1,
      ['春日','夏夜','秋日','暖冬'][k]+'练手');
  }

  const used=p.wishes?.target===undefined?undefined:new Set(p.wishes.tracks.flat());
  const eligible=(n:number)=>available(n)&&!used?.has(n)&&
    (mode!=='sky'||through!==lastStop||skyStop(n,p.sky));
  const record=(n:number)=>p.records[travelId(n)];
  const memories=memoryRoutes[cat].filter((r,i)=>!r.home&&eligible(r.level)&&record(r.level)&&
    !((p.memories?.[cat]?.readyMask??0)&(1<<i)));
  const cursor=through===lastStop?Math.floor(index/7):index;
  const route=pick(memories,cursor);
  const memory=route&&choice(route.level,'陪猫咪留回忆');
  const tasks=(pace>0?matchRuns:openLayers).filter(eligible);
  const taskIndex=through===lastStop?cursor*2+Number(index%7>=5):cursor;
  const target=pace&&tasks.length?pick(tasks.filter(n=>!record(n)?.paw),taskIndex)??pick(tasks,taskIndex):undefined;
  const skill=target?choice(target,pace>0?'挑战六连击':'一手揭五张'):undefined;
  const stars:number[]=[],stamps:number[]=[],souvenirs:number[]=[],wishes:number[]=[];
  for(let n=1;n<=through;n++){
    if(!eligible(n))continue;
    const saved=record(n);
    if(used)wishes.push(n);
    if(saved?.stars<3)stars.push(n);
    if(stampAt(n)&&!saved?.stamp)stamps.push(n);
    if(n>140&&n%20===0&&!saved?.keepsake)souvenirs.push(n);
  }
  const offer=(pool:number[],why:string)=>pool.length?choice(pool[cursor%pool.length],why):undefined;
  const star=offer(stars,'再摘一颗星'),stamp=offer(stamps,'补一枚印章');
  const charm=offer(souvenirs,'带回纪念物'),wish=offer(wishes,'攒猫咪心愿');
  // Rotate purposes too. A single hard-to-earn star must not monopolize the
  // home button after the last stop, even if no recommendation was accepted.
  // Space out related goals. The same board can lack a star and a stamp at
  // once. Removing an empty slot would bring them together on the next day.
  const week=[memory,skill,stamp,wish,star,skill,charm];
  const max=through===lastStop?through:Math.min(through,72);
  // Jump between stations after finishing the route, while retaining the
  // original 72-board fallback for sparse legacy saves.
  const offset=(through===lastStop?137*index:index)%max;
  let n=offset+1;
  for(let i=0;i<max&&(!eligible(n)||week.some(c=>c?.n===n));i++)n=(offset+35+i)%max+1;
  const replay=choice(n,'重温一关');
  if(through===lastStop){
    const goal=pick(week);
    return goal&&goal.n!==week[(index+6)%7]?.n?goal:replay;
  }
  return memory||skill||wish||star||stamp||charm||replay;
}
