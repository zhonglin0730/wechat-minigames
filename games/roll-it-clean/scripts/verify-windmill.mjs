import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {chromium} from '@playwright/test';

const directory=resolve(process.env.PAPER_WINDMILL_OUT??'artifacts/paper-v1/windmill-trial');
const demo=process.argv.includes('--demo');
const play=pathToFileURL(resolve(directory,demo?'demo.html':'play.html'));
const {outputFiles:[rules]}=await build({stdin:{contents:`
 export {featuredTrayLevel} from './src/content/featured-tray';
 export {createStorageSolver,replayStorage} from './src/core/storage-game';
 export {dailyCraftGoal,dailyCraftMeasure,completesDailyCraftGoal} from './src/core/windmill';
 export {featuredRecordKey} from './src/core/daily';
 export {createHitMap} from './src/render/hit';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {featuredTrayLevel,createStorageSolver,replayStorage,createHitMap,dailyCraftGoal,dailyCraftMeasure,completesDailyCraftGoal,featuredRecordKey}=await import('data:text/javascript;base64,'+Buffer.from(rules.text).toString('base64'));
const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server']});
const checks=[];

async function verify(width,height){
 const mobile=width<600,reducedMotion=width===390?'no-preference':'reduce';
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const open=async day=>{
  if(!demo)await page.goto(`${play.href}?windmill=demo&day=${day}`);
  else if(page.url()==='about:blank')await page.goto(play.href);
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
  await page.waitForFunction(()=>window.__game.rolling.length===0);
  const s=await state(),p=createHitMap(s.ribbons,new Set(s.removed),44/s.layout.boardScale).point(id);
  assert(p,id);
  const box=await page.locator('#game').boundingBox(),x=box.x+s.layout.boardX+p.x*s.layout.boardScale,y=box.y+s.layout.boardY+p.y*s.layout.boardScale;
  if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  assert((await state()).removed.includes(id),id);
 }
 try{
  const boards=[];
  for(let day=1;day<=3;day++){
   await open(day);
   if(demo&&day<3)assert.equal(await page.locator(`[data-demo-day="${day+1}"]`).getAttribute('aria-disabled'),'true');
   assert.equal((await state()).progress.windmillData?.leaves.length??0,day-1);
   if(day===1||day===2)await capture(`home-day-${day}`);
   await tap('windmill-open');await screen('playing');
   if(demo&&day===1&&width===320){
    for(const number of [7,9,4,14,15,1,11,3,10,13])await take(`m17-${number}`);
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
  if(demo){
   await open(4);await capture('day-4-home');await tap('windmill-open');await screen('playing');
   const s=await state(),question=s.daily.question,level=featuredTrayLevel(question),goal=dailyCraftGoal(question);
   const ids=createStorageSolver(level).solve(),events=ids.map(id=>({kind:'take',id}));
   await capture('day-4-board');
   for(const id of ids)await take(id);
   await screen('win');await capture('day-4-result');
   const board=replayStorage(level,events),expected={achieved:completesDailyCraftGoal(goal,board,events),best:dailyCraftMeasure(goal,board)};
   const recorded=()=>page.evaluate(key=>{
    const data=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(key=>key.includes('windmill-demo')))).dailyData;
    return {achieved:data.featuredCraftGoals?.[key]===true,best:data.featuredCraftBests?.[key]};
   },featuredRecordKey(question));
   assert.deepEqual(await recorded(),expected);
   await page.reload();await screen('home');assert.deepEqual(await recorded(),expected);
   await tap('windmill-open');await screen('windmill');await capture('week-record');
   goalOnDayFour={...goal,recorded:expected.achieved,best:expected.best};
  }
  assert.deepEqual(errors,[]);
  return {width,height,reducedMotion,boards,refresh:true,placed:true,spinControl:true,goalOnDayFour};
 }finally{await page.close();}
}

try{
 checks.push(...await Promise.all([[320,568],[390,844],[1440,900]].map(([w,h])=>verify(w,h))));
 console.log('风车试玩 Chrome 检查通过',checks);
}finally{
 await browser.close();
 await writeFile(resolve(directory,demo?'demo-browser-checks.json':'browser-checks.json'),JSON.stringify(checks,null,2));
}
