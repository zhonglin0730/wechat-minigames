import { blockers, type Level } from './game';
import { measureLevel, RANDOM_SEED, RANDOM_TRIALS } from './metrics';
import { mistakeLimit } from './mistakes';
/** 可复现的假设玩家：观察后多数选择合法目标，少量辨认错误点向受阻目标。
 * 不读取真人数据，不限速，不声称能够预测真人难度；与盲点策略分开报告。 */
export function measureDifficulty(level:Level){
 const metrics=measureLevel(level),n=level.ribbons.length;
 const dependencies=level.ribbons.map(r=>blockers(level,r.id,new Set()).map(b=>level.ribbons.indexOf(b)));
 const depths=new Map<number,number>();
 function depth(i:number):number{const cached=depths.get(i);if(cached!==undefined)return cached;depths.set(i,0);const d=dependencies[i].length?1+Math.max(...dependencies[i].map(depth)):0;depths.set(i,d);return d;}
 const dependencyDepth=Math.max(0,...dependencies.map((_,i)=>depth(i)));
 let seed=RANDOM_SEED>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const samples:number[]=[];
 for(let trial=0;trial<RANDOM_TRIALS;trial++){
  const removed=new Set<number>();let blocked=0;
  while(removed.size<n){
   const options=dependencies.map((_,i)=>i).filter(i=>!removed.has(i)&&dependencies[i].every(j=>removed.has(j)));
   if(!options.length)throw Error(`第 ${level.id} 关存在硬死局`);
   const errorProbability=.025+.001*dependencyDepth+.02*(1-options.length/(n-removed.size));
   if(options.length<n-removed.size&&random()<errorProbability){blocked++;continue;}
   removed.add(options[Math.floor(random()*options.length)]);
  }
  samples.push(blocked);
 }
 samples.sort((a,b)=>a-b);
 const meanBlocked=samples.reduce((a,b)=>a+b,0)/RANDOM_TRIALS,limit=mistakeLimit(level.id);
 // 开局观察16秒；完整依赖链每边增加1秒；每条观察+点按7秒；每次受阻重新观察3秒。
 const expectedSeconds=16+dependencyDepth+n*7+meanBlocked*3;
 return {...metrics,dependencyDepth,simulation:{seed:RANDOM_SEED,trials:RANDOM_TRIALS,meanBlocked:Number(meanBlocked.toFixed(3)),p95Blocked:samples[Math.ceil(RANDOM_TRIALS*.95)-1],limitedFailureRate:limit===null?0:samples.filter(n=>n>=limit).length/RANDOM_TRIALS},mistakeLimit:limit,expectedSeconds:Number(expectedSeconds.toFixed(1))};
}
