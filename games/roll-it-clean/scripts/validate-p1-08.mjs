import { spawn } from 'node:child_process';
import { existsSync,mkdirSync,readFileSync,writeFileSync,copyFileSync } from 'node:fs';
const directory='artifacts/commercial/P1-08/validation';mkdirSync(directory,{recursive:true});
const jobs=[
 ['npm-test','npm',['test']],['tsc','npx',['tsc','--noEmit']],['check','npm',['run','check']],
 ['levels','npm',['run','check:levels']],['build-wechat','npm',['run','build:wechat']],['wechat','npm',['run','test:wechat']],
 ['browser-regression','npm',['run','test:browser']],['build','npm',['run','build']],['browser-p1-08','node',['scripts/verify-p1-08.mjs']],
];
const selected=process.argv.slice(2),resultFile=`${directory}/result.json`;
const results=selected.length&&existsSync(resultFile)?JSON.parse(readFileSync(resultFile,'utf8')):[];
for(const [id,bin,args] of jobs.filter(([id])=>!selected.length||selected.includes(id))){
 const command=[bin,...args].join(' '),startedAt=new Date().toISOString();let output='';console.log(`执行：${command}`);
 const exitCode=await new Promise((resolve,reject)=>{const p=spawn(bin,args,{env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0',ROLL_IT_CLEAN_SCREENSHOTS:'0',ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS:'artifacts/commercial/P1-08',ROLL_IT_CLEAN_PREVIEW:'1'}});p.stdout.on('data',d=>output+=d);p.stderr.on('data',d=>output+=d);p.once('error',reject);p.once('close',resolve);});
 const log=`${directory}/${id}.log`;writeFileSync(log,`$ ${command}\nROLL_IT_CLEAN_SCREENSHOTS=0（原主线回归不重拍，专项独立截图录屏）\n${output}\n退出码：${exitCode}\n`);const previous=results.findIndex(r=>r.command===command),result={command,startedAt,exitCode,log};if(previous<0)results.push(result);else results[previous]=result;
 writeFileSync(resultFile,JSON.stringify(results,null,2));console.log(output.trim()||'无诊断输出');console.log(`退出码：${exitCode}`);if(exitCode!==0)process.exit(exitCode||1);
 if(id==='browser-regression')copyFileSync('artifacts/browser-result.json','artifacts/commercial/P1-08/browser-regression-result.json');
 if(id==='wechat')copyFileSync('artifacts/wechat-result.json','artifacts/commercial/P1-08/wechat-input-checks.json');
}
