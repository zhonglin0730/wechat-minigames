import {build} from 'esbuild';
import {mkdirSync,writeFileSync} from 'node:fs';
const built=await build({stdin:{contents:`export {paperMainLevels as levels} from './src/content/paper-main'; export {createStorageSolver,storageStep,emptyStorageBoard,storageFull,storageAvailable as available} from './src/core/storage-game'; export {validateLevel} from './src/core/game';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});
const {levels,createStorageSolver,storageStep,emptyStorageBoard,storageFull,available,validateLevel}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
let seed=20261106;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const targets=[{n:9,counts:[6,3],base:4,range:[1,1]},{n:12,counts:[3,3,3,3],base:7,range:[.35,.8]},
 {n:15,counts:[6,3,3,3],base:9,range:[.2,.65]},{n:15,counts:[3,3,3,3,3],base:16,range:[.1,.5]},
 {n:15,counts:[6,3,3,3],base:12,range:[.15,.5]},{n:15,counts:[3,3,3,3,3],base:17,range:[.1,.45]},
 {n:15,counts:[3,3,3,3,3],base:19,range:[.05,.35]},{n:15,counts:[6,3,3,3],base:20,range:[.1,.45]}];
function simulate(level,solver,greedy=false){let wins=0,rescues=0,failures=0;for(let attempt=0;attempt<120;attempt++){
 let s=emptyStorageBoard();while(s.removed.length<level.ribbons.length&&!storageFull(s)){
  const choices=available(level,s.removed);if(!choices.length)break;
  const sorted=shuffle([...choices]);if(greedy)sorted.sort((a,b)=>s.tray.filter(id=>level.ribbons.find(r=>r.id===id).color===b.color).length-s.tray.filter(id=>level.ribbons.find(r=>r.id===id).color===a.color).length);
  s=storageStep(level,s,{kind:'take',id:sorted[0].id});
 }if(s.removed.length===level.ribbons.length)wins++;else{failures++;if(solver.solve(s.removed,8))rescues++;}}
 return {winRate:wins/120,rescues,failures};}
const stages=[],report=[];
for(const [index,t] of targets.entries()){
 const source=levels.find(l=>l.id===t.base);if(source.ribbons.length<t.n)throw Error(`base ${t.base} has ${source.ribbons.length}`);
 let chosen;for(let attempt=0;attempt<1500;attempt++){
  const colors=shuffle(t.counts.flatMap((n,i)=>Array(n).fill([0,1,2,4,5][i])));
  const level={id:index+1,ribbons:source.ribbons.slice(0,t.n).map((r,i)=>({...r,id:`s${index+1}-${i+1}`,color:colors[i]}))};
  if(validateLevel(level).length)throw Error('geometry');const solver=createStorageSolver(level);const solution=solver.solve();if(!solution)continue;
  const metrics=simulate(level,solver),greedy=simulate(level,solver,true);
  if(metrics.winRate<t.range[0]||metrics.winRate>t.range[1]||index>0&&(!metrics.rescues||greedy.winRate===1))continue;
  chosen={level,solution,metrics,greedy,attempt};break;
 }if(!chosen)throw Error(`no candidate ${index}`);stages.push(chosen.level);report.push({stage:index+1,...chosen,level:undefined});console.log('prepared stage',index+1);
}
const group=[[0],[1],[2],[3],[4,5],[6,7]];
const content=group.map((indices,i)=>({id:i+1,stages:indices.map(j=>stages[j])}));
writeFileSync('src/content/strategy-samples.ts',`import type {Level} from '../core/game';\nexport interface StrategyLevel {id:number;stages:Level[];}\n// 固定八幕，配色与真实出口共同求解；制作过程见 prepare-strategy-samples.mjs。\nexport const strategySamples:StrategyLevel[]=${JSON.stringify(content,null,1)};\n`);
mkdirSync('artifacts/paper-v1/integration',{recursive:true});writeFileSync('artifacts/paper-v1/integration/level-analysis.json',JSON.stringify({seed:20261106,trials:120,report},null,2));
console.log(report.map(r=>({stage:r.stage,random:r.metrics.winRate,greedy:r.greedy.winRate,rescues:r.metrics.rescues,attempt:r.attempt})));
