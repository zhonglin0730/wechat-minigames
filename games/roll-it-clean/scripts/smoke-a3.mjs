// 工程冒烟：真实 Chrome 的触摸输入链。不是自然玩家，不用于难度结论。
import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {analyzeA3,jsonRows,writeAnalysis} from './analyze-a3.mjs';
const out='artifacts/paper-v1/mainline/a3-playtest/smoke',url=process.env.A3_URL??'http://127.0.0.1:4183';
await mkdir(out,{recursive:true});
const compiled=await build({stdin:{contents:"export {visibleEndPoint} from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {visibleEndPoint}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const checks=[],errors=[];
async function shot(page,name){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.screenshot({path:`${out}/${name}.png`});}
try{
 for(const [width,height] of [[320,568],[390,844],[1280,600]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,deviceScaleFactor:1,acceptDownloads:true});
  const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));
  // 没有参数：没有记录 UI、存储写入与模块请求。
  const requests=[];page.on('request',r=>requests.push(r.url()));await page.goto(url);await page.waitForFunction(()=>window.__game?.art.status==='ready');
  assert.equal(await page.locator('#a3-export').count(),0);assert(!requests.some(u=>u.includes('a3-recorder')));
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('a3:')).length),0);
  // 旧档探针必须在 fresh 时清掉，避免 paper-v2 迁移造成假空档。
  await page.evaluate(()=>{localStorage.setItem('roll-it-clean:save:v3:paper-v3','bad');localStorage.setItem('roll-it-clean:save:v3:paper-v2','bad');localStorage.setItem('unrelated','keep');});
  await page.goto(`${url}/?a3=TOOL${width}&fresh=1&a3kind=tool`);await page.waitForFunction(()=>window.__game?.art.status==='ready');
  assert(!page.url().includes('fresh='));assert.equal(await page.evaluate(()=>localStorage.getItem('unrelated')),'keep');
  assert.equal(await page.evaluate(()=>window.__game.progress.currentLevel),1);assert.equal(await page.evaluate(()=>window.__game.snapshotDiagnostic.writeBlocked),false);
  await shot(page,`home-${width}`);await page.locator('#start').tap();
  await page.waitForFunction(()=>window.__game.screen==='playing');
  assert.equal(await page.evaluate(()=>window.__game.level),1);assert.deepEqual(await page.evaluate(()=>window.__game.removed),[]);
  assert(await page.locator('#a3-export').isHidden());await shot(page,`level1-${width}`);
  await page.locator('#pause').tap();await page.waitForFunction(()=>!document.getElementById('a3-export').hidden);
  await shot(page,`pause-${width}`);await page.locator('#resume').tap();
  let touch=0;await page.evaluate(()=>document.getElementById('game').addEventListener('pointerdown',e=>{window.__lastPointer=e.pointerType;}));
  for(let i=0;i<3;i++){
    await page.waitForFunction(()=>!window.__game.mainTray.motion.busy);
    const s=await page.evaluate(()=>window.__game),id=s.available[0],point=visibleEndPoint(s.ribbons,new Set(s.removed),id),box=await page.locator('#game').boundingBox();assert(point);
    await page.touchscreen.tap(box.x+s.layout.boardX+point.x*s.layout.boardScale,box.y+s.layout.boardY+point.y*s.layout.boardScale);
    assert.equal(await page.evaluate(()=>window.__lastPointer),'touch');touch++;
    assert((await page.evaluate(()=>window.__game.removed)).includes(id));
  }
  await page.waitForFunction(()=>window.__game.screen==='win');
  await shot(page,`clear1-${width}`);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight);assert.equal(overflow,false);
  assert(await page.locator('#a3-export').isHidden());await page.locator('#home').tap();await page.waitForFunction(()=>!document.getElementById('a3-export').hidden);
  const exportBox=await page.locator('#a3-export').boundingBox();
  const controlBoxes=await page.locator('#controls button').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
  assert(!controlBoxes.some(r=>exportBox.x<r.x+r.w&&exportBox.x+exportBox.width>r.x&&exportBox.y<r.y+r.h&&exportBox.y+exportBox.height>r.y),'导出入口不得遮盖游戏控件');
  const downloadPromise=page.waitForEvent('download');await page.locator('#a3-export').tap();const download=await downloadPromise;
  const exported=`${out}/${download.suggestedFilename()}`;await download.saveAs(exported);
  const data=JSON.parse(await readFile(exported,'utf8')),analysis=analyzeA3(jsonRows(data));
  assert.equal(analysis.data_kind,'tool');assert.equal(analysis.attempts.length,1);assert.equal(analysis.attempts[0].take,3);assert.equal(analysis.attempts[0].result,'clear');assert.notEqual(analysis.attempts[0].first_touch_ms,null);
  await writeAnalysis(analysis,`${out}/analysis-${width}`);
  // 刷新恢复不会重置存档，沿用同一编号且不重复 start。
  await page.reload();await page.waitForFunction(()=>window.__game?.art.status==='ready');
  assert.equal(await page.evaluate(()=>window.__game.progress.currentLevel),2);
  checks.push({viewport:[width,height],realBrowser:'Chrome',pointerType:'touch',touches:touch,defaultRecorderAbsent:true,blankSave:true,firstLevelClear:true,downloadParsed:true,refreshKeepsProgress:true,noOverflow:true});
  await context.close();console.log(`${width}×${height}: PASS`);
 }
 assert.deepEqual(errors,[]);
 await writeFile(`${out}/checks.json`,JSON.stringify({status:'PASS',data_kind:'tool',natural_sample_count:0,checks,errors},null,2));
}finally{await browser.close();}
