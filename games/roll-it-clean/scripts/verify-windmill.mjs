import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {chromium} from '@playwright/test';

const directory=resolve(process.env.PAPER_WINDMILL_OUT??'artifacts/paper-v1/windmill-trial');
const demo=process.argv.includes('--demo');
const regular=process.argv.includes('--regular');
const play=pathToFileURL(resolve(directory,demo?'demo.html':'play.html'));
const {outputFiles:[rules]}=await build({stdin:{contents:`
 export {featuredTrayLevel} from './src/content/featured-tray';
 export {createStorageSolver,replayStorage} from './src/core/storage-game';
 export {dailyCraftGoal,dailyCraftMeasure,completesDailyCraftGoal} from './src/core/windmill';
 export {featuredRecordKey} from './src/core/daily';
 export {createHitMap} from './src/render/hit';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {featuredTrayLevel,createStorageSolver,replayStorage,createHitMap,dailyCraftGoal,dailyCraftMeasure,completesDailyCraftGoal,featuredRecordKey}=await import('data:text/javascript;base64,'+Buffer.from(rules.text).toString('base64'));
const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const checks=[];

async function verify(width,height){
 const mobile=width<600,reducedMotion=width===390?'no-preference':'reduce';
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion});
 await page.addInitScript(()=>{
  window.addEventListener('pointerup',e=>{window.__lastDailyPointer={x:e.clientX,y:e.clientY,target:e.target.id};},true);
 });
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const open=async day=>{
  if(regular){
   const date=['2026-11-23','2026-11-25','2026-11-26','2026-11-27'][day-1];
   await page.clock.setFixedTime(new Date(date+'T12:00:00+08:00'));
   await page.goto(play.href,{waitUntil:'domcontentloaded',timeout:90000});
  }else if(!demo)await page.goto(`${play.href}?windmill=demo&day=${day}`);
  else if(page.url()==='about:blank')await page.goto(play.href,{waitUntil:'domcontentloaded',timeout:90000});
  else {
   const link=page.locator(`[data-demo-day="${day}"]`);
   if(await link.getAttribute('aria-current')==='page')await page.reload();
   else if(mobile)await link.tap();
   else{await link.focus();await link.press('Enter');}
  }
  await page.waitForFunction(()=>window.__game?.art.status==='ready');
  if(demo){
   assert.equal(await page.locator('[aria-current="page"]').getAttribute('data-demo-day'),String(day));
   assert(await page.evaluate(()=>{
    const nav=document.querySelector('.demo-days').getBoundingClientRect(),game=document.getElementById('app').getBoundingClientRect();
    return nav.bottom<=game.top&&game.bottom<=innerHeight+.5&&document.documentElement.scrollWidth===innerWidth;
   }));
  }
 };
 const tap=async id=>mobile?page.locator(`#${id}`).tap():page.locator(`#${id}`).click();
 const state=()=>page.evaluate(()=>window.__game);
 const screen=name=>page.waitForFunction(name=>window.__game?.screen===name,name);
 const capture=async name=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const problems=await page.locator('#controls button').evaluateAll(buttons=>{
   const rects=buttons.map(button=>({id:button.id,rect:button.getBoundingClientRect()}));
   const craft=rects.filter(({id})=>id.startsWith('windmill-')||id==='room-windmill');
   const problems=[];
   for(const {id,rect:a} of craft){
    if(a.left<-.5||a.right>innerWidth+.5||a.top<-.5||a.bottom>innerHeight+.5)problems.push(id);
    for(const {id:other,rect:b} of rects)if(id!==other&&a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5)problems.push(`${id}/${other}`);
   }
   return problems;
  });
  await page.screenshot({path:resolve(directory,`${demo?'demo-':''}${name}-${width}.png`)});
  assert.deepEqual(problems,[],name);
 };
 async function take(id){
  await page.waitForFunction(()=>window.__game.rolling.length===0&&!window.__game.mainTray.motion.busy);
  const s=await state(),p=createHitMap(s.ribbons,new Set(s.removed),44/s.layout.boardScale).point(id);
  assert(p,id);
  const box=await page.locator('#game').boundingBox(),x=box.x+s.layout.boardX+p.x*s.layout.boardScale,y=box.y+s.layout.boardY+p.y*s.layout.boardScale;
  if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  try{
   await page.waitForFunction(id=>window.__game.removed.includes(id)||window.__game.screen!=='playing',id,{timeout:5000});
   assert((await state()).removed.includes(id),id);
  }catch(cause){
   const actual=await page.evaluate(()=>{
    const s=window.__game;
    return {screen:s.screen,remainingMs:s.remainingMs,removed:s.removed,available:s.available,tray:s.mainTray.tray,
     motion:s.mainTray.motion,feedback:s.feedback,lastPointer:window.__lastDailyPointer,visible:document.visibilityState};
   });
   const problem={question:s.daily.question,id,x,y,removedBefore:s.removed,remainingBefore:s.remainingMs,actual};
   await writeFile(resolve(directory,`${demo?'demo':'regular'}-tap-error-${width}.json`),JSON.stringify(problem,null,2));
   await page.screenshot({path:resolve(directory,`${demo?'demo':'regular'}-tap-error-${width}.png`)});
   throw new Error('Daily tap failed: '+JSON.stringify(problem),{cause});
  }
 }
 try{
  const boards=[];
  for(let day=1;day<=3;day++){
   await open(day);
   if(demo&&day<3)assert.equal(await page.locator(`[data-demo-day="${day+1}"]`).getAttribute('aria-disabled'),'true');
   assert.equal((await state()).progress.windmillData?.leaves.length??0,day-1);
   if(day===1||day===2)await capture(`home-day-${day}`);
   await tap('windmill-open');await screen('playing');
   assert.equal((await state()).levelLabel,`今日风车 · 第 ${day} 片`);
   if(demo&&day===1&&width===320){
    for(const number of [7,9,4,1,3,13,11])await take(`m17-${number}`);
    await screen('deadlock');
    assert.equal((await state()).controls.find(control=>control.primary)?.id,'expand');
    await capture('day-1-rescue');
    await tap('expand');await tap('assist-confirm');await screen('playing');
    assert.equal((await state()).mainTray.capacity,8);
    await tap('pause');await tap('restart');await screen('playing');
    assert.equal((await state()).mainTray.capacity,7);
   }
   const s=await state(),level=featuredTrayLevel(s.daily.question),ids=createStorageSolver(level).solve();
   boards.push({id:s.daily.question.questionId,rolls:ids.length,seconds:s.timeLimitMs/1000});
   if(day===1&&width===390){
    await capture('today-board');await take(ids[0]);await tap('exit');await screen('home');
    await open(day);await tap('windmill-open');assert.deepEqual((await state()).removed,[ids[0]]);
   }
   for(const id of ids.slice((await state()).removed.length))await take(id);
   await screen('win');
   if(day===1)await capture('cleared');
   await tap('windmill-finish');await screen('windmill');
   if(day===1)await capture('choose-paper');
   const buttons=page.locator('#controls button[id^=windmill-color-]');
   const option=buttons.nth(Math.min(day-1,(await buttons.count())-1));
   const id=await option.getAttribute('id');
   await tap(id);
   assert.equal((await state()).progress.windmillData.leaves.at(-1).color,Number(id.at(-1)));
   if(demo&&day<3)assert.equal(await page.locator(`[data-demo-day="${day+1}"]`).getAttribute('href'),`?day=${day+1}`);
   if(day===1)await capture('first-leaf');
   if(day<3)await tap('windmill-home');
  }
  assert.equal(new Set(boards.map(board=>board.id)).size,3);
  if(demo)assert.equal(await page.locator('[data-demo-day="4"]').getAttribute('aria-disabled'),'true');
  await capture('finished');await tap('windmill-place');await screen('memorial');
  await capture('in-room');await tap('room-windmill');await page.waitForTimeout(280);await capture('spin');
  await open(3);assert((await state()).progress.windmillData.placed);
  await tap('memorial');await screen('memorial');assert(await page.locator('#room-windmill').isVisible());
  let goalOnDayFour;
  if(demo||regular){
   await open(4);await capture('day-4-home');await tap('windmill-open');await screen('playing');
   const s=await state(),question=s.daily.question,level=featuredTrayLevel(question),goal=dailyCraftGoal(question);
   const ids=createStorageSolver(level).solve(),events=ids.map(id=>({kind:'take',id}));
   assert.equal((await state()).levelLabel,'今日巧卷');
   await capture('day-4-board');
   for(const id of ids)await take(id);
   await screen('win');await capture('day-4-result');
   const board=replayStorage(level,events),expected={achieved:completesDailyCraftGoal(goal,board,events),best:dailyCraftMeasure(goal,board)};
   const recorded=()=>page.evaluate(({key,regular})=>{
    const data=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(key=>regular?key==='roll-it-clean:save:v3:paper-v4':key.includes('windmill-demo')))).dailyData;
    return {achieved:data.featuredCraftGoals?.[key]===true,best:data.featuredCraftBests?.[key]};
   },{key:featuredRecordKey(question),regular});
   assert.deepEqual(await recorded(),expected);
   await tap('windmill-week');await screen('windmill');await capture('week-record');
   await page.reload();await screen('home');assert.deepEqual(await recorded(),expected);
   await tap('windmill-open');
   if(expected.achieved){await screen('windmill');await tap('windmill-start');}
   await screen('playing');assert.equal((await state()).removed.length,0);
   goalOnDayFour={...goal,recorded:expected.achieved,best:expected.best};
   if(regular){
    const opening=[10,11,14].map(n=>`m27-${n}`);
    for(const id of opening)await take(id);
    assert.equal((await state()).mainTray.packed,1);
    for(const id of createStorageSolver(level).solve((await state()).removed))await take(id);
    await screen('win');assert.deepEqual(await recorded(),{achieved:true,best:3});
    assert.equal((await state()).controls.find(c=>c.primary)?.id,'windmill-week');
    await capture('day-4-improved');goalOnDayFour.replayBest=3;
    await tap('daily-home');await screen('home');
    assert.equal((await state()).controls.find(c=>c.id==='windmill-open')?.label,'巧卷已达成');
    await tap('windmill-open');await screen('windmill');await capture('day-4-already-done');
    await tap('windmill-start');await take(opening[0]);await tap('exit');await screen('home');
    assert.equal((await state()).controls.find(c=>c.id==='windmill-open')?.label,'继续今日盘');
    await tap('windmill-open');await screen('playing');assert.deepEqual((await state()).removed,[opening[0]]);
    await tap('exit');await page.clock.setFixedTime(new Date('2026-11-28T12:00:00+08:00'));await page.reload();await screen('home');
    assert.equal((await state()).controls.find(c=>c.id==='windmill-open')?.label,'今日巧卷');
    await tap('windmill-open');await screen('playing');assert.deepEqual((await state()).removed,[]);
    assert.equal((await state()).daily.question.questionDate,'2026-11-28');
   }
  }
  assert.deepEqual(errors,[]);
  return {width,height,reducedMotion,boards,refresh:true,placed:true,spinControl:true,goalOnDayFour};
 }finally{await page.close();}
}

try{
 for(const [width,height] of [[320,568],[390,844],[1440,900]])checks.push(await verify(width,height));
 console.log('风车试玩 Chrome 检查通过',checks);
}finally{
 await browser.close();
 await writeFile(resolve(directory,demo?'demo-browser-checks.json':'browser-checks.json'),JSON.stringify(checks,null,2));
}
