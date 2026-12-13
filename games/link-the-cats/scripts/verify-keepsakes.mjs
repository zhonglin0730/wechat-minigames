// 仅本机。独立临时浏览器上下文，不读写玩家已有的进度。
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {legalPairs,tileCount} from '../src/core/board.ts';

const origin=new URL(process.argv[2]);
assert.ok(['127.0.0.1','localhost'].includes(origin.hostname));
const dir=resolve(import.meta.dirname,'../artifacts/keepsakes');
await mkdir(dir,{recursive:true});
const bytes=await readFile(resolve(import.meta.dirname,'../dist/game.js'));
assert.ok(Buffer.from(await (await fetch(new URL('/game.js',origin))).arrayBuffer()).equals(bytes));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report={sha256:createHash('sha256').update(bytes).digest('hex'),shots:[],errors:[],arrivals:[],home:[],followUp:[]};
function progressAt(n){
  const p=freshProgress();
  p.growth.cleared=Math.min(72,n);p.growth.journeyCleared=Math.max(0,n-72);
  if(n>=20)p.owned=[0,1];
  return p;
}
async function fixture(width,height,progress){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',error=>report.errors.push(error.message));
  await page.addInitScript(({key,raw})=>{
    localStorage.setItem(key,raw);
    const raf=requestAnimationFrame.bind(window);
    window.testAt=1000;
    window.requestAnimationFrame=cb=>raf(()=>cb(window.testAt));
    performance.now=()=>window.testAt;
  },{key:SAVE_KEY,raw:JSON.stringify(progress)});
  const state=()=>page.evaluate(()=>window.__linkGame);
  const step=ms=>page.evaluate(ms=>new Promise(done=>{window.testAt+=ms;requestAnimationFrame(()=>done());}),ms);
  const shot=async name=>{
    const file=name+'-'+width+'.png';
    await page.screenshot({path:resolve(dir,file)});
    report.shots.push(file);
  };
  const tap=async id=>{
    const {x,y}=await page.evaluate(id=>{
      const s=window.__linkGame,control=s.controls.find(c=>!c.disabled&&c.id===id);
      if(!control)throw Error(s.screen+' 缺少按钮 '+id);
      const b=document.querySelector('#game').getBoundingClientRect();
      return {x:b.x+control.x+control.w/2,y:b.y+control.y+control.h/2};
    },id);
    if(width>=768)await page.mouse.click(x,y);
    else await page.touchscreen.tap(x,y);
    await step(17);
  };
  await page.goto(origin.href,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.__linkGame?.controls.length);
  await step(80);
  return {state,tap,shot,step,status:()=>page.locator('#status').textContent(),close:()=>page.close()};
}
async function menus(w,h){
  const {state,tap,shot,step,status,close}=await fixture(w,h,progressAt(0));
  assert.match(await status(),/再过 3 关，格纹窗帘/);
  await shot('home');await tap('cats');await shot('guide');
  assert.deepEqual((await state()).controls.filter(c=>c.id.startsWith('cat:')&&!c.disabled).map(c=>c.id),['cat:0']);
  await tap('back');await tap('levels');await shot('levels');
  assert.equal((await state()).controls.filter(c=>c.id.startsWith('level:')&&!c.disabled).length,1);
  await tap('back');await tap('settings');await shot('settings');await tap('motion');await tap('sound');
  const quiet=await state(),prefs=quiet.progress;
  assert.equal(prefs.sound,false);assert.equal(prefs.reducedMotion,true);
  assert.match(quiet.controls.find(c=>c.id==='music').label,/静音/);
  await shot('quiet');await tap('back');await tap('start');
  for(const pair of getLevel('1').stages[0].witness)for(const i of pair)await tap('tile-'+i);
  assert.equal((await state()).screen,'result');
  await shot('quiet-win');await tap('pet-winner');await step(2200);
  assert.equal((await state()).progress.records['1'].clears,1);
  await tap('next');assert.equal((await state()).run.levelId,'2');
  await close();
}
async function arrival(id){
  const p=progressAt(140);p.growth.paws=3;p.growth.tickets=1;
  const {state,tap,shot,step,close}=await fixture(320,568,p);
  await tap('cats');await tap('recruit');await tap('redeem:'+id);
  const got=(await state()).progress;assert.ok(got.owned.includes(id));assert.equal(got.growth.paws,0);
  await step(690);await shot('arrive-'+id);await step(1300);await shot('rest-'+id);
  await tap('pet-arrival');await step(350);assert.deepEqual((await state()).progress,got);
  await tap('greet');const room=await state();assert.equal(room.screen,'room');assert.equal(room.progress.companion,id);
  await shot('first-room-'+id);report.arrivals.push(id);await close();
}
async function toolFrames(tool){
  const {state,tap,shot,step,close}=await fixture(390,844,progressAt(24));
  await tap('start');
  const initial=(await state()).run,model=createGame(getLevel('25'),initial.runId,initial);
  const target=initial.board.cells.map((_,index)=>({index,tiles:model.toolTargets(tool,index)}))
    .sort((a,b)=>b.tiles.length-a.tiles.length)[0];
  assert.ok(target.tiles.length);
  await tap('tool-'+tool);await tap('tile-'+target.index);await shot(tool+'-preview');
  await tap('tool-confirm');
  const after=(await state()).run;
  assert.equal(tileCount(initial.board)-tileCount(after.board),target.tiles.length);
  let age=17;
  for(const ms of [17,90,180,330,780]){
    await step(ms-age);age=ms;
    await shot(tool+'-'+ms);
    const s=await state();
    assert.equal(s.controls.filter(c=>['tool-bomb','tool-cat-clear'].includes(c.id)&&c.disabled).length,2);
    assert.ok(s.controls.some(c=>c.id.startsWith('tile-')&&!c.disabled));
  }
  await close();
  // 新开同一局，在道具动画刚开始时实点下一对，避免只测到按钮处于可用状态。
  const quick=await fixture(320,568,progressAt(24));
  await quick.tap('start');await quick.tap('tool-'+tool);
  await quick.tap('tile-'+target.index);await quick.tap('tool-confirm');
  const spent=(await quick.state()).run;
  assert.equal(spent.toolUsed,true);
  const [pair]=legalPairs(spent.board);assert.ok(pair);
  await quick.tap('tile-'+pair.a);
  assert.equal((await quick.state()).run.selected,pair.a);
  await quick.tap('tile-'+pair.b);
  const linked=(await quick.state()).run;
  assert.equal(linked.matchCount,spent.matchCount+1);
  assert.equal(tileCount(linked.board),tileCount(spent.board)-2);
  report.followUp.push({tool,removed:target.tiles.length,pair:[pair.a,pair.b],clockStepMs:17});
  await quick.close();
}
async function winners(n){
  const {state,tap,shot,step,close}=await fixture(320,568,progressAt(n-1));
  await tap('start');
  let skipped=0;
  for(const pair of getLevel(String(n)).stages[0].witness){
    const {board,rush}=(await state()).run;
    if(board.cells[pair[0]]===null){
      // 新一轮会重置 assists，整盘跳过的配对还包括前一轮终结技。
      assert.ok(++skipped<=(rush?.total??0));
      assert.equal(board.cells[pair[1]],null);
      continue;
    }
    for(const i of pair)await tap('tile-'+i);
  }
  const win=await state();assert.equal(win.screen,'result');
  assert.equal(skipped,win.run.rush?.total??0);
  if(n===20)assert.ok(win.gift&&win.progress.owned.includes(1));
  let age=17;
  for(const time of [17,170,500,920,1420,2100]){
    await step(time-age);age=time;
    await shot('win-'+n+'-'+time);
  }
  await tap('pet-winner');await step(150);await tap('pet-winner');
  assert.deepEqual((await state()).progress,win.progress);
  await tap('next');assert.equal((await state()).run.levelId,String(n+1));await close();
}
try{
  const sizes=[[320,568],[390,844],[1440,900]];
  for(const size of sizes)await menus(...size);
  const past=progressAt(8);past.sequence=8;
  for(let n=1;n<=8;n++)past.records[n]={score:n*900,stars:n<=3?3:1+(n%3),clears:1,lastRunId:'ltc-'+n};
  const mixed=await fixture(320,568,past);
  await mixed.tap('levels');await mixed.shot('in-progress');
  const menu=(await mixed.state()).controls;
  assert.match(menu.find(c=>c.id==='level:4').label,/揭开窗边.*2 星/);
  assert.match(menu.find(c=>c.id==='level:9').label,/藤编睡篮.*当前关/);
  assert.equal(menu.find(c=>c.id==='level:12').disabled,true);
  assert.equal(menu.find(c=>c.id==='mastery:4').label,'补星 · 第 4 关');
  await mixed.tap('level:9');
  for(const i of getLevel('9').stages[0].witness[0])await mixed.tap('tile-'+i);
  await mixed.tap('pause');await mixed.tap('home');await mixed.tap('levels');
  const active=(await mixed.state()).run;
  assert.equal(active.matchCount,1);
  await mixed.tap('mastery:4');
  assert.equal((await mixed.state()).screen,'confirm');
  await mixed.shot('protect-run');await mixed.tap('cancel');
  assert.equal((await mixed.state()).screen,'levels');
  await mixed.tap('back');await mixed.tap('start');
  const resumed=(await mixed.state()).run;
  assert.equal(resumed.levelId,'9');assert.equal(resumed.runId,active.runId);
  assert.deepEqual(resumed.board,active.board);
  await mixed.tap('pause');await mixed.tap('home');await mixed.tap('levels');
  await mixed.tap('level:4');await mixed.tap('confirm-restart');
  assert.equal((await mixed.state()).progress.growth.cleared,8);
  await mixed.tap('pause');await mixed.tap('home');
  assert.equal(await mixed.status(),'第 4 关');
  await mixed.shot('replay');await mixed.close();
  const late=progressAt(139);late.sequence=139;
  late.records['journey-61']={stars:2,score:2000,clears:1,lastRunId:'ltc-133'};
  const revisit=await fixture(320,568,late);
  await revisit.tap('start');
  const lastBoard=(await revisit.state()).run;
  assert.equal(lastBoard.levelId,'journey-68');
  for(const i of getLevel(lastBoard.levelId).stages[0].witness[0])await revisit.tap('tile-'+i);
  await revisit.tap('pause');await revisit.tap('home');await revisit.tap('levels');
  const replayButton=(await revisit.state()).controls.find(c=>c.id==='mastery:journey-61');
  assert.equal(replayButton.label,'补星 · 第 133 关');
  await revisit.shot('revisit-stars');await revisit.tap(replayButton.id);
  assert.equal((await revisit.state()).screen,'confirm');
  await revisit.shot('protect-revisit');await revisit.tap('cancel');
  assert.equal((await revisit.state()).run.levelId,'journey-68');
  await revisit.close();
  for(const [cleared,label] of [[19,'花花到家'],[39,'可寻访墨墨'],[72,'月下窗影'],[82,'阳光窗台合影'],[139,'可寻访糯糯']]){
    const f=await fixture(320,568,progressAt(cleared)),line=await f.status();
    assert.ok(line.includes(label),line);report.home.push(line);await f.shot('home-'+(cleared+1));await f.close();
  }
  const full=progressAt(140);
  full.owned=[0,1,2,3,4,5,6,7];
  for(const size of sizes){
    const f=await fixture(...size,full);
    await f.tap('cats');await f.tap('cat:6');assert.equal((await f.state()).progress.companion,6);
    await f.shot('gallery');await f.tap('back');await f.tap('levels');await f.shot('journey');
    await f.tap('levels-main');await f.shot('chapter');await f.tap('back');await f.tap('room');
    await f.shot('roof');await f.close();
  }
  for(let id=2;id<8;id++)await arrival(id);
  for(const n of [4,20])await winners(n);
  for(const tool of ['bomb','cat-clear'])await toolFrames(tool);
  assert.deepEqual(report.errors,[]);
  console.log('首页、选关、图鉴、设置、猫屋、八猫动作通过，截图 '+report.shots.length+' 张');
  await writeFile(resolve(dir,'verification.json'),JSON.stringify(report,null,2));
}finally{await browser.close();}
