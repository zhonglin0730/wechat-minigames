import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {legalPairs,tileCount} from '../src/core/board.ts';

const url=new URL(process.argv[2]??'http://127.0.0.1:5190/');
assert.ok(['127.0.0.1','localhost'].includes(url.hostname)&&url.pathname==='/'&&!url.search,'本地首页起步');
const out=resolve(import.meta.dirname,'../artifacts/local-run');
await mkdir(out,{recursive:true});
const bytes=await readFile(resolve(import.meta.dirname,'../dist/game.js'));
const hash=createHash('sha256').update(bytes).digest('hex');
const report={sha256:hash,viewport:[320,568],kind:'本地 Chrome 触屏模拟，同一空档连续通关，不用道具或提示',passed:false,levels:[],album:[],rooms:[],cats:[],restores:[],errors:[]};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true});
page.on('pageerror',e=>report.errors.push(e.message));
const info=()=>page.evaluate(()=>window.__linkGame);
const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
const shot=name=>page.screenshot({path:resolve(out,name+'.png')});
async function open(){
  const script=page.waitForResponse(r=>r.url()===url.origin+'/game.js');
  await page.goto(url.href);
  assert.ok((await (await script).body()).equals(bytes),'浏览器构建与本地一致');
  await page.waitForFunction(()=>window.__linkGame?.controls.length);
  assert.equal((await info()).screen,'home');
}
async function tap(id){
  const state=await info();
  const c=state.controls.find(c=>c.id===id&&!c.disabled);
  assert.ok(c,state.screen+' 缺少 '+id+'，当前 '+state.controls.map(c=>c.id));
  await page.touchscreen.tap(c.x+c.w/2,c.y+c.h/2);
  await frame();
}
const idFor=n=>n<=72?String(n):'journey-'+(n-72);
const checkpoints=new Set([4,25,67,73,84,120,140]);
async function resume(n,run){
  await tap('pause');assert.equal((await info()).screen,'pause');
  await tap('home');await open();
  const saved=(await info()).run;
  assert.equal(saved.phase,'paused');assert.equal(saved.runId,run.runId);
  assert.deepEqual(saved.board,run.board);assert.equal(saved.score,run.score);
  assert.equal(saved.goalMask??0,run.goalMask??0);
  await tap('start');const active=(await info()).run;
  assert.equal(active.phase,'playing');assert.equal(active.matchCount,run.matchCount);
  assert.deepEqual(active.board,run.board);
  report.restores.push(n);
}
async function play(n){
  let s=await info();
  assert.equal(s.screen,'game');assert.equal(s.run.levelId,idFor(n));
  const cards=tileCount(s.run.board);
  if([4,12,67,73,84,140].includes(n))await shot('begin-'+n);
  for(let i=0;i<cards/2&&s.run.phase!=='won';i++){
    const before=s.run.matchCount;
    if(s.run.phase==='reshuffling'){
      await page.waitForFunction(()=>window.__linkGame.run.phase==='playing');
      s=await info();
    }
    if(i===3&&checkpoints.has(n)){await resume(n,s.run);s=await info();}
    assert.equal(s.run.phase,'playing');
    const pair=legalPairs(s.run.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    assert.ok(pair,'第 '+n+' 关没有合法配对');
    for(const j of [pair.a,pair.b]){
      const c=s.controls.find(c=>c.id==='tile-'+j);
      assert.ok(c&&!c.disabled);
      await page.touchscreen.tap(c.x+c.w/2,c.y+c.h/2);
    }
    await frame();s=await info();
    const delta=s.run.matchCount-before;
    assert.ok(delta===1||delta===2&&s.run.rush?.total>0,'第 '+n+' 关配对计数');
  }
  assert.equal(s.run.matchCount,cards/2);
  assert.equal(s.screen,'result');assert.equal(s.run.phase,'won');
  assert.equal(s.progress.growth.cleared,Math.min(n,72));
  assert.equal(s.progress.growth.journeyCleared??0,Math.max(n-72,0));
  assert.equal(s.progress.records[idFor(n)].clears,1);
  assert.equal(s.progress.owned.length,n<20?1:n<40?2:Math.floor((n-1)/20)+1);
  report.levels.push({n,cards,pairs:s.run.matchCount,shuffles:s.run.shuffleCount,paw:!!s.run.paw});
  if(n===140)await page.waitForTimeout(1300);
  if([12,20,35,50,67,72,84,120,140].includes(n))await shot('result-'+n);
  const milestone=[12,24,36,48,60,72,84,96,108,120,132,140].indexOf(n);
  if(milestone>=0){
    await tap('album');
    const book=await info(),slot=milestone%6;
    assert.equal(book.screen,'album');assert.deepEqual(book.progress,s.progress);
    assert.equal(book.controls.filter(c=>c.id.startsWith('page:')).length,6);
    assert.ok(book.controls.find(c=>c.id==='page:'+slot).pressed);
    assert.equal(book.controls.filter(c=>c.id.startsWith('swap:')).length,n>=84?2:0);
    if(n===84){
      await tap('swap:0');const pair=(await info()).progress.photos[0];
      assert.equal(new Set(pair).size,2);assert.notEqual(pair[0],0);
      report.pair=pair;
    }
    assert.equal(book.controls.some(c=>c.id==='lantern'),n>=120);
    if(n===120){
      await tap('lantern');
      assert.equal((await info()).progress.lantern,true);
    }
    if(n===140){
      assert.equal(book.progress.lantern,true);
      assert.deepEqual(book.progress.photos[0],report.pair);
      await tap('style:2');report.skin=(await info()).progress.skin;assert.equal(report.skin,2);
    }
    await shot('journey-'+n);
    await tap('album-back');const back=await info();assert.equal(back.screen,'result');
    for(const k of ['records','growth','companion','owned','memories'])assert.deepEqual(back.progress[k],s.progress[k]);
    report.album.push(n);
  }
  const visit={4:['result-memory','room-curtain'],3:['curtain-room','room-curtain'],6:['plant-room','room-plant'],9:['basket-room','room-basket'],
    12:['bell-room','room-chime'],15:['pencil-room','room-pencil'],20:['meet-flower'],24:['lamp-room','room-lamp'],
    28:['result-memory','room-pad'],35:['result-memory','room-yarn'],48:['result-memory','room-trellis'],
    50:['reward-play'],56:['result-memory','room-tea'],67:['result-memory','room-star'],72:['next','room-star'],
    76:['result-memory','room-spool'],88:['result-memory','room-rug'],96:['result-memory','room-moon'],
    108:['result-memory','room-water'],116:['result-memory','room-nest'],128:['result-memory','room-glow'],
    136:['result-memory','room-blanket'],140:['next','room-star']}[n]??(n>=78&&(n-78)%12===0?['visit-light']:null);
  if(visit){
    await tap(visit[0]);assert.equal((await info()).screen,'room');
    if(visit[1]){
      if(visit[0]==='result-memory')assert.ok((await info()).controls.some(c=>c.id===visit[1].replace('room-','room-item-')&&c.label.includes('留下回忆')),'应在屋内标明可留回忆的摆件');
      await tap(visit[1]);
    }
    if(n===50){
      assert.match(await page.locator('#status').textContent(),/墨墨追着茶笺看/);
      await tap('room-note');
    }
    await page.waitForTimeout(380);await shot('room-'+n);await tap('room-back');
    const back=await info();assert.equal(back.screen,'result');
    if(n===35)assert.ok(back.progress.memories[1].savedMask&4);
    if(visit[0]==='visit-light')assert.equal(back.progress.roomLight,(1<<((n-78)/12+1))-1);
    assert.equal(back.run.runId,s.run.runId);
    assert.deepEqual(back.progress.records,s.progress.records);report.rooms.push(n);
  }
  if(n>=40&&n%20===0){
    await tap('reward-recruit');
    const before=s.progress.growth.tickets;
    for(let count=0;count<3&&!(await info()).progress.owned.includes(n/20);count++)await tap('use-ticket');
    const drawn=(await info()).progress;
    assert.ok(drawn.owned.includes(n/20));
    report.cats.push({n,used:before-drawn.growth.tickets,left:drawn.growth.tickets});
    await shot('new-cat-'+n);await tap('greet');
    assert.equal((await info()).progress.companion,n/20);
    const greet={40:'lamp',60:'pencil',80:'basket',100:'plant',120:'pencil',140:'curtain'}[n];
    assert.ok((await info()).controls.some(c=>c.id==='room-item-'+greet&&c.label.includes('留下回忆')));
    await tap('room-item-'+greet);
    assert.equal((await info()).progress.memories[n/20].savedMask,1);
    if(n===140){
      await tap('room-item-basket');await shot('last-story');
      await tap('room-story');await tap('room-item-lights');await shot('all-memories');
    }
    await tap('room-back');await tap('recruit-back');assert.equal((await info()).screen,'result');
  }
  if(n<140)await tap('next');
}
try{
  await open();
  assert.equal(Object.keys((await info()).progress.records).length,0);
  await shot('home');await tap('start');
  for(let n=1;n<=140;n++){
    await play(n);
    if(n%10===0||n===1||n===72)console.log('通关',n);
  }
  await tap('home');await open();
  const end=(await info()).progress;
  assert.equal(end.owned.length,8);assert.equal(Object.keys(end.records).length,140);
  assert.equal(end.growth.journeyCleared,68);
  report.memories=end.memories;report.roomLight=end.roomLight;
  assert.equal(end.roomLight,63);
  assert.ok(Object.values(end.records).every(record=>record.clears===1),'不重打旧关');
  for(let i=0;i<8;i++)assert.equal(end.memories[i].savedMask,7,'第 '+i+' 只猫的三段回忆');
  await writeFile(resolve(out,'completed.json'),JSON.stringify(end,null,2));
  assert.equal(Object.values(end.records).filter(r=>r.paw).length,report.levels.filter(l=>l.paw).length);
  report.videos=(await info()).videos;report.lantern=end.lantern;
  assert.equal(report.videos.continue.shown+report.videos.recruit.shown,0);
  assert.equal(end.lantern,true);
  assert.deepEqual(end.photos[0],report.pair);assert.equal(end.skin,report.skin);
  await tap('cats');await tap('album');await tap('album-finale');
  await page.waitForTimeout(1250);await shot('replay-eight');await tap('finale-back');
  assert.deepEqual((await info()).progress,end);
  await tap('album-back');await tap('recruit');
  assert.equal((await info()).controls.filter(c=>c.id.startsWith('portrait:')).length,8);
  await tap('portrait:7');await shot('family');
  assert.deepEqual(report.errors,[]);report.passed=true;
}catch(error){
  report.errors.push(String(error));await shot('failure');throw error;
}finally{
  await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({passed:report.passed,levels:report.levels.length,rooms:report.rooms,restores:report.restores,cats:report.cats,errors:report.errors}));
  await browser.close();
}
