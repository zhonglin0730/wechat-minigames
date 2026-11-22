import type { CatId } from './types.ts';

export const milestones = [3, 6, 12, 24, 42, 60];
const weights = [25, 25, 15, 15, 15, 5];
export const decorations = [
  '格纹窗帘','小花盆','藤编睡篮','风铃','笔筒','剪纸花','线轴','小台灯',
  '方抱枕','绒地垫','毛线球','软靠背','薄荷盆','浇水壶','吊兰','藤架',
  '杯垫','茶杯','点心碟','暖灯','星星挂饰','月牙靠枕','观星毯','纸灯串',
];
export type Placement = 'continue' | 'recruit';
export interface Growth {
  cleared: number; tickets: number; paws: number; repeats: number;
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
export function completeLevel(g: Growth, level: number, day: string): {growth:Growth; rewards:string[]} {
  const next = {...todayGrowth(g, day)};
  const rewards: string[] = [];
  if(level > next.cleared + 1) return {growth:next,rewards};
  if(level === next.cleared + 1) {
    next.cleared = level;
    if(level % 3 === 0) rewards.push(decorations[level/3-1]);
    if(level % 12 === 0) { next.tickets++; rewards.push('章券 ×1'); }
  }
  if(!next.dailyGranted && !next.dailyLevels.includes(level)) {
    next.dailyLevels = [...next.dailyLevels,level];
    if(next.dailyLevels.length === 2) { next.tickets++; next.dailyGranted=true; rewards.push('日券 ×1'); }
  }
  return {growth:next,rewards};
}
export function availableCats(g: Growth): CatId[] {
  return milestones.flatMap((level,index)=>g.cleared >= level ? [(index+2) as CatId] : []);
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
export function canShow(g: Growth, placement:Placement, now:number) {
  const recent=g.shown.filter(time=>now-time<600000);
  return recent.length<2 && recent.every(time=>now-time>=120000)
    && (placement==='continue'?g.continueViews<3:g.recruitViews<2);
}
export function markShown(g: Growth, placement:Placement, now:number):Growth {
  return {...g,shown:[...g.shown.filter(t=>now-t<600000),now],
    continueViews:g.continueViews+Number(placement==='continue'),recruitViews:g.recruitViews+Number(placement==='recruit')};
}
