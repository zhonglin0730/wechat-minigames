import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname} from 'node:path';

const source=await build({stdin:{contents:`
 export {auditMainlineDifficulty} from './scripts/mainline-difficulty';
 export {mainTimeLimitMs} from './src/core/main-tray';
 export {paperChapterAt,chapterBreathingMs} from './src/content/paper-chapters';
 export {trayMainLevels,beforeHardeningTrayMainLevels} from './src/content/tray-main';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const game=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'));

function audit(level,beforeHardening){
 const {chance,matching,lookahead,...metrics}=game.auditMainlineDifficulty(level);
 const seconds=game.mainTimeLimitMs(level.id,false,false,beforeHardening)/1000;
 return {...metrics,seconds,secondsPerMove:Math.round(seconds/metrics.moves*1000)/1000,
  random:chance/100,matching:matching/100,lookahead:lookahead/100};
}
const path=process.argv[2]??'artifacts/paper-v1/hardening-audit/difficulty.json';
const rows=game.trayMainLevels.map((level,i)=>({level:level.id,chapter:game.paperChapterAt(level.id),chapterGraceMs:game.chapterBreathingMs(level.id),
 before:audit(game.beforeHardeningTrayMainLevels[i],true),after:audit(level,false)}));
await mkdir(dirname(path),{recursive:true});
await writeFile(path,JSON.stringify(rows,null,2));
for(let i=0;i<rows.length;i+=10){
 const group=rows.slice(i,i+10);
 const mean=(edition,key)=>(group.reduce((s,r)=>s+r[edition][key],0)/group.length).toFixed(1);
 console.log(`${i+1}–${group.at(-1).level}  随机 ${mean('before','random')}% → ${mean('after','random')}%  优先同色 ${mean('before','matching')}% → ${mean('after','matching')}%  看下一手 ${mean('before','lookahead')}% → ${mean('after','lookahead')}%`);
}
for(const key of ['random','matching','lookahead']){
 const gains=edition=>rows.slice(1).map((r,i)=>r[edition][key]-rows[i][edition][key]).filter(rate=>rate>1e-9);
 const before=gains('before'),after=gains('after');
 console.log(`${key} 回升 ${before.length} → ${after.length} 次，最大 ${Math.max(0,...before).toFixed(2)} → ${Math.max(0,...after).toFixed(2)} 个百分点`);
}
