import {roomKeys,ASSET_FILES} from '../src/platform/assets.ts';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from '@playwright/test';
import {createGame} from '../src/core/game.ts';
import {legalPairs,tileCount} from '../src/core/board.ts';
import {getLevel} from '../src/content/levels.ts';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5191').origin;
const output=resolve(import.meta.dirname,'../artifacts/journey-browser');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report={origin,kind:'real-chrome-input-and-solver-replay',humanPlaytest:false,wechatDevice:false,
  passed:false,checks:[],screenshots:[],errors:[]};
const idFor=number=>number>72?'journey-'+(number-72):String(number);

function beforeLevel(number){
  const progress=freshProgress();progress.growth.cleared=Math.min(72,number-1);
  if(number>73)progress.growth.journeyCleared=number-73;
  progress.owned=number>72?[0,1,2,3]:[0];
  if(number>80)progress.owned.push(4);
  if(number>100)progress.owned.push(5);
  if(number>120)progress.owned.push(6);
  progress.growth.tickets=3;progress.growth.repeats=2;progress.growth.paws=2;
  return progress;
}

async function bounded(operation,label,ms=15000){
  let timer;
  try{return await Promise.race([operation,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out')),ms);})]);}
  finally{clearTimeout(timer);}
}

async function fixture(width,height,progress,path='/'){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<768,deviceScaleFactor:1});
  await context.addInitScript(({key,raw})=>{
    if(!sessionStorage.getItem('journey-fixture')){
      localStorage.setItem(key,raw);sessionStorage.setItem('journey-fixture','1');
    }
    window.journeyText=new Set();window.journeyArt=new Set();
    const paint=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(value,...args){
      window.journeyText.add(String(value));return paint.call(this,value,...args);
    };
    const image=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      if(source.src)window.journeyArt.add(source.src.split('/').pop());
      return image.call(this,source,...args);
    };
  },{key:SAVE_KEY,raw:JSON.stringify(progress)});
  const page=await context.newPage();page.setDefaultNavigationTimeout(30000);
  page.on('pageerror',error=>report.errors.push(error.message));
  async function goto(path){
    assert.equal((await page.goto(origin+path,{waitUntil:'domcontentloaded'})).status(),200);
    await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
  }
  await goto(path);
  const state=()=>page.evaluate(()=>window.__linkGame);
  const caption=()=>page.locator('#status').innerText();
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
  async function tap(id){
    await page.waitForFunction(id=>window.__linkGame?.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:12000});
    const point=await page.evaluate(id=>{
      const c=window.__linkGame.controls.find(c=>c.id===id);
      const box=document.querySelector('canvas').getBoundingClientRect();
      return {x:box.x+c.x+c.w/2,y:box.y+c.y+c.h/2};
    },id);
    if(width<768)await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  }
  async function bounds(){
    const s=await state(),ids=s.controls.map(c=>c.id);
    assert.equal(new Set(ids).size,ids.length,'control IDs must be unique');
    for(const c of s.controls)assert.ok(c.x>=-1&&c.y>=-1&&c.x+c.w<=s.width+1&&c.y+c.h<=s.height+1,'offscreen '+c.id);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),true);
    assert.equal(await page.evaluate(()=>Array.from(window.journeyText).some(s=>/undefined|NaN/.test(s))),false,'invalid visible text');
  }
  async function shot(name){
    await bounds();
    const {screen,run}=await state();
    const chapter=run?getLevel(run.levelId).chapter:0;
    const bg=['',...roomKeys.map(key=>ASSET_FILES[key])];
    const expected=screen==='home'?'a1-courtyard.webp':['game','result'].includes(screen)?bg[chapter]:undefined;
    await page.waitForFunction(({expected,bg})=>expected?window.journeyArt.has(expected):bg.some(f=>f&&window.journeyArt.has(f)),{expected,bg});
    const filename=name+'-'+width+'.png';
    await page.screenshot({path:resolve(output,filename),timeout:60000});report.screenshots.push(filename);
  }
  async function reload(){await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__linkGame?.controls.length>0);}
  const seen=pattern=>page.evaluate(source=>Array.from(window.journeyText).some(text=>new RegExp(source).test(text)),pattern.source);
  return {page,state,caption,raw,tap,bounds,shot,reload,goto,seen,close:()=>bounded(context.close(),'context close')};
}

