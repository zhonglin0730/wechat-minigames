import {spawn,execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync,mkdtempSync,rmSync,copyFileSync,cpSync,existsSync,symlinkSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {snapshotEvidence,restoreEvidence,sha256} from './p1-17-evidence.mjs';
import {adaptP1Inputs} from './p2-d-regression.mjs';

process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const root='artifacts/commercial/P2-E',directory=`${root}/validation`,project=process.cwd();
mkdirSync(directory,{recursive:true});mkdirSync(`${root}/runtime`,{recursive:true});
const output=(name,value)=>writeFileSync(`${root}/${name}`,JSON.stringify(value,null,2)+'\n');
const regression=(id,script)=>[id,'node',[`scripts/${script}.mjs`],true];
const jobs=[
 ['source-scope','node',['scripts/verify-p2-e-scope.mjs']],
 ['unit-tests','npx',['vitest','run','--reporter=default','--reporter=json',`--outputFile=${directory}/tests.json`]],
 ['tsc','npx',['tsc','--noEmit']],['check','npm',['run','check']],['levels','npm',['run','check:levels']],
 ['contract-evidence','node',['scripts/verify-p2-e-contract.mjs']],
 ['browser-before','node',['scripts/verify-p2-e-browser.mjs','--before']],['web-build','npm',['run','build']],
 ['browser-p2-e','node',['scripts/verify-p2-e-browser.mjs']],
 regression('browser-regression','test-browser'),regression('browser-p1-04','verify-p1-04'),regression('browser-p1-06','verify-p1-06'),regression('browser-p1-07','verify-p1-07'),
 regression('browser-p2-b','verify-p2-b-browser'),regression('browser-p2-c','verify-p2-c-browser'),
 regression('contract-p2-d','verify-p2-d-contract'),
 ['wechat-build','npm',['run','build:wechat']],regression('wechat-regression','verify-wechat'),regression('wechat-p2-b','verify-p2-b-wechat'),regression('wechat-p2-c','verify-p2-c-wechat'),regression('wechat-p2-d','verify-p2-d-wechat'),
 ['wechat-p2-e','node',['scripts/verify-p2-e-wechat.mjs']],['report','node',['scripts/report-p2-e.mjs']],['verify-report','node',['scripts/verify-p2-e.mjs']],
];
const resultPath=`${directory}/result.json`;
if(existsSync(resultPath)){const old=JSON.parse(readFileSync(resultPath,'utf8')),history=`${root}/attempts/${old.startedAt.replaceAll(':','-')}`;mkdirSync(history,{recursive:true});cpSync(directory,`${history}/validation`,{recursive:true});if(existsSync(`${root}/regression`)){cpSync(`${root}/regression`,`${history}/regression`,{recursive:true});rmSync(`${root}/regression`,{recursive:true,force:true});}}
const result={task:'P2-E',reference:'1574a2f',status:'running',startedAt:new Date().toISOString(),completedAt:null,requiredOrder:jobs.map(j=>j[0]),jobs:[],errors:[]};
const save=()=>output('validation/result.json',result);save();
const temporary=mkdtempSync(join(tmpdir(),'roll-p2e-validation-')),backup=join(temporary,'backup'),mirror=join(temporary,'regression');
mkdirSync(mirror,{recursive:true});let snapshot,webDist;
function hashes(path){if(!existsSync(path))return {};const found={};function walk(base,relative=''){for(const entry of readdirSync(base,{withFileTypes:true})){const key=relative+entry.name,file=join(base,entry.name);if(entry.isDirectory())walk(file,key+'/');else found[key]=sha256(readFileSync(file));}}walk(path);return found;}
function setupMirror(){
 for(const name of ['src','scripts','index.html','package.json','tsconfig.json','tests/fixtures/legacy-p2-d.json','docs/commercial-v1/revision.json']){mkdirSync(resolve(mirror,name,'..'),{recursive:true});cpSync(name,join(mirror,name),{recursive:true});}
 for(const name of ['node_modules','public','assets','dist','dist-wechat'])symlinkSync(resolve(name),join(mirror,name));
 output('regression-adapters.json',adaptP1Inputs(project,mirror));
}
const checkpoints=[];
function protect(phase){
 const evidence=restoreEvidence(snapshot);rmSync('dist',{recursive:true,force:true});if(webDist)cpSync(join(backup,'dist'),'dist',{recursive:true});
 const restoredWeb=hashes('dist'),webUnchanged=JSON.stringify(restoredWeb)===JSON.stringify(snapshot.webHashes);
 checkpoints.push({phase,...evidence,webDistFiles:Object.keys(restoredWeb).length,webUnchanged});output('protection.json',{unchanged:checkpoints.every(c=>c.unchanged&&c.webUnchanged),checkpoints});
 if(!evidence.unchanged||!webUnchanged)throw Error('开工旧证据或Web dist恢复失败');
}
async function run([id,binary,args,isolated]){
 const command=[binary,...args].join(' '),log=`${directory}/${id}.log`,startedAt=new Date().toISOString();let text='',exitCode=1;
 console.log(`执行：${id}`);
 try{exitCode=await new Promise((resolve,reject)=>{const child=spawn(binary,args,{cwd:isolated?mirror:project,env:{...process.env,NO_COLOR:'1',ROLL_IT_CLEAN_SCREENSHOTS:'0',ROLL_IT_CLEAN_PREVIEW:'1',ROLL_IT_CLEAN_BROWSER_OUT:'artifacts/runtime',ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS:'artifacts/diagnostics',ROLL_IT_CLEAN_WECHAT_OUT:'artifacts/runtime'}});
  child.stdout.on('data',chunk=>text+=chunk);child.stderr.on('data',chunk=>text+=chunk);child.once('error',reject);child.once('close',code=>resolve(code??1));});}catch(error){text+=`\n${error.stack??error}\n`;}
 writeFileSync(log,`$ ${command}\n${isolated?'旧专项在临时工作目录执行，业务断言/超时不变；P1输入副本适配见regression-adapters.json，原文件原字节保护。\n':''}${text}\n退出码：${exitCode}\n`);
 result.jobs.push({id,command,isolated:!!isolated,startedAt,completedAt:new Date().toISOString(),exitCode,log});save();console.log(text.trim().split('\n').slice(-5).join('\n'));console.log(`退出码：${exitCode}`);
 if(isolated&&existsSync(join(mirror,'artifacts')))cpSync(join(mirror,'artifacts'),`${root}/regression`,{recursive:true});
 if(exitCode!==0)throw Error(`${id}失败，见${log}`);
}
try{
 snapshot=snapshotEvidence(project,backup,root);webDist=existsSync('dist');snapshot.webHashes=hashes('dist');if(webDist)cpSync('dist',join(backup,'dist'),{recursive:true});
 if(!existsSync(`${root}/baseline.json`))output('baseline.json',{reference:'1574a2f',head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  remoteMain:execFileSync('git',['ls-remote','origin','refs/heads/main'],{encoding:'utf8'}).trim(),protectedEvidence:snapshot.hashes,webDistHashes:snapshot.webHashes});
 const baseline=JSON.parse(readFileSync(`${root}/baseline.json`,'utf8'));
 for(const [path,hash]of Object.entries(baseline.protectedEvidence))if(!existsSync(path)||sha256(readFileSync(path))!==hash)throw Error(`开工旧证据已变：${path}`);
 if(!baseline.remoteMain.startsWith('1574a2fbc8822628ffbff71526fed4b74102a97a'))throw Error('P2-D未在远端main核实');
 setupMirror();
 for(const job of jobs){
  if(job[0]==='report')protect('runtime-finished');await run(job);
  if(job[0]==='wechat-build'){output('runtime/wechat-build.json',{...JSON.parse(readFileSync('artifacts/clay-package.json','utf8')),gameJSBytes:readFileSync('dist-wechat/game.js').length,sha256:sha256(readFileSync('dist-wechat/game.js'))});copyFileSync('dist-wechat/game.js',`${root}/runtime/game.js`);}
 }
}catch(error){result.errors.push(String(error));}
finally{
 try{if(snapshot)protect('final');}catch(error){result.errors.push(String(error));}
 result.status=result.errors.length?'failed':'passed';result.completedAt=new Date().toISOString();save();rmSync(temporary,{recursive:true,force:true});
}
if(result.status==='passed')console.log('P2-E固定24步通过；旧证据、微信与Web dist恢复原字节，无Git写操作。');else{console.error(result.errors.join('\n'));process.exitCode=1;}
