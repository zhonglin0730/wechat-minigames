import {describe,expect,it} from 'vitest';
import {auditDailyCraft} from '../scripts/audit-daily-craft';
import {featuredTrayLevel} from '../src/content/featured-tray';
import {canonicalContentIdentity} from '../src/core/content';
import {featuredTrayQuestion,FIXED_GOAL_WINDMILL_VERSION,WINDMILL_TRAY_LIST_VERSION} from '../src/core/daily';
import {validateLevel,type Level} from '../src/core/game';
import {createStorageSolver,emptyStorageBoard,storageAvailable,storageClear,storageTakeFits,storageTakeSteps,type StorageBoard} from '../src/core/storage-game';
import {dailyCraftGoal,dailyCraftMeasure,type DailyCraftGoal} from '../src/core/windmill';

function entry(offset:number){
 const day=new Date(Date.UTC(2026,10,19+offset)).toISOString().slice(0,10);
 const question=featuredTrayQuestion(day,WINDMILL_TRAY_LIST_VERSION);
 return {day,level:featuredTrayLevel(question),goal:dailyCraftGoal(question)!};
}

// 同样的纸带位置和夹子，找一条当轮达标、下一轮照搬会卡住或错过目标的路线。
function needsNewChoice(current:ReturnType<typeof entry>,next:ReturnType<typeof entry>){
 const seen=new Set<string>();
 const missed=(goal:DailyCraftGoal,board:StorageBoard)=>(dailyCraftMeasure(goal,board)??(board.removed.length+1))>goal.limit;
 const take=(level:Level,board:StorageBoard,id:string)=>storageTakeSteps(level,board,id).at(-1)!.board;
 function visit(a:StorageBoard,b?:StorageBoard):boolean {
  if(missed(current.goal,a))return false;
  if(storageClear(current.level,a))return !b||missed(next.goal,b);
  const key=[a.removed.slice().sort().join(','),dailyCraftMeasure(current.goal,a),b?dailyCraftMeasure(next.goal,b):'stuck'].join(':');
  if(seen.has(key))return false;
  seen.add(key);
  for(const {id} of storageAvailable(current.level,a.removed)){
   if(!storageTakeFits(current.level,a,id))continue;
   const replay=b&&storageTakeFits(next.level,b,id)?take(next.level,b,id):undefined;
   if(visit(take(current.level,a,id),replay))return true;
  }
  return false;
 }
 return visit(emptyStorageBoard(),emptyStorageBoard());
}

describe('风车巧卷十二周排期',()=>{
 it('28 副布局各出三题，换色改变同色组合，保留原纸量、夹子和遮挡',()=>{
  const layouts=new Set<string>();
  for(let i=0;i<28;i++){
   const rounds=[entry(i),entry(i+28),entry(i+56)];
   const base=featuredTrayLevel(featuredTrayQuestion(rounds[0].day,FIXED_GOAL_WINDMILL_VERSION));
   const colors=(level:Level)=>level.ribbons.map(r=>r.color);
   const groups=(level:Level)=>colors(level).map((c,_,all)=>all.indexOf(c)).join(',');
   layouts.add(canonicalContentIdentity([{level:base,stageId:'stage-1'}]));
   expect(new Set(rounds.map(r=>groups(r.level))).size).toBe(3);
   expect(new Set(rounds.map(r=>r.goal.kind)).size).toBe(3);
   for(const {level} of rounds){
    expect(colors(level).sort()).toEqual(colors(base).sort());
    expect({...level,ribbons:level.ribbons.map((r,n)=>({...r,color:base.ribbons[n].color}))}).toEqual(base);
   }
   expect(entry(i+84).level).toEqual(rounds[0].level);
   expect(entry(i-28).level).toEqual(rounds[2].level);
  }
  expect(layouts.size).toBe(28);
 });
 for(let week=0;week<12;week++){
  it(`第 ${week+1} 周三种目标齐全，七格可达标、可错过，有不能照搬的路线`,()=>{
   const kinds=new Set<string>();
   let early=0,pairTraps=0;
   for(let i=week*7;i<week*7+7;i++){
    const current=entry(i),{level,goal,day}=current;
    kinds.add(goal.kind);
    expect(validateLevel(level),day).toEqual([]);
    expect(createStorageSolver(level).solve([],7),day).toBeTruthy();
    const rates=auditDailyCraft(level,goal),ratio=rates.matchingGoal/rates.matchingClear;
    if(rates.hasEarlyFork)early++;
    if(rates.hasPairTrap)pairTraps++;
    expect(rates.goal,day).toBeGreaterThan(0);
    expect(rates.goal,day).toBeLessThan(rates.clear);
    expect(ratio,day).toBeGreaterThan(.15);
    expect(ratio,day).toBeLessThanOrEqual(.75);
    expect(needsNewChoice(current,entry(i+28)),day).toBe(true);
   }
   expect(kinds.size).toBe(3);
   expect(early).toBeGreaterThanOrEqual(6);
   expect(pairTraps).toBeGreaterThanOrEqual(1);
  });
 }
});
