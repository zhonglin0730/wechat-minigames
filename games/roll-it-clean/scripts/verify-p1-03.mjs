// 真实触摸验证教学资格/事务；只在Storage边界注入拒写，不修改游戏状态钩子。不录视频。
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
const directory='artifacts/commercial/P1-03';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const bundle=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,pickRibbon}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5176','--strictPort'],{stdio:['ignore','pipe','pipe']});
let output='',browser,context,page;const cases=[],errors=[],allInputs=[];
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error(`Vite启动超时：${output}`)),10000);server.once('error',error=>{clearTimeout(timeout);reject(error);});server.once('exit',code=>{clearTimeout(timeout);reject(Error(`Vite退出${code}：${output}`));});server.stderr.on('data',data=>output+=data);server.stdout.on('data',data=>{output+=data;if(output.includes('http://127.0.0.1:5176/')){clearTimeout(timeout);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await context.addInitScript(()=>{window.__touchInputs=[];document.addEventListener('pointerdown',e=>window.__touchInputs.push({type:e.pointerType,trusted:e.isTrusted,target:e.target.id,x:e.clientX,y:e.clientY}),true);});
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const state=()=>page.evaluate(()=>window.__game),screen=name=>page.waitForFunction(name=>window.__game.screen===name,name),control=id=>page.locator(`#${id}`).tap();
 const ready=()=>page.waitForFunction(()=>window.__game?.art.status==='ready');
 const picture=async name=>{await page.waitForTimeout(80);await page.screenshot({path:`${directory}/${name}.png`});};
 const summary=s=>({challengeId:s.challengeId,level:s.level,screen:s.screen,score:s.score,combo:s.combo,maxCombo:s.maxCombo,removed:s.removed,mistakes:s.mistakes,failure:s.failure,tutorial:s.progress.continueData.tutorial,requests:s.progress.continueData.requests,emergencyDays:s.progress.continueData.emergencyDays,storageSaved:s.storageSaved,controls:s.controls.map(c=>c.id)});
 const durable=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('roll-it-clean:save:v3')));
 function point(s,id){const r=s.ribbons.find(r=>r.id===id);for(const u of [.5,.3,.7,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v),hit=pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y);if(hit?.confirmed&&hit.ribbon.id===id)return p;}throw Error(`没有可见纸面${id}`);}
 async function ribbon(id){const s=await state(),p=point(s,id),box=await page.locator('#game').boundingBox();await page.touchscreen.tap(box.x+s.layout.boardX+p.x*s.layout.boardScale,box.y+s.layout.boardY+p.y*s.layout.boardScale);return state();}
 async function blocked(){const s=await state();for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{point(s,r.id);}catch{continue;}return ribbon(r.id);}throw Error('没有可见受阻纸面');}
 async function fail(n=3){for(let i=0;i<n;i++){await page.waitForTimeout(450);await blocked();}await screen('failure');}
 async function clear(){let s=await state();while(s.removed.length<s.ribbons.length){const id=s.available[0];s=await ribbon(id);assert(s.removed.includes(id),`未移除${id}`);}await screen('win');}
 function eligible(s,label){assert(s.progress.continueData.tutorial.eligible&&!s.progress.continueData.tutorial.claimed&&s.controls.some(c=>c.id==='free-continue'),`${label}免费资格丢失`);}
 await page.goto('http://127.0.0.1:5176/');await ready();await control('start');for(let n=1;n<=3;n++){await clear();await control('next');}await control('understood');
 await ribbon((await state()).available[0]);await page.waitForTimeout(900);await fail();let s=await state();eligible(s,'首次失败');assert(s.score===100&&s.removed.length===1&&!s.progress.freeContinueUsed,'A03展示前耗用或现场损坏');assert(!(await durable()).continueData.tutorial.claimed,'A03存档提前claimed');cases.push({name:'首次失败仅eligible（A03）',state:summary(s)});await picture('first-free-offer');
 await page.setViewportSize({width:1280,height:900});await picture('desktop-free-offer');await page.setViewportSize({width:390,height:844});
 const firstId=s.challengeId;await control('levels');await control('back');assert((await state()).challengeId===firstId,'关闭面板改变挑战合同');await control('restart');assert((await state()).challengeId!==firstId,'重开复用challengeId');await fail();s=await state();eligible(s,'不领取重开再失败');cases.push({name:'未领取直接重开，资格仍在',state:summary(s)});await picture('unclaimed-restart-offer');
 allInputs.push(...await page.evaluate(()=>window.__touchInputs));await page.reload();await ready();await control('start');await ribbon((await state()).available[0]);await page.waitForTimeout(900);await fail();s=await state();eligible(s,'领取前退出重载');cases.push({name:'领取前退出重载，资格仍在（未做快照恢复）',state:summary(s)});await picture('unclaimed-reload-offer');
 // 注入真实写入失败：请求在内存保留，盘上仍eligible，局面不能先续。
 await page.evaluate(()=>{const original=Storage.prototype.setItem;window.__restoreStorage=()=>{Storage.prototype.setItem=original;};Storage.prototype.setItem=function(key,value){if(key.startsWith('roll-it-clean:save:'))throw Error('P1-03测试拒写');return original.call(this,key,value);};});
 const before=summary(s);await control('free-continue');s=await state();eligible(s,'写失败');const requestId=s.failure.resolution.pendingRequestId;assert(s.screen==='failure'&&!s.storageSaved&&requestId&&s.mistakes.remaining===0,'写失败仍续玩或丢请求');assert(!(await durable()).continueData.tutorial.claimed,'写失败提前消耗持久资格');assert(Object.keys(s.progress.continueData.requests).length===1,'重复创建请求');cases.push({name:'保存拒写保留请求，不消费、不续玩',state:summary(s)});await picture('write-failed-retry');
 await page.evaluate(()=>window.__restoreStorage());await control('free-continue');s=await state();assert(s.screen==='playing'&&s.mistakes.remaining===2&&s.mistakes.continueUsed&&s.mistakes.errors===3&&s.combo===0&&s.score===before.score&&JSON.stringify(s.removed)===JSON.stringify(before.removed),'成功恢复不符合机会/现场合同');assert(s.progress.continueData.tutorial.claimed&&!s.progress.continueData.tutorial.eligible,'成功后未claimed');assert(Object.keys(s.progress.continueData.requests).length===1&&s.progress.continueData.requests[requestId].applied,'没有复用原请求或未记兑现');assert((await durable()).continueData.requests[requestId].phase==='granted','grant未持久化');cases.push({name:'写入恢复后同请求成功续玩',state:summary(s)});await picture('claimed-continued');
 await fail(2);s=await state();assert(JSON.stringify(s.controls.map(c=>c.id))==='["restart","levels"]','领取后的二次失败仍有续玩按钮');cases.push({name:'领取后再失败，只剩重开和返回',state:summary(s)});await picture('claimed-second-failure');
 allInputs.push(...await page.evaluate(()=>window.__touchInputs));await page.reload();await ready();await control('start');await fail();s=await state();assert(s.progress.continueData.tutorial.claimed&&s.controls.every(c=>c.id!=='free-continue'&&!c.label.includes('视频')),'重载后重复送免费资格或有假视频入口');cases.push({name:'领取后重载不重复恢复资格，无视频入口',state:summary(s)});await picture('claimed-new-failure');
 await page.setViewportSize({width:320,height:844});await picture('mobile-320-claimed-failure');await page.setViewportSize({width:1280,height:900});await picture('desktop-claimed-failure');
 const inputs=allInputs.concat(await page.evaluate(()=>window.__touchInputs));assert(inputs.every(e=>e.trusted&&e.type==='touch'),'并非真实触摸输入');assert(!errors.length,errors.join('\n'));
 writeFileSync(`${directory}/browser-result.json`,JSON.stringify({chrome:'/usr/bin/google-chrome',mobile:['390×844','320×844'],desktop:'1280×900',method:'真实touchscreen.tap；状态钩子只读，仅Storage边界注入拒写',cases,inputs,pageErrors:errors,video:'按要求不录制',wechatRealDevice:false},null,2));
 console.log(`P1-03浏览器通过：${cases.length}组检查；未领重开/重载保留资格，拒写不消费，同请求恢复成功，领取后失败仅重开/返回；不录视频。`);
}catch(error){if(page){writeFileSync(`${directory}/browser-failure.json`,JSON.stringify(await page.evaluate(()=>window.__game),null,2));await page.screenshot({path:`${directory}/browser-failure.png`});}throw error;}
finally{await context?.close();await browser?.close();server.kill();}
