import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {spawn,spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,copyFileSync,statSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const directory=process.env.ROLL_IT_CLEAN_P1_15_OUT??'artifacts/commercial/P1-15';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);},output=(name,value)=>writeFileSync(`${directory}/${name}`,JSON.stringify(value,null,2)+'\n');
const bundle=await build({stdin:{contents:"export * from './src/content/calm-samples';export * from './src/content/playable-samples';export * from './src/analysis/calm-samples';export * from './src/analysis/challenge-samples';export * from './src/analysis/midgame-samples';export * from './src/analysis/regular-samples';export * from './src/core/game';export * from './src/core/metrics';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const {calmSamples,playableSamples,consecutiveClearMetrics,freeTailWitness,reasonAudit,combAudit,shortReleaseWitness,exposureAudit,dependencyAudit,shapeSummary,silhouetteSimilarity,validateLevel,solve,auditOrders,measureLevel,createHitMap,obstruction}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const preview=process.env.ROLL_IT_CLEAN_PREVIEW==='1',port=5186,server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(preview?['preview']:[]),'--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverOutput='',browser,page;const errors=[],runs=[],exposures=[],videoDirectories=[];
const officialKeys=['roll-it-clean:save:v3','roll-it-clean:save:v2','roll-it-clean:records:v1','sound'];
const state=p=>p.evaluate(()=>window.__game);
const screenshot=(p,path)=>p.screenshot({path,style:'#touch-ring{visibility:hidden}'});
const compact=s=>({screen:s.screen,label:s.levelLabel,challengeId:s.challengeId,removed:s.removed,score:s.score,combo:s.combo,maxCombo:s.maxCombo,mistakes:s.mistakes,hint:s.hint,whole:s.whole,continueLedger:s.progress.continueData,snapshot:s.snapshot,diagnostic:s.snapshotDiagnostic});
function canvasProbe(){
 window.__labels=[];window.__headerText=[];window.__completeFrames={};
 const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=callback=>raf(time=>{callback(time);const s=window.__game;if(s?.screen==='stage-transition'&&!window.__completeFrames[s.whole.stageIndex])window.__completeFrames[s.whole.stageIndex]={png:document.querySelector('#game').toDataURL('image/png'),stageIndex:s.whole.stageIndex,screen:s.screen,label:s.levelLabel,removed:[...s.removed]};});
 const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText;
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game'){window.__labels=[];window.__headerText=[];}return clear.apply(this,args);};
 CanvasRenderingContext2D.prototype.fillText=function(...args){if(this.canvas.id==='game'){const label=String(args[0]);window.__labels.push(label);if(/^R[12]\s|^还能卷错/.test(label)){const width=this.measureText(label).width,x=args[1],left=this.textAlign==='center'?x-width/2:this.textAlign==='right'?x-width:x;window.__headerText.push({text:label,left,right:left+width});}}return fill.apply(this,args);};
}
async function attach(p){await p.evaluate(()=>{window.__events=[];for(const type of ['pointerdown','pointerup','pointercancel'])document.querySelector('#app').addEventListener(type,e=>{
 const s=window.__game;window.__events.push({type,time:e.timeStamp,trusted:e.isTrusted,pointerType:e.pointerType,x:e.clientX,y:e.clientY,score:s.score,combo:s.combo,errors:s.mistakes.errors,removed:[...s.removed],screen:s.screen,gesture:s.gestures.last});
 if(type==='pointerup'){let ring=document.getElementById('touch-ring');if(!ring){ring=document.createElement('div');ring.id='touch-ring';document.body.append(ring);}Object.assign(ring.style,{position:'fixed',left:`${e.clientX-9}px`,top:`${e.clientY-9}px`,width:'18px',height:'18px',border:'2px solid white',boxShadow:'0 0 0 2px #6f4931',borderRadius:'50%',zIndex:100,pointerEvents:'none'});ring.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'});}
 });});}
async function control(p,id){
 await p.waitForFunction(id=>{const b=document.getElementById(id);return b&&!b.disabled&&b.getBoundingClientRect().width>0;},id,{polling:50,timeout:30000});
 const point=await p.evaluate(id=>{const b=document.getElementById(id),r=b.getBoundingClientRect(),c=window.__game.controls.find(c=>c.id===id&&!c.disabled);if(!c)throw Error('DOM/共享控件归属不一致');return{x:r.x+r.width/2,y:r.y+r.height/2};},id);await p.touchscreen.tap(point.x,point.y);
}
async function tap(p,id,actions){
 const before=await state(p),map=createHitMap(before.ribbons,new Set(before.removed)),q=map.point(id),point=await p.evaluate(q=>{const s=window.__game,r=document.querySelector('#game').getBoundingClientRect();return{x:r.x+s.layout.boardX+q.x*s.layout.boardScale,y:r.y+s.layout.boardY+q.y*s.layout.boardScale};},q);
 await p.touchscreen.tap(point.x,point.y);const after=await state(p),successful=before.available.includes(id),reason=obstruction({id:1400,ribbons:before.ribbons},id,new Set(before.removed));
 actions.push({stageId:before.snapshot.whole.stageId,id,successful,availableBefore:before.available,availableAfter:after.available,point,reason:{covered:reason.covered.map(r=>r.id),exit:reason.path.map(r=>r.id)},before:compact(before),after:compact(after)});
 if(successful)assert(after.removed.includes(id)&&after.score===before.score+100*(before.combo+1)&&after.combo===before.combo+1,`${id}合法卷端未即时按真实连击计分`);
 else{assert(after.feedback.blocked?.reason===(reason.covered.length?(reason.path.length?'both':'covered'):'exit'),'误卷原因与真实阻挡不符');assert(after.score===before.score&&after.combo===0&&after.mistakes.errors===before.mistakes.errors+1&&JSON.stringify(after.removed)===JSON.stringify(before.removed),`${id}受阻未按真实规则记录`);}
 return after;
}
async function header(p,id,stage,count){await p.waitForFunction(label=>window.__labels.includes(label),`${id} ${stage+1}/${count}`,{polling:20,timeout:30000});const bounds=await p.evaluate(()=>window.__headerText);assert(bounds.length===2&&bounds[0].right+4<=bounds[1].left,'样板编号与误卷机会文字重叠');return bounds;}
async function contextFor(viewport){const dir=mkdtempSync(join(tmpdir(),'roll-p115-video-'));videoDirectories.push(dir);const context=await browser.newContext({viewport,deviceScaleFactor:2,isMobile:viewport.width<500,hasTouch:true,recordVideo:{dir,size:viewport}});
 await context.addInitScript(keys=>{for(const key of keys)if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({version:3,bests:{1:600,20:59500},currentLevel:20,unlockedLevel:20,tutorialDone:true,marker:key}));window.__storageWrites=[];for(const method of ['setItem','removeItem','clear']){const original=Storage.prototype[method];Storage.prototype[method]=function(...args){if(this===localStorage)window.__storageWrites.push({method,key:args[0]??'*'});return original.apply(this,args);};}},officialKeys);await context.addInitScript(canvasProbe);return context;
}
async function open(context,id){const p=page=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${port}/?sample=${id}`);await p.waitForFunction(()=>window.__game?.art.status==='ready');await attach(p);await control(p,'start');return p;}
async function saveVideo(p,context,name){
 const video=p.video();await p.close();const raw=await video.path(),file=`${directory}/${name}.webm`;copyFileSync(raw,file);await context.close();let recompressed=false;
 if(statSync(file).size>=1_800_000){const result=spawnSync('ffmpeg',['-y','-i',raw,'-an','-c:v','libvpx-vp9','-b:v','220k','-crf','40',file],{encoding:'utf8'});assert(result.status===0,result.stderr);recompressed=true;}
 assert(statSync(file).size<2_000_000,'录像超过2MB');const probe=JSON.parse(spawnSync('ffprobe',['-v','quiet','-show_format','-of','json',file],{encoding:'utf8'}).stdout);return{file,bytes:statSync(file).size,seconds:Number(probe.format.duration),recompressed};
}
async function failAndContinue(p,actions){
 const initial=await state(p),blocked=initial.ribbons.filter(r=>!initial.available.includes(r.id)).slice(0,3);assert(blocked.length===3,'没有足够的真实判断点');for(const r of blocked)await tap(p,r.id,actions);
 let s=await state(p);assert(s.screen==='failure'&&s.mistakes.errors===3&&s.mistakes.remaining===0,'正式三次误卷未失败');await control(p,'free-continue');s=await state(p);
 assert(s.screen==='playing'&&s.mistakes.remaining===2&&s.mistakes.continueUsed&&s.mistakes.errors===3&&s.challengeId===initial.challengeId&&s.hint.used,'唯一续玩未按原挑战恢复2次或重置了提示');const grants=Object.values(s.progress.continueData.requests).filter(r=>r.phase==='granted');assert(grants.length===1&&grants[0].applied,'续玩没有唯一兑付凭证');return compact(s);
}
async function clearStage(p,actions){const initial=await state(p),index=initial.whole.stageIndex,n=initial.ribbons.length;let s=initial;while(s.whole.stageIndex===index&&s.removed.length<n){assert(s.available.length,'真实输入出现硬死局');s=await tap(p,s.available.at(-1),actions);}return s;}
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(serverOutput)),10000);server.once('error',reject);server.once('exit',code=>reject(Error(`Vite退出${code}: ${serverOutput}`)));server.stderr.on('data',d=>serverOutput+=d);server.stdout.on('data',d=>{serverOutput+=d;if(serverOutput.includes(`http://127.0.0.1:${port}/`)){clearTimeout(timer);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}])for(const sample of calmSamples){
  const name=`${sample.id}-${viewport.width}`,count=sample.stages.length,context=await contextFor(viewport),p=await open(context,sample.id);
  const officialBefore=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),officialKeys),first=await state(p),actions=[],stages=[],priorEvents=[],priorWrites=[];
  assert(!first.tutorial&&first.mistakes.remaining===3,'舒缓样板误用教学保护');let continued;
  for(let stage=0;stage<count;stage++){
   let s=await state(p);assert(s.whole.stageIndex===stage,'幕身份错误');const opening={...compact(s),headerBounds:await header(p,sample.id,stage,count)};await screenshot(p,`${directory}/${name}-s${stage+1}-initial.png`);
   if(stage===0){await control(p,'hint');continued=await failAndContinue(p,actions);}
   else{const old=stages[stage-1].completed;assert(s.score===old.score&&s.combo===old.combo&&s.maxCombo===old.maxCombo&&s.mistakes.errors===old.mistakes.errors&&s.mistakes.remaining===old.mistakes.remaining&&s.hint.used&&s.mistakes.continueUsed&&s.removed.length===0,'跨幕重置了误卷/机会/连击/提示/续玩');assert(JSON.stringify(s.progress.continueData)===JSON.stringify(old.continueLedger),'跨幕刷新了唯一续玩凭证');}
   if(sample.id==='R2'&&stage===1){
    const free=freeTailWitness(sample.stages[stage].level,'release',7);assert(free&&free.before.length===0&&free.newlyReleased.length===7&&free.tailSize===9,'第二幕没有一次短释放→整片自由尾段');
    s=await tap(p,'ray-3',actions);assert(s.feedback.blocked?.reason==='exit'&&s.mistakes.errors===4&&s.mistakes.remaining===1,'出口判断点被舒缓宽免');await p.waitForFunction(()=>window.__labels.includes('出口被挡住了'));await screenshot(p,`${directory}/${name}-short-release-exit.png`);
    s=await tap(p,free.connector,actions);assert(s.available.length===9&&free.tail.every(id=>s.available.includes(id))&&s.combo===1,'共享出口没有真实解开整片');await screenshot(p,`${directory}/${name}-free-tail.png`);
    if(viewport.width===390){
     const snapshot=s.snapshot,ledger=s.progress.continueData;priorEvents.push(...await p.evaluate(()=>window.__events));priorWrites.push(...await p.evaluate(()=>window.__storageWrites));await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');await attach(p);await control(p,'start');s=await state(p);const writes=await p.evaluate(()=>window.__storageWrites);
     assert(s.snapshotDiagnostic.restored&&!s.snapshotDiagnostic.writeBlocked&&JSON.stringify(s.snapshot)===JSON.stringify(snapshot)&&JSON.stringify(s.progress.continueData)===JSON.stringify(ledger)&&writes.length===0,'冷恢复刷新了现场/续玩或回放了写入');output('cold-restore.json',{sample:sample.id,viewport,before:snapshot,after:s.snapshot,ledger,diagnostic:s.snapshotDiagnostic,writesBeforeNextInput:writes});
    }
    const tail=[free.newlyReleased.at(-1),...free.tail.filter(id=>id!==free.newlyReleased.at(-1)).reverse()];for(const id of tail)await tap(p,id,actions);
   }
   const completed=compact(await clearStage(p,actions));
   if(stage<count-1){
    await p.waitForFunction(i=>!!window.__completeFrames[i],stage,{polling:10});const frame=await p.evaluate(i=>window.__completeFrames[i],stage);assert(frame.stageIndex===stage&&frame.removed.length===sample.stages[stage].level.ribbons.length,'逐幕完成帧身份不符');writeFileSync(`${directory}/${name}-s${stage+1}-completed.png`,Buffer.from(frame.png.split(',')[1],'base64'));delete frame.png;stages.push({stageId:sample.stages[stage].stageId,opening,completed,completionFrame:frame});await p.waitForFunction(i=>window.__game.screen==='playing'&&window.__game.whole.stageIndex===i,stage+1,{polling:20});
   }else{await p.waitForFunction(()=>window.__game.screen==='win',undefined,{polling:20});await screenshot(p,`${directory}/${name}-s${stage+1}-completed.png`);stages.push({stageId:sample.stages[stage].stageId,opening,completed:compact(await state(p))});}
  }
  const s=await state(p),expectedErrors=sample.id==='R1'?3:4;assert(s.mistakes.errors===expectedErrors&&s.mistakes.remaining===5-expectedErrors&&s.mistakes.continueUsed&&s.whole.events.length===count+1&&s.whole.events.every(e=>e.levelId===sample.id),'整关结算/唯一续玩或事件错误');assert(s.score===(sample.id==='R1'?7800:11000)&&s.combo===(sample.id==='R1'?12:10),'未按跨幕真实连击计分');assert(Object.keys(s.progress.bests).length===0&&s.progress.currentLevel===1&&s.progress.unlockedLevel===1,'样板写入正式进度');
  const officialAfter=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),officialKeys),storageWrites=[...priorWrites,...await p.evaluate(()=>window.__storageWrites)],events=[...priorEvents,...await p.evaluate(()=>window.__events)];assert(JSON.stringify(officialBefore)===JSON.stringify(officialAfter),'修改正式存档');assert(storageWrites.length&&storageWrites.every(w=>w.key.startsWith('roll-it-clean:save:samples:v1.1')),'出现非样板存储写入');assert(events.filter(e=>e.type==='pointerup').every(e=>e.trusted&&e.pointerType==='touch'),'合成事件冒充实触');
  const stageMetrics=stages.map(stage=>({stageId:stage.stageId,...consecutiveClearMetrics(actions.filter(a=>a.stageId===stage.stageId))}));assert(stageMetrics.every(m=>m.successfulClears===sample.stages.find(s=>s.stageId===m.stageId).level.ribbons.length),'连卷指标漏掉真实移除');
  const recording=await saveVideo(p,context,name);runs.push({sample:sample.id,viewport,url:`?sample=${sample.id}`,actions,stages,continued,completed:compact(s),coldRestore:sample.id==='R2'&&viewport.width===390,officialStorageUnchanged:true,storageWrites,events,stageMetrics,recording});console.log(`${name}：实触清完${count}幕，3错失败→一次续玩→通关，录像${recording.bytes}字节。`);
  for(const stage of sample.stages){const e=exposureAudit(stage.level,Math.min(viewport.width,460),viewport.height);assert(e.minAlongCssPx>=12&&e.minAcrossCssPx>=24&&e.minVisibleFraction>=.5&&e.targets.every(t=>t.ownsPoint),'卷端暴露不足');exposures.push({sample:sample.id,stageId:stage.stageId,...e});}
 }
 const viewport={width:390,height:844},quotaContext=await contextFor(viewport),p=await open(quotaContext,'R2'),actions=[];await control(p,'hint');const granted=await failAndContinue(p,actions);await clearStage(p,actions);await p.waitForFunction(()=>window.__game.screen==='playing'&&window.__game.whole.stageIndex===1,{polling:20});
 let s=await state(p);const quotaBefore=compact(s),wrong=s.ribbons.filter(r=>!s.available.includes(r.id)).slice(0,2);for(const r of wrong)await tap(p,r.id,actions);s=await state(p);assert(s.screen==='failure'&&s.mistakes.errors===5&&s.mistakes.remaining===0&&s.mistakes.continueUsed&&!s.mistakes.canContinue&&!s.controls.some(c=>c.id==='free-continue')&&Object.keys(s.progress.continueData.requests).length===1,'跨幕后刷新了续玩名额');await p.screenshot({path:`${directory}/R2-quota-spent-second-stage.png`});const quotaState=compact(s),quotaControls=s.controls,quotaEvents=await p.evaluate(()=>window.__events),quotaRecording=await saveVideo(p,quotaContext,'R2-390-refailure');output('quota-regression.json',{source:preview?'build-preview':'vite-dev',granted,beforeFinalFailure:quotaBefore,after:quotaState,controls:quotaControls,actions,events:quotaEvents,recording:quotaRecording});
 assert(!errors.length,errors.join('\n'));output('browser-result.json',{source:preview?'build-preview':'vite-dev',runs,pageErrors:errors,quotaRegression:'quota-regression.json',calibration:'约1–2分钟、自愿再开：待校准；人工误卷和自动化操作不是真人数据',wechatRealDevice:'待真机'});
 output('consecutive-clears.json',{method:'同一幕内相邻两次成功移除（中间误卷或切幕断开）构成一对；后一次目标在前一次移除之前已经available计1。分母eligiblePairs；0对时ratio=null。输入取真实触摸，恢复不生成输入；这是可连续清理的结构/操作代理，不等于真人连击率、时间或主动继续率。',runs:runs.map(r=>({sample:r.sample,viewport:r.viewport,stages:r.stageMetrics})),freeTail:runs.filter(r=>r.sample==='R2').map(r=>({viewport:r.viewport,...consecutiveClearMetrics(r.actions.filter(a=>a.stageId==='R2-s2'&&a.successful&&a.id!=='release'))}))});
 output('exposure-audit.json',{method:'全在场卷端实体暴露下界；固定fitBoard，移除只减少裁切，涵盖所有合法局面；不是逐状态几何穷举。',thresholds:{alongCssPx:12,acrossCssPx:24,minVisibleFraction:.5,status:'待样板审阅后固化'},exposures});
 const boards=calmSamples.flatMap(s=>s.stages),oldBoards=playableSamples.slice(0,10).flatMap(s=>s.stages);
 output('level-audit.json',boards.map(s=>({stageId:s.stageId,validation:validateLevel(s.level),solution:solve(s.level),orders:auditOrders(s.level),dependencies:dependencyAudit(s.level),shape:shapeSummary(s.level),metrics:measureLevel(s.level),reasons:reasonAudit(s.level),comb:combAudit(s.level),shortRelease:shortReleaseWitness(s.level),freeTail:s.stageId==='R2-s2'?freeTailWitness(s.level,'release',7):null})));
 const pairs=[];for(let i=0;i<boards.length;i++)for(const other of [...oldBoards,...boards.slice(0,i)]){const iou=silhouetteSimilarity(boards[i].level,other.level);assert(iou<.70,'新幕或对T/O/M/C轮廓过于相似');pairs.push({a:boards[i].stageId,b:other.stageId,iou});}assert(pairs.length===63&&boards.every(s=>!combAudit(s.level).dominantSpines.length),'相似度覆盖不足或仍有主梳骨');output('similarity.json',{method:'沿用96×96联合纸面、包围盒归一化、8向旋转/镜像最大IoU；另检查主梳骨。数值不证明真人一眼辨形或喜欢。',warningThreshold:.70,pairs,oldCombs:oldBoards.map(s=>({stageId:s.stageId,...combAudit(s.level)}))});console.log('P1-15：三幕×三尺寸实触、短释放/自由尾段/冷恢复、跨幕续玩耗尽、连卷指标及63对相似度通过。');
}catch(error){if(page&&!page.isClosed()){mkdirSync(`${directory}/diagnostics`,{recursive:true});output('diagnostics/browser-failure.json',{error:String(error),state:await state(page),labels:await page.evaluate(()=>window.__labels)});await page.screenshot({path:`${directory}/diagnostics/browser-failure.png`});}throw error;}
finally{await browser?.close();server.kill();for(const dir of videoDirectories)rmSync(dir,{recursive:true,force:true});}
