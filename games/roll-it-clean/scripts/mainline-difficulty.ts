import {blockers,clipFor,type Level} from '../src/core/game';
import {createStorageSolver,emptyStorageBoard,storageAvailable,storageClear,storageTakeFits,storageTakeSteps,type StorageBoard} from '../src/core/storage-game';

interface Outcome {
 random:number;
 matching:number;
 lookahead:number;
 minPeak:number;
 firstPack:number;
}

function mulberry32(seed:number){
 let a=seed>>>0;
 return ()=>{a|=0;a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
}

function simulateLargeBoard(level:Level,route:string[],trials=1200){
 const rs=level.ribbons,n=rs.length;
 const idxMap=new Map(rs.map((r,i)=>[r.id,i]));
 const bits=rs.map((_,i)=>1n<<BigInt(i));
 const all=(1n<<BigInt(n))-1n;
 const colors=rs.map(r=>r.color);
 const deps=rs.map(r=>blockers(level,r.id,new Set()).reduce((m,b)=>m|bits[idxMap.get(b.id)!],0n));
 const partners=rs.map(r=>{const p=clipFor(level,r.id);return p?idxMap.get(p[0]===r.id?p[1]:p[0])!:-1;});
 const takes=partners.map((p,i)=>p<0?bits[i]:bits[i]|bits[p]);

 function fits(space:number,c1:number,c2:number,hasP:boolean){
  if(space>=2||space===1&&!hasP)return true;
  if(space<=0)return false;
  return c1===2||c2===2;
 }
 function rankOf(counts:number[],i:number){
  const p=partners[i];
  return p<0?counts[colors[i]]:Math.max(counts[colors[i]],counts[colors[p]]);
 }
 function stepCounts(counts:number[],i:number){
  const next=counts.slice();
  const p=partners[i];
  const order=p<0?[i]:(next[colors[i]]!==2&&next[colors[p]]===2?[p,i]:[i,p]);
  let peak=next[0]+next[1]+next[2]+next[3]+next[4]+next[5],packed=0;
  for(const k of order){
   const c=colors[k];
   next[c]++;
   const occ=next[0]+next[1]+next[2]+next[3]+next[4]+next[5];
   if(occ>peak)peak=occ;
   if(next[c]===3){next[c]=0;packed++;}
  }
  return {next,peak,packed};
 }
 function availList(mask:bigint,counts:number[]){
  const space=7-(counts[0]+counts[1]+counts[2]+counts[3]+counts[4]+counts[5]);
  const out:number[]=[];
  if(space<=0)return out;
  for(let i=0;i<n;i++){
   if((mask&takes[i])!==0n||(deps[i]&mask)!==deps[i])continue;
   const p=partners[i];
   if(p<0||fits(space,counts[colors[i]],counts[colors[p]],true))out.push(i);
  }
  return out;
 }
 function nextBestRank(mask:bigint,counts:number[]){
  if(mask===all)return 0;
  let best=0;
  for(const i of availList(mask,counts)){const r=rankOf(counts,i);if(r>best)best=r;if(best===2)break;}
  return best;
 }

 function runPolicy(policy:'random'|'matching'|'lookahead',seedOffset:number){
  const rand=mulberry32(level.id*104729+seedOffset*7919+n*31);
  let wins=0,deadlocks=0,sixSingles=0,minPeak=Infinity,firstPack=Infinity;
  for(let t=0;t<trials;t++){
   let mask=0n,counts=[0,0,0,0,0,0],peak=0,fp=Infinity,takenCount=0;
   while(mask!==all){
    const avail=availList(mask,counts);
    if(!avail.length){
     deadlocks++;
     if(counts.reduce((a,b)=>a+b,0)===6&&counts.every(c=>c<=1))sixSingles++;
     break;
    }
    let pool=avail;
    if(policy==='matching'){
     let best=-1;
     for(const i of avail){const r=rankOf(counts,i);if(r>best)best=r;}
     pool=avail.filter(i=>rankOf(counts,i)===best);
    }else if(policy==='lookahead'){
     const usePlan=rand()<0.75;
     let best=-1;
     const vals=avail.map(i=>{
      const r=rankOf(counts,i);
      const v=usePlan?r*10+nextBestRank(mask|takes[i],stepCounts(counts,i).next):r;
      if(v>best)best=v;
      return v;
     });
     pool=avail.filter((_,idx)=>vals[idx]===best);
    }
    const pick=pool[Math.floor(rand()*pool.length)];
    const res=stepCounts(counts,pick);
    takenCount+=partners[pick]<0?1:2;
    if(res.peak>peak)peak=res.peak;
    if(res.packed>0&&fp===Infinity)fp=takenCount;
    counts=res.next;
    mask|=takes[pick];
   }
   if(mask===all&&counts.every(c=>c===0)){
    wins++;
    if(peak<minPeak)minPeak=peak;
    if(fp<firstPack)firstPack=fp;
   }
  }
  return {rate:Math.round((wins/trials)*10000),deadlocks,sixSingles,minPeak,firstPack};
 }
 const r=runPolicy('random',1),m=runPolicy('matching',2),l=runPolicy('lookahead',3);
 return {moves:route.length,states:trials*3,deadlocks:l.deadlocks,sixSingles:l.sixSingles,
  chance:r.rate,matching:m.rate,lookahead:l.rate,
  minPeak:Math.min(r.minPeak,m.minPeak,l.minPeak,7),firstPack:Math.min(r.firstPack,m.firstPack,l.firstPack)};
}

export function auditMainlineDifficulty(level:Level,onChoice?:(board:StorageBoard,id:string)=>void,trials=1200){
 const solver=createStorageSolver(level);
 const route=solver.solve();
 if(!route)throw Error(`第 ${level.id} 关开局无解`);
 if(level.ribbons.length>21&&!onChoice)return simulateLargeBoard(level,route,trials);
 const memo=new Map<string,Outcome>();
 const ranks=new Map<string,number>();
 const byId=new Map(level.ribbons.map(r=>[r.id,r.color]));
 const keyOf=(board:StorageBoard)=>[...board.removed].sort().join(',');
 let deadlocks=0,sixSingles=0;
 function choices(board:StorageBoard){
  return storageAvailable(level,board.removed).filter(r=>storageTakeFits(level,board,r.id));
 }
 function rank(board:StorageBoard,id:string){
  const ids=clipFor(level,id)??[id];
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
