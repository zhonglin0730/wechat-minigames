import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from '@playwright/test';
import {legalPairs,tileCount} from '../src/core/board.ts';
import {getLevel} from '../src/content/levels.ts';
import {freshProgress,localDay,SAVE_KEY} from '../src/platform/store.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5191').origin;
const output=resolve(import.meta.dirname,'../artifacts/room-rewards');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report={kind:'real-browser-input-and-solver-replay',humanPlaytest:false,wechatDevice:false,
  origin,passed:false,checks:[],screenshots:[],errors:[]};

function progressAt(cleared,{companion=0,reducedMotion=false,sound=true}={}){
  const progress=freshProgress();
  progress.growth.cleared=cleared;
  progress.owned=cleared>=20?[0,1]:[0];
  progress.companion=companion;
  progress.reducedMotion=reducedMotion;
  progress.sound=sound;
  return progress;
}

async function fixture(width,height,progress){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<768,deviceScaleFactor:1});
  await context.addInitScript(({key,raw})=>{
    // One-time seed: a reload must read the player's newly saved state.
    if(!sessionStorage.getItem('room-reward-fixture')){
      localStorage.setItem(key,raw);
      sessionStorage.setItem('room-reward-fixture','1');
    }
    window.rewardArt=new Set();
    window.rewardText=new Set();
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(image.src)window.rewardArt.add(image.src.split('/').pop());
      return draw.call(this,image,...args);
    };
    const fillText=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(value,...args){
      window.rewardText.add(String(value));
      return fillText.call(this,value,...args);
    };
  },{key:SAVE_KEY,raw:JSON.stringify(progress)});
  const page=await context.newPage();
  page.setDefaultNavigationTimeout(30000);
  page.on('pageerror',error=>report.errors.push(error.message));
  assert.equal((await page.goto(origin+'/',{waitUntil:'domcontentloaded'})).status(),200);
  await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
  const state=()=>page.evaluate(()=>window.__linkGame);
  const caption=()=>page.locator('#status').innerText();
  async function tap(id){
    await page.waitForFunction(id=>window.__linkGame?.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:6000});
    const p=await page.evaluate(id=>{
      const c=window.__linkGame.controls.find(c=>c.id===id);
      const box=document.querySelector('canvas').getBoundingClientRect();
      return {x:box.x+c.x+c.w/2,y:box.y+c.y+c.h/2};
    },id);
    if(width<768)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(done)));
  }
  async function bounds(){
    const s=await state();
    for(const c of s.controls)assert.ok(c.x>=-1&&c.y>=-1&&c.x+c.w<=s.width+1&&c.y+c.h<=s.height+1,'offscreen control: '+c.id);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),true);
  }
  async function shot(name){
    const filename=name+'-'+width+'.png';
    await bounds();
    await page.screenshot({path:resolve(output,filename),timeout:60000});
    report.screenshots.push(filename);
  }
  const textSeen=pattern=>page.evaluate(source=>Array.from(window.rewardText).some(s=>new RegExp(source).test(s)),pattern.source);
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
  const pressed=id=>page.evaluate(id=>window.__linkGame.controls.find(c=>c.id===id)?.pressed,id);
  async function reload(){
    await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
  }
  return {page,state,caption,tap,bounds,shot,textSeen,raw,pressed,reload,close:async()=>{
    let timer;
    try{await Promise.race([context.close(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('browser context close timed out')),15000);})]);}
    finally{clearTimeout(timer);}
  }};
}

