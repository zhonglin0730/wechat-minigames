import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {isExposed,legalPairs,randomFrom,removePair,tileCount} from '../src/core/board.ts';
import {getLevel} from '../src/content/levels.ts';
import {craftFor,completed,nextCraft} from '../src/core/craft.ts';

const url=new URL(process.argv[2]??'http://127.0.0.1:5190/');
assert.ok(['127.0.0.1','localhost'].includes(url.hostname)&&url.pathname==='/'&&!url.search,'本地首页起步');
const chaseRelay=process.argv.includes('--relay');
const paced=chaseRelay||process.argv.includes('--paced');
const out=resolve(import.meta.dirname,chaseRelay?'../artifacts/local-relay':paced?'../artifacts/local-paced':'../artifacts/local-run');
await mkdir(out,{recursive:true});
const bytes=await readFile(resolve(import.meta.dirname,'../dist/game.js'));
const hash=createHash('sha256').update(bytes).digest('hex');
const report={sha256:hash,viewport:[320,568],kind:'本地 Chrome 触屏模拟，同一空档连续通关，不用道具或提示',passed:false,levels:[],album:[],rooms:[],cats:[],restores:[],errors:[]};
if(paced){
  report.viewport=[390,844];
  report.kind=chaseRelay?'本地 Chrome 触屏模拟，变速追绿角，同一空档，不用道具或提示':
    '本地 Chrome 触屏模拟，模拟找牌时钟，优先章挑战，同一空档，不用道具或提示';
}
const browser=await chromium.launch({args:process.argv.includes('--software')?['--disable-gpu']:[],executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const [width,height]=report.viewport;
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:paced});
if(paced)await page.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window);
  window.at=1000;
  window.requestAnimationFrame=cb=>raf(()=>cb(window.at));
  performance.now=()=>window.at;
});
await page.addInitScript(()=>addEventListener('pointerdown',()=>{
  window.atPress=window.__linkGame?.run?.board.cells.slice();
},true));
page.on('pageerror',e=>report.errors.push(e.message));
const info=()=>page.evaluate(()=>window.__linkGame);
const frame=(ms=0)=>page.evaluate(ms=>new Promise(r=>{
  if(ms)window.at+=ms;
  requestAnimationFrame(()=>r());
}),ms);
const rest=ms=>paced?frame(ms):page.waitForTimeout(ms);
const shot=name=>page.screenshot({path:resolve(out,name+'.png')});
async function open(){
  const [response]=await Promise.all([
    page.waitForResponse(r=>r.url()===url.origin+'/game.js'),
    page.goto(url.href)
  ]);
  if(response.status()===304)assert.ok(report.loaded,'仅允许复用已核实的脚本');
  else {assert.ok((await response.body()).equals(bytes),'浏览器构建与本地一致');report.loaded=true;}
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
const checkpoints=new Set([4,25,38,52,67,69,73,84,120,140]);
async function resume(n,run){
  await tap('pause');assert.equal((await info()).screen,'pause');
  await tap('home');await open();
  const saved=(await info()).run;
  assert.equal(saved.phase,'paused');assert.equal(saved.runId,run.runId);
  assert.deepEqual(saved.board,run.board);assert.equal(saved.score,run.score);
  assert.equal(saved.relayPoints,run.relayPoints);
  assert.equal(saved.relay,undefined,'暂停后不能复用旧牌角');
  assert.equal(saved.goalMask??0,run.goalMask??0);
  assert.deepEqual(saved.craft,run.craft);
  assert.equal(saved.rush?.guard,run.rush?.guard);
  await tap('start');const active=(await info()).run;
  assert.equal(active.phase,'playing');assert.equal(active.matchCount,run.matchCount);
  assert.deepEqual(active.board,run.board);
  report.restores.push(n);
}
// Choose only from currently playable pairs. In paced mode vary the route,
// with a preference for the visible chapter objective and fresh reveals.
function choose(run,craft,random){
  const {board}=run;
  const pairs=legalPairs(board);
  if(!paced)return pairs.sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
  const before=run.craft?.marks??0;
  const chase=craft&&!completed(craft,before);
  const covered=chase?board.cells.flatMap((v,i)=>v!==null&&!isExposed(board,i)?[i]:[]):[];
  const scored=pairs.map(p=>{
    let score=random()*4-p.path.turns-.16*p.path.length;
    if(chase){
      const next={...board,cells:board.cells.slice()};
      removePair(next,p.a,p.b);
      const revealed=covered.filter(i=>isExposed(next,i));
      const c=nextCraft(craft,run.craft,next,{...p,revealed,cat:board.cells[p.a]});
      score+=completed(craft,c.marks)?50:c.marks>before?30:c.tea?.length?7*c.tea.length:revealed.length;
    }
    return {p,score};
  });
  scored.sort((a,b)=>b.score-a.score);
  if(chaseRelay&&run.relay){
    const {tiles}=run.relay;
    const move=scored.find(({p})=>tiles.includes(p.a)||tiles.includes(p.b));
    assert.ok(move,'第 '+run.levelId+' 关没有可连的绿角牌 '+tiles);
    return move.p;
  }
  return scored[0]?.p;
}
async function play(n){
  let s=await info();
  assert.equal(s.screen,'game');assert.equal(s.run.levelId,idFor(n));
  const cards=tileCount(s.run.board);
  const craft=craftFor(getLevel(idFor(n)));
  const random=randomFrom(7351+n);
  let links=0,points=0,longest=0,streak=0;
  if(craft||[4,12,67,73,84,140].includes(n))await shot('begin-'+n);
  turns:for(let i=0;i<cards/2&&s.run.phase!=='won';i++){
    const before=s.run.matchCount-(s.run.rush?.total??0);
    if(s.run.phase==='reshuffling'){
      if(paced)await frame(520);
      await page.waitForFunction(()=>window.__linkGame.run.phase==='playing');
      s=await info();
    }
    if(i===3&&checkpoints.has(n)){await resume(n,s.run);s=await info();}
    assert.equal(s.run.phase,'playing');
    if(paced){
      let thinking=1150+Math.floor(random()*3100);
      // Give telegraphs, lunges and rebounds their own frames.
      while(thinking>0){
        const ms=s.run.rush?.until>s.run.elapsedMs?Math.min(225,thinking):thinking;
        await frame(ms);thinking-=ms;s=await info();
      }
      assert.equal(s.run.phase,'playing','找牌后仍可操作，第 '+n+' 关');
    }
    const pair=choose(s.run,craft,random);
    assert.ok(pair,'第 '+n+' 关没有合法配对');
    const relay=s.run.relay;
    for(const j of [pair.a,pair.b]){
      const c=s.controls.find(c=>c.id==='tile-'+j);
      assert.ok(c&&!c.disabled);
      await page.touchscreen.tap(c.x+c.w/2,c.y+c.h/2);
      if(paced&&j===pair.a)await frame(140+Math.floor(random()*180));
      if(j===pair.a&&s.run.rush?.until>s.run.elapsedMs){
        const press=await page.evaluate(()=>window.atPress);
        if(press[pair.a]===null||press[pair.b]===null){
          s=await info();
          assert.equal(s.run.matchCount-(s.run.rush?.total??0),before);
          if(s.run.selected!==null){
            await tap('tile-'+s.run.selected);
            s=await info();
            assert.equal(s.run.selected,null);
            assert.equal(s.run.matchCount-(s.run.rush?.total??0),before);
          }
          report.replanned=(report.replanned??0)+1;
          i--;continue turns;
        }
        const held=await info();
        assert.equal(held.run.selected,j,'首张落下后必须保留 '+n);
        assert.notEqual(held.run.board.cells[pair.b],null);
      }
    }
    await frame(paced?95:0);s=await info();
    assert.equal(s.run.matchCount-(s.run.rush?.total??0),before+1,'第 '+n+' 关手消计数');
    if(chaseRelay){
      if(relay){
        assert.equal(relay.chain,streak,'第 '+n+' 关接力次数');
        links++;
        streak++;
        longest=Math.max(longest,streak);
        points+=Math.min(3,streak)*100;
      }else streak=0;
      assert.equal(s.run.relayPoints??0,points,'第 '+n+' 关第 '+(before+1)+' 手接力得分');
    }
  }
  assert.equal(s.run.matchCount,cards/2);
  assert.equal(s.screen,'result');assert.equal(s.run.phase,'won');
  assert.equal(s.progress.growth.cleared,Math.min(n,72));
  assert.equal(s.progress.growth.journeyCleared??0,Math.max(n-72,0));
  assert.equal(s.progress.records[idFor(n)].clears,1);
  assert.equal(s.progress.owned.length,n<20?1:n<40?2:Math.floor((n-1)/20)+1);
  report.levels.push({n,cards,pairs:s.run.matchCount,shuffles:s.run.shuffleCount,paw:!!s.run.paw,
    hand:s.run.matchCount-(s.run.rush?.total??0),assists:s.run.rush?.total??0,rounds:s.run.rush?.rounds??0,
    ...(chaseRelay?{links,points,longest}:{}),
    elapsed:s.run.elapsedMs,remaining:s.run.remainingMs,
    ...(craft?{craft,marks:s.run.craft?.marks,done:completed(craft,s.run.craft?.marks)}:{})});
  if(craft)assert.ok(s.run.craft,'章节玩法未启动 '+n);
  if(n===140)await rest(1300);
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
  if(n===4)assert.ok(!s.controls.some(c=>c.id==='result-memory'));
  if(n<=72&&n%3===0)assert.ok(s.controls.some(c=>c.id==='result-prop'),'第 '+n+' 关新摆件缺少入口');
  const visit={3:['result-prop','room-curtain'],6:['result-prop','room-plant'],9:['result-prop','room-basket'],
    12:['result-prop','room-chime'],15:['pencil-room','room-pencil'],18:['result-prop','room-blossom'],20:['meet-flower'],24:['result-prop','room-lamp'],
    28:['result-memory','room-pad'],35:['result-memory','room-yarn'],48:['result-memory','room-trellis'],
    50:['reward-play'],56:['result-memory','room-tea'],67:['result-memory','room-star'],72:['next','room-star'],
    76:['result-memory','room-spool'],88:['result-memory','room-rug'],96:['result-memory','room-moon'],
    108:['result-memory','room-water'],116:['result-memory','room-nest'],128:['result-memory','room-glow'],
    136:['result-memory','room-blanket'],140:['next','room-star']}[n]??(n>=78&&(n-78)%12===0?['visit-light']:null);
  if(visit){
    if(visit[0]==='result-prop'){await rest(1300);await shot('prize-'+n);}
    await tap(visit[0]);assert.equal((await info()).screen,'room');
    if(visit[1]){
      if(visit[0]==='result-memory')assert.ok((await info()).controls.some(c=>c.id===visit[1].replace('room-','room-item-')&&c.label.includes('留下回忆')),'应在屋内标明可留回忆的摆件');
      await tap(visit[1]);
    }
    if(n===50){
      assert.match(await page.locator('#status').textContent(),/墨墨追着茶笺看/);
      await tap('room-note');
    }
    await rest(380);await shot('room-'+n);await tap('room-back');
    const back=await info();assert.equal(back.screen,'result');
    if(n===3)assert.equal(back.progress.memories[0].savedMask,1);
    if(n===35)assert.ok(back.progress.memories[1].savedMask&4);
    if(visit[0]==='visit-light')assert.equal(back.progress.roomLight,(1<<((n-78)/12+1))-1);
    assert.equal(back.run.runId,s.run.runId);
    assert.deepEqual(back.progress.records,s.progress.records);report.rooms.push(n);
  }
  if(n>=40&&n%20===0){
    await tap('reward-recruit');
    const before=s.progress.growth.tickets;
    for(let count=0;count<3&&!(await info()).progress.owned.includes(n/20);count++){
      await tap('use-ticket');
      await rest(450);
    }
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
  if(chaseRelay){
    assert.ok(report.levels.slice(0,3).every(x=>x.links===0));
    assert.ok(report.levels.some(x=>x.longest>=3),'未覆盖第三棒封顶');
  }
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
  await rest(1250);await shot('replay-eight');await tap('finale-back');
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
