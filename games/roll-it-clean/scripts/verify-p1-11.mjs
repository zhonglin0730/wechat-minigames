import{chromium}from'@playwright/test';
import{build}from'esbuild';
import{spawn,spawnSync}from'node:child_process';
import{mkdirSync,writeFileSync,copyFileSync,statSync,mkdtempSync}from'node:fs';
import{tmpdir}from'node:os';
import{join}from'node:path';
const directory='artifacts/commercial/P1-11';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);},output=(name,value)=>writeFileSync(`${directory}/${name}`,JSON.stringify(value,null,2)+'\n');
const bundle=await build({stdin:{contents:"export * from './src/content/tutorial-samples';export * from './src/core/game';export * from './src/core/geometry';export * from './src/core/metrics';export * from './src/render/hit';export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const{tutorialSamples,validateLevel,solve,auditOrders,measureLevel,available,createHitMap,localPoint,polygonArea,fitBoard,productLayout}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const preview=process.env.ROLL_IT_CLEAN_PREVIEW==='1',port=5182,server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(preview?['preview']:[]),'--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverOutput='',browser,page;const errors=[],runs=[],exposures=[];
const officialKeys=['roll-it-clean:save:v3','roll-it-clean:save:v2','roll-it-clean:records:v1','sound'];
const state=p=>p.evaluate(()=>window.__game);
const compact=s=>({screen:s.screen,label:s.levelLabel,challengeId:s.challengeId,removed:s.removed,score:s.score,combo:s.combo,maxCombo:s.maxCombo,mistakes:s.mistakes,hint:s.hint,tutorial:s.tutorial,feedback:s.feedback,whole:s.whole,snapshot:s.snapshot,diagnostic:s.snapshotDiagnostic});
function canvasProbe(){
 window.__labels=[];
 const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText;
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game')window.__labels=[];return clear.apply(this,args);};
 CanvasRenderingContext2D.prototype.fillText=function(...args){if(this.canvas.id==='game')window.__labels.push(String(args[0]));return fill.apply(this,args);};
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
 assert(after.screen!=='failure'&&after.mistakes.remaining===null&&after.mistakes.failed===false,'教学误卷进入失败/有限机会');return after;
}
async function text(p,label){await p.waitForFunction(label=>window.__labels.includes(label),label,{polling:20,timeout:30000});}
function auditSample(sample,viewport){
 const level=sample.stages[0].level,w=Math.min(viewport.width,460),layout=productLayout(w,viewport.height,8,8),fit=fitBoard(level.ribbons,layout.board.w,layout.board.h),scale=fit.boardScale*layout.unit,seen=new Set(),rows=[];
 function visit(removed){const key=[...removed].sort().join(',');if(seen.has(key))return;seen.add(key);const map=createHitMap(level.ribbons,removed,44/scale);
  for(const target of map.targets){const pts=target.exposed.flat().map(p=>localPoint(target.ribbon,p.x,p.y)),along=(Math.max(...pts.map(p=>p.x))-Math.min(...pts.map(p=>p.x)))*scale,across=(Math.max(...pts.map(p=>p.y))-Math.min(...pts.map(p=>p.y)))*scale,fraction=target.exposed.reduce((n,p)=>n+polygonArea(p),0)/target.outline.reduce((n,p)=>n+polygonArea(p),0),point=map.point(target.ribbon.id);
   assert(along>=12&&across>=24&&fraction>=.5,`${sample.id}/${target.ribbon.id}卷端暴露不足`);assert(map.pick(point.x,point.y)?.ribbon.id===target.ribbon.id,'实际卷端归属不明确');rows.push({removed:[...removed],id:target.ribbon.id,available:available(level,removed).some(r=>r.id===target.ribbon.id),alongCssPx:along,acrossCssPx:across,visibleFraction:fraction,point});
  }for(const r of available(level,removed))visit(new Set(removed).add(r.id));
 }visit(new Set());return{sample:sample.id,viewport,canvasWidth:w,scale,states:seen.size,minAlongCssPx:Math.min(...rows.map(r=>r.alongCssPx)),minAcrossCssPx:Math.min(...rows.map(r=>r.acrossCssPx)),minVisibleFraction:Math.min(...rows.map(r=>r.visibleFraction)),rows};
}
async function saveVideo(p,context,name){const video=p.video();await p.close();const raw=await video.path(),file=`${directory}/${name}.webm`;copyFileSync(raw,file);await context.close();let recompressed=false;if(statSync(file).size>=1_800_000){const result=spawnSync('ffmpeg',['-y','-i',raw,'-an','-c:v','libvpx-vp9','-b:v','220k','-crf','40',file],{encoding:'utf8'});assert(result.status===0,result.stderr);recompressed=true;}assert(statSync(file).size<2_000_000,'录像超过2MB');const probe=JSON.parse(spawnSync('ffprobe',['-v','quiet','-show_format','-of','json',file],{encoding:'utf8'}).stdout);return{file,bytes:statSync(file).size,seconds:Number(probe.format.duration),recompressed};}
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(serverOutput)),10000);server.once('error',reject);server.once('exit',code=>reject(Error(`Vite退出${code}: ${serverOutput}`)));server.stderr.on('data',d=>serverOutput+=d);server.stdout.on('data',d=>{serverOutput+=d;if(serverOutput.includes(`http://127.0.0.1:${port}/`)){clearTimeout(timer);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const viewport of[{width:320,height:844},{width:390,height:844},{width:1280,height:900}])for(const sample of tutorialSamples){
  const name=`${sample.id}-${viewport.width}`,context=await browser.newContext({viewport,deviceScaleFactor:2,isMobile:viewport.width<500,hasTouch:true,recordVideo:{dir:mkdtempSync(join(tmpdir(),'roll-p111-')),size:viewport}});
  await context.addInitScript(keys=>{for(const key of keys)if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({version:3,bests:{1:600,10:9100,20:59500},currentLevel:20,unlockedLevel:20,tutorialDone:true,marker:key}));},officialKeys);
  await context.addInitScript(canvasProbe);const p=page=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${port}/?sample=${sample.id}`);await p.waitForFunction(()=>window.__game?.art.status==='ready');await attach(p);
  const officialBefore=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),officialKeys);await control(p,'start');await text(p,`${sample.id} · 教学`);let s=await state(p);assert(s.tutorial&&s.ribbons.length===(sample.id==='T1'?3:6),'样板身份/首次引导错误');const initial=compact(s),actions=[];
  await p.screenshot({path:`${directory}/${name}-initial.png`});const choices=[...s.available];await control(p,'hint');s=await state(p);assert(s.hint.used&&JSON.stringify(s.available)===JSON.stringify(choices)&&s.score===0&&s.removed.length===0,'提示改了规则或强制路线');const alternative=sample.id==='T1'?'free':'free-upper';assert(s.hint.target!==alternative&&s.available.includes(alternative),'缺少提示以外的合法入口');await tap(p,alternative,actions);
  s=await tap(p,sample.id==='T1'?'lower':'diagonal',actions);assert(s.feedback.blocked?.reason==='covered'&&s.feedback.highlighted.includes('cover')&&!s.feedback.path,'受压原因错误');await text(p,'还被压着');await p.screenshot({path:`${directory}/${name}-covered.png`});
  await tap(p,'cover',actions);await tap(p,sample.id==='T1'?'lower':'diagonal',actions);
  if(sample.id==='T2'){s=await tap(p,'outlet',actions);assert(s.feedback.blocked?.reason==='exit'&&s.feedback.path==='outlet'&&s.feedback.highlighted.includes('gate'),'出口原因/虚线/高亮错误');await text(p,'出口被挡住了');await p.screenshot({path:`${directory}/${name}-exit.png`});await tap(p,'gate',actions);await tap(p,'outlet',actions);await tap(p,'free-lower',actions);}
  await p.waitForFunction(()=>window.__game.screen==='win',undefined,{polling:20});s=await state(p);const expectedErrors=sample.id==='T1'?1:2;assert(s.mistakes.errors===expectedErrors&&s.mistakes.stars===2&&s.removed.length===s.ribbons.length,'教学结算错误');assert(s.whole.events.every(e=>e.levelId===sample.id&&e.opportunities===null)&&Object.keys(s.progress.bests).length===0&&s.progress.continueData.tutorial.eligible===false,'串入正式成绩/续玩资格');await p.screenshot({path:`${directory}/${name}-completed.png`});
  const completed=compact(s),events=await p.evaluate(()=>window.__events),savedSnapshot=s.snapshot,savedWhole=s.progress.wholeProgress;
  await p.reload();await p.waitForFunction(()=>!!window.__game);await attach(p);await control(p,'start');s=await state(p);assert(s.screen==='win'&&JSON.stringify(s.snapshot)===JSON.stringify(savedSnapshot)&&JSON.stringify(s.progress.wholeProgress)===JSON.stringify(savedWhole),'完成快照冷恢复失败或重复发事件');events.push(...await p.evaluate(()=>window.__events));
  const officialAfter=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),officialKeys),keys=await p.evaluate(()=>Object.keys(localStorage));assert(JSON.stringify(officialBefore)===JSON.stringify(officialAfter),'修改正式存档');assert(keys.every(k=>officialKeys.includes(k)||k.startsWith('roll-it-clean:save:samples:v1.1')),'出现非样板写入');assert(events.filter(e=>e.type==='pointerup').every(e=>e.trusted&&e.pointerType==='touch'),'存在合成输入冒充实触');
  const recording=await saveVideo(p,context,name);runs.push({sample:sample.id,viewport,url:`?sample=${sample.id}`,initial,actions,completed,restored:compact(s),officialStorageUnchanged:true,storageKeys:keys,events,recording});exposures.push(auditSample(sample,viewport));console.log(`${name} 实触通过：提示可选其他入口，${expectedErrors}次误卷不失败，连续清空/冷恢复/正式档隔离。`);
 }
 assert(!errors.length,errors.join('\n'));output('browser-result.json',{source:preview?'build-preview':'vite-dev',runs,pageErrors:errors,calibration:'30–60秒与自然首尝≥90%：待真人校准',wechatRealDevice:'待真机'});output('exposure-audit.json',{method:'真实卷端曲线减去上层实体；穷举每个合法状态，检查每个在场卷端，不以纸面中心代替',thresholds:{alongCssPx:12,acrossCssPx:24,minVisibleFraction:.5,status:'按推荐阈值自查；待样板审阅后固化'},exposures});output('level-audit.json',tutorialSamples.map(s=>({id:s.id,stageId:s.stages[0].stageId,validation:validateLevel(s.stages[0].level),solution:solve(s.stages[0].level),orders:auditOrders(s.stages[0].level),metrics:measureLevel(s.stages[0].level)})));console.log('P1-11：T1/T2 × 320/390/桌面，真实卷端输入与推荐暴露阈值全部通过。');
}catch(error){if(page&&!page.isClosed()){mkdirSync(`${directory}/diagnostics`,{recursive:true});output('diagnostics/browser-failure.json',{error:String(error),state:await state(page),page:await page.evaluate(()=>({url:location.href,visibility:document.visibilityState,controls:document.getElementById('controls')?.innerHTML,labels:window.__labels}))});await page.screenshot({path:`${directory}/diagnostics/browser-failure.png`});}throw error;}
finally{await browser?.close();server.kill();}