async function clearLevel(f,number){
  const level=getLevel(String(number));
  assert.equal((await f.state()).run.levelId,String(number));
  const snapshots=[];
  for(let step=0;step<level.stages[0].witness.length+8;step++){
    let current=await f.state();
    if(current.screen==='result')return snapshots;
    if(current.run.phase==='reshuffling'){
      await f.page.waitForFunction(()=>window.__linkGame.run.phase==='playing');
      current=await f.state();
    }
    assert.equal(current.screen,'game');assert.equal(current.run.phase,'playing');
    const pair=legalPairs(current.run.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    assert.ok(pair,'playing must offer a pair');
    await f.tap('tile-'+pair.a);await f.tap('tile-'+pair.b);
    const after=(await f.state()).run;
    if((after.goalMask??0)!==(current.run.goalMask??0))snapshots.push({mask:after.goalMask,left:tileCount(after.board)});
  }
  assert.equal((await f.state()).screen,'result','bounded replay must finish');
  return snapshots;
}

async function teaLoop(width,height){
  const progress=progressAt(49,{reducedMotion:width===1440,sound:width!==1440});
  progress.owned.push(2);progress.companion=2;
  const f=await fixture(width,height,progress);
  try{
    await f.tap('start');await clearLevel(f,50);
    const saved=await f.raw();
    await f.shot('tea-result');await f.tap('reward-play');
    assert.match(await f.caption(),/墨墨追着茶笺看/);
    assert.ok(!(await f.state()).controls.some(c=>c.id==='room-mat'));
    await f.page.waitForTimeout(680);await f.shot('tea-note');
    await f.tap('pet');assert.doesNotMatch(await f.caption(),/追着茶笺/);
    await f.tap('room-note');assert.match(await f.caption(),/墨墨追着茶笺看/);
    assert.equal(await f.raw(),saved);
    await f.tap('room-back');await f.tap('next');
    assert.equal((await f.state()).run.levelId,'51');
    if(width===320){
      await clearLevel(f,51);await f.tap('home');await f.tap('room');
      await f.tap('room-mat');assert.match(await f.caption(),/杯垫轻响/);
      assert.ok(!(await f.state()).controls.some(c=>c.id==='room-note'));
      await f.shot('coaster-51');
    }
    report.checks.push({number:50,viewport:[width,height],teaNoteReplay:true,coasterVerified:width===320});
  }finally{await f.close();}
}

async function rewardLoop(number,width,height){
  const start=progressAt(number-1);
  const double=number===12&&width===320;
  if(double){start.growth.day=localDay(Date.now());start.growth.dailyLevels=[11];}
  const f=await fixture(width,height,start);
  try{
    await f.tap('start');
    await f.shot('level-'+number+'-begin');
    const snapshots=await clearLevel(f,number);
    const won=await f.state();
    assert.equal(won.progress.growth.cleared,number);
    const tickets=double?2:1;
    assert.equal(won.progress.growth.tickets,tickets);
    const ticketLine=new RegExp('招募券 [+]'+tickets+'，过第 40 关可用');
    assert.ok(await f.textSeen(ticketLine));
    assert.match(await f.caption(),ticketLine);
    const roomId=number===12?'bell-room':'lamp-room';
    const roomControl=won.controls.find(c=>c.id===roomId);
    assert.ok(roomControl&&!roomControl.disabled);
    assert.ok(roomControl.w>won.width*.7,'room reward should be the main result action');
    if(number===24){
      assert.equal(won.run.goalMask,7);
      assert.ok(snapshots.some(s=>s.mask===7&&s.left>0),'find parts before clearing the board');
      assert.match(await f.caption(),/台灯|灯/);
    }
    await f.shot('level-'+number+'-result');
    const saved=await f.raw();
    await f.tap(roomId);
    assert.equal((await f.state()).screen,'room');
    if(number===12){
      await f.tap('room-chime');
      assert.match(await f.caption(),/风铃/);
      await f.page.waitForTimeout(220);
      await f.shot('bell-brought-home');
    }else{
      assert.equal(await f.pressed('room-lamp'),false);
      await f.shot('lamp-off');
      await f.tap('room-lamp');
      assert.equal(await f.pressed('room-lamp'),true);
      await f.page.waitForTimeout(850);
      await f.shot('lamp-on-cat-near');
      await f.tap('room-pencil');
      assert.match(await f.caption(),/拨.*笔/);
      await f.page.waitForTimeout(340);
      await f.shot('lamp-on-pencil');
      await f.page.waitForTimeout(1100);
      assert.equal(await f.pressed('room-lamp'),true,'pencil does not turn off lamp');
      await f.tap('room-item-lamp');
      assert.equal(await f.pressed('room-lamp'),false);
      await f.page.waitForTimeout(850);
      await f.shot('lamp-off-again');
    }
    const expected=JSON.parse(saved);
    // 本次从第 12 / 24 关单关起步，补到的是小橘的窗帘回忆，其他动作不能代领。
    assert.equal(expected.memories[0].readyMask,1);
    assert.equal(expected.memories[0].at[0],number);
    assert.deepEqual(JSON.parse(await f.raw()),expected,'room rewards must not change unrelated memories or records');
    await f.tap('room-back');
    assert.equal((await f.state()).screen,'result');
    assert.equal((await f.state()).run.runId,won.run.runId);
    await f.tap('next');
    assert.equal((await f.state()).run.levelId,String(number+1));
    await f.reload();
    const restored=await f.state();
    assert.equal(restored.progress.growth.cleared,number);
    assert.equal(restored.progress.growth.tickets,tickets);
    assert.equal(restored.run.levelId,String(number+1));
    assert.equal(restored.run.phase,'paused');
    report.checks.push({number,viewport:[width,height],goalProgress:snapshots,roomRoundTrip:true,nextLevelRetained:true,tickets});
    console.log('verified reward loop',number,width,height);
  }finally{await f.close();}
}

try{
  const early=await fixture(390,844,progressAt(8));
  try{
    await early.tap('start');await clearLevel(early,9);
    assert.equal((await early.state()).progress.owned.includes(1),false);
    assert.ok(await early.textSeen(/第 20 关花花来作伴/),'basket result should foreshadow the next cat');
    assert.match(await early.caption(),/第 20 关花花来作伴/);
    await early.shot('basket-flower-foreshadow');
    report.checks.push({number:9,flowerForeshadow:true,flowerNotGranted:true});
  }finally{await early.close();}
  for(const [width,height] of [[320,568],[390,844],[1440,900]]){
    await rewardLoop(12,width,height);
    await rewardLoop(24,width,height);
    await teaLoop(width,height);
  }
  const locked=await fixture(390,844,progressAt(23));
  try{
    await locked.tap('room');
    assert.equal((await locked.state()).controls.some(c=>c.id==='room-lamp'||c.id==='room-item-lamp'),false);
    report.checks.push({number:23,lampLocked:true});
  }finally{await locked.close();}
  const old=await fixture(390,844,progressAt(24,{companion:1,reducedMotion:true,sound:false}));
  try{
    await old.tap('room');await old.tap('room-lamp');
    assert.equal(await old.pressed('room-lamp'),true);
    await old.shot('old-save-lamp-reduced-motion');
    await old.tap('room-prev');
    await old.tap('room-chime');
    assert.match(await old.caption(),/花花/);
    await old.shot('flower-chime-reduced-motion');
    await old.tap('room-next');
    assert.equal(await old.pressed('room-lamp'),false,'chapter change clears visit state');
    console.log('verified old save chapter reset; reloading');
    await old.reload();await old.tap('room');
    assert.equal((await old.state()).progress.growth.cleared,24);
    assert.equal((await old.state()).progress.companion,1);
    await old.tap('room-lamp');
    assert.equal(await old.pressed('room-lamp'),true);
    report.checks.push({oldCleared24:true,reducedMotion:true,muted:true,chapterReset:true,refreshPreservesProgress:true});
    console.log('verified old save reload');
  }finally{await old.close();}
  assert.deepEqual(report.errors,[]);
  report.passed=true;
}finally{
  await writeFile(resolve(output,origin.includes('127.0.0.1')?'local.json':'public.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
  await browser.close();
}