async function clear(f,number,prioritizeStars=false){
  const initial=await f.state();assert.equal(initial.run.levelId,idFor(number));
  const limit=tileCount(initial.run.board)/2+6,changes=[];
  for(let step=0;step<limit;step++){
    let s=await f.state();if(s.screen==='result')return changes;
    if(s.run.phase==='reshuffling'){
      await f.page.waitForFunction(()=>window.__linkGame.run.phase==='playing');s=await f.state();
    }
    assert.equal(s.screen,'game');assert.equal(s.run.phase,'playing');
    const layout=s.run.board.layout;
    const targets=prioritizeStars?getLevel(idFor(number)).stages[0].goal.tiles.filter((_,i)=>!((s.run.goalMask??0)&1<<i)):[];
    const weight=i=>targets.reduce((sum,t)=>sum+(t===i?100:
      Number(layout[i].z>layout[t].z&&Math.abs(layout[i].x-layout[t].x)<1&&Math.abs(layout[i].y-layout[t].y)<1)),0);
    const pair=legalPairs(s.run.board).map(p=>({...p,priority:weight(p.a)+weight(p.b)}))
      .sort((a,b)=>b.priority-a.priority||a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    assert.ok(pair,'playing must offer a legal pair');
    await f.tap('tile-'+pair.a);await f.tap('tile-'+pair.b);
    const after=(await f.state()).run;
    if((after.goalMask??0)!==(s.run.goalMask??0))changes.push({mask:after.goalMask,left:tileCount(after.board)});
    if(prioritizeStars&&after.paw&&!s.run.paw){
      await f.page.waitForFunction(()=>document.querySelector('#status').textContent.includes('金爪章'));
      await f.shot('early-stars-earned');
    }
  }
  assert.equal((await f.state()).screen,'result','bounded actual clicks must finish');
  return changes;
}

async function tools(f,number,kind){
  const before=(await f.state()).run;
  const model=createGame(getLevel(idFor(number)),before.runId,before);
  const candidates=before.board.cells.map((_,index)=>({index,targets:model.toolTargets(kind,index)}));
  const target=candidates.sort((a,b)=>b.targets.length-a.targets.length)[0];assert.ok(target.targets.length>0);
  await f.tap('tool-'+kind);await f.tap('tile-'+target.index);
  assert.match(await f.caption(),new RegExp(target.targets.length+'\\s*张'));
  await f.shot('journey-'+number+'-'+kind+'-preview');
  await f.tap('tool-cancel');assert.deepEqual((await f.state()).run.board,before.board);
  await f.tap('tool-'+kind);await f.tap('tile-'+target.index);await f.tap('tool-confirm');
  await f.page.waitForFunction(()=>window.__linkGame.run.phase==='playing');
  const spent=(await f.state()).run;
  assert.equal(spent.toolUsed,true);
  assert.equal(tileCount(spent.board),tileCount(before.board)-target.targets.length);
  await f.reload();assert.equal((await f.state()).run.phase,'paused');await f.tap('start');
  const resumed=(await f.state()).run;
  assert.equal(resumed.runId,spent.runId);assert.equal(resumed.toolUsed,true);assert.deepEqual(resumed.board,spent.board);
  assert.ok((await f.state()).controls.filter(c=>['tool-bomb','tool-cat-clear'].includes(c.id)).every(c=>c.disabled));
  report.checks.push({number,tool:kind,removed:target.targets.length,previewCancel:true,spentAfterReload:true});
}

async function journeyLoop(number,width,height){
  const f=await fixture(width,height,beforeLevel(number));
  try{
    if(number===73){
      assert.equal((await f.state()).progress.growth.journeyCleared,undefined,'legacy 72 save remains readable');
      await f.page.waitForFunction(()=>window.journeyArt.has('a1-courtyard.webp'));
      await f.shot('old-72-home');
      await f.tap('levels');assert.ok(await f.seen(/初遇篇/));assert.ok(await f.seen(/再访篇/));
      await f.shot('journey-levels');await f.tap('levels-main');await f.shot('main-levels');
      await f.tap('levels-journey');await f.tap('back');
    }
    const newCat={80:4,100:5,120:6,140:7}[number];
    if(newCat!==undefined&&width===390){
      await f.tap('cats');await f.tap('recruit');
      assert.equal((await f.state()).controls.find(c=>c.id==='use-ticket').disabled,true,'new cat remains locked before its milestone');
      await f.tap('recruit-back');await f.tap('back');
    }
    await f.tap('start');assert.equal((await f.state()).run.levelId,idFor(number));
    await f.shot('journey-'+number+'-begin');
    if(number===73&&(width===320||width===390))await tools(f,number,width===320?'bomb':'cat-clear');
    const goalChanges=await clear(f,number);
    const won=await f.state();assert.equal(won.progress.growth.cleared,72);assert.equal(won.progress.growth.journeyCleared,number-72);
    await f.shot('journey-'+number+'-result');
    if(number===140){await f.tap('next');assert.equal((await f.state()).screen,'room');await f.shot('journey-complete-room');await f.tap('room-back');}
    if(newCat!==undefined&&width===390){
      const resultRun=(await f.state()).run.runId;
      await f.tap('reward-recruit');assert.equal((await f.state()).screen,'recruit');
      const before=(await f.state()).progress;assert.equal(before.owned.includes(newCat),false);
      assert.equal((await f.state()).controls.find(c=>c.id==='use-ticket').disabled,false);
      await f.tap('use-ticket');
      const after=(await f.state()).progress;assert.equal(after.owned.includes(newCat),true);
      assert.equal(after.growth.tickets,before.growth.tickets-1);
      await f.shot('new-cat-'+number);await f.tap('greet');
      assert.equal((await f.state()).progress.companion,newCat);
      await f.shot('first-meet-'+number);await f.tap('room-back');await f.tap('recruit-back');
      assert.equal((await f.state()).screen,'result');assert.equal((await f.state()).run.runId,resultRun);
      await f.tap('home');await f.tap('cats');
      assert.equal((await f.state()).controls.find(c=>c.id==='cat:'+newCat).disabled,false);
      await f.shot('new-cat-roster-'+number);await f.reload();
      assert.equal((await f.state()).progress.owned.includes(newCat),true);
    }else if(number<140){
      await f.tap('next');assert.equal((await f.state()).run.levelId,idFor(number+1));await f.reload();
      assert.equal((await f.state()).run.levelId,idFor(number+1));assert.equal((await f.state()).run.phase,'paused');
    }else await f.reload();
    assert.equal((await f.state()).progress.growth.journeyCleared,number-72);
    report.checks.push({number,viewport:[width,height],goalChanges,cleared:true,newCat:width===390?newCat:undefined,
      rewardRecruitReturn:newCat!==undefined&&width===390,refreshPreserved:true});
    console.log('verified journey',number,width,height);
  }finally{await f.close();}
}

try{
  const build=await fetch(origin+'/game.js',{signal:AbortSignal.timeout(30000)});assert.equal(build.status,200);
  const bytes=Buffer.from(await build.arrayBuffer());
  report.gameScript={bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  for(const [width,height,numbers] of [[320,568,[73,140]],[390,844,[73,80,100,120,140]],[1440,900,[73,140]]]){
    for(const number of numbers)await journeyLoop(number,width,height);
  }
  for(const priority of [false,true]){
    const f=await fixture(390,844,beforeLevel(84));
    try{
      await f.tap('start');
      const steps=await clear(f,84,priority);
      const last=steps.at(-1);
      assert.equal(last.mask,63);assert.equal(last.left>=24,priority);
      const won=await f.state();
      assert.equal(won.screen,'result');assert.equal(won.progress.growth.journeyCleared,12);
      assert.equal(Boolean(won.progress.records['journey-12'].paw),priority);
      assert.ok(!won.run.toolUsed);
      await f.shot('stars-'+(priority?'first':'short'));
      if(priority){await f.tap('reward-play');assert.match(await f.caption(),/追着星光/);await f.tap('room-back');}
      await f.reload();assert.equal(Boolean((await f.state()).progress.records['journey-12'].paw),priority);
      report.checks.push({number:84,priority,remainingAtGoal:last.left,paw:priority,refreshPreserved:true});
    }finally{await f.close();}
  }
  const progress=freshProgress();progress.growth.cleared=4;progress.sequence=1;
  progress.records['4']={stars:1,score:1000,clears:1,lastRunId:'ltc-1'};
  const mastery=await fixture(320,568,progress);
  try{
    await mastery.tap('levels');assert.ok(await mastery.seen(/本章星星 1 \/ 36/));
    assert.ok((await mastery.state()).controls.some(c=>c.id==='mastery:4'));
    await mastery.shot('mastery-levels');await mastery.tap('mastery:4');await clear(mastery,4);
    assert.match(await mastery.caption(),/从 1 星升到 3 星/);assert.match(await mastery.caption(),/纪录提高/);
    assert.equal((await mastery.state()).progress.records['4'].stars,3);await mastery.shot('mastery-result');
    const saved=await mastery.raw();
    for(const number of [73,140]){
      await mastery.goto('/?level='+number);assert.equal((await mastery.state()).run.levelId,idFor(number));
      const pair=legalPairs((await mastery.state()).run.board)[0];await mastery.tap('tile-'+pair.a);await mastery.tap('tile-'+pair.b);
      assert.equal(await mastery.raw(),saved,'isolated journey preview must not write normal progress');
      await mastery.shot('isolated-preview-'+number);
    }
    await mastery.goto('/');assert.equal((await mastery.state()).progress.growth.cleared,4);
    assert.equal((await mastery.state()).progress.records['4'].stars,3);
    report.checks.push({masteryReplay:true,starUpgrade:true,personalBest:true,isolatedPreviews:[73,140],normalSavePreserved:true});
  }finally{await mastery.close();}
  assert.deepEqual(report.errors,[]);report.passed=true;
}finally{
  await writeFile(resolve(output,origin.includes('127.0.0.1')?'local.json':'public.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
  await bounded(browser.close(),'browser close',60000);
}
