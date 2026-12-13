import {chromium} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {mkdir,writeFile,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
process.on('uncaughtException',error=>{console.error(error.stack);process.exitCode=1;});
const out=process.env.PAPER_BROWSER_OUT||'artifacts/paper-v1/mainline',url=process.env.PAPER_URL||'http://127.0.0.1:4173';await mkdir(out,{recursive:true});
const b=await build({stdin:{contents:`export * from './src/core/storage-game';export * from './src/render/hit';export * from './src/content/tray-main';export {campaignRounds} from './src/content/campaign-rounds';export * from './src/core/progress';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const lastLevel=m.trayMainLevels.length,maxLevel=Number(process.env.MAINLINE_MAX_LEVEL||lastLevel);
assert(Number.isInteger(maxLevel)&&maxLevel>=1&&maxLevel<=lastLevel);
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const checks=[],errors=[];let taps=0;const state=p=>p.evaluate(()=>window.__game);
async function open(width,height){const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.__game?.art.status==='ready');return p;}
async function shot(p,name){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.screenshot({path:`${out}/${name}.png`});}
async function bounds(p){const s=await state(p);for(const c of s.controls){assert(c.x>=0&&c.x+c.w<=360,c.id);assert(c.y*s.viewport.unit>=7,`${c.id} above`);assert((c.y+c.h)*s.viewport.unit<=s.viewport.canvasHeight-7,`${c.id} below`);}assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight),'页面不应出现横向或纵向滚动');}
async function tap(p,id,settle=true){await p.waitForFunction(()=>!window.__game.mainTray?.motion.busy);const s=await state(p),end=m.createHitMap(s.ribbons,new Set(s.removed),44/s.layout.boardScale).point(id);assert(end,`no visible end ${id}`);const box=await p.locator('#game').boundingBox();await p.mouse.click(box.x+s.layout.boardX+end.x*s.layout.boardScale,box.y+s.layout.boardY+end.y*s.layout.boardScale);await p.waitForFunction(id=>window.__game.removed.includes(id)||window.__game.screen==='win',id);taps++;if(settle)await p.waitForFunction(()=>!window.__game.mainTray.motion.busy);}
async function clear(p){const s=await state(p),route=m.createStorageSolver(m.campaignRounds(s.level)[0]).solve(s.removed,s.mainTray.capacity);assert(route);for(const id of route)await tap(p,id);await p.waitForFunction(()=>window.__game.screen==='win');}
const scenario=process.env.MAINLINE_SCENARIO;
assert(!scenario||['viewports','campaign','motion'].includes(scenario),'Unknown MAINLINE_SCENARIO');
try{
 if(!scenario||scenario==='viewports'){
 console.log('checking viewports');
 for(const [width,height] of [[390,844],[320,568],[1280,600]]){
  const p=await open(width,height);await bounds(p);assert.equal(await p.locator('#strategy').count(),0);await shot(p,`home-${width}`);await p.locator('#start').click();await shot(p,`intro-${width}`);
  const backing=await p.locator('#game').evaluate(c=>[c.width,c.height]);
  await p.locator('#app').evaluate(e=>e.style.display='none');await p.waitForTimeout(100);
  assert.deepEqual(await p.locator('#game').evaluate(c=>[c.width,c.height]),backing,'隐藏不能清空有效画布');
  await p.locator('#app').evaluate(e=>e.style.display='');await p.waitForTimeout(100);
  const resumedTime=(await state(p)).elapsedMs;await p.waitForFunction(elapsed=>window.__game.elapsedMs>elapsed,resumedTime);assert((await state(p)).elapsedMs>resumedTime,'恢复尺寸后仍须继续绘帧');
  checks.push({viewport:[width,height],zeroSizeRestoresFrames:true});await p.waitForTimeout(800);
  await p.locator('#pause').click();const elapsed=(await state(p)).elapsedMs;await p.waitForTimeout(400);assert.equal((await state(p)).elapsedMs,elapsed);await bounds(p);await shot(p,`pause-${width}`);
  await p.locator('#resume').click();await p.locator('#expand').click();await bounds(p);await shot(p,`expand-${width}`);await p.locator('#assist-cancel').click();assert.equal((await state(p)).mainTray.capacity,7);
  await p.locator('#expand').click();await p.locator('#assist-confirm').click();assert.equal((await state(p)).mainTray.capacity,8);
  await tap(p,(await state(p)).available[0]);await p.locator('#undo').click();await bounds(p);await shot(p,`undo-${width}`);await p.locator('#assist-confirm').click();assert.deepEqual((await state(p)).removed,[]);
  await p.locator('#pause').click();const savedTime=(await state(p)).elapsedMs;await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');await p.locator('#start').click();assert.equal((await state(p)).mainTray.capacity,8);assert((await state(p)).elapsedMs>=savedTime);await p.locator('#pause').click();await p.locator('#restart').click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('roll-it-clean:save:v3:paper-v4')).mainTray.current.elapsedMs),0);assert.equal((await state(p)).mainTray.capacity,7);
  await p.locator('#shuffle').click();await p.locator('#assist-confirm').click();assert((await state(p)).mainTray.shuffled);assert(!(await p.locator('#shuffle').isEnabled()));
  await p.locator('#pause').click();await p.locator('#restart').click();assert(!(await state(p)).mainTray.shuffled);assert(await p.locator('#shuffle').isEnabled());
  await clear(p);await bounds(p);await shot(p,`win-${width}`);assert.equal((await state(p)).collection.cats.find(c=>c.id==='calico').status,'locked');await p.locator('#next').click();assert.equal((await state(p)).companionCat,'orange');
  await p.locator('#pause').click();await p.locator('#home').click();await p.locator('#cats').click();
  await p.locator('#cats-next').click();await bounds(p);await shot(p,`longline-atlas-${width}`);
  await p.locator('#collection-home').click();await p.locator('#windmill-open').click();await bounds(p);
  await shot(p,`longline-featured-${width}`);await p.locator('#exit').click();
  // 仅视觉对照使用解锁测试档，通关验证另外从新档开始。
  const fixture=await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('roll-it-clean:save:v3:paper-v4'));d.unlockedLevel=20;d.currentLevel=8;d.mainTray.current=null;return d;});await p.addInitScript(data=>localStorage.setItem('roll-it-clean:save:v3:paper-v4',JSON.stringify(data)),fixture);await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');await p.locator('#start').click();await bounds(p);
  const s=await state(p);assert.equal(s.level,8,JSON.stringify({level:s.level,issue:s.snapshotDiagnostic,progress:s.progress.currentLevel,screen:s.screen}));const route=m.createStorageSolver(m.campaignRounds(8)[0]).solve();for(let i=0;i<3;i++)await tap(p,route[i]);await shot(p,`play-${width}`);await p.locator('#pause').click();await shot(p,`pause-board-${width}`);checks.push({viewport:[width,height],controlsInside:true,noSeparateEntry:true,timerPaused:true,expansionResume:true,restartZeroTimer:true,undo:true,mainReward:true});await p.close();console.log(`viewport ${width}×${height} passed`);
 }
 }
 if(!process.env.MAINLINE_QUICK&&(!scenario||scenario==='campaign')){
  const p=await open(390,844);await p.locator('#start').click();for(let n=1;n<=maxLevel;n++){await shot(p,`level-${String(n).padStart(2,'0')}`);await clear(p);const s=await state(p);assert.equal(s.progress.unlockedLevel,Math.min(n+1,lastLevel));assert(s.mainTray.bestTime>=0);if(n===3)assert.equal(s.collection.draw_tickets,0);if(n===8){assert.equal(s.daily.claimed,true);assert.equal(s.collection.draw_tickets,2);checks.push({firstTicket:1,dailyTicket:1});}if(n===5){await p.locator('#reward-place').click();assert.equal((await state(p)).screen,'memorial');await p.locator('#cats').click();}if(n===20){
   assert.equal(await p.locator('#next').textContent(),'和花花一起卷');
   assert(s.collection.draw_tickets>=2);
   await bounds(p);
   const place=p.locator('#reward-place'),recruit=p.locator('#reward-recruit');
   assert(await place.isEnabled());assert(await recruit.isEnabled());
   await shot(p,'clear-20-both-rewards');
   for(const [width,height] of [[320,568],[1280,600]]){
    await p.setViewportSize({width,height});await bounds(p);await shot(p,`clear-20-both-${width}`);
   }
   await p.setViewportSize({width:390,height:844});
   await place.click();assert((await state(p)).sceneDisplay.enabledDecorIds.includes('decor_c1_4'));if((await state(p)).screen==='memorial')await p.locator('#cats').click();
   await recruit.click();assert.equal((await state(p)).screen,'recruitment');
   await p.locator('#recruitment-probability').click();await p.locator('#recruitment').click();
   await p.locator('#cats').click();assert.equal((await state(p)).screen,'win');
   checks.push({chapterRewardsBothUsable:true});
  }checks.push({level:n,mainClear:true,elapsedMs:s.elapsedMs});if([1,5,12,20,40].includes(n))await shot(p,`clear-${n}`);console.log(`main level ${n} cleared`);await p.locator(n===lastLevel?'#roof-table':'#next').click();if(n===20)assert.equal((await state(p)).companionCat,'calico');}
  if(maxLevel===lastLevel){assert.equal((await state(p)).screen,'workbench');await shot(p,'chapter-preview-finish');
  await p.locator('#roof-home').click();assert((await state(p)).daily.claimed);await p.locator('#windmill-open').click();await shot(p,'daily-earned');await p.locator('#exit').click();await p.locator('#memorial').click();await shot(p,'memorial-earned');await p.locator('#cats').click();await p.locator('#levels').click();while(!await p.locator('#level-8').count())await p.locator('#paper-page-prev').click();await p.locator('#level-8').click();
  const level=m.campaignRounds(8)[0],seen=new Set();
  function full(board,path=[]){
   if(m.storageFull(board))return board.undo?path:null;
   const key=board.removed.slice().sort().join(',');
   if(seen.has(key))return;
   seen.add(key);
   for(const r of m.storageAvailable(level,board.removed)){
    if(!m.storageTakeFits(level,board,r.id))continue;
    const found=full(m.storageStep(level,board,{kind:'take',id:r.id}),[...path,r.id]);
    if(found)return found;
   }
  }
  const failure=full(m.emptyStorageBoard());assert(failure);for(const id of failure)await tap(p,id);assert.equal((await state(p)).screen,'deadlock');await shot(p,'deadlock');await p.locator('#undo').click();if(await p.locator('#assist-confirm').count())await p.locator('#assist-confirm').click();assert.equal((await state(p)).screen,'playing');checks.push({dailyAutoGranted:true,deadlockUndo:true});}
  else assert.equal((await state(p)).level,maxLevel+1);await p.close();
 }
 if(!process.env.MAINLINE_QUICK&&(!scenario||scenario==='motion')){
  // 原 captureStream 录制会干扰绘帧；独立上下文录制真实页面，不等待易错过的短相位。
  const motionContext=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'no-preference',recordVideo:{dir:out,size:{width:390,height:844}}}),motion=await motionContext.newPage();motion.setDefaultTimeout(10000);motion.on('pageerror',e=>errors.push(e.message));await motion.goto(url);await motion.waitForFunction(()=>window.__game?.art.status==='ready');await motion.locator('#start').click();
  const video=motion.video();
  await motion.evaluate(()=>{
   window.__paintAfterTap=[];
   window.__phaseFrames={};
   const canvas=document.querySelector('#game');
   document.addEventListener('pointerup',()=>{
    const before=window.__game.removed.length,at=performance.now();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{if(window.__game.removed.length>before)window.__paintAfterTap.push(performance.now()-at);}));
   },true);
   function sample(){
    const s=window.__game,m=s.mainTray?.motion,seen=window.__phaseFrames;
    if(m){
     const keys=[];
     if(s.removed.length<=2&&m.phase==='flying')keys.push('motion-take-'+s.removed.length);
     if(m.pendingPack&&m.phase==='flying')keys.push('motion-pack-flight');
     if(m.phase==='packing')keys.push('motion-gather');
     if(m.phase==='passing')keys.push('motion-pass');
     if(s.catPerformance?.moment==='catch')keys.push('motion-catch');
     for(const key of keys)if(!seen[key])seen[key]=canvas.toDataURL();
    }
    requestAnimationFrame(sample);
   }
   sample();
  });
  await clear(motion);await shot(motion,'motion-win');
  const frames=await motion.evaluate(()=>window.__phaseFrames);
  for(const name of ['motion-take-1','motion-take-2','motion-pack-flight','motion-gather','motion-pass','motion-catch']){
   assert(frames[name],name+' missing, observed '+Object.keys(frames));
   await writeFile(`${out}/${name}.png`,Buffer.from(frames[name].split(',')[1],'base64'));
  }
  const renderWait=await motion.evaluate(()=>window.__paintAfterTap);assert(renderWait.length>=3);
  await motionContext.close();await video.saveAs(`${out}/tray-motion.webm`);
  assert((await stat(`${out}/tray-motion.webm`)).size>2000,'recording has no frames');await video.delete();
  checks.push({actualPageMotionRecorded:true,desktopChromePointerUpToTwoFramesMs:renderWait.map(n=>Math.round(n))});
  const standalone=process.env.PAPER_STANDALONE_PATH||`${out}/play.html`;
  if(!process.env.PAPER_STANDALONE_PATH)execFileSync(process.execPath,['scripts/build-standalone.mjs',standalone],{stdio:'inherit'});
  const offline=await browser.newPage({viewport:{width:390,height:844}});await offline.goto(pathToFileURL(resolve(standalone)).href);await offline.waitForFunction(()=>window.__game?.art.status==='ready');await offline.locator('#start').click();await clear(offline);checks.push({standaloneFirstLevel:true});await offline.close();
 }
 assert.deepEqual(errors,[]);await writeFile(`${out}/browser-checks${scenario?'-'+scenario:process.env.MAINLINE_QUICK?'-quick':''}.json`,JSON.stringify({checks,taps,errors},null,2));console.log(JSON.stringify({checks,taps,errors},null,2));
}finally{await browser.close();}
