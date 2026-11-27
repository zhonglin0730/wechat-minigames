import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';

const source=await build({stdin:{contents:`
 export {auditMainlineDifficulty} from './scripts/mainline-difficulty';
 export {exactCampaignDifficulty} from './scripts/exact-campaign-difficulty';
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
 // Preserve the per-board diagnostics (basis points). Adjacent comparisons use
 // the unrounded probabilities from exactCampaignDifficulty at the top level.
 return {level:level.id,previous:game.auditMainlineDifficulty(level),rounds:[game.auditMainlineDifficulty(board)],...exact,
  timeLimitSeconds:game.campaignTimeLimitMs(level.id)/1000};
});
const path=process.argv[2]??'artifacts/paper-v1/campaign-rounds/difficulty.json';
await mkdir(dirname(path),{recursive:true});
await writeFile(path,JSON.stringify(rows,null,2));
for(const i of [0,3,4,5,6,7,19,39,40,59,79,80,99]){
 const row=rows[i];
 console.log('第',row.level,'关',row.rounds.length,'盘',row.moves,'次取卷，提前看一手首尝通过率',(row.lookahead*100).toFixed(2)+'%');
}
for(const key of ['moves','random','matching','lookahead']){
 const differences=rows.slice(1).map((r,i)=>r[key]-rows[i][key]);
 console.log(key,'相邻关回落',differences.filter(d=>key==='moves'?d<0:d>1e-9).length,'处');
}
