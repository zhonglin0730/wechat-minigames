// 逐条保存真实命令和完整日志；不执行Git写操作。
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
const directory='artifacts/difficulty-validation';mkdirSync(directory,{recursive:true});
const jobs=[
 ['npm-test','npm',['test']],['tsc','npx',['tsc','--noEmit']],['check','npm',['run','check']],
 ['build','npm',['run','build']],['build-wechat','npm',['run','build:wechat']],['wechat','npm',['run','test:wechat']],
 ['levels','npm',['run','check:levels']],['report-levels','npm',['run','report:levels']],
 ['standalone-build','node',['scripts/build-standalone.mjs']],['standalone','node',['scripts/verify-standalone.mjs']],
 ['browser','npm',['run','test:browser']],['visual-review','node',['scripts/review-difficulty.mjs']],['diff-check','git',['diff','--check']],
];
const results=[];
for(const [id,bin,args] of jobs){
 const command=[bin,...args].join(' '),startedAt=new Date().toISOString();let output='';console.log('执行：'+command);
 const exitCode=await new Promise((resolve,reject)=>{const p=spawn(bin,args,{env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0'}});p.stdout.on('data',d=>output+=d);p.stderr.on('data',d=>output+=d);p.once('error',reject);p.once('close',resolve);});
 const log=`${directory}/${id}.log`;writeFileSync(log,`$ ${command}\n${output}\n退出码：${exitCode}\n`);results.push({id,command,startedAt,exitCode,log});
 writeFileSync('artifacts/difficulty-validation-result.json',JSON.stringify(results,null,2));console.log(output.trim()||'无诊断输出');console.log('退出码：'+exitCode);if(exitCode!==0)process.exit(exitCode||1);
}
