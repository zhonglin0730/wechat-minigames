import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';

const source=await build({stdin:{contents:`
 export {auditMainlineDifficulty} from './scripts/mainline-difficulty';
 export {exactCampaignDifficulty} from './scripts/exact-campaign-difficulty';
 export {auditReserveStrategies, reserveWarnings, reserveLabels} from './scripts/reserve-strategies';
 export {campaignTimeLimitMs} from './src/core/main-tray';
 export {campaignRounds} from './src/content/campaign-rounds';
 export {trayMainLevels} from './src/content/tray-main';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const game=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'));
const rows=game.trayMainLevels.map(level=>{
 const rounds=game.campaignRounds(level.id);
 if(rounds.length!==1)throw Error('预期每关一盘 '+level.id);
 const board=rounds[0];
 const exact=game.exactCampaignDifficulty(board);
 const {matching,lateReserve,earlyReserve}=game.auditReserveStrategies(board);
 if(Math.abs(exact.matching-matching)>1e-10)throw Error('凑色回放和精确概率不一致，第 '+level.id+' 关');
 // rounds 保留旧诊断口径，超过 21 卷时只做抽样。最低占格和逐关比较采用顶层穷举结果。
 return {level:level.id,previous:game.auditMainlineDifficulty(level),rounds:[game.auditMainlineDifficulty(board)],...exact,
  lateReserve,earlyReserve,timeLimitSeconds:game.campaignTimeLimitMs(level.id)/1000};
});
for(const [i,row] of rows.entries())row.reserveWarnings=game.reserveWarnings(row,rows[i-1]);
const path=process.argv[2]??'artifacts/paper-v1/campaign-rounds/difficulty.json';
await mkdir(dirname(path),{recursive:true});
await writeFile(path,JSON.stringify(rows,null,2));
const percent=n=>(n*100).toFixed(2)+'%';
console.log('七格无辅助策略模拟，同分等概率选卷。留格两列独立诊断，不代替原三策略。');
for(const row of rows){
 if(!row.reserveWarnings.length&&![1,4,5,6,7,8,10,11,17,19,20,40,41,60,80,81,100].includes(row.level))continue;
 console.log('第',row.level,'关',row.moves,'次取卷，最少用',row.minimumSlots,'格，凑色',percent(row.matching),'看一手',percent(row.lookahead),
  '临满留格',percent(row.lateReserve),'提前留格',percent(row.earlyReserve),row.reserveWarnings.map(k=>game.reserveLabels[k]).join('、'));
}
for(const key of ['moves','random','matching','lookahead']){
 const differences=rows.slice(1).map((r,i)=>r[key]-rows[i][key]);
 console.log(key,'相邻关回落',differences.filter(d=>key==='moves'?d<0:d>1e-9).length,'处');
}
