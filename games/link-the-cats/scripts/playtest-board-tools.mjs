import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {isExposed,legalPairs,tileCount} from '../src/core/board.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5190').origin;
const label=process.argv.includes('--before')?'before':'after';
const cadenceFrom=process.argv.find(arg=>arg.startsWith('--cadence-only='));
const cadenceStart=cadenceFrom?Number(cadenceFrom.split('=')[1]):25;
assert.ok(Number.isInteger(cadenceStart)&&cadenceStart>=25&&cadenceStart+6<=72);
const output=resolve(import.meta.dirname,'../artifacts/board-tools');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
const page=await context.newPage();
const results=[],cadence=[],errors=[];
page.on('pageerror',error=>errors.push(error.message));
const state=()=>page.evaluate(()=>window.__linkGame);
let canvas;

async function open(number){
  await page.goto(origin+'/?level='+number);
  await page.waitForFunction(()=>window.__linkGame?.controls.some(c=>c.id.startsWith('tile-')));
  canvas=await page.locator('canvas').boundingBox();
}
async function touch(control){
  assert.ok(control&&!control.disabled);
  await page.touchscreen.tap(canvas.x+control.x+control.w/2,canvas.y+control.y+control.h/2);
}
const paint=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
async function click(id){
  await touch((await state()).controls.find(c=>c.id===id));
  await paint();
}

function targetFor(level,run,tool){
  const model=createGame(level,run.runId,run);
  const covered=run.board.cells.flatMap((cat,id)=>cat!==null&&!isExposed(run.board,id)?[id]:[]);
  return run.board.cells.flatMap((_,index)=>{
    const ids=model.toolTargets(tool,index);
    if(!ids.length)return [];
    const cells=[...run.board.cells];
    ids.forEach(id=>{cells[id]=null;});
    const next={...run.board,cells};
    const revealed=covered.filter(id=>isExposed(next,id)).length;
    return [{index,removed:ids.length,revealed}];
  }).sort((a,b)=>(2*b.removed+b.revealed)-(2*a.removed+a.revealed)||b.revealed-a.revealed)[0];
}

async function play(number,tool,useAfter,screenshots=false){
  const level=getLevel(String(number));
  let frame=await state();
  assert.equal(frame.run.levelId,level.id);
  const cards=tileCount(frame.run.board);
  let matches=0,tightTurns=0,used;
  while(frame.run.phase!=='won'){
    if(frame.run.phase==='reshuffling'){
      await page.waitForFunction(()=>window.__linkGame.run.phase==='playing',null,{timeout:3000});
      frame=await state();
    }
    assert.equal(frame.run.phase,'playing');
    const {run,controls}=frame;
    if(tool&&!used&&matches===useAfter){
      const target=targetFor(level,run,tool);
      assert.ok(target,number+' / '+tool);
      const optionsBefore=legalPairs(run.board).length;
      await click('tool-'+tool);await click('tile-'+target.index);
      const caption=await page.locator('#status').innerText();
      if(screenshots)await page.screenshot({path:resolve(output,label+'-'+number+'-'+tool+'-target.png')});
      await click('tool-confirm');
      frame=await state();
      assert.equal(frame.run.toolUsed,true);
      assert.equal(tileCount(frame.run.board),tileCount(run.board)-target.removed);
      used={...target,optionsBefore,optionsAfter:legalPairs(frame.run.board).length,
        revealed:frame.run.shuffleCount>run.shuffleCount?0:target.revealed,shuffled:frame.run.shuffleCount>run.shuffleCount};
      if(label==='after')assert.ok(caption.includes('清除 '+target.removed+' 张 · '+
        (used.shuffled?'随后重排':'揭开 '+target.revealed+' 张')),caption);
      if(screenshots)await page.screenshot({path:resolve(output,label+'-'+number+'-'+tool+'-used.png')});
      continue;
    }
    const pairs=legalPairs(run.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length||a.a-b.a);
    if(pairs.length<=2&&tileCount(run.board)>8)tightTurns++;
    const [choice]=pairs;
    assert.ok(choice,number);
    for(const id of [choice.a,choice.b])await touch(controls.find(c=>c.id==='tile-'+id));
    await paint();
    frame=await state();
    assert.equal(frame.run.matchCount,run.matchCount+1);
    matches++;
  }
  assert.equal(frame.screen,'result');
  const record={number,tool:tool??'none',cards,matches,tightTurns,reshuffles:frame.run.shuffleCount,...(used?{useAfter,used}:{})};
  console.log(JSON.stringify(record));
  return record;
}

try{
  for(const [number,percent] of cadenceFrom?[]:[[25,0],[34,.25],[46,.25],[55,0],[64,.25],[70,0]]){
    const size=tileCount(getLevel(String(number)).stages[0].board);
    for(const tool of [undefined,'bomb','cat-clear']){
      await open(number);
      results.push(await play(number,tool,Math.floor(size/2*percent),[25,55,70].includes(number)));
    }
  }
  await open(cadenceStart);
  for(let number=cadenceStart;number<=cadenceStart+6;number++){
    const {controls}=await state();
    const offered=controls.some(c=>c.id==='tool-bomb'&&!c.disabled);
    const run=await play(number,offered?(number===cadenceStart+3?'cat-clear':'bomb'):undefined,8);
    cadence.push({number,offered,matches:run.matches,reshuffles:run.reshuffles});
    if(number<cadenceStart+6){await click('next');await page.waitForFunction(()=>window.__linkGame?.controls.some(c=>c.id.startsWith('tile-')));}
  }
  assert.deepEqual(errors,[]);
}finally{
  const report={origin,viewport:[390,844],results,cadence,errors};
  const reportName=cadenceFrom?label+'-cadence-'+cadenceStart:label+'-balance';
  await writeFile(resolve(output,reportName+'.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
