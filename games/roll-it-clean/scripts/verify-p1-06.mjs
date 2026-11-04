import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {spawn,spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,copyFileSync,statSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const directory='artifacts/commercial/P1-06';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const bundle=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,pickRibbon}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const preview=process.env.ROLL_IT_CLEAN_PREVIEW==='1';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(preview?['preview']:[]),'--host','127.0.0.1','--port','5178','--strictPort'],{stdio:['ignore','pipe','pipe']});
let output='',browser,page,context;const runs=[],pageErrors=[];
const carried=s=>({score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:s.mistakes.errors,remaining:s.mistakes.remaining,continueUsed:s.mistakes.continueUsed});
const legacyKey='roll-it-clean:save:v3',slot='roll-it-clean:save:fixtures:p1-05';
const legacy=JSON.stringify({version:3,bests:{1:600},currentLevel:2,unlockedLevel:2,tutorialDone:true,soundEnabled:false});
function observe(legacy){
 localStorage.setItem('roll-it-clean:save:v3',legacy);
 window.__p106inputs=[];window.__p106writes=[];
 const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){const result=set.call(this,key,value);if(key.startsWith('roll-it-clean:'))window.__p106writes.push({key,value:JSON.parse(value)});return result;};
 document.addEventListener('pointerup',e=>{const s=window.__game;window.__p106inputs.push({time:performance.now(),trusted:e.isTrusted,type:e.pointerType,x:e.clientX,y:e.clientY,stageIndex:s?.stageIndex,screen:s?.screen,score:s?.score,combo:s?.combo,errors:s?.mistakes.errors,opportunities:s?.mistakes.remaining,rolling:s?.rolling});});
}
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error(output)),10000);server.once('error',reject);server.once('exit',code=>reject(Error(`Vite退出${code} ${output}`)));server.stderr.on('data',d=>output+=d);server.stdout.on('data',d=>{output+=d;if(output.includes('http://127.0.0.1:5178/')){clearTimeout(timeout);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const videos=mkdtempSync(join(tmpdir(),'roll-p106-'));
 context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,recordVideo:{dir:videos,size:{width:390,height:844}}});
 await context.addInitScript(observe,legacy);
 const state=p=>p.evaluate(()=>window.__game),control=(p,id)=>p.locator(`#${id}`).tap();
 const wait=(p,predicate,arg)=>p.waitForFunction(predicate,arg,{polling:50});
 function point(s,id){const r=s.ribbons.find(r=>r.id===id);for(const u of [.5,.3,.7,.1,.9])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v),hit=pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y);if(hit?.confirmed&&hit.ribbon.id===id)return {x:s.layout.boardX+p.x*s.layout.boardScale,y:s.layout.boardY+p.y*s.layout.boardScale};}throw Error(`没有可见纸面${id}`);}
 async function tap(p,id){const s=await state(p),q=point(s,id);await p.touchscreen.tap(q.x,q.y);return state(p);}
 async function blocked(p){const s=await state(p);for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{point(s,r.id);}catch{continue;}return tap(p,r.id);}throw Error('没有受阻目标');}
 async function shot(p,name){await p.screenshot({path:`${directory}/${name}.png`});}
 for(const count of [3,2]){
  page=await context.newPage();page.on('pageerror',e=>pageErrors.push(e.message));await page.bringToFront();
  await page.goto(`http://127.0.0.1:5178/?fixture=${count===3?'three':'two'}-stage`);await wait(page,()=>window.__game?.art.status==='ready');
  assert(!(await page.locator('#levels').count()),'fixture被当作主线选关');await control(page,'start');await wait(page,()=>window.__game.screen==='playing');
  const initial=await state(page),beforeRecord=JSON.stringify(initial.whole.progress),steps=[],transitions=[];assert(initial.mistakes.remaining===3,'来源教学盘面错误获得保护');let removedTotal=0;
  // 两个当前合法目标快速连续实触，第二次提交时第一条仍在动画中。
  const firstTwo=initial.available.slice(0,2).map(id=>point(initial,id));
  for(const q of firstTwo){await page.touchscreen.tap(q.x,q.y);removedTotal++;const s=await state(page);steps.push({kind:'tap',stageIndex:s.stageIndex,...carried(s)});}
  let s=await state(page);assert(s.score===300&&s.rolling.length===2,'收卷反馈锁住下一合法目标');
  const fast=await page.evaluate(()=>window.__p106inputs.slice(-2));assert(fast[1].time-fast[0].time<830,'连续卷动采样超过动画窗口');
  for(let stage=0;stage<count;stage++){
   s=await state(page);
   const n=s.ribbons.length;
   for(let step=s.removed.length;step<n;step++){
    if(step===n-1)await shot(page,`${count}-stage-${stage+1}-before`);
    s=await tap(page,s.available[0]);removedTotal++;steps.push({kind:'tap',stageIndex:s.stageIndex,...carried(s)});
    assert(s.score===50*removedTotal*(removedTotal+1)&&s.combo===removedTotal,'跨幕连击/总分被重置');
   }
   if(stage<count-1){
    assert(s.screen==='stage-transition','缺少明确过渡状态');const before=carried(s);assert(s.whole.events.filter(e=>e.type==='level_completed').length===0,'中间幕发了整关完成');assert(JSON.stringify((await state(page)).whole.progress)===beforeRecord,'中间幕写了整关成绩/首通');
    if(stage===0)await shot(page,`${count}-stage-transition`);
    await wait(page,index=>window.__game.screen==='playing'&&window.__game.stageIndex===index,stage+1);s=await state(page);const after=carried(s),changed=Object.keys(before).filter(k=>before[k]!==after[k]);transitions.push({from:stage,to:stage+1,before,after,changed});assert(!changed.length,'切幕丢状态');assert(s.removed.length===0,'旧幕removed污染新幕');await shot(page,`${count}-stage-${stage+2}-after`);
   }
  }
  await wait(page,()=>window.__game.screen==='win');s=await state(page);await shot(page,`${count}-stage-final`);
  assert(s.score===(count===3?7800:4500),'整关分错误');assert(s.whole.events.length===count+1&&s.whole.events.filter(e=>e.type==='level_completed').length===1,'整关完成重复/缺失');assert(s.snapshot?.version===2&&s.snapshot.status==='completed','P1-07终幕回执未保存');assert(await page.evaluate(key=>localStorage.getItem(key),legacyKey)===legacy,'旧主线存档被改写');
  const inputs=await page.evaluate(()=>window.__p106inputs),writes=await page.evaluate(()=>window.__p106writes);assert(inputs.every(i=>i.trusted&&i.type==='touch'),'包含非真实触摸');
  runs.push({fixture:count,steps,transitions,events:s.whole.events,final:carried(s),progress:s.whole.progress,fastPairGapMs:fast[1].time-fast[0].time,inputs,writes,legacyUnchanged:true,snapshot:s.snapshot});
  if(count===3){await page.waitForTimeout(200);const video=page.video();await page.close();const file=await video.path();copyFileSync(file,`${directory}/stage-sequence.webm`);}
  else{
   // 真正跨幕累计1+2错，续玩后通关，最佳分不得下降。
   await control(page,'replay');await blocked(page);
   s=await state(page);for(let i=0;i<3;i++){if(s.removed.length===s.ribbons.length)break;s=await tap(page,s.available[0]);}
   await wait(page,()=>window.__game.screen==='playing'&&window.__game.stageIndex===1);await blocked(page);await page.waitForTimeout(450);await blocked(page);await wait(page,()=>window.__game.screen==='failure');s=await state(page);assert(s.mistakes.errors===3&&s.mistakes.remaining===0,'跨幕1+2错未失败');await shot(page,'cross-stage-failure');const failed=carried(s);
   await control(page,'free-continue');s=await state(page);assert(s.mistakes.remaining===2&&s.mistakes.continueUsed,'续玩名额错误');for(let i=0;i<s.ribbons.length&&s.removed.length<s.ribbons.length;i++)s=await tap(page,s.available[0]);await wait(page,()=>window.__game.screen==='win');s=await state(page);assert(s.whole.progress.bests[s.whole.address.key]===4500&&s.mistakes.stars===1,'低分续玩覆盖了最佳或星级错误');assert(await page.evaluate(key=>localStorage.getItem(key),legacyKey)===legacy,'续玩改写旧主线');runs.push({kind:'cross-stage-failure-continue',failed,final:carried(s),events:s.whole.events,progress:s.whole.progress,inputs:await page.evaluate(()=>window.__p106inputs),writes:await page.evaluate(()=>window.__p106writes),legacyUnchanged:true});
   await page.setViewportSize({width:1280,height:900});await page.waitForTimeout(100);await shot(page,'desktop-final');await page.setViewportSize({width:320,height:844});await control(page,'replay');await control(page,'pause');await shot(page,'mobile-320-pause');await page.close();
  }
 }
 const videoPath=`${directory}/stage-sequence.webm`;
 if(statSync(videoPath).size>=2_000_000){const raw=join(videos,'raw.webm');copyFileSync(videoPath,raw);const encoded=spawnSync('ffmpeg',['-y','-i',raw,'-an','-c:v','libvpx-vp9','-crf','42','-b:v','0',videoPath],{encoding:'utf8'});assert(encoded.status===0,encoded.stderr);}
 assert(statSync(videoPath).size<2_000_000,'录像超过2MB');assert(!pageErrors.length,pageErrors.join('\n'));
 const probe=spawnSync('ffprobe',['-v','quiet','-show_format','-show_streams','-of','json',videoPath],{encoding:'utf8'});
 writeFileSync(`${directory}/stage-state-log.json`,JSON.stringify({source:preview?'build-preview':'vite-dev',runs,pageErrors,transitionMs:240,video:{path:videoPath,bytes:statSync(videoPath).size,probe:JSON.parse(probe.stdout)},wechatRealDevice:false},null,2));
 console.log(`P1-06实触通过：2幕4500、3幕7800；跨幕1+2错失败；续玩后保留最佳；录像${statSync(videoPath).size}字节。`);
}catch(error){if(page&&!page.isClosed()){writeFileSync(`${directory}/browser-failure.json`,JSON.stringify(await page.evaluate(()=>window.__game),null,2));await page.screenshot({path:`${directory}/browser-failure.png`});}throw error;}
finally{await context?.close();await browser?.close();server.kill();}
