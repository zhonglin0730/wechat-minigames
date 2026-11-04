import { blockers, overlaps, validateLevel, type Level } from './game';
import { frame, paperPoint, paperPolygon, polygonIntersection, polygonArea } from './geometry';

export const RANDOM_SEED = 20261104;
export const RANDOM_TRIALS = 1000;
const rounded = (n: number) => Number(n.toFixed(3));
function generator() {
  let state = RANDOM_SEED >>> 0;
  return () => { state = (Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296; };
}
/** 关系只由几何和剩余集合决定；缓存核心 blockers 的初始依赖，不另写一套规则。 */
export function measureLevel(level: Level) {
  const errors=validateLevel(level);
  if(errors.length) throw new Error(errors.join('\n'));
  const ribbons=level.ribbons, n=ribbons.length;
  const dependencies=ribbons.map(r=>blockers(level,r.id,new Set()).map(b=>ribbons.indexOf(b)));
  const choices=(removed:ReadonlySet<number>)=>ribbons.map((_,i)=>i).filter(i=>!removed.has(i)&&dependencies[i].every(j=>removed.has(j)));
  const nextState=(removed:ReadonlySet<number>,i:number)=>new Set(removed).add(i);
  const newlyUnlocked=(removed:ReadonlySet<number>,i:number)=>{
    const before=new Set(choices(removed));
    return choices(nextState(removed,i)).filter(j=>!before.has(j)).length;
  };
  const states=new Map<string,boolean>();
  let deadStates=0, terminalDeadStates=0, choiceTotal=0, decisionStates=0, maxChoices=0, maxUnlocked=0;
  function visit(removed:Set<number>):boolean {
    const key=ribbons.map((_,i)=>removed.has(i)?'1':'0').join('');
    if(states.has(key))return states.get(key)!;
    if(removed.size===n){states.set(key,true);return true;}
    const options=choices(removed);
    choiceTotal+=options.length;decisionStates++;
    maxChoices=Math.max(maxChoices,options.length);
    if(!options.length)terminalDeadStates++;
    let winning=false;
    for(const i of options){
      maxUnlocked=Math.max(maxUnlocked,newlyUnlocked(removed,i));
      const child=visit(nextState(removed,i)); winning=child||winning;
    }
    states.set(key,winning);if(!winning)deadStates++;return winning;
  }
  const solvable=visit(new Set());
  const coveredBy=ribbons.map(r=>ribbons.map((b,i)=>({b,i})).filter(({b})=>b.z>r.z&&overlaps(r,b)).map(({i})=>i));
  function depth(i:number):number{return coveredBy[i].length?1+Math.max(...coveredBy[i].map(depth)):0;}
  let overlapPairs=0,crossingPairs=0;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(overlaps(ribbons[i],ribbons[j])){
    overlapPairs++;
    if(Math.abs(Math.sin(frame(ribbons[i]).angle-frame(ribbons[j]).angle))>.15)crossingPairs++;
  }
  let maxStackLayers=0;
  const polygons=ribbons.map(paperPolygon);
  function stack(polygon:ReturnType<typeof paperPolygon>,start:number,layers:number){
    maxStackLayers=Math.max(maxStackLayers,layers);
    for(let i=start;i<n;i++){
      const intersection=polygonIntersection(polygon,polygons[i]);
      if(polygonArea(intersection)>1e-7)stack(intersection,i+1,layers+1);
    }
  }
  for(let i=0;i<n;i++)stack(polygons[i],i+1,1);
  const first=choices(new Set());
  const entries=first.map(i=>{
    const r=ribbons[i],p=paperPoint(r,r.length/2,r.width/2);
    return {id:r.id,x:rounded(p.x),y:rounded(p.y),cell:`${Math.min(2,Math.floor(p.x/120))},${Math.min(2,Math.floor(p.y/(620/3)))}`};
  });
  let spread=0,pairs=0;
  for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){spread+=Math.hypot(entries[i].x-entries[j].x,entries[i].y-entries[j].y);pairs++;}
  // 目的路径：选择当前能新释放最多纸带的一条；平手按 z 降序、原数组顺序。
  let removed=new Set<number>();
  const typicalCurve=[first.length], typicalOrder:string[]=[], typicalUnlocks:number[]=[];
  let freeTailMoves=0;
  while(removed.size<n){
    const options=choices(removed);
    if(!options.length)break;
    if(!freeTailMoves&&options.length===n-removed.size)freeTailMoves=n-removed.size;
    const i=[...options].sort((a,b)=>newlyUnlocked(removed,b)-newlyUnlocked(removed,a)||ribbons[b].z-ribbons[a].z)[0];
    typicalOrder.push(ribbons[i].id);typicalUnlocks.push(newlyUnlocked(removed,i));
    removed=nextState(removed,i);typicalCurve.push(choices(removed).length);
  }
  const legalRandom=generator(), blindRandom=generator();
  const sums=Array(n+1).fill(0) as number[];
  let failures=0,blindFailures=0,invalidSum=0,operationSum=0;
  const invalidSamples:number[]=[], randomCurve:number[]=[];
  for(let trial=0;trial<RANDOM_TRIALS;trial++){
    let state=new Set<number>(),curve=[first.length];
    while(state.size<n){
      const options=choices(state);
      if(!options.length){failures++;break;}
      state=nextState(state,options[Math.floor(legalRandom()*options.length)]);curve.push(choices(state).length);
    }
    curve.forEach((v,i)=>sums[i]+=v);
    if(trial===0)randomCurve.push(...curve);
    state=new Set();let invalid=0,operations=0;
    // 全部“尚在场”的纸带均匀点，含被压住/出路被挡的目标；不是按画布像素随机点。
    while(state.size<n&&operations<10000){
      const options=choices(state);
      if(!options.length)break;
      const remaining=ribbons.map((_,i)=>i).filter(i=>!state.has(i));
      const i=remaining[Math.floor(blindRandom()*remaining.length)];operations++;
      if(options.includes(i))state.add(i);else invalid++;
    }
    if(state.size<n)blindFailures++;
    invalidSamples.push(invalid);invalidSum+=invalid;operationSum+=operations;
  }
  invalidSamples.sort((a,b)=>a-b);
  return {level:level.id,ribbons:n,solvable,minMoves:solvable?n:null,reachableStates:states.size,
    deadStates,terminalDeadStates,deadRatio:deadStates/states.size,randomTrials:RANDOM_TRIALS,randomSeed:RANDOM_SEED,
    randomFailureRate:failures/RANDOM_TRIALS,firstChoices:first.length,initialChoiceRatio:rounded(first.length/n),maxChoices,
    meanChoices:rounded(choiceTotal/(decisionStates||1)),maxUnlocked,
    maxOcclusionDepth:Math.max(0,...ribbons.map((_,i)=>depth(i))),maxStackLayers,overlapPairs,crossingPairs,
    entries,entryCells:new Set(entries.map(p=>p.cell)).size,entrySpread:rounded(spread/(pairs||1)),
    typicalOrder,typicalCurve,typicalUnlocks,freeTailMoves,freeTailRatio:rounded(freeTailMoves/n),
    randomCurve,randomMeanCurve:sums.map(v=>rounded(v/RANDOM_TRIALS)),
    purposeful:{invalidClicks:0,operations:solvable?n:null},
    blind:{meanInvalidClicks:rounded(invalidSum/RANDOM_TRIALS),p95InvalidClicks:invalidSamples[Math.ceil(RANDOM_TRIALS*.95)-1],meanOperations:rounded(operationSum/RANDOM_TRIALS),failureRate:blindFailures/RANDOM_TRIALS}
  };
}
