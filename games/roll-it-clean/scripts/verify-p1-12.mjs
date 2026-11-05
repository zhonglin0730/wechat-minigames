import{chromium}from'@playwright/test';
import{build}from'esbuild';
import{spawn,spawnSync}from'node:child_process';
import{mkdirSync,writeFileSync,copyFileSync,statSync,mkdtempSync}from'node:fs';
import{tmpdir}from'node:os';
import{join}from'node:path';
const directory=process.env.ROLL_IT_CLEAN_P1_12_OUT??'artifacts/commercial/P1-12';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);},output=(name,value)=>writeFileSync(`${directory}/${name}`,JSON.stringify(value,null,2)+'\n');
const bundle=await build({stdin:{contents:"export * from './src/content/regular-samples';export * from './src/analysis/regular-samples';export * from './src/core/game';export * from './src/core/geometry';export * from './src/core/metrics';export * from './src/render/hit';export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const{regularSamples,exposureAudit,dependencyAudit,shapeSummary,silhouetteSimilarity,validateLevel,solve,auditOrders,measureLevel,available,createHitMap,localPoint,polygonArea,fitBoard,productLayout}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const preview=process.env.ROLL_IT_CLEAN_PREVIEW==='1',port=5183,server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(preview?['preview']:[]),'--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverOutput='',browser,page;const errors=[],runs=[],exposures=[];
const officialKeys=['roll-it-clean:save:v3','roll-it-clean:save:v2','roll-it-clean:records:v1','sound'];
const state=p=>p.evaluate(()=>window.__game);
const compact=s=>({screen:s.screen,label:s.levelLabel,challengeId:s.challengeId,removed:s.removed,score:s.score,combo:s.combo,maxCombo:s.maxCombo,mistakes:s.mistakes,hint:s.hint,tutorial:s.tutorial,feedback:s.feedback,whole:s.whole,snapshot:s.snapshot,diagnostic:s.snapshotDiagnostic});
function canvasProbe(){
 window.__labels=[];window.__headerText=[];window.__completeFrames={};
 const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=callback=>raf(time=>{callback(time);const s=window.__game;if(s?.screen==='stage-transition'&&!window.__completeFrames[s.whole.stageIndex])window.__completeFrames[s.whole.stageIndex]={png:document.querySelector('#game').toDataURL('image/png'),stageIndex:s.whole.stageIndex,screen:s.screen,label:s.levelLabel,removed:[...s.removed]};});
 const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText;
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game'){window.__labels=[];window.__headerText=[];}return clear.apply(this,args);};
 CanvasRenderingContext2D.prototype.fillText=function(...args){if(this.canvas.id==='game'){const label=String(args[0]);window.__labels.push(label);if(/^O[123]\s|^还能卷错/.test(label)){const width=this.measureText(label).width,x=args[1],left=this.textAlign==='center'?x-width/2:this.textAlign==='right'?x-width:x;window.__headerText.push({text:label,left,right:left+width});}}return fill.apply(this,args);};
}
async function attach(p){await p.evaluate(()=>{window.__events=[];for(const type of['pointerdown','pointerup','pointercancel'])document.querySelector('#app').addEventListener(type,e=>{
 const s=window.__game;window.__events.push({type,time:e.timeStamp,trusted:e.isTrusted,pointerType:e.pointerType,x:e.clientX,y:e.clientY,score:s.score,combo:s.combo,errors:s.mistakes.errors,removed:[...s.removed],screen:s.screen,gesture:s.gestures.last});
 if(type==='pointerup'){let ring=document.getElementById('touch-ring');if(!ring){ring=document.createElement('div');ring.id='touch-ring';document.body.append(ring);}Object.assign(ring.style,{position:'fixed',left:`${e.clientX-9}px`,top:`${e.clientY-9}px`,width:'18px',height:'18px',border:'2px solid white',boxShadow:'0 0 0 2px #6f4931',borderRadius:'50%',zIndex:100,pointerEvents:'none'});ring.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'});}
 });});}
async function control(p,id){await p.waitForFunction(id=>{const b=document.getElementById(id);return b&&!b.disabled&&b.getBoundingClientRect().width>0;},id,{polling:50,timeout:30000});const q=await p.evaluate(id=>{const b=document.getElementById(id),r=b.getBoundingClientRect(),c=window.__game.controls.find(c=>c.id===id&&!c.disabled);if(!c)throw Error('DOM/共享控件归属不一致');return{x:r.x+r.width/2,y:r.y+r.height/2};},id);await p.touchscreen.tap(q.x,q.y);}
async function tap(p,id,actions){
 const before=await state(p),map=createHitMap(before.ribbons,new Set(before.removed)),q=map.point(id),point=await p.evaluate(q=>{const s=window.__game,r=document.querySelector('#game').getBoundingClientRect();return{x:r.x+s.layout.boardX+q.x*s.layout.boardScale,y:r.y+s.layout.boardY+q.y*s.layout.boardScale};},q);
 await p.touchscreen.tap(point.x,point.y);const after=await state(p);actions.push({id,point,before:compact(before),after:compact(after)});
 if(before.available.includes(id))assert(after.removed.includes(id)&&after.score===before.score+100*(before.combo+1)&&after.combo===before.combo+1,`${id}合法卷端未即时计分`);
 else assert(after.score===before.score&&after.combo===0&&after.mistakes.errors===before.mistakes.errors+1&&JSON.stringify(after.removed)===JSON.stringify(before.removed),`${id}受阻未按真实规则记录`);
 assert(after.screen!=='failure'&&after.mistakes.remaining>0&&after.mistakes.failed===false,'两次误卷内不应失败');return after;
}
async function text(p,label){await p.waitForFunction(label=>window.__labels.includes(label),label,{polling:20,timeout:30000});}
async function header(p,id,stage){await text(p,`${id} ${stage+1}/2`);const bounds=await p.evaluate(()=>window.__headerText);assert(bounds.length===2&&bounds[0].right+4<=bounds[1].left,'样板编号与误卷机会文字重叠');return bounds;}
async function saveVideo(p,context,name){const video=p.video();await p.close();const raw=await video.path(),file=`${directory}/${name}.webm`;copyFileSync(raw,file);await context.close();let recompressed=false;if(statSync(file).size>=1_800_000){const result=spawnSync('ffmpeg',['-y','-i',raw,'-an','-c:v','libvpx-vp9','-b:v','220k','-crf','40',file],{encoding:'utf8'});assert(result.status===0,result.stderr);recompressed=true;}assert(statSync(file).size<2_000_000,'录像超过2MB');const probe=JSON.parse(spawnSync('ffprobe',['-v','quiet','-show_format','-of','json',file],{encoding:'utf8'}).stdout);return{file,bytes:statSync(file).size,seconds:Number(probe.format.duration),recompressed};}
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(serverOutput)),10000);server.once('error',reject);server.once('exit',code=>reject(Error(`Vite退出${code}: ${serverOutput}`)));server.stderr.on('data',d=>serverOutput+=d);server.stdout.on('data',d=>{serverOutput+=d;if(serverOutput.includes(`http://127.0.0.1:${port}/`)){clearTimeout(timer);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const viewport of[{width:320,height:844},{width:390,height:844},{width:1280,height:900}])for(const sample of regularSamples){
  const name=`${sample.id}-${viewport.width}`,context=await browser.newContext({viewport,deviceScaleFactor:2,isMobile:viewport.width<500,hasTouch:true,recordVideo:{dir:mkdtempSync(join(tmpdir(),'roll-p112-')),size:viewport}});
  await context.addInitScript(keys=>{for(const key of keys)if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({version:3,bests:{1:600,10:9100,20:59500},currentLevel:20,unlockedLevel:20,tutorialDone:true,marker:key}));window.__storageWrites=[];for(const method of ['setItem','removeItem','clear']){const original=Storage.prototype[method];Storage.prototype[method]=function(...args){if(this===localStorage)window.__storageWrites.push({method,key:args[0]??'*'});return original.apply(this,args);};}},officialKeys);
  await context.addInitScript(canvasProbe);const p=page=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${port}/?sample=${sample.id}`);await p.waitForFunction(()=>window.__game?.art.status==='ready');await attach(p);
  const officialBefore=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),officialKeys);await control(p,'start');await text(p,`${sample.id} 1/2`);let s=await state(p);
  assert(s.ribbons.length===(sample.id==='O3'?18:16)&&s.mistakes.remaining===3&&!s.tutorial,'样板身份/正式机会错误');const initial={...compact(s),headerBounds:await header(p,sample.id,0)},actions=[],stages=[],priorEvents=[],priorWrites=[];await p.screenshot({path:`${directory}/${name}-s1-initial.png`});
  await control(p,'hint');s=await state(p);assert(s.hint.used&&s.removed.length===0&&s.score===0,'提示改了规则');
  const wrong=s.ribbons.find(r=>!s.available.includes(r.id)).id;await tap(p,wrong,actions);
  for(let stage=0;stage<2;stage++){
   s=await state(p);assert(s.whole.stageIndex===stage,'幕身份错误');const opening=stage===0?initial:{...compact(s),headerBounds:await header(p,sample.id,stage)};if(stage===1)await p.screenshot({path:`${directory}/${name}-s2-initial.png`});
   if(stage===1){
    const old=stages[0].completed;
    assert(s.score===old.score&&s.combo===old.combo&&s.maxCombo===old.maxCombo&&s.mistakes.errors===1&&s.mistakes.remaining===2&&s.hint.used&&s.removed.length===0,'跨幕重置了累计状态');
    const snapshot=s.snapshot;
    if(sample.id==='O3'&&viewport.width===390){priorEvents.push(...await p.evaluate(()=>window.__events));priorWrites.push(...await p.evaluate(()=>window.__storageWrites));await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');await attach(p);await control(p,'start');s=await state(p);assert(s.screen==='playing'&&s.snapshotDiagnostic.restored&&!s.snapshotDiagnostic.writeBlocked&&JSON.stringify(s.snapshot)===JSON.stringify(snapshot),'第二幕冷恢复失败');output(`${name}-cold-restore.json`,{before:snapshot,after:s.snapshot,challengeId:s.challengeId,restored:s.snapshotDiagnostic});}
    const blocked=sample.id==='O3'?'left-b':s.ribbons.find(r=>!s.available.includes(r.id)).id;s=await tap(p,blocked,actions);if(sample.id==='O3')assert(s.feedback.blocked?.reason==='exit'&&s.feedback.path==='left-b'&&s.feedback.highlighted.includes('cross-gate'),'跨区出口误卷原因不正确');assert(s.mistakes.errors===2&&s.mistakes.remaining===1&&s.combo===0&&s.hint.used,'第二幕误卷未沿用累计机会/提示');
   }
   const n=s.ribbons.length;
   while((s=await state(p)).removed.length<n&&s.whole.stageIndex===stage){assert(s.available.length,'合法局面出现硬死局');await tap(p,s.available[0],actions);}
   if(stage===0){
    await p.waitForFunction(()=>!!window.__completeFrames[0],undefined,{polling:10});const frame=await p.evaluate(()=>window.__completeFrames[0]);assert(frame.stageIndex===0&&frame.removed.length===n,'通关图片不是第一幕真实完成帧');writeFileSync(`${directory}/${name}-s1-completed.png`,Buffer.from(frame.png.split(',')[1],'base64'));delete frame.png;
    const completed=actions.at(-1).after;stages.push({stageIndex:stage,opening,completed,completionFrame:frame});await p.waitForFunction(()=>window.__game.screen==='playing'&&window.__game.whole.stageIndex===1,undefined,{polling:20});
   }else{
    await p.waitForFunction(()=>window.__game.screen==='win',undefined,{polling:20});s=await state(p);await p.screenshot({path:`${directory}/${name}-s2-completed.png`});stages.push({stageIndex:stage,opening,completed:compact(s)});
   }
  }
  s=await state(p);assert(s.mistakes.errors===2&&s.mistakes.remaining===1&&s.mistakes.stars===2&&s.whole.events.map(e=>e.type).join(',')==='stage_completed,stage_completed,level_completed','整关结算/事件错误');assert(s.whole.events.every(e=>e.levelId===sample.id)&&Object.keys(s.progress.bests).length===0&&s.progress.currentLevel===1&&s.progress.unlockedLevel===1,'样板写入正式进度/奖励');
  const officialAfter=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),officialKeys),keys=await p.evaluate(()=>Object.keys(localStorage)),events=[...priorEvents,...await p.evaluate(()=>window.__events)];assert(JSON.stringify(officialBefore)===JSON.stringify(officialAfter),'修改正式存档');assert(keys.every(k=>officialKeys.includes(k)||k.startsWith('roll-it-clean:save:samples:v1.1')),'出现非样板写入');assert(events.filter(e=>e.type==='pointerup').every(e=>e.trusted&&e.pointerType==='touch'),'存在合成输入冒充实触');
  const storageWrites=[...priorWrites,...await p.evaluate(()=>window.__storageWrites)];assert(storageWrites.every(w=>w.key.startsWith('roll-it-clean:save:samples:v1.1')),'出现中途非样板存储写入');const recording=await saveVideo(p,context,name);runs.push({sample:sample.id,viewport,url:`?sample=${sample.id}`,initial,actions,stages,completed:compact(s),coldRestore:sample.id==='O3'&&viewport.width===390,officialStorageUnchanged:true,storageKeys:keys,storageWrites,events,recording});
  for(const stage of sample.stages){const e=exposureAudit(stage.level,Math.min(viewport.width,460),viewport.height);assert(e.minAlongCssPx>=12&&e.minAcrossCssPx>=24&&e.minVisibleFraction>=.5&&e.targets.every(t=>t.ownsPoint),'卷端暴露未达推荐阈值');exposures.push({sample:sample.id,stageId:stage.stageId,...e});}
  console.log(`${name}：实触连续清两幕，跨幕误卷/连击/提示保持，正式档隔离，录像${recording.bytes}字节。`);
 }
 assert(!errors.length,errors.join('\n'));output('browser-result.json',{source:preview?'build-preview':'vite-dev',runs,pageErrors:errors,calibration:'常规约2分钟、自然首尝65%–80%：待 P1-17 / 真人校准',wechatRealDevice:'待真机'});
 output('exposure-audit.json',{method:'全在场卷端裁切是暴露的严格下界；固定fitBoard下，移除只减少上层实体裁切，故覆盖所有合法局面。不是逐状态几何穷举；依赖状态另作完整穷举。',thresholds:{alongCssPx:12,acrossCssPx:24,minVisibleFraction:.5,status:'待样板审阅后固化'},exposures});
 const boards=regularSamples.flatMap(s=>s.stages);output('level-audit.json',boards.map(s=>({stageId:s.stageId,validation:validateLevel(s.level),solution:solve(s.level),orders:auditOrders(s.level),dependencies:dependencyAudit(s.level),shape:shapeSummary(s.level),metrics:measureLevel(s.level)})));
 const pairs=[];for(let i=0;i<boards.length;i++)for(let j=0;j<i;j++){const iou=silhouetteSimilarity(boards[i].level,boards[j].level);assert(iou<.70,'六幕轮廓过于相近');pairs.push({a:boards[i].stageId,b:boards[j].stageId,iou});}output('similarity.json',{method:'96×96联合真实纸面占用；包围盒归一化并取8种旋转/镜像最大IoU；忽略颜色、命名、条序。不证明真人能辨认或喜欢。',warningThreshold:.70,pairs});
 console.log('P1-12：O1/O2/O3 × 320/390/桌面全部通过。');
}catch(error){if(page&&!page.isClosed()){mkdirSync(`${directory}/diagnostics`,{recursive:true});output('diagnostics/browser-failure.json',{error:String(error),state:await state(page),page:await page.evaluate(()=>({url:location.href,visibility:document.visibilityState,controls:document.getElementById('controls')?.innerHTML,labels:window.__labels}))});await page.screenshot({path:`${directory}/diagnostics/browser-failure.png`});}throw error;}
finally{await browser?.close();server.kill();}
