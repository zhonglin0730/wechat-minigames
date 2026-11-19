import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const out='artifacts/paper-v1/mainline/paper-cut-home';await mkdir(out,{recursive:true});
const url=process.env.PAPER_URL??pathToFileURL(resolve('artifacts/paper-v1/play.html')).href;
const code=await build({stdin:{contents:"export {visibleEndPoint} from './src/render/hit';export {emptyRecruitmentData} from './src/core/recruitment';export {CAT_COLLECTION_V2} from './src/core/cat-collection';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {visibleEndPoint,emptyRecruitmentData,CAT_COLLECTION_V2}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64'));
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const results=[];
try{
 for(const [width,height] of [[390,844],[320,568],[1440,900]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:width<500});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   window.orangeDraws=0;window.oldOrangeDraws=0;
   const original=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    if(this.canvas.id==='game'&&image instanceof HTMLImageElement){
     if(image.width===1536&&image.height===768&&args[0]===0&&args[1]===0&&args[2]===384)window.orangeDraws++;
     if(image.width===864&&image.height===576)window.oldOrangeDraws++;
    }
    return original.call(this,image,...args);
   };
  });
  const state=()=>p.evaluate(()=>window.__game);
  const ready=async()=>{await p.waitForFunction(()=>window.__game?.art.status==='ready');};
  const checkFit=async()=>{
   const s=await state();for(const c of s.controls){
    assert(c.x>=0&&c.x+c.w<=360,c.id+' horizontal');
    assert(c.y>=0&&(c.y+c.h)*s.viewport.unit<=height,c.id+' vertical');
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight));
  };
  const shot=async name=>{await p.screenshot({path:out+'/'+name+'-'+width+'.png'});};
  const tap=async()=>{
   await p.waitForFunction(()=>!window.__game.mainTray.motion.busy);
   const s=await state(),point=visibleEndPoint(s.ribbons,new Set(s.removed),s.available[0]);assert(point);
   const b=await p.locator('#game').boundingBox();
   await p.touchscreen.tap(b.x+s.layout.boardX+point.x*s.layout.boardScale,b.y+s.layout.boardY+point.y*s.layout.boardScale);
  };
  await p.clock.install();
  await p.goto(url);await ready();await checkFit();
  const sample=async area=>p.evaluate(area=>{
   const c=document.querySelector('#game'),ctx=c.getContext('2d');
   const game=window.__game.viewport,unit=c.width/360;
   const top=area==='hero'?0:game.height-game.bottom-228;
   const height=area==='hero'?game.height-game.bottom-(game.height-game.top-game.bottom<650?244:283):135;
   const data=ctx.getImageData(0,Math.floor(top*unit),c.width,Math.floor(height*unit)).data;
   let hash=0;
   for(const byte of data)hash=Math.imul(hash^byte,16777619);
   return hash;
  },area);
  const hero=await sample('hero'),rack=await sample('rack');
  await shot('home-opening');await p.clock.runFor(650);await shot('home-motion');
  assert.equal(await sample('hero'),hero,'主画面不能在入格时位移');
  await p.clock.runFor(650);assert.notEqual(await sample('rack'),rack,'第三卷须绘制入格');
  await shot('home');
  assert.equal((await state()).screen,'home');
  // All existing menus still lead to their real product screens.
  for(const [id,screen] of [['cats','cats'],['recruitment','recruitment'],['settings','settings'],['levels','levels'],['featured','featured'],['daily-ticket','daily-ticket']]){
   await p.locator('#'+id).click();assert.equal((await state()).screen,screen);
   if(id==='cats'){
    await shot('catalog');
    await p.locator('#cats-next').click();
    await p.waitForFunction(()=>document.querySelector('#cats-next')?.disabled);
    await shot('catalog-page-2');
   }
   await p.reload();await ready();
  }
  // Start while the opening animation is still running.
  await p.locator('#start').click();await p.waitForFunction(()=>window.__game.screen==='playing');
  assert.equal((await state()).level,1);assert.equal((await state()).companionCat,'orange');
  await p.waitForTimeout(100);assert(await p.evaluate(()=>window.orangeDraws>0&&window.oldOrangeDraws===0));
  await shot('playing');
  await tap();await p.waitForFunction(()=>window.__game.removed.length===1);
  const snapshot=await state();await p.locator('#exit').click();
  assert.equal((await state()).screen,'home');await shot('continue');
  await p.reload();await ready();
  assert.match((await p.locator('#start').textContent()),/继续/);
  await p.locator('#start').click();await p.waitForFunction(()=>window.__game.screen==='playing');
  assert.deepEqual((await state()).removed,snapshot.removed);
  assert.equal((await state()).companionCat,snapshot.companionCat);
  await tap();await p.waitForFunction(()=>window.__game.removed.length===2);
  await tap();await p.waitForFunction(()=>window.__game.screen==='win'&&window.__game.mainTray.packed===1);
  await shot('first-pack-win');
  assert(await p.evaluate(()=>window.oldOrangeDraws===0));
  await p.emulateMedia({reducedMotion:'reduce'});await p.reload();await ready();
  const image=()=>p.locator('#game').evaluate(c=>c.toDataURL());
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const still=await image();await p.waitForTimeout(350);assert.equal(await image(),still);await checkFit();
  assert.deepEqual(errors,[]);results.push({viewport:[width,height],menus:6,freshStart:'PASS',threeRollPack:'PASS',coldContinue:'PASS',sameOrange:'PASS',reducedMotion:'PASS',fit:'PASS',errors});
  await context.close();
 }
 // A stored non-orange companion must remain the companion on both sides of Start.
 const p=await browser.newPage({viewport:{width:390,height:844}});
 const recruitment=emptyRecruitmentData(CAT_COLLECTION_V2);recruitment.collection.ownedCats=['orange','calico','black'];recruitment.collection.highestMainLevelCleared=20;recruitment.firstRecruitmentTicketGranted=true;
 await p.addInitScript(data=>localStorage.setItem('roll-it-clean:save:v3:paper-v4',JSON.stringify({version:3,currentLevel:1,unlockedLevel:1,bests:{},tutorialDone:false,soundEnabled:false,failureStreaks:{},recruitmentData:data,companionCat:'black'})),recruitment);
 await p.goto(url);await p.waitForFunction(()=>window.__game?.art.status==='ready');
 assert.equal(await p.evaluate(()=>window.__game.companionCat),'black');
 await p.screenshot({path:out+'/home-black-fixture-390.png'});
 await p.locator('#start').click();assert.equal(await p.evaluate(()=>window.__game.companionCat),'black');
 await p.close();
 await writeFile(out+'/checks.json',JSON.stringify(results,null,2));console.log(results);
}finally{await browser.close();}
