// Use a clean offline browser profile, and advance both the animation clock and Beijing days.
import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {SAVE_KEY,freshProgress,loadProgress} from '../src/platform/store.ts';
import {fitsStroke,strokeAt} from '../src/core/scroll.ts';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {legalPairs,previewPair} from '../src/core/board.ts';
import {travelId} from '../src/core/itinerary.ts';
import {RETENTION_KEY} from '../src/platform/retention.ts';
const master=process.argv.includes('--master');
const out=master?'artifacts/master':'artifacts/patio',origin='https://localhost/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-proxy-server']});
try{
 for(const [width,height] of [[390,844],[320,568],[1280,900]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=u.pathname;
    return u.origin+'/'===origin&&(p==='/'||p==='/game.js'||p.startsWith('/assets/paper/'))?
      r.fulfill({path:'dist'+(p==='/'?'/index.html':p)}):r.abort();
  });
  const p=freshProgress();p.sequence=1000;p.growth.cleared=72;p.growth.journeyCleared=68;p.growth.voyage=860;
  Object.assign(p.growth,{day:'2027-04-17',dailyLevels:[1],tickets:12});
  p.owned=[0,1,2,3,4,5,6,7];
  for(let n=1;n<=1000;n++)p.records[travelId(n)]={clears:1,stars:2,score:600,lastRunId:'ltc-'+n};
  for(const n of [160,180,200,1000])p.records[travelId(n)].keepsake=true;
  for(let n=1;n<=14;n++)Object.assign(p.records[n],{practice:9,clears:2});
  await page.addInitScript(({key,save})=>{
    window.now=Date.parse(localStorage.getItem('clock')||'2027-04-17T10:00:00+08:00');
    Date.now=()=>window.now;
    window.at=1000;performance.now=()=>window.at;
    const frame=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>frame(()=>cb(window.at));
    if(!localStorage.getItem(key))localStorage.setItem(key,save);
  },{key:SAVE_KEY,save:JSON.stringify(p)});
  const state=()=>page.evaluate(()=>window.__linkGame);
  const wait=ms=>page.evaluate(ms=>new Promise(done=>{window.at+=ms;requestAnimationFrame(()=>requestAnimationFrame(()=>done()))}),ms);
  const load=async()=>{await page.goto(origin);await page.waitForFunction(()=>window.__linkGame?.controls.length);await wait(900)};
  async function tap(id,ms=105){
    const s=await state(),b=s.controls.find(b=>b.id===id&&!b.disabled);
    assert.ok(b,s.screen+' missing '+id+' at '+width+' '+s.controls.map(b=>b.id)+' '+errors);
    const box=await page.locator('canvas').boundingBox();
    await page.touchscreen.tap(box.x+b.x+b.w/2,box.y+b.y+b.h/2);
    await wait(ms);
  }
  const snap=async name=>page.locator('canvas').screenshot({path:out+'/'+name+'-'+width+'.png'});
  await load();
  if(master){
    const back=structuredClone(p);
    back.growth.day='2027-04-11';
    for(const cat of width===390?[0,1,2,3,4,5,6,7]:[0]){
      back.companion=cat;
      await reset(back);
      assert.match((await state()).controls.find(b=>b.id==='pet').label,/叫醒/);
      await wait(1600);await snap('nap'+cat);
      await tap('pet',180);
      if(!cat){await snap('ear');await wait(90);await snap('blink');await wait(630);}else await wait(720);
      await snap('wake'+cat);
      const seen=await state();
      assert.equal(seen.progress.yard.touches[cat].day,p.growth.day);
      assert.equal(seen.progress.growth.tickets,back.growth.tickets);
      if(!cat){
        await tap('room');await tap('garden',850);await snap('follow');
        await tap('yard-cat:0',330);await snap('pet');
      }else if(cat===1){
        await tap('start');assert.equal((await state()).screen,'game');
      }
      await load();
      assert.match((await state()).controls.find(b=>b.id==='pet').label,/摸摸/);
    }
    await reset({...back,companion:0,reducedMotion:true});await snap('still');await tap('pet',160);await snap('awake');
    await reset({...back,companion:0});await tap('room');await tap('garden');await tap('yard-cat:0');
    assert.equal((await state()).progress.yard.touches[0].day,p.growth.day);
    await reset(p);await tap('levels');await snap('map');
    await reset(p);await tap('cats');await tap('book');await tap('book-tab-2');await snap('medals');
    await tap('book-precision');assert.equal((await state()).run.levelId,'13');await wait(1400);await snap('target');
    await tap('pause');await snap('rules');await tap('resume');
    for(let j=0;j<65;j++){
      const v=await state();if(v.screen==='result')break;
      const pair=legalPairs(v.run.board).sort((a,b)=>previewPair(v.run.board,b).revealed.length-previewPair(v.run.board,a).revealed.length)[0];
      assert.ok(pair,v.screen);
      await tap('tile-'+pair.a,130);await tap('tile-'+pair.b,2100);
      if(j===4)await snap('row');
    }
    await wait(2000);await snap('seal');
    const result=await state();
    assert.equal(result.screen,'result');
    assert.equal(result.progress.records['13'].flawless,true,JSON.stringify(result.run.precision));
    await load();await tap('cats');await tap('book');await tap('book-tab-2');await snap('collected');
    assert.match((await state()).controls.find(b=>b.id==='book-precision').label,/23/);
    const first13=freshProgress();first13.sequence=12;first13.growth.cleared=12;
    for(let i=1;i<=12;i++)first13.records[i]={score:800,stars:2,clears:1,lastRunId:'ltc-'+i};
    await reset(first13);await tap('levels');await snap('levels');
    await tap('level:13');await tap('hint');await tap('pause');await snap('used');
    assert.deepEqual(errors,[]);console.log('master passed',width);await page.close();continue;
  }
  await tap('wish-day');await snap('story');await tap('day-play',620);await snap('play');
  await tap('patio',2850);await snap('boat');
  for(let i=0;i<6;i++){
    await tap('patio-next',650);
    if(i===0){
      await tap('patio-style:2');await tap('patio-place');
      assert.equal((await state()).progress.growth.tickets,12);
      await tap('patio-place');assert.equal((await state()).progress.growth.tickets,8);
    }else{await tap('patio-style:0');await tap('patio-place');}
    if(i===0||i===2||i===3)await snap('spot'+i);
  }
  await tap('patio-next');await tap('patio-task',500);await snap('plant');
  await tap('patio-page:1',250);await snap('friends');
  await tap('patio-play',300);await snap('at300');await wait(850);await snap('at1150');await wait(1510);await snap('nap');
  assert.equal((await state()).progress.yard.visits['01'].days,1);
  await tap('patio-right');await tap('patio-play',1200);await snap('duo');
  await tap('patio-back');await tap('wish-back');await tap('room');await tap('garden',640);
  await snap('yard');
  for(let i=0;i<6;i++){
    await tap('yard-spot:'+i);
    assert.equal((await state()).screen,'patio','spot '+i);
    assert.ok((await state()).controls.find(b=>b.id==='patio-style:'+(i===0?2:0)&&b.pressed));
    await tap('patio-back');
  }
  await tap('patio');await tap('patio-page:2');await snap('weather');
  for(const i of [2,3,4,1,0]){
    await tap('season:'+i,2500);
    if(width===390)await snap('season'+i);
  }
  await page.evaluate(()=>localStorage.setItem('clock','2027-04-24T20:30:00+08:00'));await load();
  await snap('home');await tap('patio',1260);await snap('return');
  assert.equal((await state()).progress.yard.last.slot,0);
  const log=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),RETENTION_KEY);
  assert.equal(log.days[1].return,1);assert.equal(log.days[0].leave,1);
  assert.ok((await state()).controls.find(b=>b.id==='patio-style:2'&&b.pressed));
  await tap('patio-page:3');await snap('print');
  await tap('patio-link');await snap('tailor');assert.ok((await state()).controls.find(b=>b.id==='patio-fit'&&b.disabled));
  assert.equal((await state()).progress.growth.tickets,8);
  await tap('patio-next');await tap('patio-next');await tap('patio-next');await tap('patio-next');
  await snap('cushion');await tap('patio-fit');await tap('patio-fit');
  assert.equal((await state()).progress.growth.tickets,2);
  await tap('patio-fit');await tap('patio-fit');assert.equal((await state()).progress.growth.tickets,2);
  await tap('patio-back');await tap('warmup');
  assert.equal((await state()).run.dailyReview,true);
  async function reset(save){
    await page.evaluate(({key,save})=>{localStorage.clear();localStorage.setItem(key,save);},{key:SAVE_KEY,save:JSON.stringify(save)});
    await load();
  }
  const first=freshProgress();
  await reset(first);
  await tap('start');
  for(let i=0;i<14;i++){
    const stateNow=await state();
    if(stateNow.screen==='result')break;
    const pair=legalPairs(stateNow.run.board)[0];assert.ok(pair);
    await tap('tile-'+pair.a,150);await tap('tile-'+pair.b,360);
  }
  await wait(1800);await snap('seed');
  const before=await state();
  assert.equal(before.screen,'result');
  assert.equal(before.progress.yard.chapters,1);
  assert.ok(before.controls.find(b=>b.id==='next'&&!b.disabled));
  await tap('pet-winner',360);await snap('planting');await wait(1500);await snap('planted');
  assert.ok((await state()).progress.yard.task);
  await tap('next');assert.equal((await state()).run.levelId,'2');
  await page.evaluate(()=>localStorage.setItem('clock','2027-04-18T10:00:00+08:00'));
  await load();await snap('new-day');
  await tap('patio',1550);await snap('bloom');
  await tap('patio-page:3');await snap('first-photo');await tap('patio-back');
  await tap('wish-day');await tap('day-start');
  assert.equal((await state()).run.levelId,'2');
  const visitor=freshProgress();
  visitor.sequence=40;visitor.owned=[0,1];
  visitor.growth.cleared=40;visitor.growth.tickets=12;
  visitor.records=Object.fromEntries(Object.entries(p.records).filter(([k])=>+k<=40));
  assert.ok(loadProgress({read:()=>JSON.stringify(visitor)}).ok);
  await reset(visitor);
  // The Web build may decode the visitor atlas after the first playable frame.
  await page.waitForFunction(()=>window.__linkGame.controls.some(b=>b.id==='pet'&&b.label.includes('墨墨来串门')),null,{timeout:8000});
  await snap('guest');await tap('pet',360);await snap('guest-hop');
  const after=await state();
  assert.equal(after.screen,'home');assert.deepEqual(after.progress.owned,[0,1]);
  assert.equal(after.progress.growth.tickets,12);assert.equal(after.progress.companion,0);
  const all=structuredClone(p);
  all.yard={collection:4113,theme:0,bed:0,toy:0,styles:[1,0,0,0,1,0],pair:[0,1]};
  await reset(all);
  await tap('pet',600);await snap('theme');
  await tap('room');await tap('garden',500);await snap('theme-yard');
  await tap('patio');await tap('patio-page:1');await tap('patio-right');
  await tap('patio-play',800);await snap('duet-secret');
  await tap('patio-page:3');await snap('pair-photo');
  await tap('patio-link');await tap('patio-prev');await snap('toy');
  const book=structuredClone(p);
  book.yard={chapters:42,pageDay:p.growth.day};
  await reset(book);await tap('wish-day');await snap('week6');
  await tap('day-older');await tap('day-play',1200);await snap('story-replay');
  assert.equal((await state()).progress.yard.chapters,42);
  await tap('day-newer');await tap('day-play');assert.equal((await state()).progress.yard.chapters,42);
  const archive=structuredClone(p);
  archive.yard={styles:[0,0,0,0,0,0],touches:{'0':{day:'2027-04-17',mask:4,recent:[2,2]}}};
  archive.sky={lights:5,stops:[123,125]};
  for(let i=1;i<=100;i++)Object.assign(archive.records[travelId(i)],{practice:9,clears:2});
  assert.ok(loadProgress({read:()=>JSON.stringify(archive)}).ok);
  await reset(archive);await tap('pet',980);await snap('familiar');
  await tap('room');await tap('garden',4600);await snap('woven-yard');await tap('patio');await tap('patio-pet',900);await snap('woven-pet');
  await reset(archive);await tap('cats');await tap('book');await snap('story-menu');await tap('book-story',1700);await snap('story-cat');
  await tap('folio-prev',1800);await tap('folio-tab-1',1750);await snap('scroll');await tap('folio-tab-2',1800);await snap('sky');
  await tap('folio-prev',1730);await snap('star-saved');await tap('folio-next');
  await tap('folio-back');await tap('book-tab-2');await snap('medals');await tap('book-scroll');
  await reset(archive);await tap('start',600);
  assert.equal((await state()).run.motif,5);
  for(let k=0;k<14;k++){
    const s=(await state()).run;
    if(s.thread>=2)break;
    const ps=legalPairs(s.board);
    const pair=ps.find(p=>fitsStroke(s.board,p,strokeAt(s)))||ps[0];
    await tap('tile-'+pair.a,130);await tap('tile-'+pair.b,1900);
  }
  assert.ok((await state()).run.thread>=2);await snap('half-star');
  await tap('pause');await snap('star-rule');
  const at=structuredClone(p);at.growth.voyage=59;
  at.records=Object.fromEntries(Object.entries(p.records).filter(([k])=>!k.startsWith('trip-')||+k.slice(5)<200));
  await reset(at);await tap('start',1100);await snap('at200');
  assert.equal((await state()).run.motif,1);
  if(width<=390){
    for(let k=0;k<50;k++){
      const v=await state();if(v.screen==='result')break;
      const s=v.run,ps=legalPairs(s.board);
      const pair=(s.thread!==4&&ps.find(p=>fitsStroke(s.board,p,strokeAt(s))))||ps[0];
      await tap('tile-'+pair.a,155);await tap('tile-'+pair.b,1540);
      if(k===3)await snap('thread');
    }
    await wait(2000);await snap('century');await tap('book-scroll',1800);await snap('painted');await tap('folio-back');
    await tap('next');assert.equal((await state()).run.levelId,'trip-201');
  }
  const outOfTime=structuredClone(at);
  const l=getLevel(travelId(100)),g=createGame(l,'ltc-1000');
  g.state.companionAtStart=0;g.advance(l.timeLimitMs);outOfTime.active=g.snapshot();
  assert.ok(loadProgress({read:()=>JSON.stringify(outOfTime)}).ok);
  await reset(outOfTime);await tap('start');
  await tap('restart');await tap('confirm-restart',1050);await snap('try-again');
  const {run}=await state(),candidate=legalPairs(run.board).find(p=>previewPair(run.board,p).revealed.length>=2);
  assert.ok(candidate);await tap('tile-'+candidate.a,340);await snap('lift');
  await tap('tile-'+candidate.b,520);assert.equal((await state()).run.matchCount,1);
  await tap('pause');await snap('how');
  const trip=structuredClone(p);trip.growth.voyage=4;
  trip.records=Object.fromEntries(Object.entries(p.records).filter(([k])=>!k.startsWith('trip-')||+k.slice(5)<=144));
  await reset(trip);await tap('start');
  assert.equal((await state()).run.levelId,'trip-145');
  await snap('gate');
  for(const i of [74,81,79,80])await tap('tile-'+i,240);
  await snap('gate-lit');
  assert.ok((await state()).run.waypoint>=3);
  assert.deepEqual(errors,[]);
  console.log('patio passed',width);
  await page.close();
 }
}finally{await browser.close()}
