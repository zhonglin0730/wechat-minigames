import type { CatId } from './types.ts';
import {lastStop,stationSize} from './itinerary.ts';

export const flowerGiftLevel = 20;
export const recruitMilestones = [40, 60, 80, 100, 120, 140];
const weights = [25, 25, 25, 25, 25, 25];
export const decorations = [
  '格纹窗帘','小花盆','藤编睡篮','风铃','笔筒','剪纸花','线轴','小台灯',
  '方抱枕','绒地垫','毛线球','软靠背','薄荷盆','浇水壶','吊兰','藤架',
  '杯垫','茶杯','点心碟','暖灯','星星挂饰','月牙靠枕','观星毯','纸灯串',
];
export type Placement = 'continue' | 'recruit';
export interface Growth {
  cleared: number; tickets: number; paws: number; repeats: number;
  /** Permanent journey clears; absent in saves made before the journey opened. */
  journeyCleared?: number;
  voyage?:number;
  /** First clears only. Replaying an older level never costs a streak. */
  streak?:{current:number;best:number};
  day: string; dailyLevels: number[]; dailyGranted: boolean;
  shown: number[]; continueViews: number; recruitViews: number;
  cancelledRun: string | null;
}
export function newGrowth(cleared = 0): Growth {
  return { cleared, tickets: Math.floor(cleared / 12), paws: 0, repeats: 0, day:'',
    dailyLevels: [], dailyGranted:false, shown:[], continueViews:0, recruitViews:0, cancelledRun:null };
}
export function todayGrowth(g: Growth, day: string): Growth {
  if(day <= g.day) return g;
  return {...g, day, dailyLevels:[], dailyGranted:false, continueViews:0, recruitViews:0};
}
export function totalCleared(g:Growth):number {
  return g.cleared+(g.journeyCleared??0);
}
function awardDaily(next:Growth,number:number,rewards:string[]) {
  if(!next.dailyGranted && !next.dailyLevels.includes(number)) {
    next.dailyLevels = [...next.dailyLevels,number];
    if(next.dailyLevels.length === 2) { next.tickets++; next.dailyGranted=true; rewards.push('日券 ×1'); }
  }
}
export function completeLevel(g: Growth, level: number, day: string): {growth:Growth; rewards:string[]} {
  const next = {...todayGrowth(g, day)};
  const rewards: string[] = [];
  if(!Number.isInteger(level)||level<1||level>72||level > next.cleared + 1) return {growth:next,rewards};
  if(level === next.cleared + 1) {
    next.cleared = level;
    if(level % 3 === 0) rewards.push(decorations[level/3-1]);
    if(level % 12 === 0) { next.tickets++; rewards.push('章券 ×1'); }
  }
  awardDaily(next,level,rewards);
  return {growth:next,rewards};
}
export function completeJourney(g:Growth,index:number,day:string):{growth:Growth;rewards:string[]} {
  const next={...todayGrowth(g,day)},rewards:string[]=[];
  const cleared=next.journeyCleared??0;
  if(next.cleared!==72||!Number.isInteger(index)||index<1||index>68||index>cleared+1)return {growth:next,rewards};
  if(index===cleared+1){
    next.journeyCleared=index;
    const tickets=index%12===0?2:index===68?1:0;
    if(tickets){next.tickets+=tickets;rewards.push('招募券 ×'+tickets);}
  }
  awardDaily(next,72+index,rewards);
  return {growth:next,rewards};
}
export function reached(g:Growth){return totalCleared(g)+(g.voyage??0);}
export function winStreak(g:Growth){
  const current=(g.streak?.current??0)+1;
  g.streak={current,best:Math.max(current,g.streak?.best??0)};
}
export function streakTitle(best:number){
  return best>=50?'不败猫队':best>=20?'金爪同行':best>=10?'十胜拍档':'';
}
export function completeTrip(g:Growth,n:number,day:string){
  const growth={...todayGrowth(g,day)},rewards:string[]=[];
  if(!Number.isInteger(n)||n<=140||totalCleared(g)!==140||n>lastStop||n>reached(g)+1)return {growth,rewards};
  if(n===reached(g)+1){
    growth.voyage=(g.voyage??0)+1;
    if(n%stationSize===0){growth.tickets++;rewards.push('招募券 ×1');}
  }
  awardDaily(growth,n,rewards);
  return {growth,rewards};
}
export function availableCats(g: Growth): CatId[] {
  return recruitMilestones.flatMap((level,index)=>totalCleared(g) >= level ? [(index+2) as CatId] : []);
}
export function recruit(g: Growth, owned: CatId[], source:'ticket'|'video', random = Math.random) {
  const pool=availableCats(g);
  const missing=pool.filter(id=>!owned.includes(id));
  if(!missing.length || (source === 'ticket' && g.tickets < 1)) return;
  const candidates=g.repeats >= 2 ? missing : pool;
  let roll=random()*candidates.reduce<number>((sum,id)=>sum+weights[id-2],0);
  const cat=candidates.find(id=>(roll-=weights[id-2])<0) ?? candidates[candidates.length-1];
  const duplicate=owned.includes(cat);
  return {cat,duplicate,owned:duplicate?owned:[...owned,cat],growth:{...g,tickets:g.tickets-Number(source==='ticket'),
    repeats:duplicate?g.repeats+1:0,paws:g.paws+Number(duplicate)}};
}
export function redeem(g: Growth, owned: CatId[], cat: CatId) {
  if(g.paws<3 || owned.includes(cat) || !availableCats(g).includes(cat)) return;
  return {growth:{...g,paws:g.paws-3,repeats:0},owned:[...owned,cat]};
}
// 同一时钟计算按钮状态和点击资格。跨日只重置日额，保留滚动窗口。
export function videoWait(g:Growth,placement:Placement,now:number){
  if(placement==='continue'?g.continueViews>=3:g.recruitViews>=2)return Infinity;
  const recent=g.shown.filter(time=>now-time<600000);
  const spacing=recent.length?Math.max(...recent)+120000-now:0;
  return Math.max(0,spacing,recent.length>=2?Math.min(...recent)+600000-now:0);
}
export function canShow(g: Growth, placement:Placement, now:number) {
  return videoWait(g,placement,now)===0;
}
export function markShown(g: Growth, placement:Placement, now:number):Growth {
  return {...g,shown:[...g.shown.filter(t=>now-t<600000),now],
    continueViews:g.continueViews+Number(placement==='continue'),recruitViews:g.recruitViews+Number(placement==='recruit')};
}
