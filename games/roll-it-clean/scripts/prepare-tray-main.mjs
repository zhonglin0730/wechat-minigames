import {build} from 'esbuild';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const b=await build({stdin:{contents:`export {paperMainLevels} from './src/content/paper-main';export {strategySamples} from './src/content/strategy-samples';export * from './src/core/storage-game';export {validateLevel} from './src/core/game';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
let seed=20261107;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const sample=m.strategySamples.flatMap(l=>l.stages);
const h=(id,x,y,length,width,z,color=0)=>({id,x,y,length,width,z,color,axis:'h',from:'start'});
const introduction=[{id:1,ribbons:[h('a',60,160,240,44,1),h('b',60,230,240,44,2),h('c',60,300,240,44,3)]},
 {id:2,ribbons:[h('a',55,150,250,38,6),h('b',55,230,250,38,2),h('c',55,310,250,38,4),...Array.from({length:3},(_,i)=>({...h(String(i),100+i*80,110,300,38,[1,5,3][i]),angle:90}))]}];
const source=[...introduction,sample[0],sample[1],sample[2],m.paperMainLevels[4],m.paperMainLevels[7],sample[3],sample[4],sample[5],m.paperMainLevels[9],m.paperMainLevels[10],m.paperMainLevels[12],m.paperMainLevels[13],sample[6],sample[7],m.paperMainLevels[14],m.paperMainLevels[17],m.paperMainLevels[18],m.paperMainLevels[19]];
function trials(l,greedy){let wins=0;for(let k=0;k<80;k++){let s=m.emptyStorageBoard();while(!m.storageFull(s)&&!m.storageClear(l,s)){const choices=shuffle(m.storageAvailable(l,s.removed));if(!choices.length)break;if(greedy)choices.sort((a,b)=>s.tray.filter(id=>l.ribbons.find(r=>r.id===id).color===b.color).length-s.tray.filter(id=>l.ribbons.find(r=>r.id===id).color===a.color).length);s=m.storageStep(l,s,{kind:'take',id:choices[0].id});}if(m.storageClear(l,s))wins++;}return wins/80;}
const levels=[],analysis=[];
for(let i=0;i<20;i++){
 const base=source[i],n=Math.floor(base.ribbons.length/3)*3,colors=Math.min(i<2?i+1:i<3?3:i<7?4:i<14?5:6,n/3);
 let chosen;
 for(let attempt=0;attempt<1600;attempt++){
  const palette=shuffle(Array.from({length:n/3},(_,g)=>Array(3).fill([0,1,2,4,5,3][g%colors])).flat());
  const level={id:i+1,ribbons:base.ribbons.slice(0,n).map((r,j)=>({...r,id:`m${i+1}-${j+1}`,color:palette[j]}))};
  if(m.validateLevel(level).length)throw Error(`geometry ${i+1}`);
  const solver=m.createStorageSolver(level),route=solver.solve();if(!route)continue;
  const randomRate=trials(level,false),greedyRate=trials(level,true);
  if(colors>=4&&((i===3||i===4)&&randomRate===1||i>=7&&randomRate>.65))continue;
  chosen={level,route,randomRate,greedyRate,attempt};break;
 }
 if(!chosen)throw Error(`no level ${i+1}`);levels.push(chosen.level);analysis.push({...chosen,level:i+1,ribbons:n,colors});console.log(`关 ${i+1}: ${n} 条 / ${colors} 色 / 随机模拟 ${chosen.randomRate}`);
}
// 在旧二十关都生成后换配色，避免消耗第 9–20 关使用的随机序列。
const palettes={5:[2,4,0,0,1,2,0,2,0,1,1,0,0,4,4],8:[0,1,1,2,1,0,0,5,5,2,4,2,4,4,5]};
function choices(level){
 const memo=new Map();
 const colors=new Map(level.ribbons.map(r=>[r.id,r.color]));
 function visit(s){
  const key=s.removed.slice().sort().join(',');if(memo.has(key))return memo.get(key);
  let result;
  if(m.storageClear(level,s))result=[1,1];
  else if(m.storageFull(s))result=[0,0];
  else{
   const moves=m.storageAvailable(level,s.removed).map(r=>({match:s.tray.filter(id=>colors.get(id)===r.color).length,odds:visit(m.storageStep(level,s,{kind:'take',id:r.id}))}));
   const best=Math.max(...moves.map(move=>move.match)),preferred=moves.filter(move=>move.match===best);
   result=[moves.reduce((sum,move)=>sum+move.odds[0],0)/moves.length,preferred.reduce((sum,move)=>sum+move.odds[1],0)/preferred.length];
  }
  memo.set(key,result);return result;
 }
 const [uniform,matching]=visit(m.emptyStorageBoard());
 return {uniform,matching,reachable:memo.size,deadlocks:[...memo.values()].filter(odds=>odds[0]===0).length};
}
const previous={};
for(const [n,colors] of Object.entries(palettes)){
 const i=Number(n)-1,old=levels[i];previous[n]=old.ribbons.map(r=>r.color);
 const level={...old,ribbons:old.ribbons.map((r,j)=>({...r,color:colors[j]}))},route=m.createStorageSolver(level).solve();
 if(!route||m.validateLevel(level).length)throw Error(`invalid tuned level ${n}`);
 levels[i]=level;analysis[i]={...analysis[i],route,randomRate:trials(level,false),greedyRate:trials(level,true),exact:choices(level),previousExact:choices(old)};
}
const contentPath='src/content/tray-main.ts';
const content=readFileSync(contentPath,'utf8');
const boards=/^export const baseTrayMainLevels:Level\[\]=.*;/m;
const olderPalettes=/^const previousPalettes:Record<number,number\[\]>=.*;/m;
if(!boards.test(content)||!olderPalettes.test(content))throw Error('旧二十关数据位置已改动');
writeFileSync(contentPath,content
 .replace(boards,`export const baseTrayMainLevels:Level[]=${JSON.stringify(levels)};`)
 .replace(olderPalettes,`const previousPalettes:Record<number,number[]>=${JSON.stringify(previous)};`));
mkdirSync('artifacts/paper-v1/mainline',{recursive:true});writeFileSync('artifacts/paper-v1/mainline/level-analysis.json',JSON.stringify({seed:20261107,trials:80,analysis},null,2));
