// Run after npm run build. Play the real canvas locally with a controlled game clock.
import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {SAVE_KEY,freshProgress} from '../src/platform/store.ts';
import {travelId} from '../src/core/itinerary.ts';
import {legalPairs} from '../src/core/board.ts';
import {outingSteps,outingAt} from '../src/core/outings.ts';
const out='artifacts/garden',origin='https://localhost/';
await mkdir(out,{recursive:true});
const trips={
  146:[[80,89],[74,88],[65,75],[54,83]],
  166:[[80,89],[85,90],[76,82],[60,88],[77,87]],
  186:[[74,87],[71,85],[42,82],[1,83]],
  206:[[79,87],[78,81],[57,82],[54,59],[83,85],[77,91],[84,89]],
};
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-proxy-server']});
const intro=process.argv.includes('--intro'),retouch=process.argv.includes('--retouch');
const errors=[],tempo=process.argv.includes('--tempo'),focus=process.argv.includes('--focus'),runs=[];
try{
 for(const [width,height] of [[390,844],[320,568],[1280,900]]){
  if(tempo&&width!==390||retouch&&width===1280)continue;
  const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),p=u.pathname;
    return u.origin+'/'===origin&&(p==='/'||p==='/game.js'||p.startsWith('/assets/paper/'))?
      r.fulfill({path:'dist'+(p==='/'?'/index.html':p)}):r.abort();
  });
  const p=freshProgress();p.sequence=1000;p.growth.cleared=72;p.growth.journeyCleared=68;p.growth.voyage=860;
  p.owned=[0,1,2,3,4,5,6,7];
  for(let n=1;n<=1000;n++)p.records[travelId(n)]={clears:1,stars:2,score:600,lastRunId:'ltc-'+n};
  for(const n of [160,180,200,1000])p.records[travelId(n)].keepsake=true;
  for(const n of [35,36])Object.assign(p.records[n],{practice:9,clears:2});
  p.memories={1:{readyMask:1,savedMask:1,at:{0:0}}};
  await page.addInitScript(({key,save})=>{
    Date.now=()=>new Date(2026,9,20,12).getTime();
    window.at=1000;performance.now=()=>window.at;
    const frame=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>frame(()=>cb(window.at));
    if(location.pathname==='/'&&!location.search)localStorage.setItem(key,save);
  },{key:SAVE_KEY,save:JSON.stringify(p)});
  const state=()=>page.evaluate(()=>window.__linkGame);
  const wait=ms=>page.evaluate(ms=>new Promise(done=>{
    function step(){
      const s=window.__linkGame?.run;
      const d=s?.rush?.until>(s?.elapsedMs??0)?Math.min(ms,240):ms;
      window.at+=d;ms-=d;requestAnimationFrame(ms>0?step:()=>done());
    }
    step();
  }),ms);
  async function open(path=''){
    await page.goto(origin+path);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    await wait(900);
  }
  async function tap(id,ms=100){
    const s=await state(),button=s.controls.find(b=>b.id===id&&!b.disabled);
    assert.ok(button,s.screen+' missing '+id+' at '+width+' '+s.controls.map(b=>b.id).slice(-10)+' '+errors);
    const box=await page.locator('canvas').boundingBox();
    await page.touchscreen.tap(box.x+button.x+button.w/2,box.y+button.y+button.h/2);
    await wait(ms);
  }
  const snap=async name=>page.locator('canvas').screenshot({path:out+'/'+name+'-'+width+'.png'});
  if(tempo){
    // The player never reads the solution or targets marked tiles. Delay varies
    // around the average and is applied before re-reading the live board.
    for(const pace of [3200,4800,6000,7500])for(const n of intro?[22,44,68,98]:[4,35,67,146]){
      await open('?level='+n);
      let s=(await state()).run,hands=0;
      const max=s.board.cells.filter(v=>v!==null).length/2;
      while(s.phase!=='won'&&s.phase!=='timeout'&&hands<max){
        await wait(Math.round(pace*[.78,1.21,.96,.89,1.16][hands%5])-320);
        s=(await state()).run;if(s.phase==='timeout')break;
        const pairs=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
        const pair=pairs[[0,0,1,2,0,1,0][hands%7]%pairs.length];
        assert.ok(pair,'no move '+n+' '+s.phase);
        await tap('tile-'+pair.a,220);
        const held=(await state()).run;
        assert.equal(held.selected,pair.a);
        assert.equal(held.board.cells[pair.b],s.board.cells[pair.a],'cat took a held match');
        await tap('tile-'+pair.b,100);hands++;
        s=(await state()).run;
        assert.equal(s.matchCount,hands+s.rush.total,'touch lost '+n+' '+hands);
        assert.ok(s.rush.total<=Math.floor(max/4));
      }
      assert.ok(['won','timeout'].includes(s.phase));
      const row={n,pace,hands,auto:s.rush.total,peak:s.peakCombo,full:!!s.fullHit,phase:s.phase};
      runs.push(row);console.log(JSON.stringify(row));
    }
    await writeFile(out+(intro?'/early-tempo.json':'/tempo.json'),JSON.stringify(runs,null,2)+'\n');
    await page.close();continue;
  }
  if(intro){
    for(const n of [22,44,68,98]){
      await open('?level='+n);
      assert.equal((await state()).run.shortVisit,true);await snap('early'+n);
      await tap('pause');await snap('guide'+n);await tap('resume');
    }
    await open('?level=4');
    await tap('tile-28');await tap('tile-29',4700);
    await tap('tile-15',720);await snap('hold');await tap('tile-14',320);
    const a=(await state()).run;
    assert.equal(a.relayPoints,100);assert.equal(a.combo,1);
    await snap('held');
  }
  if(intro&&width===390){
    // Same game clock as the pace run. Capture the second full strike just as it lands.
    await open('?level=98');
    let captured=false;
    for(let i=0;i<35&&!captured;i++){
      await wait(2250);
      const s=(await state()).run;
      if(s.phase==='won')break;
      const pair=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
      await tap('tile-'+pair.a,160);await tap('tile-'+pair.b,200);
      const next=(await state()).run;
      if(next.rush?.rounds===2&&next.rush.steps>=next.rush.need&&next.rush.total>s.rush.total){
        await snap('pounce');captured=true;
      }
    }
    if(!captured)console.log('No hand-triggered second strike in this route');
  }
  if(!retouch){
    await open('?level=35&cat=0');await tap('pause');await snap('stars');await tap('cats');await snap('fit');
    assert.match((await state()).controls.find(b=>b.id==='cat:1').label,/首手可用/);
    await tap('cat:1');await tap('back');await tap('resume');
    assert.equal((await state()).run.companionAtStart,1);
    for(const n of [398,538,858,998]){await open('?level='+n);await snap('dusk'+n);}
    if(!focus){
      for(const room of [1,3,6]){
        await open('?preview=rooms&room='+room);await wait(1350);
        const before=(await state()).progress;
        await snap('room'+room);
        await tap('room-guest',700);await snap('pass'+room);
        assert.deepEqual((await state()).progress,before);
        if(room===1){await wait(12200);await snap('nap');}
      }
      await open('?preview=window');await tap('room-chime',1350);await snap('peek');
      await tap('garden',300);await snap('first');
      await tap('yard-door:5');assert.equal((await state()).screen,'garden');
      await tap('yard-door:0');assert.equal((await state()).screen,'room');
    }
    await open();await tap('room');await tap('garden',500);
    assert.equal((await state()).screen,'garden');await snap('day');
    if(intro){
      await wait(4100);await snap('company');
      await wait(10200);await snap('rest');
      await tap('yard-cat:1',600);await snap('memory');await wait(1000);await snap('memory2');
      assert.match((await state()).controls.find(c=>c.id==='yard-door:0').label,/花花/);
      await tap('yard-cat:1',650);await snap('shared');
      await wait(2700);await tap('yard-cat:1',600);
      if(!(await state()).controls.find(c=>c.id==='yard-door:0').label.includes('花花'))await tap('yard-cat:1',600);
      await tap('yard-door:0');await tap('room-chime',630);await snap('follow');
      assert.equal((await state()).progress.companion,0);
      await tap('garden',500);
    }
    await tap('yard-charm:0',1400);await snap('chase');await tap('yard-charm-next');await snap('fish');
    await tap('yard-light',5100);await snap('starfall');await tap('yard-pose');await snap('night');
    for(const id of p.owned){
      await tap('yard-cat:'+id,405);
      if(id===1)await snap('pet');
      if(intro){await wait(600);await snap('habit'+id);}
    }
    const file=page.waitForEvent('download',{timeout:5000});await tap('yard-print');
    await (await file).saveAs(out+'/family-'+width+'.jpg');
    for(let i=0;i<6;i++){
      await tap('yard-door:'+i);assert.equal((await state()).screen,'room');
      await tap('garden');
    }
    await tap('yard-back');assert.equal((await state()).screen,'room');
    console.log('rooms and garden passed',width);
    for(const [n,seq] of Object.entries(trips)){
      await open('?level='+n);await snap('start'+n);
      for(const [i,[a,b]] of seq.entries()){
        if(i)await wait(2600);await tap('tile-'+a,250);await tap('tile-'+b,350);
        if(!i)await snap('step'+n);
      }
      assert.equal((await state()).run.outing,outingSteps[outingAt(+n)],n);
      await snap('won'+n);
    }
  }else{
    await open();await tap('room');await tap('garden',4500);await tap('yard-cat:1',650);await snap('memory');
    await wait(9800);await snap('after-touch');
  }
  if(width<500)for(const n of retouch?[5,16]:focus?[20]:[5,9,12,16,20]){
    await open('?level='+n);
    for(let i=0;i<65;i++){
      if((await state()).screen==='result')break;
      await wait(3800);
      const s=await state();
      const pair=legalPairs(s.run.board)[0];assert.ok(pair);
      await tap('tile-'+pair.a,190);await tap('tile-'+pair.b);
    }
    await wait(2200);const s=await state();assert.equal(s.screen,'result');
    assert.equal(s.progress.owned.includes(1),n===20);
    await snap('welcome'+n);
    if(n===20)assert.ok(!s.controls.some(c=>c.id==='flower-hello'));
    else{
      const label=()=>state().then(x=>x.controls.find(c=>c.id==='flower-hello').label);
      const before=await label();await tap('flower-hello',610);
      assert.notEqual(await label(),before);await snap('visitor'+n);
      assert.deepEqual((await state()).progress,s.progress);
      await wait(2050);assert.equal(await label(),before);
      if(n===9||n===12){await tap('result-prop');assert.equal((await state()).screen,'room');}
    }
  }
  console.log(retouch?'touch layout passed':'outings and encounters passed',width);
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
