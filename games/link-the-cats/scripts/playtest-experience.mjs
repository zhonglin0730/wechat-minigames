import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {isExposed,legalPairs,tileCount} from '../src/core/board.ts';
import {byHand,pairPlayer} from './replay-pair.mjs';

const url=process.env.LINK_THE_CATS_URL??'http://127.0.0.1:5190/';
const output=resolve(import.meta.dirname,'../artifacts/experience-review');
const label=process.argv.includes('--before')?'before':'after';
const levelSpec=process.argv.find(arg=>arg.startsWith('--levels='))?.slice(9);
const readingOrder=process.argv.includes('--reading-order');
const chosenLevels=levelSpec?.split(',').flatMap(spec=>{
  const [first,last=first]=spec.split('-').map(Number);
  assert.ok(first>=1&&last<=72&&last>=first);
  return Array.from({length:last-first+1},(_,i)=>first+i);
});
const runLabel=readingOrder?label+'-reading':label;
const outputName=chosenLevels?runLabel+'-levels-'+chosenLevels[0]+'-'+chosenLevels.at(-1):runLabel+'-review';
const screenshotLevels=new Set([5,7,9,11,13,14,15,20,23,27,29,33,35,39,41,42,44,47,48,49,51,53,54,56,57,59,60,63,66,67,68,70,71,72]);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:320,height:568},hasTouch:true});
const page=await context.newPage();
const results=[],screenshots=[],errors=[];
page.on('pageerror',error=>errors.push(error.message));
const state=()=>page.evaluate(()=>window.__linkGame);
async function open(query=''){
  await page.goto(new URL(query,url).href);
  await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
}
async function tap(id){
  await page.waitForFunction(id=>window.__linkGame.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:3000});
  const control=(await state()).controls.find(c=>c.id===id);
  const canvas=await page.locator('canvas').boundingBox();
  await page.touchscreen.tap(canvas.x+control.x+control.w/2,canvas.y+control.y+control.h/2);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
}
async function shot(name){
  const filename=runLabel+'-'+name+'.png';
  await page.screenshot({path:resolve(output,filename)});
  screenshots.push(filename);
}
async function play(level){
  let frame=await state();
  const initial=frame.run;
  const playPair=await pairPlayer(page);
  assert.equal(initial.levelId,String(level));
  let fewOptions=0,farTurns=0,reshuffleSeen=false,bellSeen=false,replanned=0;
  const choices=[],revealSteps=[],reshuffleSteps=[];
  const cards=tileCount(initial.board);
  const began=Date.now();
  for(let attempt=0;attempt<cards/2&&frame.run.phase!=='won';attempt++){
    if(frame.run.phase!=='playing'){
      assert.equal(frame.run.phase,'reshuffling');
      await page.waitForFunction(()=>window.__linkGame.run.phase==='playing',undefined,{timeout:4000});
      frame=await state();
    }
    const {run}=frame;
    // Neither strategy consults the authored clear order.
    const position=id=>run.board.layout[id].y*run.board.cols+run.board.layout[id].x;
    const order=({a,b})=>Math.min(position(a),position(b));
    const pairs=legalPairs(run.board).sort((a,b)=>(readingOrder?order(a)-order(b):0)||
      a.path.turns-b.path.turns||a.path.length-b.path.length||a.a-b.a);
    const [choice]=pairs;
    assert.ok(choice,'A playable board has a legal pair');
    const result=await playPair(frame,choice);
    frame=result.frame;
    if(result.replan){replanned++;continue;}
    choices.push(pairs.length);
    if(pairs.length<=2&&tileCount(run.board)>8)fewOptions++;
    if(choice.path.turns===2)farTurns++;
    const after=frame.run;
    assert.equal(byHand(after),choices.length);
    if(after.shuffleCount>run.shuffleCount)reshuffleSteps.push(choices.length);
    if(after.phase==='playing'&&run.board.cells.some((cat,id)=>
      cat!==null&&after.board.cells[id]!==null&&!isExposed(run.board,id)&&isExposed(after.board,id)))revealSteps.push(choices.length);
    if(!reshuffleSeen&&after.phase==='reshuffling'){
      reshuffleSeen=true;
      if(label==='after'){
        const tiles=(await state()).controls.filter(c=>c.id.startsWith('tile-'));
        assert.equal(tiles.length,tileCount(after.board));
        assert.ok(tiles.every(c=>c.disabled));
        assert.match(await page.locator('#status').innerText(),/自动重排/);
      }
      if(!chosenLevels||screenshotLevels.has(level))await shot('level-'+level+'-reshuffle');
    }
    if(level===12&&!bellSeen&&!(await page.locator('#controls button').allTextContents()).some(s=>s.includes('有铃印'))){
      bellSeen=true;
      if(after.phase!=='won'){
        if(label==='after')assert.match(await page.locator('#status').innerText(),new RegExp('风铃找回来了.*剩 '+tileCount(after.board)+' 张'));
        await shot('bell-found-midgame');
      }
    }
  }
  const done=frame;
  assert.equal(done.screen,'result');
  assert.equal(done.run.matchCount,cards/2);
  assert.equal(tileCount(done.run.board),0);
  results.push({level,cards,manual:choices.length,assists:done.run.rush?.total??0,replanned,
    fewOptions,farTurns,choices,revealSteps,reshuffleSteps,reshuffles:done.run.shuffleCount,
    score:done.run.score,elapsedBrowserMs:Date.now()-began,bellSeen});
  if(!chosenLevels||screenshotLevels.has(level))await shot('level-'+level+'-result');
}
try{
  if(chosenLevels){
    for(const number of chosenLevels){
      await open('?level='+number);
      if(screenshotLevels.has(number))await shot('level-'+number+'-start');
      await play(number);
      console.log('通关 '+number);
    }
  }else{
    await open();await shot('home');await tap('start');
    for(const number of [1,2,3,4]){
      await shot('level-'+number+'-start');
      await play(number);
      if(number===3){
        await tap('curtain-room');await shot('room-from-result');await tap('room-curtain');
        const back=await page.locator('#room-back').getAttribute('aria-label')??await page.locator('#room-back').textContent();
        await tap('room-back');const returned=(await state()).screen;
        results.push({trip:'第 3 关结算 → 窗帘 → 返回',returned,back});
        if(label==='after')assert.equal(returned,'result');
        if(returned==='home')await tap('start');else await tap('next');
      }else if(number<4)await tap('next');
    }
    for(const number of [8,12,24,36,48,60,72]){
      await open('?level='+number);await shot('level-'+number+'-start');await play(number);
    }
  }
  assert.deepEqual(errors,[]);
}catch(error){
  if(!errors.length)errors.push(String(error));
  throw error;
}finally{
  const selection=readingOrder?'优先从画面上方开始，再选短路线。':'优先少转弯，其次短路线。';
  const report={passed:!errors.length,url,viewport:[320,568],selection:selection+'通过真实 Chrome 触控，无清盘路线回放。',results,screenshots,errors};
  await writeFile(resolve(output,outputName+'.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
  console.log(JSON.stringify({levels:results.filter(row=>row.level).length,screenshots:screenshots.length,errors,report:outputName+'.json'}));
}
