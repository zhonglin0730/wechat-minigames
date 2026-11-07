import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='artifacts/paper-v1/integration',url=process.env.PAPER_URL||'http://127.0.0.1:4173';await mkdir(out,{recursive:true});
const bundle=await build({stdin:{contents:`export * from './src/render/hit';export * from './src/core/storage-game';export * from './src/core/strategy-session';export * from './src/content/strategy-samples';export * from './src/core/progress';export * from './src/core/recruitment';export * from './src/core/permanent-rewards';export * from './src/content/paper-main';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[],checks=[];let pointerTaps=0;
const state=p=>p.evaluate(()=>window.__game);
async function open(viewport,query=''){const p=await browser.newPage({viewport,deviceScaleFactor:1});p.on('pageerror',e=>errors.push(e.message));await p.goto(url+query);await p.waitForFunction(()=>window.__game?.art.status==='ready');return p;}
async function shot(p,name){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.screenshot({path:`${out}/${name}.png`});}
async function bounds(p){const s=await state(p);for(const c of s.controls){assert(c.x>=0&&c.x+c.w<=360);assert(c.y*s.viewport.unit>=-1);assert((c.y+c.h)*s.viewport.unit<=s.viewport.canvasHeight+1,`${c.id} overflows`);}assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
async function tap(p,id){for(let attempt=0;attempt<2;attempt++){const s=await state(p),end=m.visibleEndPoint(s.ribbons,new Set(s.removed),id);assert(end,`visible end ${id}`);const box=await p.locator('#game').boundingBox();await p.mouse.click(box.x+s.layout.boardX+end.x*s.layout.boardScale,box.y+s.layout.boardY+end.y*s.layout.boardScale);pointerTaps++;if((await state(p)).removed.includes(id))return;await p.waitForTimeout(380);}throw Error(`not removed ${id}`);}
function seededMain(){const records=Object.fromEntries(m.paperMainLevels.slice(0,10).map(l=>[l.id,l.ribbons.length*(l.ribbons.length+1)*50]));const p={...m.parseProgress(undefined,records,'off',20),currentLevel:11,unlockedLevel:11,tutorialDone:true,mistakeRuleSeen:true};let r=m.emptyRecruitmentData(),permanent=m.preparePermanentData(p,r,[]);for(let n=1;n<=10;n++)permanent=m.queueMainClear(permanent,{permanentId:m.legacyMainId(n),mainLevel:n,recordKey:`legacy-single-v1:${n}`},'whole-completion');({permanent,recruitment:r}=m.settlePermanentRewards(permanent,r));return {...p,recruitmentData:r,permanentData:permanent};}
async function clearMain(p){while((await state(p)).removed.length<(await state(p)).ribbons.length){const s=await state(p);await tap(p,s.available[0]);}await p.waitForFunction(()=>window.__game.screen==='win');}
try{
 for(const [width,height] of [[390,844],[320,740],[1280,900]]){
  const p=await open({width,height});await bounds(p);await shot(p,`home-${width}`);await p.locator('#cats').click();await bounds(p);await shot(p,`cats-1-${width}`);await p.locator('#cats-next').click();await shot(p,`cats-2-${width}`);
  await p.locator('#memorial').click();await bounds(p);await shot(p,`memorial-new-${width}`);
  await p.evaluate(data=>localStorage.setItem('roll-it-clean:save:v3:paper-v2',JSON.stringify(data)),seededMain());await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');assert(!(await state(p)).snapshotDiagnostic.writeBlocked);
  await p.locator('#cats').click();await p.locator('#memorial').click();for(const id of ['decor_c1_1','decor_c1_2'])await p.locator('#decor-'+id).click();await shot(p,`memorial-owned-${width}`);
  await p.locator('#cats').click();await p.locator('#collection-home').click();await p.locator('#daily-ticket').click();await bounds(p);await shot(p,`daily-0-${width}`);
  await p.locator('#daily-home').click();await p.locator('#strategy').click();await p.locator('#sample-3').click();await bounds(p);await shot(p,`strategy-${width}`);
  // 随时扩格：尚未卷纸也能打开入口，取消不能发权益。
  await p.locator('#expand').click();assert.equal((await state(p)).strategy.assist,'expand');await shot(p,`expand-preview-${width}`);await p.locator('#assist-cancel').click();assert.equal((await state(p)).strategy.capacity,7);
  await p.locator('#expand').click();await p.locator('#assist-confirm').click();assert.equal((await state(p)).strategy.capacity,8);await shot(p,`expanded-${width}`);
  const s=await state(p),route=m.createStorageSolver({id:1,ribbons:s.ribbons}).solve([],8);await tap(p,route[0]);assert((await state(p)).strategy.canUndo);await p.locator('#undo').click();await shot(p,`undo-preview-${width}`);await p.locator('#assist-confirm').click();assert.equal((await state(p)).removed.length,0);assert.equal((await state(p)).strategy.capacity,8);
  await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');await p.locator('#strategy').click();await p.locator('#resume-run').click();assert.equal((await state(p)).strategy.capacity,8);
  await p.locator('#pause').click();await p.locator('#restart').click();assert.equal((await state(p)).strategy.capacity,8);
  checks.push({viewport:[width,height],noOverflow:true,expandBeforeFirstMove:true,cancelNoGrant:true,undoAfterExpand:true,coldResumeAndRestartKeepEight:true});await p.close();
 }
 if(!process.env.INTEGRATION_QUICK){
  const p=await open({width:390,height:844},'?mode=strategy');
  for(const d of m.strategySamples){await p.locator(`#sample-${d.id}`).click();for(let stage=0;stage<d.stages.length;stage++){
    const solver=m.createStorageSolver(d.stages[stage]),route=solver.solve();for(const id of route){await tap(p,id);const s=await state(p);if(s.strategy.packed&&s.removed.at(-1)===id&&!s.strategy.canUndo){assert(await p.locator('#undo').isDisabled());if(d.id===3)await shot(p,'packed-checkpoint');}}
    await p.waitForFunction(()=>['transition','win'].includes(window.__game.screen));await shot(p,`clear-${d.id}-${stage+1}`);if(stage<d.stages.length-1)await p.locator('#advance').click();
   }checks.push({level:d.id,sevenSlotClear:true,stages:d.stages.length});await p.locator(d.id===m.strategySamples.length?'#next':'#sample-home').click();}
  // 求一个真实架满分支，再从架满状态操作撤回与扩格。
  await p.locator('#sample-4').click();const l=m.strategySamples[3].stages[0],seen=new Set();
  function failure(s,path=[]){if(m.storageFull(s))return path;const key=s.removed.slice().sort().join(',');if(seen.has(key))return;seen.add(key);for(const r of m.storageAvailable(l,s.removed)){const next=m.storageStep(l,s,{kind:'take',id:r.id}),found=failure(next,[...path,r.id]);if(found)return found;}}
  for(const id of failure(m.emptyStorageBoard()))await tap(p,id);assert((await state(p)).strategy.full);await p.waitForTimeout(500);await shot(p,'rack-full');await p.locator('#undo').click();await p.locator('#assist-confirm').click();assert(!(await state(p)).strategy.full);checks.push({realFullRack:true,undoRestoresPlay:true});await p.close();
  const daily=await open({width:390,height:844});await daily.evaluate(data=>localStorage.setItem('roll-it-clean:save:v3:paper-v2',JSON.stringify(data)),seededMain());await daily.reload();await daily.waitForFunction(()=>window.__game?.art.status==='ready');await daily.locator('#start').click();await clearMain(daily);await daily.locator('#next').click();await daily.locator('#pause').click();await daily.locator('#home').click();await daily.locator('#daily-ticket').click();assert.equal((await state(daily)).daily.count,1);await shot(daily,'daily-1');
  await daily.locator('#daily-action').click();await clearMain(daily);await daily.locator('#next').click();await daily.locator('#pause').click();await daily.locator('#home').click();await daily.locator('#daily-ticket').click();assert((await state(daily)).daily.claimed);await shot(daily,'daily-2');assert.equal(await daily.locator('#daily-sync').count(),0);checks.push({dailyOneThenTwo:true,automaticTicketGrant:true,manualSyncRemoved:true});await daily.close();
 }
 assert.deepEqual(errors,[]);await writeFile(`${out}/browser-checks${process.env.INTEGRATION_QUICK?'-quick':''}.json`,JSON.stringify({checks,pointerTaps,errors},null,2));console.log(JSON.stringify({checks,pointerTaps,errors},null,2));
}finally{await browser.close();}
