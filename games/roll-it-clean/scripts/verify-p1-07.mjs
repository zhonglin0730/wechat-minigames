import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {spawn,spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,copyFileSync,statSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const directory='artifacts/commercial/P1-07';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const bundle=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,pickRibbon}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const preview=process.env.ROLL_IT_CLEAN_PREVIEW==='1',port=5179;
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(preview?['preview']:[]),'--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','pipe','pipe']});
let browser,context,page,output='';const comparisons=[],checks=[],inputs=[],errors=[];
const legacy=JSON.stringify({version:3,bests:{1:600},currentLevel:2,unlockedLevel:2,tutorialDone:true});
function observe(legacy){
 if(!localStorage.getItem('roll-it-clean:save:v3'))localStorage.setItem('roll-it-clean:save:v3',legacy);
 window.__p107inputs=[];document.addEventListener('pointerup',e=>{const s=window.__game;window.__p107inputs.push({time:performance.now(),trusted:e.isTrusted,type:e.pointerType,target:e.target.id,stageIndex:s?.stageIndex,score:s?.score,combo:s?.combo,errors:s?.mistakes.errors,remaining:s?.mistakes.remaining});});
}
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error(output)),10000);server.once('error',reject);server.once('exit',code=>reject(Error(`Vite退出${code} ${output}`)));server.stderr.on('data',d=>output+=d);server.stdout.on('data',d=>{output+=d;if(output.includes(`http://127.0.0.1:${port}/`)){clearTimeout(timeout);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const videoDir=mkdtempSync(join(tmpdir(),'roll-p107-'));
 context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,recordVideo:{dir:videoDir,size:{width:390,height:844}}});await context.addInitScript(observe,legacy);
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const state=()=>page.evaluate(()=>window.__game),control=id=>page.locator(`#${id}`).tap();
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{polling:50});
 const ready=()=>wait(()=>window.__game?.art.status==='ready');
 const shot=name=>page.screenshot({path:`${directory}/${name}.png`});
 function point(s,id){const r=s.ribbons.find(r=>r.id===id);for(const u of [.5,.3,.7,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v),hit=pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y);if(hit?.confirmed&&hit.ribbon.id===id)return {x:s.layout.boardX+p.x*s.layout.boardScale,y:s.layout.boardY+p.y*s.layout.boardScale};}throw Error(`无可见纸面${id}`);}
 async function tap(id){const s=await state(),p=point(s,id);await page.touchscreen.tap(p.x,p.y);return state();}
 async function blocked(){const s=await state();for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{point(s,r.id);}catch{continue;}return tap(r.id);}throw Error('无受阻目标');}
 async function clear(){let s=await state(),n=s.ribbons.length;for(let i=0;i<n&&s.removed.length<n;i++)s=await tap(s.available[0]);assert(s.removed.length===n,'没有清空当前幕');return s;}
 async function compareReload(name,transition=false){
  if(transition)await control('pause');
  const before=(await state()).snapshot;const expected={'within-stage':['playing',0],'before-stage-switch':['transition',0],'after-stage-switch':['playing',1],'pending-continue':['pendingContinue',1],'completed-receipt':['completed',2]}[name];assert(before.status===expected[0]&&before.stageIndex===expected[1],`${name}没有在指定中断点`);await shot(`${name}-before`);
  if((await state()).screen==='playing')await control('pause');
  await control('home');assert((await state()).screen==='home','保存退出没有完成');assert(JSON.stringify((await state()).snapshot)===JSON.stringify(before),'保存退出改变了挑战');
  inputs.push(...await page.evaluate(()=>window.__p107inputs));await page.reload();await ready();await control('start');
  if(transition)await control('pause');
  const s=await state(),after=s.snapshot,changed=Object.keys({...before,...after}).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k]));
  comparisons.push({name,before,after,changed});assert(!changed.length,`${name}恢复字段变化${changed}`);assert(s.snapshotDiagnostic.restored&&s.storageSaved,'恢复诊断失败');await shot(`${name}-after`);return s;
 }
 await page.goto(`http://127.0.0.1:${port}/?fixture=three-stage`);await ready();await control('start');
 await tap('side');await blocked();const beforeHint=await state();await control('hint');let s=await state();assert(s.available.includes(s.hint.target)&&s.removed.length===beforeHint.removed.length&&s.score===beforeHint.score&&s.mistakes.errors===beforeHint.mistakes.errors,'提示改变计分或没有指向合法目标');
 await compareReload('within-stage');
 await clear();await compareReload('before-stage-switch',true);await control('resume');await wait(()=>window.__game.stageIndex===1&&window.__game.screen==='playing');
 await tap((await state()).available[0]);const beforeUsed=(await state()).snapshot,box=await page.locator('#hint').boundingBox();assert(await page.locator('#hint').isDisabled(),'跨幕后提示配额刷新');await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);assert(JSON.stringify((await state()).snapshot)===JSON.stringify(beforeUsed),'已用提示改变局面');
 await compareReload('after-stage-switch');
 await blocked();await page.waitForTimeout(450);await blocked();await wait(()=>window.__game.screen==='failure');s=await state();assert(s.mistakes.errors===3&&s.mistakes.remaining===0,'跨幕失误未保留');
 // 只拒绝grant：requested/confirmed与原幕快照实际写成，验证补原请求。
 await page.evaluate(()=>{const original=Storage.prototype.setItem;window.__restoreStorage=()=>{Storage.prototype.setItem=original;};Storage.prototype.setItem=function(key,value){if(key.includes(':session:p1-06')&&Object.values(JSON.parse(value).continueData.requests).some(r=>r.phase==='granted'))throw Error('P1-07拒绝grant');return original.call(this,key,value);};});
 await control('free-continue');s=await state();assert(s.snapshot.status==='pendingContinue'&&s.snapshot.pendingReward.phase==='confirmed'&&!s.storageSaved,'待兑付夹具未建立');const pendingId=s.snapshot.pendingReward.requestId;
 await page.evaluate(()=>window.__restoreStorage());await compareReload('pending-continue');const original=(await state()).snapshot;await control('free-continue');s=await state();assert(s.stageIndex===original.stageIndex&&s.challengeId===original.challengeId&&s.mistakes.remaining===2&&s.combo===0&&s.mistakes.continueUsed,'续玩没有恢复原幕/原挑战/2次额度');assert(Object.keys(s.progress.continueData.requests).join(',')===pendingId,'重复创建请求');checks.push({name:'原请求续玩',requestId:pendingId,snapshot:s.snapshot});
 await clear();await wait(()=>window.__game.stageIndex===2&&window.__game.screen==='playing');s=await state();assert(s.hint.used&&s.mistakes.remaining===2&&s.mistakes.errors===3&&s.mistakes.continueUsed,'第三幕额度/提示重置');await clear();await wait(()=>window.__game.screen==='win');s=await state();assert(s.whole.events.length===4&&s.whole.events.filter(e=>e.type==='level_completed').length===1&&s.whole.progress.completed.length===1,'恢复后重复发完成事件');await shot('final-completed');
 const completed=s.snapshot;await compareReload('completed-receipt');s=await state();assert(s.screen==='win'&&JSON.stringify(s.snapshot)===JSON.stringify(completed),'终幕回执重放或丢失');
 await page.setViewportSize({width:1280,height:900});await page.waitForTimeout(80);await shot('desktop-completed');await page.setViewportSize({width:390,height:844});await control('replay');s=await state();assert(s.challengeId!==completed.challengeId&&!s.hint.used&&s.stageIndex===0&&s.mistakes.remaining===3,'重开没有新ID/新提示/新机会');await control('hint');s=await state();assert(s.hint.used&&s.available.includes(s.hint.target)&&s.score===0,'新挑战提示不可用/自动卷动');await shot('restart-fresh-hint');checks.push({name:'重开刷新配额',snapshot:s.snapshot});
 await page.setViewportSize({width:320,height:844});await page.waitForTimeout(80);await shot('mobile-320-hint-used');assert(await page.evaluate(()=>localStorage.getItem('roll-it-clean:save:v3'))===legacy,'fixture覆盖旧主线');
 inputs.push(...await page.evaluate(()=>window.__p107inputs));assert(inputs.every(e=>e.trusted&&e.type==='touch'),'不是可信触摸输入');assert(!errors.length,errors.join('\n'));
 const video=page.video();await page.close();const raw=await video.path(),target=`${directory}/resume-sequence.webm`;copyFileSync(raw,target);let recompressed=false;
 const probe=file=>JSON.parse(spawnSync('ffprobe',['-v','quiet','-show_format','-show_streams','-of','json',file],{encoding:'utf8'}).stdout);
 if(statSync(target).size>=2_000_000){const seconds=Number(probe(raw).format.duration),rate=`${Math.min(450,Math.floor(1_650_000*8/seconds/1000))}k`;const result=spawnSync('ffmpeg',['-y','-i',raw,'-an','-c:v','libvpx-vp9','-b:v',rate,'-maxrate',rate,'-bufsize','900k','-crf','42',target],{encoding:'utf8'});assert(result.status===0,result.stderr);recompressed=true;}
 assert(statSync(target).size<2_000_000,'视频超过2MB');
 writeFileSync(`${directory}/snapshot-diff.json`,JSON.stringify({source:preview?'build-preview':'vite-dev',comparisons,allEqual:comparisons.every(c=>!c.changed.length)},null,2));
 writeFileSync(`${directory}/browser-result.json`,JSON.stringify({checks,inputs,errors,legacyUnchanged:true,video:{file:target,bytes:statSync(target).size,recompressed,probe:probe(target)},mobile:'390×844/DPR2',desktop:'1280×900',wechatRealDevice:false},null,2));
 console.log(`P1-07实触刷新通过：${comparisons.length}组字段一致；原幕续玩、一次提示、终幕不重播、重开新额度通过；录像${statSync(target).size}字节。`);
}catch(error){if(page&&!page.isClosed()){writeFileSync(`${directory}/browser-failure.json`,JSON.stringify(await page.evaluate(()=>window.__game),null,2));await page.screenshot({path:`${directory}/browser-failure.png`});}throw error;}
finally{await context?.close();await browser?.close();server.kill();}
