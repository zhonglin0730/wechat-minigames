import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync,existsSync,mkdtempSync,rmSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const root='artifacts/commercial/P1-15',directory=`${root}/validation`;mkdirSync(directory,{recursive:true});
const jobs=[['npm-test','npm',['test']],['tsc','npx',['tsc','--noEmit']],['check','npm',['run','check']],['levels','npm',['run','check:levels']],['build-wechat','npm',['run','build:wechat']],['wechat','npm',['run','test:wechat']],['browser-regression','npm',['run','test:browser']],['samples','node',['scripts/check-samples-v1.mjs']],['build','npm',['run','build']],['browser-p1-11','node',['scripts/verify-p1-11.mjs']],['browser-p1-12','node',['scripts/verify-p1-12.mjs']],['browser-p1-13','node',['scripts/verify-p1-13.mjs']],['browser-p1-14','node',['scripts/verify-p1-14.mjs']],['browser-p1-15','node',['scripts/verify-p1-15.mjs']]];
const selected=process.argv.slice(2),file=`${directory}/result.json`,results=selected.length&&existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[];
const generated=['dist-wechat/game.js','artifacts/clay-package.json'].map(path=>({path,bytes:readFileSync(path)}));
try{
 for(const [id,bin,args] of jobs.filter(([id])=>!selected.length||selected.includes(id))){
  const temporary=mkdtempSync(join(tmpdir(),'roll-p115-regression-')),command=[bin,...args].join(' '),startedAt=new Date().toISOString();let output='';console.log(`执行：${command}`);
  try{
   const exitCode=await new Promise((resolve,reject)=>{const p=spawn(bin,args,{env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0',ROLL_IT_CLEAN_SCREENSHOTS:'0',ROLL_IT_CLEAN_BROWSER_OUT:`${temporary}/general`,ROLL_IT_CLEAN_WECHAT_OUT:`${temporary}/general`,ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS:`${root}/diagnostics`,ROLL_IT_CLEAN_P1_11_OUT:`${temporary}/p111`,ROLL_IT_CLEAN_P1_12_OUT:`${temporary}/p112`,ROLL_IT_CLEAN_P1_13_OUT:`${temporary}/p113`,ROLL_IT_CLEAN_P1_14_OUT:`${temporary}/p114`,ROLL_IT_CLEAN_PREVIEW:'1'}});p.stdout.on('data',d=>output+=d);p.stderr.on('data',d=>output+=d);p.once('error',reject);p.once('close',resolve);});
   const log=`${directory}/${id}.log`;writeFileSync(log,`$ ${command}\n${output}\n退出码：${exitCode}\n`);let summary;
   if(exitCode===0&&/^browser-p1-1[1-4]$/.test(id)){const task=`p1${id.slice(-2)}`,r=JSON.parse(readFileSync(`${temporary}/${task}/browser-result.json`,'utf8'));summary={source:r.source,runs:r.runs.map(c=>({id:c.sample,viewport:c.viewport,screen:c.completed.screen,errors:c.completed.mistakes.errors,officialStorageUnchanged:c.officialStorageUnchanged,recordingBytes:c.recording.bytes})),pageErrors:r.pageErrors,artifacts:'临时目录已删除，仅保留日志摘要'};}
   if(exitCode===0&&id==='build-wechat'){const game=readFileSync('dist-wechat/game.js');writeFileSync(`${root}/wechat-build.json`,JSON.stringify({gameJSBytes:game.length,sha256:createHash('sha256').update(game).digest('hex'),...JSON.parse(readFileSync('artifacts/clay-package.json','utf8')),generatedArtifacts:'校验期间使用本次构建；全流程结束后恢复原game.js及clay-package.json，不留下旧产物改写'},null,2)+'\n');}
   const row={command,startedAt,exitCode,log,...(summary?{summary}:{})},previous=results.findIndex(r=>r.command===command);if(previous<0)results.push(row);else results[previous]=row;writeFileSync(file,JSON.stringify(results,null,2)+'\n');console.log(output.trim().split('\n').slice(-12).join('\n'));console.log(`退出码：${exitCode}`);
   if(exitCode!==0){copyFileSync(log,`${directory}/${id}-failed-${Date.now()}.log`);process.exitCode=exitCode||1;break;}
  }finally{rmSync(temporary,{recursive:true,force:true});}
 }
}finally{for(const item of generated)writeFileSync(item.path,item.bytes);}
