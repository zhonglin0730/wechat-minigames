import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {completed} from '../src/core/craft.ts';
import {isExposed,legalPairs,randomFrom} from '../src/core/board.ts';
import {campaignLevels} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';

// Find a real opening where the same hand earns a chapter bonus and launches the cat.
function rushRoute(n){
  for(let seed=1;seed<=100;seed++){
    const g=createGame(campaignLevels[n-1],'ltc-1'),random=randomFrom(seed),route=[];
    while(g.state.phase==='playing'){
      const pairs=legalPairs(g.state.board);
      const {a,b}=pairs[Math.floor(random()*pairs.length)];
      g.select(a,true);
      const result=g.select(b,true);
      route.push([a,b]);
      if(result.crafted&&result.frenzy)return route;
      if(result.crafted||result.frenzy)break;
    }
  }
  throw Error('没有找到同时触发路线 '+n);
}

const url=new URL(process.argv[2]);
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
const dir='artifacts/chapters';
await mkdir(dir,{recursive:true});
const routes=JSON.parse(await readFile(dir+'/routes.json','utf8'));
const bytes=await readFile('dist/game.js');
assert.ok(bytes.equals(Buffer.from(await (await fetch(new URL('game.js',url))).arrayBuffer())));
const report={sha256:createHash('sha256').update(bytes).digest('hex'),cases:[],guards:[],errors:[]};
const browser=await chromium.launch({args:process.argv.includes('--software')?['--disable-gpu']:[],executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<400});
  page.on('pageerror',e=>report.errors.push(String(e)));
  await page.addInitScript(()=>{
    window.at=1000;
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>raf(()=>cb(window.at));
    performance.now=()=>window.at;
    window.labels=new Set();
    const draw=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(...args){
      window.labels.add(args[0]);return draw.apply(this,args);
    };
  });
  const run=()=>page.evaluate(()=>window.__linkGame.run);
  const step=ms=>page.evaluate(ms=>new Promise(r=>{
    window.labels.clear();window.at+=ms;requestAnimationFrame(()=>r());
  }),ms);
  const shot=async name=>{
    const data=await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/png').split(',')[1]);
    await writeFile(dir+'/'+name+'-'+width+'.png',Buffer.from(data,'base64'));
  };
  async function open(n,cat=0){
    await page.goto(new URL('/?level='+n+'&cat='+cat,url).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__linkGame?.run?.phase==='playing');
    await step(400);
  }
  async function tap(id,ms){
    const {x,y}=await page.evaluate(id=>{
      const c=window.__linkGame.controls.find(c=>c.id===id&&!c.disabled);
      const b=document.querySelector('canvas').getBoundingClientRect();
      if(!c)throw Error(id+' cannot be tapped');
      return {x:c.x+c.w/2+b.x,y:c.y+c.h/2+b.y};
    },id);
    await page.touchscreen.tap(x,y);await step(ms);
  }
  async function link(a,b,delay=155){
    await tap('tile-'+a,delay);assert.equal((await run()).selected,a);
    await tap('tile-'+b,70);
  }
  // These two openings finish the challenge before or on the first rush.
  // Derive the points from the visible board changes, independently of the score.
  async function playOpening(route,shots){
    let before=await run(),fresh=[],chain=0,points=0;
    for(const [j,[a,b]] of route.entries()){
      await link(a,b);
      const after=await run();
      chain=fresh.includes(a)||fresh.includes(b)?chain+1:0;
      points+=Math.min(chain,3)*100;
      assert.equal(after.relayPoints??0,points,'第 '+after.levelId+' 关第 '+(j+1)+' 手接力');
      fresh=after.shuffleCount!==before.shuffleCount?[]:after.board.cells.flatMap((cat,i)=>
        cat!==null&&!isExposed(before.board,i)&&isExposed(after.board,i)?[i]:[]);
      before=after;
      if(shots){
        await step(250);
        if(j===0||j===route.length-2)await shot(shots+'-step-'+j);
        if(j<route.length-1)await step(1650);
      }
    }
    const current=await run();
    assert.equal(current.matchCount,route.length);
    assert.equal(current.score,50*route.length*(route.length+1)+300+points);
    return current;
  }
  async function continueToWin(n){
    let hand=0;
    for(;hand<70;){
      await step(1330+hand%3*430);
      const s=await run();
      if(s.phase==='won')break;
      assert.equal(s.phase,'playing');
      const pair=legalPairs(s.board)[0];
      assert.ok(pair);
      await link(pair.a,pair.b,220);
      const next=await run();
      assert.equal(next.board.cells[pair.a],null);
      assert.equal(next.board.cells[pair.b],null);
      hand++;
    }
    assert.equal((await run()).phase,'won');
    await shot(n+'-win');
    return hand;
  }
  try{
    await open(10);
    for(const [a,b] of [[42,51],[43,13],[31,54],[50,52],[49,53],[41,55],[45,47],[28,35]])await link(a,b);
    await step(1750);
    assert.equal((await run()).craft.marks,1);
    const cue='右边已揭完，接着清盘';
    assert.ok(await page.evaluate(text=>window.labels.has(text)&&document.getElementById('status').textContent===text,cue));
    await shot('10-right-clear');
    await open(4);
    for(const [a,b] of [[30,31],[18,26],[2,4],[12,23],[0,3],[5,6],[1,11]])await link(a,b);
    const s=await run();assert.equal(s.rush.rounds,1);
    assert.deepEqual(legalPairs(s.board).map(p=>[p.a,p.b]),[[28,29]]);
    for(let i=0;i<40;i++)await step(200);
    const ready=await run();
    assert.equal(ready.rush.guard,'ready');
    assert.deepEqual(ready.board,s.board);
    assert.equal(ready.remainingMs,s.remainingMs-70);
    await shot('guard');
    await tap('pause',100);await tap('resume',100);
    await step(6000);
    assert.equal((await run()).combo,7);
    await link(28,29);await step(550);
    const next=await run();
    assert.equal(next.score-ready.score,1000);
    assert.equal(next.combo,8);assert.equal(next.rush.guard,undefined);
    await shot('guard-use');
    report.guards.push({width,combo:next.combo,gain:next.score-ready.score,help:next.rush.total});
    for(const [i,{n,chapter,route}] of routes.entries()){
      if(width!==320&&i!==routes.findIndex(r=>r.chapter===chapter))continue;
      await open(n,width===320?i%8:0);await shot(n+'-start');
      const current=await playOpening(route,n);
      assert.ok(completed(chapter,current.craft?.marks),'未完成 '+n);
      const labels=await page.evaluate(()=>[...window.labels]);
      assert.ok(labels.includes('+300'),n+' '+labels.join('/'));
      await shot(n+'-earned');
      const item={n,width,cat:width===320?i%8:0,score:current.score,relay:current.relayPoints??0,marks:current.craft.marks};
      report.cases.push(item);
      if(width===390){
        let age=320;
        for(const t of [520,850,1180,1650,2050]){
          await step(t-age);age=t;await shot(n+'-show-'+t);
        }
        assert.equal((await run()).score,current.score);
      }else if(width===320){
        const controls=()=>page.evaluate(()=>window.__linkGame.controls.filter(c=>!c.id.startsWith('tile-')&&c.id!=='board-blank').map(({id,x,y,w,h})=>[id,x,y,w,h]));
        const buttons=await controls();
        const resize=async h=>{
          await page.setViewportSize({width,height:h});
          await step(0);await step(0);
          assert.equal(await page.evaluate(()=>window.__linkGame.height),h);
        };
        let rapid=0;
        for(;rapid<4;rapid++){
          const before=await run();
          if(before.phase!=='playing')break;
          const pair=legalPairs(before.board)[0];
          assert.ok(pair);
          if(!rapid&&i===routes.findIndex(r=>r.chapter===chapter)){
            // Mobile browser chrome can change the available height between the two taps.
            await tap('tile-'+pair.a,40);await resize(500);
            assert.equal((await run()).selected,pair.a);
            const all=await page.evaluate(()=>window.__linkGame.controls);
            const tiles=all.filter(c=>c.id.startsWith('tile-'));
            assert.ok(tiles.length&&tiles.every(t=>t.w>=44&&t.h>=44));
            assert.ok(Math.max(...tiles.map(t=>t.y+t.h))+10<=all.find(c=>c.id==='hint').y);
            await shot(n+'-height-500');
            await tap('tile-'+pair.b,70);await resize(height);
            item.resized=true;
          }else await link(pair.a,pair.b,40);
          const after=await run();
          assert.equal(after.matchCount-(after.rush.total??0),before.matchCount-(before.rush.total??0)+1);
          assert.equal(after.selected,null);
          assert.equal(after.craft.marks,current.craft.marks);
          assert.deepEqual(await controls(),buttons);
        }
        await shot(n+'-rapid');
        assert.equal(rapid,4);item.rapid=rapid;
      }
      if(width===1440||i!==routes.findIndex(r=>r.chapter===chapter))continue;
      await open(n,chapter);
      const opening=rushRoute(n);
      const simultaneous=await playOpening(opening);
      assert.equal(simultaneous.rush.rounds,1);
      assert.ok(completed(chapter,simultaneous.craft?.marks));
      await step(340);await shot(n+'-dash');
      const {a,b}=legalPairs((await run()).board)[0];
      await link(a,b,90);
      assert.equal((await run()).combo,opening.length+1);
      await step(310);await shot(n+'-dash-next');
      item.rushHand=opening.length;
      if(width===390)item.toWin=await continueToWin(n);
      else{
        await tap('pause',90);await tap('resume',90);
        assert.equal((await run()).phase,'playing');
        assert.ok(completed(chapter,(await run()).craft.marks));
      }
    }
    await page.close();
    console.log(width,report.cases.length);
  }catch(e){console.error(String(e),report.errors);await shot('failure');throw e;}
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
}catch(e){report.errors.push(String(e));throw e;}
finally{
 await writeFile(dir+'/browser.json',JSON.stringify(report,null,2)+'\n');await browser.close();
}
