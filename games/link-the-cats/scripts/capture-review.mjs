import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {legalPairs} from '../src/core/board.ts';
import {SAVE_KEY,freshProgress,loadProgress} from '../src/platform/store.ts';
import {travelId} from '../src/core/itinerary.ts';

const url=new URL(process.argv[2]);
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
const bytes=await readFile('dist/game.js');
assert.ok(bytes.equals(Buffer.from(await (await fetch(new URL('game.js',url))).arrayBuffer())));
const out='artifacts/review',promo='assets/promo/screens';
for(const dir of [out,promo])await mkdir(dir,{recursive:true});
const report={sha256:createHash('sha256').update(bytes).digest('hex'),screens:[],hashes:{},retry:[],errors:[]};
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-gpu','--no-proxy-server']});
try{
 for(const [width,height] of [[390,844],[320,568],[1280,800]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,hasTouch:true,isMobile:width<400});
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.addInitScript(()=>{
    window.at=1000;
    window.labels=new Set();
    const draw=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(...args){
      window.labels.add(args[0]);return draw.apply(this,args);
    };
    const frame=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>frame(()=>cb(window.at));
    performance.now=()=>window.at;
  });
  const state=()=>page.evaluate(()=>window.__linkGame);
  const step=ms=>page.evaluate(ms=>new Promise(r=>{window.at+=ms;requestAnimationFrame(()=>r());}),ms);
  async function open(query=''){
    await page.goto(new URL('/'+query,url).href,{waitUntil:'networkidle'});
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    await step(750);
  }
  async function tap(id,ms=32){
    // Room atlases decode asynchronously after the scene first appears.
    if(id==='room-star'||id==='room-chime'){
      await page.waitForFunction(key=>window.__linkGame?.controls.some(c=>c.id===key&&!c.disabled),id);
    }
    const {x,y}=await page.evaluate(id=>{
      const c=window.__linkGame.controls.find(c=>c.id===id&&!c.disabled);
      if(!c)throw Error(id+' unavailable '+window.__linkGame.controls.map(c=>c.id));
      const b=document.querySelector('canvas').getBoundingClientRect();
      return {x:b.x+c.x+c.w/2,y:b.y+c.y+c.h/2};
    },id);
    await page.touchscreen.tap(x,y);await step(ms);
  }
  async function shot(name,submit=false){
    await page.screenshot({path:out+'/'+name+'-'+width+'.png',scale:'css'});
    if(submit&&width===390){
      const file=promo+'/'+name+'.png';
      const png=await page.screenshot({path:file});
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[780,1688]);
      report.screens.push(file);
      report.hashes[file]=createHash('sha256').update(png).digest('hex');
    }
  }
  await open();
  assert.equal(await page.title(),'连个喵喵');
  assert.equal(await page.locator('#app').getAttribute('aria-label'),'连个喵喵');
  await shot('01-home',true);
  await open('?level=12');await shot('02-bell',true);
  const level=getLevel('4');
  await open('?level=4');
  for(const [a,b] of level.stages[0].witness){
    const s=(await state()).run;
    if(s.board.cells[a]===null)continue;
    await tap('tile-'+a);await tap('tile-'+b);
    if((await state()).run.rush?.rounds){
      await step(405);await shot('03-rush',true);break;
    }
    await step(620);
  }
  const opening=(await state()).run;
  assert.equal(opening.rush.rounds,1);
  assert.ok(opening.rush.primed);
  const started=opening.rush.until-8000;
  for(const ms of [4200,8400]){
    let wait=started+ms-200-(await state()).run.elapsedMs;
    while(wait>0){await step(Math.min(wait,100));wait-=100;}
    const before=(await state()).run;
    const p=legalPairs(before.board)[0];
    if(ms===8400){
      await page.evaluate(()=>window.labels.clear());
      await step(0);
      const labels=await page.evaluate(()=>[...window.labels]);
      assert.ok(before.fullHit&&before.finalPairs===2,labels.join('/'));
      assert.ok(labels.some(t=>t.includes('消掉 2 对')&&t.includes('+500')),labels.join('/'));
      assert.ok(!labels.includes('补扑机会')&&!labels.includes('补扑 · 1 对'));
      await shot('slow-ready');
    }
    await tap('tile-'+p.a,200);await tap('tile-'+p.b,0);
    const after=(await state()).run;
    assert.equal(after.elapsedMs-started,ms);
    assert.equal(after.remainingMs,opening.remainingMs-Math.max(0,ms-8000));
    if(ms===8400){
      assert.equal(after.finalPairs,before.finalPairs);
      assert.equal(after.matchCount,before.matchCount+1);
      assert.equal(after.score-before.score,after.combo*100);
      await step(130);await shot('slow-finish');
    }
  }
  await open('?preview=rooms&room=1&cat=1');await tap('room-chime',420);await shot('04-window',true);
  await open('?preview=rooms&room=6&cat=6');await tap('room-star',620);await shot('05-stars',true);
  await open('?preview=album');await shot('06-album',true);
  if(width===320){
    for(let i=0;i<8;i++){
      await open('?level=4&cat='+i);
      await step(8420);await step(340);await shot('idle-'+i);
      assert.equal((await state()).run.matchCount,0);
    }
  }
  const g=createGame(level,'ltc-1'),save=freshProgress();
  for(const [a,b] of level.stages[0].witness.slice(0,-2)){g.select(a);g.select(b);}
  g.advance(level.timeLimitMs+1);assert.equal(g.state.phase,'timeout');
  save.sequence=1;save.lastSampleId='4';save.growth.cleared=3;save.active=g.snapshot();
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_KEY,save]);
  await open();await tap('start');await shot('timeout');
  assert.equal((await state()).run.phase,'timeout');
  await tap('continue');
  const run=(await state()).run;
  assert.deepEqual(run.board.cells,g.state.board.cells);
  assert.ok(run.continued&&run.remainingMs>119000&&run.remainingMs<=120000);
  await step(120050);await shot('again');
  assert.equal((await state()).run.phase,'timeout');
  assert.ok(!(await state()).controls.some(c=>c.id==='continue'&&!c.disabled));
  await tap('restart');await tap('cancel');
  assert.deepEqual((await state()).run.board.cells,run.board.cells);
  await tap('restart');await tap('confirm-restart');await step(450);
  const restarted=(await state()).run;
  assert.equal(restarted.phase,'playing');assert.equal(restarted.matchCount,0);
  assert.ok(!restarted.continued);assert.notEqual(run.runId,restarted.runId);
  report.retry.push(width);
  // Isolated unlocked save, never a live player's profile.
  const p=freshProgress();
  Object.assign(p,{owned:[0,1,2,3,4,5,6,7],companion:1,sequence:140,display:63,friends:{1:{way:2}}});
  Object.assign(p.growth,{cleared:72,journeyCleared:68});
  for(let i=1;i<=140;i++)p.records[travelId(i)]={score:5800,stars:3,clears:1,lastRunId:'ltc-'+i,
    ...i<=50?{practice:7<<3}:{}};
  assert.ok(loadProgress({read:()=>JSON.stringify(p)}).ok);
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_KEY,p]);
  await open();await tap('cats',750);await shot('07-cats',true);
  await tap('back');await tap('friend',950);await shot('08-growth',true);
  await tap('pal-room',700);await tap('pal-touch-0',370);await shot('09-play',true);
  await tap('room-back');await tap('pal-back');await tap('levels',650);
  assert.equal((await state()).screen,'trip');await shot('10-trip',true);
  await tap('back');await tap('wishes',650);await shot('11-wishes',true);
  const rescue=(await state()).controls.find(c=>c.id.startsWith('rescue-')&&!c.disabled);
  await tap(rescue.id,900);assert.equal((await state()).run.levelId,rescue.id);await shot('12-rescue',true);
  await page.close();
 }
 assert.equal(report.screens.length,12);assert.deepEqual(report.errors,[]);
 const sheet=await browser.newPage({viewport:{width:992,height:1590}});
 const cards=await Promise.all(report.screens.map(async file=>
   '<div><img width="234" height="506" src="data:image/png;base64,'+(await readFile(file)).toString('base64')+'"></div>'));
 await sheet.setContent('<style>body{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;background:#1c2939;margin:10px}img{display:block}</style>'+cards.join(''));
 await sheet.screenshot({path:out+'/overview.png'});
 await sheet.close();
 await writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');
 console.log(report);
}finally{await browser.close();}
