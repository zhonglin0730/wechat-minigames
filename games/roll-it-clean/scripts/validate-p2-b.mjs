import {spawn,execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync,mkdtempSync,rmSync,copyFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {snapshotEvidence,restoreEvidence,sha256} from './p1-17-evidence.mjs';

process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const root='artifacts/commercial/P2-B',directory=`${root}/validation`;
mkdirSync(directory,{recursive:true});mkdirSync(`${root}/runtime`,{recursive:true});
const output=(name,value)=>writeFileSync(`${root}/${name}`,JSON.stringify(value,null,2)+'\n');
const jobs=[
 ['related-tests','npx',['vitest','run','tests/continue-ledger.test.ts','tests/whole-run.test.ts','tests/whole-snapshot.test.ts','tests/snapshot.test.ts','tests/product.test.ts','tests/records.test.ts','tests/content.test.ts','tests/p1-17-evidence.test.mjs','tests/p2-a2-scope.test.mjs','tests/p2-b-scope.test.mjs','--reporter=default','--reporter=json',`--outputFile=${directory}/related-tests.json`]],
 ['p2-b-tests','npx',['vitest','run','tests/recruitment.test.ts','tests/recruitment-proof.test.ts','tests/recruitment-integration.test.ts','tests/recruitment-ui.test.ts','tests/recruitment-video.test.ts','--reporter=default','--reporter=json',`--outputFile=${directory}/tests.json`]],
 ['tsc','npx',['tsc','--noEmit']],['check','npm',['run','check']],['web-build','npm',['run','build']],
 ['browser-regression','node',['scripts/test-browser.mjs']],['browser-p2-b','node',['scripts/verify-p2-b-browser.mjs']],
 ['wechat-build','npm',['run','build:wechat']],['wechat-regression','npm',['run','test:wechat']],['wechat-p2-b','node',['scripts/verify-p2-b-wechat.mjs']],
 ['report','node',['scripts/report-p2-b.mjs']],['verify-report','node',['scripts/verify-p2-b.mjs']],
];
const resultPath=`${directory}/result.json`;
if(existsSync(resultPath)){
 const previous=JSON.parse(readFileSync(resultPath,'utf8'));
 if(previous.status!=='passed')copyFileSync(resultPath,`${directory}/previous-${previous.startedAt.replaceAll(':','-')}.json`);
}
const result={task:'P2-B',entry:process.argv[1],reference:'1f44419',status:'running',startedAt:new Date().toISOString(),completedAt:null,requiredOrder:jobs.map(([id])=>id),jobs:[],errors:[]};
const save=()=>output('validation/result.json',result);save();
async function run([id,binary,args]){
 const command=[binary,...args].join(' '),startedAt=new Date().toISOString(),log=`${directory}/${id}.log`;let text='',exitCode=1;
 console.log(`执行：${command}`);
 try{exitCode=await new Promise((resolve,reject)=>{
  const child=spawn(binary,args,{env:{...process.env,NO_COLOR:'1',ROLL_IT_CLEAN_SCREENSHOTS:'0',ROLL_IT_CLEAN_BROWSER_OUT:`${root}/runtime`,ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS:`${root}/diagnostics`,ROLL_IT_CLEAN_WECHAT_OUT:`${root}/runtime`}});
  child.stdout.on('data',chunk=>text+=chunk);child.stderr.on('data',chunk=>text+=chunk);child.once('error',reject);child.once('close',code=>resolve(code??1));
 });}catch(error){text+=`\n${error.stack??error}\n`;}
 writeFileSync(log,`$ ${command}\n${text}\n退出码：${exitCode}\n`);result.jobs.push({id,command,startedAt,completedAt:new Date().toISOString(),exitCode,log});save();
 console.log(text.trim().split('\n').slice(-7).join('\n'));console.log(`退出码：${exitCode}`);
 if(exitCode!==0){copyFileSync(log,`${directory}/${id}-failed-${Date.now()}.log`);throw Error(`${id}失败，见${log}`);}
}
const backup=mkdtempSync(join(tmpdir(),'roll-p2b-evidence-'));let snapshot;const checkpoints=[];
function protect(phase){
 const protection=restoreEvidence(snapshot);checkpoints.push({phase,...protection});output('protection.json',{unchanged:checkpoints.every(check=>check.unchanged),checkpoints});
 if(!protection.unchanged)throw Error('旧证据按原字节恢复失败');
}
try{
 snapshot=snapshotEvidence(process.cwd(),backup,root);
 if(!existsSync(`${root}/baseline.json`))output('baseline.json',{reference:'1f44419',head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),protectedEvidence:snapshot.hashes});
 else for(const [path,hash]of Object.entries(JSON.parse(readFileSync(`${root}/baseline.json`,'utf8')).protectedEvidence))if(!existsSync(path)||sha256(readFileSync(path))!==hash)throw Error(`开工旧证据已变：${path}`);
 for(const job of jobs){
  if(job[0]==='report')protect('runtime-finished');
  await run(job);
  if(job[0]==='wechat-build'){
   output('runtime/wechat-build.json',{...JSON.parse(readFileSync('artifacts/clay-package.json','utf8')),gameJSBytes:readFileSync('dist-wechat/game.js').length,sha256:sha256(readFileSync('dist-wechat/game.js'))});
   copyFileSync('dist-wechat/game.js',`${root}/runtime/game.js`);
  }
 }
}catch(error){result.errors.push(String(error));}
finally{
 try{if(snapshot)protect('final');}catch(error){result.errors.push(String(error));}
 rmSync(backup,{recursive:true,force:true});result.status=result.errors.length?'failed':'passed';result.completedAt=new Date().toISOString();save();
}
if(result.status==='passed')console.log('P2-B固定顺序验收通过；P1/P2-A/P2-A2旧证据及已提交dist保持开工字节。');
else{console.error(result.errors.join('\n'));process.exitCode=1;}
