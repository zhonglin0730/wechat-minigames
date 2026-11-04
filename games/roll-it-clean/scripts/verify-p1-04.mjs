// 单幕快照实触+刷新；只读__game，拒写/未知版本在Storage边界注入。不录视频。
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
const directory='artifacts/commercial/P1-04';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const bundle=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,pickRibbon}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5177','--strictPort'],{stdio:['ignore','pipe','pipe']});
let output='',browser,context,page;const comparisons=[],checks=[],errors=[],inputs=[];
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error(`Vite启动超时：${output}`)),10000);server.once('error',e=>{clearTimeout(timeout);reject(e);});server.once('exit',code=>{clearTimeout(timeout);reject(Error(`Vite退出${code}：${output}`));});server.stderr.on('data',d=>output+=d);server.stdout.on('data',d=>{output+=d;if(output.includes('http://127.0.0.1:5177/')){clearTimeout(timeout);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await context.addInitScript(()=>{window.__touchInputs=[];document.addEventListener('pointerdown',e=>window.__touchInputs.push({type:e.pointerType,trusted:e.isTrusted,target:e.target.id,x:e.clientX,y:e.clientY}),true);});
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const state=()=>page.evaluate(()=>window.__game),control=id=>page.locator(`#${id}`).tap(),ready=()=>page.waitForFunction(()=>window.__game?.art.status==='ready');
 const screen=name=>page.waitForFunction(name=>window.__game.screen===name,name),picture=async name=>{await page.waitForTimeout(80);await page.screenshot({path:`${directory}/${name}.png`});};
 const rawSave=()=>page.evaluate(()=>localStorage.getItem('roll-it-clean:save:v3'));
 function point(s,id){const r=s.ribbons.find(r=>r.id===id);for(const u of [.5,.3,.7,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v),h=pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y);if(h?.confirmed&&h.ribbon.id===id)return p;}throw Error(`没有可见纸面${id}`);}
 async function ribbon(id){const s=await state(),p=point(s,id),box=await page.locator('#game').boundingBox();await page.touchscreen.tap(box.x+s.layout.boardX+p.x*s.layout.boardScale,box.y+s.layout.boardY+p.y*s.layout.boardScale);return state();}
 async function blocked(){const s=await state();for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{point(s,r.id);}catch{continue;}return ribbon(r.id);}throw Error('没有受阻目标');}
 async function clear(){let s=await state();for(let i=0;i<s.ribbons.length&&s.removed.length<s.ribbons.length;i++){s=await ribbon(s.available[0]);}assert(s.removed.length===s.ribbons.length,'没有清空');await screen('win');}
 async function reloadCompare(name,file){
  const before=(await state()).snapshot;inputs.push(...await page.evaluate(()=>window.__touchInputs));await page.reload();await ready();await control('start');const current=await state(),after=current.snapshot;
  const changed=Object.keys({...before,...after}).filter(k=>JSON.stringify(before?.[k])!==JSON.stringify(after?.[k]));comparisons.push({name,before,after,changed});assert(!changed.length,`${name}恢复字段变化：${changed.join(',')}`);assert(current.snapshotDiagnostic.restored&&current.storageSaved,'恢复未通过或被误判写失败');await picture(file);
 }
 await page.goto('http://127.0.0.1:5177/');await ready();await control('start');for(let n=1;n<=3;n++){await clear();await control('next');}await control('understood');
 await ribbon((await state()).available[0]);await page.waitForTimeout(900);await blocked();await ribbon((await state()).available[0]);let s=await state();assert(s.score===200&&s.combo===1&&s.mistakes.remaining===2,'playing样例未建立');
 const playing=s.snapshot;await control('pause');await control('home');assert((await state()).screen==='home','保存退出未到首页');await control('start');assert(JSON.stringify((await state()).snapshot)===JSON.stringify(playing),'保存退出换了挑战/字段');await reloadCompare('playing','playing-resume');
 // 拒写时不能假退出，也不能覆盖最后成功的快照。
 const lastGood=await rawSave();await page.evaluate(()=>{const original=Storage.prototype.setItem;window.__restoreStorage=()=>{Storage.prototype.setItem=original;};Storage.prototype.setItem=function(key,value){if(key.startsWith('roll-it-clean:save:'))throw Error('P1-04拒写');return original.call(this,key,value);};});
 await control('pause');await control('home');await screen('save-error');assert(await rawSave()===lastGood,'拒写覆盖旧记录');checks.push({name:'保存退出拒写真实报错并保留最近有效记录',diagnostic:(await state()).snapshotDiagnostic});await picture('save-error');
 await page.evaluate(()=>window.__restoreStorage());await control('retry-save');await screen('home');await control('start');assert(JSON.stringify((await state()).snapshot)===JSON.stringify(playing),'重试保存丢现场');
 for(let i=0;i<2;i++){await page.waitForTimeout(450);await blocked();}await screen('failure');s=await state();assert(s.mistakes.remaining===0&&s.mistakes.errors===3,'failed样例错误');await reloadCompare('failed','failed-resume');
 // 让requested和confirmed写成，只拒绝grant，模拟在原请求待兑付时终止。
 await page.evaluate(()=>{const original=Storage.prototype.setItem;window.__restoreStorage=()=>{Storage.prototype.setItem=original;};Storage.prototype.setItem=function(key,value){if(key.startsWith('roll-it-clean:save:')&&Object.values(JSON.parse(value).continueData.requests).some(r=>r.phase==='granted'))throw Error('P1-04暂拒grant');return original.call(this,key,value);};});
 await control('free-continue');s=await state();assert(s.snapshot.status==='pendingContinue'&&s.snapshot.pendingReward.phase==='confirmed'&&!s.storageSaved,'pending样例未建立');const requestId=s.snapshot.pendingReward.requestId;await page.evaluate(()=>window.__restoreStorage());await reloadCompare('pendingContinue','pending-resume');
 await page.setViewportSize({width:1280,height:900});await picture('desktop-pending-resume');await page.setViewportSize({width:390,height:844});
 const original=(await state()).snapshot;await control('free-continue');s=await state();assert(s.challengeId===original.challengeId&&s.mistakes.remaining===2&&s.mistakes.errors===3&&s.score===original.score&&s.combo===0,'原请求没有恢复原失败');assert(Object.keys(s.progress.continueData.requests).length===1&&s.progress.continueData.requests[requestId].applied,'重复生成或兑现请求');await reloadCompare('continued-playing','continued-resume');
 for(let i=0;i<2;i++){await page.waitForTimeout(450);await blocked();}await screen('failure');await reloadCompare('failed-after-continue','continued-failed-resume');assert((await state()).controls.map(c=>c.id).join(',')==='restart,levels','恢复后多给一次续玩');
 const oldId=(await state()).challengeId;await control('restart');s=await state();assert(s.challengeId!==oldId&&s.mistakes.remaining===3&&!s.mistakes.errors&&!s.removed.length&&!s.hint.used&&!s.mistakes.continueUsed,'重开没有全新额度/ID');checks.push({name:'重开新ID、3次机会和新提示',snapshot:s.snapshot});
 // 未知规则版本必须诊断并保留原始字节，不能偷偷新建覆盖。
 const future=JSON.parse(await rawSave());future.challengeState.current.rulesVersion=99;const unknown=JSON.stringify(future);
 // 在新文档启动前放入未来版本；旧进程的pagehide保存先结束，避免夹成并发写入测试。
 await page.addInitScript(value=>localStorage.setItem('roll-it-clean:save:v3',value),unknown);
 inputs.push(...await page.evaluate(()=>window.__touchInputs));await page.reload();await ready();await control('start');await screen('storage-notice');assert((await state()).snapshotDiagnostic.writeBlocked&&await rawSave()===unknown,'未知版本被覆盖或无诊断');checks.push({name:'未知版本只读保护',diagnostic:(await state()).snapshotDiagnostic});await picture('unknown-version');await page.setViewportSize({width:320,height:844});await picture('mobile-320-unknown-version');assert(await rawSave()===unknown,'320宽重排覆盖未知记录');
 inputs.push(...await page.evaluate(()=>window.__touchInputs));assert(inputs.every(e=>e.trusted&&e.type==='touch'),'不是可信触摸输入');assert(!errors.length,errors.join('\n'));
 writeFileSync(`${directory}/snapshot-diff.json`,JSON.stringify({comparisons,allEqual:comparisons.every(c=>!c.changed.length)},null,2));
 writeFileSync(`${directory}/browser-result.json`,JSON.stringify({chrome:'/usr/bin/google-chrome',mobile:'390×844/DPR2',desktop:'1280×900',method:'真实触摸+整页刷新；只读状态钩子；存储边界注入拒写/未知版本',checks,comparisons:comparisons.length,inputs,pageErrors:errors,video:false,wechatRealDevice:false},null,2));
 console.log(`P1-04浏览器通过：${comparisons.length}组刷新前后字段完全一致；playing/failed/pendingContinue同ID恢复，拒写和未知版本保护通过，不录视频。`);
}catch(error){if(page){writeFileSync(`${directory}/browser-failure.json`,JSON.stringify(await page.evaluate(()=>window.__game),null,2));await page.screenshot({path:`${directory}/browser-failure.png`});}throw error;}
finally{await context?.close();await browser?.close();server.kill();}
