import {clipFor,type Level} from '../src/core/game';
import {emptyStorageBoard,storageAvailable,storageClear,storageTakeFits,storageTakeSteps,type StorageBoard} from '../src/core/storage-game';
import {dailyCraftMeasure,type DailyCraftGoal} from '../src/core/windmill';

interface Rates {clear:number;goal:number;matchingClear:number;matchingGoal:number;}

/** Follow every legal seven-slot route. Approach weights use only visible rack matches. */
export function auditDailyCraft(level:Level,goal:DailyCraftGoal){
 const memo=new Map<string,Rates>();
 const colors=new Map(level.ribbons.map(ribbon=>[ribbon.id,ribbon.color]));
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
   return {priority,outcome:visit(storageTakeSteps(level,board,id).at(-1)!.board)};
  });
  const best=Math.max(...choices.map(choice=>choice.priority));
  const matching=choices.filter(choice=>choice.priority===best);
  const mean=(group:typeof choices,metric:keyof Rates)=>group.length?group.reduce((sum,{outcome})=>sum+outcome[metric],0)/group.length:0;
  const result={clear:mean(choices,'clear'),goal:mean(choices,'goal'),matchingClear:mean(matching,'matchingClear'),matchingGoal:mean(matching,'matchingGoal')};
  memo.set(key,result);return result;
 }
 return visit(emptyStorageBoard());
}
