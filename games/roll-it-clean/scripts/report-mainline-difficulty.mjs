import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';

const source=await build({stdin:{contents:`
 export {auditMainlineDifficulty} from './scripts/mainline-difficulty';
 export {campaignTimeLimitMs} from './src/core/main-tray';
 export {campaignRounds} from './src/content/campaign-rounds';
 export {trayMainLevels} from './src/content/tray-main';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const game=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'));
const cache=new Map();
function audit(board){
 const key=JSON.stringify({...board,id:0});
 if(!cache.has(key))cache.set(key,game.auditMainlineDifficulty(board));
 return cache.get(key);
}
const rows=game.trayMainLevels.map(level=>{
 const rounds=game.campaignRounds(level.id).map(audit);
 // 每盘空架起步，整关首尝须连续清盘。单盘概率单位是万分点。
 const chance=key=>rounds.reduce((p,r)=>p*r[key]/10000,1);
 return {level:level.id,previous:audit(level),rounds,moves:rounds.reduce((sum,r)=>sum+r.moves,0),
  timeLimitSeconds:game.campaignTimeLimitMs(level.id)/1000,random:chance('chance'),matching:chance('matching'),lookahead:chance('lookahead')};
});
const path=process.argv[2]??'artifacts/paper-v1/campaign-rounds/difficulty.json';
await mkdir(dirname(path),{recursive:true});
await writeFile(path,JSON.stringify(rows,null,2));
for(const i of [0,4,5,19,39,59,79,80,99]){
 const row=rows[i];
 console.log('第',row.level,'关',row.rounds.length,'盘',row.previous.moves,'→',row.moves,'次取卷，提前看一手首尝通过率',(row.lookahead*100).toFixed(2)+'%');
}
for(const key of ['moves','random','matching','lookahead']){
 const differences=rows.slice(1).map((r,i)=>r[key]-rows[i][key]);
 console.log(key,'相邻关回落',differences.filter(d=>key==='moves'?d<0:d>1e-9).length,'处');
}
