import { spawn } from 'node:child_process';
import { existsSync,mkdirSync,readFileSync,writeFileSync,copyFileSync } from 'node:fs';
const directory='artifacts/commercial/P1-05/validation';mkdirSync(directory,{recursive:true});
const jobs=[
 ['content','node',['scripts/report-p1-05.mjs']],
 ['npm-test','npm',['test']],['tsc','npx',['tsc','--noEmit']],['check','npm',['run','check']],
 ['levels','npm',['run','check:levels']],['build','npm',['run','build']],['build-wechat','npm',['run','build:wechat']],['wechat','npm',['run','test:wechat']],
 ['browser-regression','npm',['run','test:browser']],
];
const selected=process.argv.slice(2),resultFile=`${directory}/result.json`;
const results=selected.length&&existsSync(resultFile)?JSON.parse(readFileSync(resultFile,'utf8')):[];
for(const [id,bin,args] of jobs.filter(([id])=>!selected.length||selected.includes(id))){
 const command=[bin,...args].join(' '),startedAt=new Date().toISOString();let output='';console.log(`执行：${command}`);
 const exitCode=await new Promise((resolve,reject)=>{const p=spawn(bin,args,{env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0',ROLL_IT_CLEAN_SCREENSHOTS:'0',ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS:'artifacts/commercial/P1-05'}});p.stdout.on('data',d=>output+=d);p.stderr.on('data',d=>output+=d);p.once('error',reject);p.once('close',resolve);});
 const log=`${directory}/${id}.log`;writeFileSync(log,`$ ${command}\nROLL_IT_CLEAN_SCREENSHOTS=0（本轮无UI变化，不截图）\n${output}\n退出码：${exitCode}\n`);const previous=results.findIndex(r=>r.command===command),result={command,startedAt,exitCode,log};if(previous<0)results.push(result);else results[previous]=result;
 writeFileSync(resultFile,JSON.stringify(results,null,2));console.log(output.trim()||'无诊断输出');console.log(`退出码：${exitCode}`);if(exitCode!==0)process.exit(exitCode||1);
 if(id==='browser-regression')copyFileSync('artifacts/browser-result.json','artifacts/commercial/P1-05/browser-result.json');
 if(id==='wechat')copyFileSync('artifacts/wechat-result.json','artifacts/commercial/P1-05/wechat-input-checks.json');
}
