// 保存本轮实际执行命令、退出码和完整输出，供交付表直接引用。
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
const directory='artifacts/product-validation';mkdirSync(directory,{recursive:true});
const jobs=[
 ['npm-test','npm',['test']],
 ['tsc','npx',['tsc','--noEmit']],
 ['check','npm',['run','check']],
 ['build','npm',['run','build']],
 ['browser','npm',['run','test:browser']],
 ['build-wechat','npm',['run','build:wechat']],
 ['wechat','npm',['run','test:wechat']],
 ['levels','npm',['run','check:levels']],
 ['standalone-build','node',['scripts/build-standalone.mjs']],
 ['standalone','node',['scripts/verify-standalone.mjs']],
 ['diff-check','git',['diff','--check']],
 ['scope-check','git',['diff','--exit-code','--','src/platform/ads.ts','src/platform/web/ads.ts','src/platform/wechat/ads.ts','src/core/levels.ts','src/core/baseline-levels.ts','tests/__snapshots__/metrics.test.ts.snap']]
];
const results=[];
for(const [id,bin,args] of jobs){
 const command=[bin,...args].join(' ');let output='';console.log('执行：'+command);
 const startedAt=new Date().toISOString();
 const exitCode=await new Promise((resolve,reject)=>{const p=spawn(bin,args,{env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0'}});p.stdout.on('data',data=>output+=data);p.stderr.on('data',data=>output+=data);p.once('error',reject);p.once('close',resolve);});
 const log=`${directory}/${id}.log`;writeFileSync(log,`$ ${command}\n${output}\n退出码：${exitCode}\n`);
 results.push({id,command,exitCode,startedAt,log,output});
 writeFileSync('artifacts/product-validation-result.json',JSON.stringify(results,null,2));
 console.log(output.trim()||'无诊断输出');console.log('退出码：'+exitCode);
 if(exitCode!==0)process.exit(exitCode||1);
}
