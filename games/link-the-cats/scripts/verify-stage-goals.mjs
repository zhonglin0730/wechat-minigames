import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {legalPairs,tileCount} from '../src/core/board.ts';
import {getLevel} from '../src/content/levels.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5190').origin;
const output=resolve(import.meta.dirname,'../artifacts/stage-goals');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({args:process.argv.includes('--software')?['--disable-gpu']:[],executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[];
const explore=process.argv.includes('--explore');

async function play({number,width,height,mark,done,bomb}){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<768});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.at=1000;
    window.requestAnimationFrame=cb=>raf(()=>cb(window.at));
    performance.now=()=>window.at;
  });
  const frame=ms=>page.evaluate(ms=>new Promise(done=>{
    window.at+=ms;requestAnimationFrame(()=>done());
  }),ms);
  assert.equal((await page.goto(origin+'/?level='+number)).status(),200);
  const level=getLevel(String(number)),stage=level.stages[0],goal=stage.goal;
  const total=goal.tiles.length,full=(1<<total)-1;
  const state=()=>page.evaluate(()=>window.__linkGame);
  await page.waitForFunction(()=>window.__linkGame?.controls.some(c=>c.id.startsWith('tile-')));
  const canvas=await page.locator('canvas').boundingBox();
  async function tap(id){
    await page.waitForFunction(id=>window.__linkGame.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:4000});
    const c=(await state()).controls.find(c=>c.id===id);
    const x=canvas.x+c.x+c.w/2,y=canvas.y+c.y+c.h/2;
    if(width<768)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
    await frame(130);
  }
  const shot=name=>page.screenshot({path:resolve(output,number+'-'+width+'-'+name+'.png')});
  const initial=await state();
  assert.equal(initial.run.levelId,String(number));
  assert.equal(initial.run.goalMask??0,0);
  const marked=initial.controls.filter(c=>c.label.includes(mark));
  assert.equal(marked.length,total);
  assert.ok(marked.some(c=>c.disabled));
  const caption=()=>page.locator('#status').innerText();
  assert.match(await caption(),new RegExp('0\\s*[/／]\\s*'+total));
  await shot('begin');
  let completedWith,firstMark,bombStars;
  if(bomb){
    await tap('tool-bomb');await tap('tile-77');
    assert.match(await caption(),/含 2 张星牌/);
    await shot('bomb-preview');await tap('tool-confirm');
    const after=await state();
    assert.equal(after.run.toolUsed,true);
    assert.equal(after.run.goalMask,3);
    assert.match(await caption(),/星牌 2 \/ 6/);
    bombStars=2;
    await shot('bomb-open');
  }
  const hand=run=>run.matchCount-(run.rush?.total??0);
  for(let step=0;;step++){
    let current=await state();
    if(current.run.phase==='won')break;
    assert.ok(step<stage.witness.length,'手消次数不应超过整盘对数');
    if(current.run.phase==='reshuffling'){
      await frame(550);
    }
    // Rush strikes and finishers can consume a future move in the original solution.
    await frame(480);await frame(380);current=await state();
    assert.equal(current.run.phase,'playing');
    const pairs=legalPairs(current.run.board);
    const planned=!bomb&&!explore&&stage.witness.find(([a,b])=>
      pairs.some(p=>p.a===a&&p.b===b||p.a===b&&p.b===a));
    const pair=pairs.sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    const [a,b]=planned||[pair.a,pair.b];
    await tap('tile-'+a);
    const held=(await state()).run;
    assert.equal(held.selected,a);
    assert.notEqual(held.board.cells[b],null);
    await tap('tile-'+b);
    const after=(await state()).run;
    assert.equal(hand(after),hand(current.run)+1);
    assert.equal((after.goalMask??0)&(current.run.goalMask??0),current.run.goalMask??0);
    if(after.goalMask&&!firstMark&&!bomb){firstMark=after.matchCount;await shot('first-mark');}
    if(after.goalMask===full&&completedWith===undefined&&after.phase==='playing'){
      completedWith=tileCount(after.board);
      assert.match(await caption(),new RegExp(total+'\\s*[/／]\\s*'+total));
      await shot('goal-complete');
    }
  }
  const end=await state();
  assert.equal(end.screen,'result');
  assert.equal(end.run.goalMask,full);
  assert.ok((await caption()).includes(done));
  assert.ok(completedWith>0);
  await shot('result');
  checks.push({number,viewport:[width,height],marked:total,firstMark,bombStars,completedWith,usedBomb:!!bomb,
    assisted:end.run.rush?.total??0,shuffles:end.run.shuffleCount});
  await context.close();
}

try{
  await play({number:35,width:320,height:568,mark:'目标纽扣',done:'纽扣找齐了'});
  await play({number:50,width:390,height:844,mark:'目标茶笺',done:'茶笺收齐了'});
  await play({number:67,width:390,height:844,mark:'目标星牌',done:'星垛拆开了',bomb:true});
  await play({number:67,width:1440,height:900,mark:'目标星牌',done:'星垛拆开了'});
  assert.deepEqual(errors,[]);
  const report={origin,checks,errors};
  await writeFile(resolve(output,new URL(origin).hostname==='127.0.0.1'?'local.json':'public.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}finally{await browser.close();}
