import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {tileCount} from '../src/core/board.ts';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5190').origin;
const output=resolve(import.meta.dirname,'../artifacts/board-tools');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const checks=[],errors=[];

async function fixture(width,height,path,progress){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<768});
  if(progress)await context.addInitScript(({key,raw})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
  },{key:SAVE_KEY,raw:JSON.stringify(progress)});
  const page=await context.newPage();
  const clickAt=(x,y)=>width<768?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  page.on('pageerror',error=>errors.push(error.message));
  const state=()=>page.evaluate(()=>window.__linkGame);
  async function tap(id){
    await page.waitForFunction(id=>window.__linkGame?.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:4000});
    const target=(await state()).controls.find(c=>c.id===id);
    const canvas=await page.locator('canvas').boundingBox();
    const x=canvas.x+target.x+target.w/2,y=canvas.y+target.y+target.h/2;
    await clickAt(x,y);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  }
  const shot=name=>page.screenshot({path:resolve(output,name+'-'+width+'.png')});
  const response=await page.goto(origin+path);
  assert.equal(response.status(),200);
  await page.waitForFunction(()=>window.__linkGame?.controls.length);
  return {context,page,state,tap,shot,clickAt};
}

async function tapCoveredCorner(f){
  const controls=(await f.state()).controls.filter(c=>c.id.startsWith('tile-'));
  const canvas=await f.page.locator('canvas').boundingBox();
  for(const card of controls.filter(c=>c.disabled))for(const x of [card.x+5,card.x+card.w-5])for(const y of [card.y+5,card.y+card.h-5]){
    const topTile=controls.findLast(c=>x>=c.x&&x<c.x+c.w&&y>=c.y&&y<c.y+c.h);
    if(topTile?.id!==card.id)continue;
    await f.clickAt(canvas.x+x,canvas.y+y);
    await f.page.waitForFunction(()=>document.querySelector('#status').textContent.includes('被压着')&&
      window.__linkGame.controls.some(c=>c.id==='tool-confirm'&&c.disabled),null,{timeout:3000});
    return;
  }
  assert.fail('A covered tile must have a testable corner');
}

async function use(f,number,tool,exerciseCancel=false){
  const before=(await f.state()).run;
  assert.equal(before.levelId,String(number));
  const model=createGame(getLevel(String(number)),before.runId,before);
  const targets=before.board.cells.map((_,index)=>({index,tiles:model.toolTargets(tool,index)}))
    .sort((a,b)=>b.tiles.length-a.tiles.length)[0];
  assert.ok(targets.tiles.length>0);
  if(tool==='bomb')assert.ok(targets.tiles.length<=8);
  await f.tap('tool-'+tool);
  assert.ok((await f.state()).controls.every(c=>c.id!=='tool-confirm'||c.disabled));
  await f.tap('tile-'+targets.index);
  assert.match(await f.page.locator('#status').innerText(),new RegExp(targets.tiles.length+'\\s*张'));
  await f.shot(tool+'-target');
  if(exerciseCancel){
    await tapCoveredCorner(f);
    await f.tap('tool-cancel');
    const canceled=(await f.state()).run;
    assert.deepEqual(canceled.board,before.board);
    assert.equal(canceled.toolUsed,undefined);
    assert.ok(canceled.remainingMs<before.remainingMs);
    await f.tap('tool-'+tool);await f.tap('tile-'+targets.index);
  }
  await f.tap('tool-confirm');
  const after=(await f.state()).run;
  assert.equal(after.toolUsed,true);
  assert.equal(tileCount(after.board),tileCount(before.board)-targets.tiles.length);
  assert.equal(after.matchCount-before.matchCount,targets.tiles.length/2);
  if(after.shuffleCount===before.shuffleCount){
    const removed=before.board.cells.flatMap((cat,i)=>cat!==null&&after.board.cells[i]===null?[i]:[]);
    assert.deepEqual(removed,[...targets.tiles].sort((a,b)=>a-b));
  }
  if(tool==='cat-clear')assert.ok(!after.board.cells.includes(before.board.cells[targets.index]));
  assert.ok((await f.state()).controls.every(c=>!['tool-bomb','tool-cat-clear'].includes(c.id)||c.disabled));
  await f.shot(tool+'-spent');
  return {number,tool,removed:targets.tiles.length,cancelVerified:exerciseCancel};
}

try{
  for(const [width,height,number,tool] of [[320,568,25,'bomb'],[390,844,25,'cat-clear'],[1440,900,67,'bomb']]){
    const f=await fixture(width,height,'/?level='+number);
    const {controls}=await f.state();
    for(const c of controls.filter(c=>c.id.startsWith('tool-'))){
      assert.ok(c.x>=0&&c.y>=0&&c.x+c.w<=width&&c.y+c.h<=height&&c.h>=44,c.id);
    }
    await f.shot('tool-footer');
    checks.push({viewport:[width,height],...await use(f,number,tool,true)});
    assert.equal(await f.page.evaluate(key=>localStorage.getItem(key),SAVE_KEY),null);
    await f.context.close();
  }
  const progress=freshProgress();progress.growth.cleared=24;progress.sequence=1;progress.lastSampleId='25';
  progress.active=createGame(getLevel('25'),'ltc-1').snapshot();
  const f=await fixture(390,844,'/',progress);
  await f.tap('start');await use(f,25,'cat-clear');
  const spent=(await f.state()).run;
  await f.page.reload();await f.tap('start');
  const restored=await f.state();
  assert.equal(restored.run.toolUsed,true);
  assert.equal(restored.run.runId,spent.runId);
  assert.deepEqual(restored.run.board,spent.board);
  assert.ok(restored.controls.every(c=>!['tool-bomb','tool-cat-clear'].includes(c.id)||c.disabled));
  await f.context.close();
  const bell=await fixture(390,844,'/?level=12');
  assert.ok((await bell.state()).controls.every(c=>!c.id.startsWith('tool-')));
  await bell.context.close();
  const unstocked=await fixture(390,844,'/?level=26');
  assert.ok((await unstocked.state()).controls.every(c=>!c.id.startsWith('tool-')));
  await unstocked.context.close();
  assert.deepEqual(errors,[]);
  const report={origin,checks,pauseReloadKeepsUse:true,bellAndUnstockedBoardProtected:true,errors};
  const file=new URL(origin).hostname==='127.0.0.1'?'local.json':'public.json';
  await writeFile(resolve(output,file),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}finally{await browser.close();}
