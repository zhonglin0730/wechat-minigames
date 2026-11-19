// 同一测试档、关号和窗口对照背景与结算；不改用户浏览器里的存档。
import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out=process.env.PAPER_FINISH_OUT||'artifacts/paper-v1/mainline/visual-finish/final';
const url=process.env.PAPER_URL||'http://127.0.0.1:4174/';
const baseline=process.env.PAPER_FINISH_BASELINE==='1';
await mkdir(out,{recursive:true});
const bundle=await build({stdin:{contents:`export * from './src/core/progress';export * from './src/core/recruitment';export {CAT_COLLECTION_V2} from './src/core/cat-collection';export * from './src/core/permanent-rewards';export * from './src/core/storage-game';export * from './src/content/tray-main';export * from './src/render/hit';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
function fixture(level,scene=1){
 const p={...m.parseProgress(undefined,Object.fromEntries(Array.from({length:level-1},(_,i)=>[i+1,600])),'off',20),currentLevel:level,unlockedLevel:level,tutorialDone:true,companionCat:level===1?'orange':'calico'};
 let recruitment=m.emptyRecruitmentData(m.CAT_COLLECTION_V2);Object.assign(recruitment.collection,{highestMainLevelCleared:level-1,ownedCats:['orange']});recruitment.firstRecruitmentTicketGranted=level>8;
 let permanent=m.preparePermanentData({...p,recruitmentData:recruitment},recruitment,[]);
 for(let n=1;n<level;n++)permanent=m.queueMainClear(permanent,{permanentId:m.legacyMainId(n),mainLevel:n,recordKey:`legacy-single-v1:${n}`},'whole-completion');
 ({permanent,recruitment}=m.settlePermanentRewards(permanent,recruitment));
 return {...p,recruitmentData:recruitment,permanentData:permanent,sceneDisplayData:{version:1,selectedSceneId:scene,enabledDecorIds:[]}};
}
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[],checks=[],state=p=>p.evaluate(()=>window.__game);
async function open(viewport,level,scene=1){
 const p=await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(data=>{
  localStorage.setItem('roll-it-clean:save:v3:paper-v4',JSON.stringify(data));
  const draw=CanvasRenderingContext2D.prototype.drawImage;window.__roomDraws=0;window.__roomPieces=[];
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){if(image.naturalWidth===1024&&image.naturalHeight===576){window.__roomDraws++;window.__roomPieces.push(args.slice(0,2));}return draw.call(this,image,...args);};
 },fixture(level,scene));
 await p.goto(url);await p.waitForFunction(()=>window.__game?.art.status==='ready');
 await p.locator('#start').click();assert.equal((await state(p)).level,level);return p;
}
async function shot(p,name){
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const s=await state(p),viewport=p.viewportSize();
 assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight));
 for(const c of s.controls){assert(c.x>=0&&c.x+c.w<=360,c.id);assert(c.y*s.viewport.unit>=7,c.id);assert((c.y+c.h)*s.viewport.unit<=s.viewport.canvasHeight-7,c.id);}
 await p.screenshot({path:`${out}/${name}-${viewport.width}.png`});checks.push({name,viewport,screen:s.screen,level:s.level,fixture:true});
}
async function clear(p){
 const s=await state(p),route=m.createStorageSolver(m.trayMainLevels[s.level-1]).solve();
 for(const id of route){await p.waitForFunction(()=>!window.__game.mainTray.motion.busy);const v=await state(p),point=m.visibleEndPoint(v.ribbons,new Set(v.removed),id),box=await p.locator('#game').boundingBox();assert(point);await p.mouse.click(box.x+v.layout.boardX+point.x*v.layout.boardScale,box.y+v.layout.boardY+point.y*v.layout.boardScale);
  try{await p.waitForFunction(id=>window.__game.removed.includes(id),id,{timeout:2000});}catch(error){const after=await state(p);await p.screenshot({path:`${out}/click-failure.png`});await writeFile(`${out}/click-failure.json`,JSON.stringify({id,point,before:v,after},null,2));throw error;}
 }
 await p.waitForFunction(()=>window.__game.screen==='win');
}
try{
 for(const viewport of [{width:390,height:844},{width:320,height:568},{width:1280,height:600}]){
  const playing=await open(viewport,11);await shot(playing,'play-11');
  if(!baseline){const count=await playing.evaluate(()=>window.__roomDraws);assert(count>0,'缺少完整环境边景');await playing.waitForTimeout(250);assert.equal(await playing.evaluate(()=>window.__roomDraws),count,'背景不得逐帧重建');}
  await playing.locator('#pause').click();await shot(playing,'pause');await playing.locator('#resume').click();await playing.locator('#expand').click();await playing.locator('#assist-confirm').click();assert.equal((await state(playing)).mainTray.capacity,8);await shot(playing,'expanded');await playing.close();
  for(const n of baseline?[6]:[1,3,5,6,20]){
   const p=await open(viewport,n);await clear(p);await shot(p,`clear-${n}`);
   if(n===5||n===20){await p.locator('#reward-place').click();assert(await p.locator('#reward-place').isDisabled());await shot(p,`clear-${n}-placed`);}
   if(n===3||n===20){await p.locator('#reward-recruit').click();assert.equal((await state(p)).screen,'recruitment');await p.locator('#cats').click();assert.equal((await state(p)).screen,'win');}
   await p.locator('#next').click();assert.equal((await state(p)).screen,n===20?'end':'playing');await p.close();
  }
 }
 if(!baseline){
  const p=await open({width:390,height:844},20,2);assert.deepEqual(await p.evaluate(()=>window.__roomPieces.slice(-4)),[[0,0],[256,0],[512,0],[768,0]],'未开放书桌时仍应画窗台');
  await clear(p);await p.locator('#next').click();await p.locator('#levels').click();await p.locator('#level-11').click();await shot(p,'desk-scene');
  assert.deepEqual(await p.evaluate(()=>window.__roomPieces.slice(-4)),[[0,288],[512,288],[256,288],[768,288]],'解锁后画书桌');await p.close();
 }
 assert.deepEqual(errors,[]);await writeFile(`${out}/checks.json`,JSON.stringify({url,fixture:true,checks,errors},null,2));console.log(`视觉状态 ${checks.length} 项，三尺寸；实际点击、奖励入口、背景缓存通过。`);
}finally{await browser.close();}
