import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { mkdir,writeFile } from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const out=process.env.PAPER_BROWSER_OUT||'artifacts/paper-v1';await mkdir(`${out}/feedback-v3`,{recursive:true});
const bundle=await build({stdin:{contents:"export * from './src/render/hit';export * from './src/core/progress';export * from './src/core/recruitment';export {CAT_COLLECTION_V2} from './src/core/cat-collection';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {visibleEndPoint,parseProgress,emptyRecruitmentData,CAT_COLLECTION_V2}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const checks=[],errors=[];
async function open(viewport){const page=await browser.newPage({viewport,deviceScaleFactor:1});page.on('pageerror',error=>errors.push(error.message));await page.goto(process.env.PAPER_URL||'http://127.0.0.1:4173');await page.waitForFunction(()=>window.__game?.art.status==='ready');return page;}
async function snapshot(page,name){await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.screenshot({path:`${out}/${name}.png`});}
async function state(page){return page.evaluate(()=>window.__game);}
async function tapRibbon(page,id){const s=await state(page),point=visibleEndPoint(s.ribbons,new Set(s.removed),id);assert(point,'目标必须有可见卷端');const box=await page.locator('#game').boundingBox();await page.mouse.click(box.x+s.layout.boardX+point.x*s.layout.boardScale,box.y+s.layout.boardY+point.y*s.layout.boardScale);}
async function clear(page,captureCombo=false){for(let guard=0;guard<160;guard++){const s=await state(page);if(s.removed.length===s.ribbons.length)break;await tapRibbon(page,s.available[0]);const after=await state(page);if(after.removed.length===s.removed.length)await page.waitForTimeout(380);else if(captureCombo&&after.combo===5){await page.waitForTimeout(90);await snapshot(page,'feedback-v3/combo-5');assert((await state(page)).effects.bursts.length>0);}}await page.waitForFunction(()=>window.__game.screen==='win');}
try{
 for(const [width,height] of [[320,568],[390,600],[1280,600]]){
  const page=await open({width,height});await snapshot(page,`feedback-v3/after-home-${width}`);const s=await state(page);
  for(const c of s.controls){assert(c.y*s.viewport.unit>=8);assert((c.y+c.h)*s.viewport.unit<=height-8);}
  await page.locator('#pet-cat').click();await page.waitForTimeout(120);assert.equal((await state(page)).catPerformance.moment,'pet');await snapshot(page,`feedback-v3/pet-home-${width}`);
  checks.push({width,height,homeControlsWithinSafeArea:true,petResponds:true});await page.close();
 }
 for(const [width,height] of [[390,844],[320,740],[1280,900]]){
  const page=await open({width,height});
  await snapshot(page,`after-home-${width}`);
  await page.locator('#cats').click();await snapshot(page,`after-cats-${width}`);await page.locator('#recruitment').click();await snapshot(page,`after-recruitment-${width}`);await page.locator('#cats').click();await page.locator('#collection-home').click();
  await page.locator('#levels').click();await snapshot(page,`after-levels-${width}`);await page.locator('#back').click();
  await page.locator('#start').click();await snapshot(page,`after-playing-${width}`);
  if(await page.locator('#skip').count())await page.locator('#skip').click();
  await clear(page);assert.equal((await state(page)).score,600);assert.equal(await page.locator('#next').textContent(),'下一关');await snapshot(page,`after-win-${width}`);
  await page.locator('#levels').click();await page.locator('#back').click();await page.locator('#next').click();
  await clear(page);await page.locator('#next').click();await clear(page);await page.locator('#next').click();
  await snapshot(page,`feedback-v3/rule-${width}`);await page.locator('#understood').click();
  for(let i=0;i<3;i++){const s=await state(page);const target=s.blockers.find(r=>r.by.length&&visibleEndPoint(s.ribbons,new Set(s.removed),r.id));assert(target,'需要可见的受阻卷端');await tapRibbon(page,target.id);await page.waitForTimeout(700);}
  await page.waitForFunction(()=>window.__game.screen==='failure');await snapshot(page,`after-failure-${width}`);
  await page.locator('#free-continue').click();assert.equal((await state(page)).mistakes.remaining,2);
  await page.locator('#pause').click();await page.locator('#home').click();await page.locator('#cats').click();
  assert.equal((await state(page)).companionCat,'orange');await page.reload();await page.waitForFunction(()=>window.__game?.companionCat==='orange');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  checks.push({width,height,firstThreeLevels:'real pointer clears',score:600,failure:true,continueRestoresTwo:true,companionPersists:true});await page.close();
 }
 const run=await open({width:390,height:844});await run.locator('#start').click();await run.locator('#skip').click();
 for(let level=1;level<=20;level++){if(await run.locator('#understood').count())await run.locator('#understood').click();
  if([4,8,12,13,16,18,19,20].includes(level))await snapshot(run,`feedback-v3/level-${level}-live`);
  if(level===13){await run.locator('#pet-cat').click();await run.waitForTimeout(150);assert.equal((await state(run)).catPerformance.moment,'pet');await snapshot(run,'feedback-v3/pet-orange');await run.locator('#hint').click();assert((await state(run)).hint.used);assert.equal((await state(run)).catPerformance.moment,'hint');await snapshot(run,'feedback-v3/hint-orange');}
  if(level===20){const intervals=await run.evaluate(()=>new Promise(resolve=>{const stamps=[];function frame(now){stamps.push(now);if(stamps.length<61)requestAnimationFrame(frame);else resolve(stamps.slice(1).map((n,i)=>n-stamps[i]));}requestAnimationFrame(frame);}));intervals.sort((a,b)=>a-b);checks.push({level20DesktopChromeFrameIntervalP95Ms:intervals[Math.floor(intervals.length*.95)],realLowEndDevice:false});await snapshot(run,'after-playing-level20');}
  await clear(run,level===13);const s=await state(run);assert.equal(s.score,s.ribbons.length*(s.ribbons.length+1)*50);await run.locator('#next').click();
 }
 assert.equal((await state(run)).screen,'end');checks.push({allTwentyMainLevels:'real pointer clears, perfect scores'});await run.close();
 // 只用于验证八只猫的呈现与持久选择，明确为独立浏览器上下文的所有权 fixture。
 const page=await open({width:390,height:844});
 const progress=parseProgress(undefined,{},'off',20),recruitment=emptyRecruitmentData(CAT_COLLECTION_V2);
 recruitment.collection.ownedCats=['orange','calico','black','tabby','british','siamese','american','ragdoll'];recruitment.collection.highestMainLevelCleared=100;
 await page.evaluate(p=>localStorage.setItem('roll-it-clean:save:v3:paper-v2',JSON.stringify(p)),{...progress,recruitmentData:recruitment});await page.reload();await page.waitForFunction(()=>window.__game?.collection?.cats.length===8);
 await page.locator('#cats').click();await snapshot(page,'after-cats-all-owned-fixture');
 for(const [width,height] of [[320,740],[1280,900],[390,844]]){await page.setViewportSize({width,height});await snapshot(page,`after-cats-all-owned-${width}-fixture`);}
 for(const id of recruitment.collection.ownedCats){
  if(!await page.locator(`#companion-${id}`).count())await page.locator('#cats-next').click();
  if(id!=='orange')await page.locator(`#companion-${id}`).click();assert.equal((await state(page)).companionCat,id);
  await page.locator('#collection-home').click();await page.locator('#start').click();
  if(await page.locator('#skip').count())await page.locator('#skip').click();
  await snapshot(page,`after-companion-${id}-390`);assert.equal((await state(page)).catPerformance.cat,id);assert((await state(page)).catPerformance.line);
  await page.locator('#pause').click();await page.locator('#home').click();await page.locator('#cats').click();
 }
 checks.push({allEightCompanions:'isolated ownership fixture; each selected, rendered in play and greeting shown; no real progression claim'});
 await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await page.locator('#start').click();await page.waitForFunction(()=>window.__game.screen==='playing');assert.equal((await state(page)).catPerformance.lean,0);
 const offline=await browser.newPage({viewport:{width:390,height:844}});await offline.goto(pathToFileURL(resolve(process.env.PAPER_STANDALONE_PATH||`${out}/play.html`)).href);await offline.waitForFunction(()=>window.__game?.art.status==='ready');await offline.locator('#start').click();await clear(offline);checks.push({standaloneFile:'assets load and first level cleared'});await offline.close();
 const compat=await open({width:390,height:844}),oldProgress={...parseProgress(undefined,{1:600,2:1000,3:2100},'off',20),currentLevel:4,unlockedLevel:4,tutorialDone:true};
 await compat.evaluate(p=>localStorage.setItem('roll-it-clean:save:v3',JSON.stringify(p)),oldProgress);await compat.reload();await compat.waitForFunction(()=>window.__game?.art.status==='ready');assert.equal((await state(compat)).progress.currentLevel,1);await compat.locator('#start').click();
 assert.equal(await compat.evaluate(()=>localStorage.getItem('roll-it-clean:save:v3')),JSON.stringify(oldProgress));
 await compat.goto((process.env.PAPER_URL||'http://127.0.0.1:4173')+'/?levels=legacy');await compat.waitForFunction(()=>window.__game?.art.status==='ready');assert.equal((await state(compat)).progress.currentLevel,4);await compat.close();checks.push({editionIsolation:'new progress separate; old save byte-for-byte untouched; legacy URL restores level 4'});
 assert.deepEqual(errors,[]);await writeFile(`${out}/browser-checks.json`,JSON.stringify({checks,errors},null,2));
}finally{await browser.close();}
