import {spawn,execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
const directory='artifacts/commercial/P1-10/validation';mkdirSync(directory,{recursive:true});
const jobs=[['npm-test','npm',['test']],['tsc','npx',['tsc','--noEmit']],['check','npm',['run','check']],['levels','npm',['run','check:levels']]],results=[];
for(const [id,bin,args]of jobs){
 const command=[bin,...args].join(' '),startedAt=new Date().toISOString();let output='';console.log(`执行：${command}`);
 const exitCode=await new Promise((resolve,reject)=>{const p=spawn(bin,args,{env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0'}});p.stdout.on('data',d=>output+=d);p.stderr.on('data',d=>output+=d);p.once('error',reject);p.once('close',resolve);});
 const log=`${directory}/${id}.log`;writeFileSync(log,`$ ${command}\n${output}\n退出码：${exitCode}\n`);results.push({command,startedAt,exitCode,log});writeFileSync(`${directory}/result.json`,JSON.stringify(results,null,2)+'\n');console.log(output.trim()||'无诊断输出');console.log(`退出码：${exitCode}`);if(exitCode!==0)process.exit(exitCode||1);
}
execFileSync(process.execPath,['scripts/check-samples-v1.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/report-p1-10.mjs'],{stdio:'inherit'});
