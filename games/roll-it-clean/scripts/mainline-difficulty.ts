import type {Level} from '../src/core/game';
import {createStorageSolver,emptyStorageBoard,storageAvailable,storageClear,storageTakeFits,storageTakeSteps,type StorageBoard} from '../src/core/storage-game';

interface Outcome {
 random:number;
 matching:number;
 lookahead:number;
 minPeak:number;
 firstPack:number;
}

export function auditMainlineDifficulty(level:Level,onChoice?:(board:StorageBoard,id:string)=>void){
 const solver=createStorageSolver(level);
 const route=solver.solve();
 if(!route)throw Error(`第 ${level.id} 关开局无解`);
 const memo=new Map<string,Outcome>();
 const ranks=new Map<string,number>();
 const byId=new Map(level.ribbons.map(r=>[r.id,r.color]));
 const keyOf=(board:StorageBoard)=>[...board.removed].sort().join(',');
 let deadlocks=0,sixSingles=0;
 function choices(board:StorageBoard){
  return storageAvailable(level,board.removed).filter(r=>storageTakeFits(level,board,r.id));
 }
 function rank(board:StorageBoard,id:string){
  const ids=level.clip?.includes(id)?level.clip:[id];
  return Math.max(...ids.map(target=>board.tray.filter(rolled=>byId.get(rolled)===byId.get(target)).length));
 }
 function nextRank(board:StorageBoard){
  if(board.tray.length===board.capacity||storageClear(level,board))return 0;
  const key=keyOf(board),saved=ranks.get(key);
  if(saved!==undefined)return saved;
  const score=Math.max(0,...choices(board).map(r=>rank(board,r.id)));
  ranks.set(key,score);
  return score;
 }
 function visit(board:StorageBoard):Outcome{
  const key=keyOf(board),saved=memo.get(key);
  if(saved)return saved;
  let result:Outcome;
  if(storageClear(level,board))result={random:1,matching:1,lookahead:1,minPeak:0,firstPack:Infinity};
  else if(!solver.solve(board.removed,7)){
   deadlocks++;
   if(board.tray.length===6&&new Set(board.tray.map(id=>byId.get(id))).size===6)sixSingles++;
   result={random:0,matching:0,lookahead:0,minPeak:Infinity,firstPack:Infinity};
  }else{
   const options=choices(board).map(r=>{
    onChoice?.(board,r.id);
    const taken=storageTakeSteps(level,board,r.id).at(-1)!.board;
    const priority=rank(board,r.id);
    return {taken,priority,visiblePlan:priority*10+nextRank(taken),outcome:visit(taken)};
   });
   const bestRank=Math.max(...options.map(o=>o.priority));
   const bestPlan=Math.max(...options.map(o=>o.visiblePlan));
   function mean(key:'random'|'matching'|'lookahead',eligible:typeof options){
    return eligible.reduce((sum,item)=>sum+item.outcome[key],0)/eligible.length;
   }
   result={
    random:mean('random',options),
    matching:mean('matching',options.filter(o=>o.priority===bestRank)),
    // This player plans one move ahead most of the time, occasionally taking the immediate match.
    lookahead:.75*mean('lookahead',options.filter(o=>o.visiblePlan===bestPlan))+.25*mean('lookahead',options.filter(o=>o.priority===bestRank)),
    minPeak:Math.min(...options.map(o=>Math.max(board.tray.length,o.outcome.minPeak))),
    firstPack:Math.min(...options.filter(o=>o.outcome.random>0).map(o=>1+(o.taken.packed>board.packed?0:o.outcome.firstPack))),
   };
  }
  memo.set(key,result);
  return result;
 }
 const result=visit(emptyStorageBoard());
 const basisPoints=(chance:number)=>Math.round(chance*10000);
 return {moves:route.length,states:memo.size,deadlocks,sixSingles,
  chance:basisPoints(result.random),matching:basisPoints(result.matching),lookahead:basisPoints(result.lookahead),
  minPeak:result.minPeak,firstPack:result.firstPack};
}
