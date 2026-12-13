import {clipFor,type Level} from '../src/core/game';
import {emptyStorageBoard,storageAvailable,storageClear,storageTakeFits,storageTakeSteps,type StorageBoard} from '../src/core/storage-game';
import {dailyCraftMeasure,type DailyCraftGoal} from '../src/core/windmill';

interface Rates {clear:number;goal:number;matchingClear:number;matchingGoal:number;}

/** Follow every legal seven-slot route. Approach weights use only visible rack matches. */
export function auditDailyCraft(level:Level,goal:DailyCraftGoal){
 const memo=new Map<string,Rates>();
 const colors=new Map(level.ribbons.map(ribbon=>[ribbon.id,ribbon.color]));
 let hasEarlyFork=false,hasPairTrap=false;
 function visit(board:StorageBoard):Rates {
  const measure=dailyCraftMeasure(goal,board);
  if(storageClear(level,board)){
   const won=Number((measure??Infinity)<=goal.limit);
   return {clear:1,goal:won,matchingClear:1,matchingGoal:won};
  }
  const key=board.removed.slice().sort().join(',')+':'+(measure??0);
  const cached=memo.get(key);if(cached)return cached;
  const rackColors=board.tray.map(id=>colors.get(id));
  const choices=storageAvailable(level,board.removed).filter(({id})=>storageTakeFits(level,board,id)).map(({id})=>{
   const priority=Math.max(...(clipFor(level,id)??[id]).map(part=>rackColors.filter(color=>color===colors.get(part)).length));
   return {id,priority,outcome:visit(storageTakeSteps(level,board,id).at(-1)!.board)};
  });
  // 还剩至少三格，两条单卷都只占一格，也都能清盘。错选后至少两卷才到抢包期限。
  const early=goal.kind==='slots'?board.tray.length+1<=goal.limit:board.removed.length+3<=goal.limit;
  if(!hasPairTrap&&early&&board.tray.length<=4){
   const singles=choices.filter(c=>c.priority<2&&!clipFor(level,c.id)&&c.outcome.clear>0);
   const keep=singles.filter(c=>c.outcome.goal>0),lose=singles.filter(c=>c.outcome.goal===0);
   if(keep.length&&lose.length)hasEarlyFork=true;
   if(keep.some(c=>c.priority===0)&&lose.some(c=>c.priority===1))hasPairTrap=true;
  }
  const best=Math.max(...choices.map(choice=>choice.priority));
  const matching=choices.filter(choice=>choice.priority===best);
  const mean=(group:typeof choices,metric:keyof Rates)=>group.length?group.reduce((sum,{outcome})=>sum+outcome[metric],0)/group.length:0;
  const result={clear:mean(choices,'clear'),goal:mean(choices,'goal'),matchingClear:mean(matching,'matchingClear'),matchingGoal:mean(matching,'matchingGoal')};
  memo.set(key,result);return result;
 }
 const rates=visit(emptyStorageBoard());
 return {...rates,hasEarlyFork,hasPairTrap};
}
