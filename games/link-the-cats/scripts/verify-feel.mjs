import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {getLevel} from '../src/content/levels.ts';

const url=new URL(process.argv[2]);
assert.ok(['127.0.0.1','localhost'].includes(url.hostname));
const dir=resolve(import.meta.dirname,'../artifacts/feel');
await mkdir(dir,{recursive:true});
const baseline=process.argv.includes('--before');
const inputOnly=process.argv.includes('--input-only');
const bytes=await readFile(resolve(import.meta.dirname,'../dist/game.js'));
assert.ok(Buffer.from(await (await fetch(new URL('/game.js',url))).arrayBuffer()).equals(bytes));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:process.argv.includes('--software')?['--disable-gpu']:[]});
const errors=[],pictures=[];
const report={sha256:createHash('sha256').update(bytes).digest('hex'),errors,pictures};
async function tap(page,id){
  const {x,y}=await page.evaluate(id=>{
    const b=document.querySelector('canvas').getBoundingClientRect();
    const c=window.__linkGame.controls.find(c=>c.id===id&&!c.disabled);
    if(!c)throw Error(id+' unavailable');
    return {x:b.x+c.x+c.w/2,y:b.y+c.y+c.h/2};
  },id);
  await page.touchscreen.tap(x,y);
}
const state=page=>page.evaluate(()=>window.__linkGame);
async function speed(){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.addInitScript(()=>{
    window.delay=[];
    window.addEventListener('pointerup',e=>{
      if(!e.isTrusted)return;
      const start=performance.now();
      // The game's frame is already queued. Record after that canvas and its controls have updated.
      requestAnimationFrame(()=>window.delay.push(+(performance.now()-start).toFixed(2)));
    },true);
  });
  await page.goto(new URL('/?level=140',url).href);
  await page.waitForFunction(()=>window.__linkGame?.controls.length);
  const moves=getLevel('journey-68').stages[0].witness;
  let manual=0;
  for(const pair of moves){
    if(manual===12)break;
    if((await state(page)).run.board.cells[pair[0]]===null)continue;
    const i=manual++;
    for(const id of pair){
      await tap(page,'tile-'+id);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
    }
    const run=(await state(page)).run;
    assert.equal(run.combo,i+1);
    assert.equal(run.matchCount,i+1+(run.rush?.total??0));
  }
  const ms=await page.evaluate(()=>window.delay);
  assert.equal(manual,12);
  assert.equal(ms.length,manual*2);
  const sorted=[...ms].sort((a,b)=>a-b);
  report.input={method:'Chrome 390 × 844，CPU 减速 4 倍，触摸抬起事件至下一次 Canvas 绘制结束，不含屏幕扫描',pairs:manual,ms,p95:sorted[Math.ceil(ms.length*.95)-1],max:sorted.at(-1)};
  await page.close();
  assert.ok(report.input.max<100);
}
async function density(){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    let last,tick=1000;
    window.gaps=[];
    window.requestAnimationFrame=fn=>raf(now=>{
      if(window.freezePaint)return;
      if(last!==now){last=now;tick+=window.gaps.shift()??16;}
      fn(tick);
    });
    performance.now=()=>tick;
  });
  await page.goto(new URL('/?level=140',url).href);
  await page.waitForFunction(()=>window.__linkGame?.controls.length);
  const frames=async gaps=>{
    await page.evaluate(gaps=>{window.gaps=gaps},gaps);
    await page.waitForFunction(()=>!window.gaps.length);
  };
  const canvas=page.locator('#game');
  const pixels=()=>canvas.evaluate(c=>c.width);
  const box=await canvas.boundingBox();
  // A suspension, a few isolated stalls and steady 30 fps must all keep full resolution.
  await frames([...Array(15).fill(33),650,...Array(7).fill(80),...Array(8).fill(16)]);
  const initial=await pixels();
  assert.equal(initial,780);
  const [a,b]=getLevel('journey-68').stages[0].witness[0];
  const target=async()=>(await state(page)).controls.find(c=>c.id==='tile-'+a&&!c.disabled);
  const tile=await target();
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+tile.x+tile.w/2,y:box.y+tile.y+tile.h/2}]});
  await frames(Array(14).fill(80));
  const reduced=await pixels();
  assert.equal(reduced,488);
  assert.deepEqual(await canvas.boundingBox(),box);
  assert.deepEqual(await target(),tile);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await frames([16]);
  assert.equal((await state(page)).run.selected,a);
  await tap(page,'tile-'+b);await frames([16]);
  assert.equal((await state(page)).run.matchCount,1);
  // A size notification may arrive just after a paint. Inspect the new canvas
  // before the next rAF can hide a blank frame or rebuild the old hit areas.
  await page.evaluate(()=>{window.freezePaint=true;});
  await page.setViewportSize({width:360,height:740});
  await page.waitForFunction(()=>document.querySelector('#game').width===720&&window.__linkGame.width===360,undefined,{polling:25});
  const painted=await canvas.evaluate(c=>{
    const bytes=c.getContext('2d').getImageData(c.width/2-32,c.height/2-32,64,64).data;
    return bytes.some((v,i)=>i%4!==3&&v>50);
  });
  assert.ok(painted,'尺寸变化时立即重画，不能等下一帧');
  assert.equal((await state(page)).run.matchCount,1);
  report.density={initial,reduced,restored:await pixels(),painted,heldPair:[a,b]};
  await page.close();
}
async function scenes(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  // Pin only presentation time for repeatable mid-animation screenshots. The timing sample uses real rAF.
  await page.addInitScript(()=>{
    window.testAt=1000;
    window.vibrations=[];
    Object.defineProperty(navigator,'vibrate',{value:ms=>{window.vibrations.push(ms);return true}});
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>raf(()=>cb(window.testAt));
    performance.now=()=>window.testAt;
    const start=AudioBufferSourceNode.prototype.start;
    window.notes=[];window.impacts=[];
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate===22050){
        if(!window.notes.length)window.audible=this.buffer.getChannelData(0).some(v=>Math.abs(v)>.01);
        window.notes.push(this.playbackRate.value);
        window.impacts.push([window.testAt,this.buffer.length,this.playbackRate.value]);
      }
      return start.call(this,...args);
    };
  });
  const step=ms=>page.evaluate(ms=>new Promise(r=>{window.testAt+=ms;requestAnimationFrame(()=>r());}),ms);
  const capture=async name=>{
    const file=name+'-'+width+'.png';
    await page.screenshot({path:resolve(dir,file)});
    pictures.push(file);
  };
  await page.goto(new URL('/?level=123&cat=6',url).href);
  await page.waitForFunction(()=>window.__linkGame?.controls.length);
  const trail=[];
  // Live play ignites the spark on tile 5. The relay-only core test omits it.
  for(const [a,b,points] of [[50,62,100],[4,77,400],[49,76,900],[46,3,1600],[5,83,2600],[58,63,3500]]){
    await tap(page,'tile-'+a);await step(190);
    if(a===4){
      assert.match(await page.locator('#status').innerText(),/找能连的绿角牌，接力 \+100/);
      await capture('relay-find');
    }
    await tap(page,'tile-'+b);await step(135);
    const {run}=await state(page);
    assert.equal(run.score,points);
    assert.equal(run.relay?.chain,trail.length);
    const ignited=trail.length>=4;
    if(a===46)assert.deepEqual(run.spark,{tile:5,kind:'arc'});
    if(ignited){
      assert.equal(run.ignited,true);assert.equal(run.spark,undefined);
      assert.equal(run.board.cells[88],null);assert.equal(run.board.cells[91],null);
    }
    assert.equal(run.matchCount,run.combo+Number(ignited));
    assert.equal(run.rush.total,Number(ignited));
    trail.push({combo:run.combo,points,relayPoints:run.relayPoints??0});
    if(a===50||a===5)await capture('relay-'+run.combo);
    await step(1150);
  }
  (report.relays??=[]).push({width,trail});
  await step(4000);
  const cooled=(await state(page)).run;
  assert.equal(cooled.combo,0);assert.equal(cooled.relay,undefined);
  assert.equal(cooled.relayPoints,1200);
  if(width<=390){
    await page.goto(new URL('/?level=1',url).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    for(const i of [6,7]){await tap(page,'tile-'+i);await step(20)}
    for(let i=1;i<=14;i++){
      await step(50);
      if(i===5||i===13)await capture('first-rush-'+(20+i*50));
    }
    const run=(await state(page)).run;
    assert.equal(run.rush.total,1);
    assert.equal(run.matchCount,2);
    assert.equal(run.board.cells.filter(x=>x!==null).length,4);
    assert.equal(run.combo,1);
    // The cat and the hint both prefer 3–4. Let the old aim mature behind
    // the hint, then verify that a different strike gets a full warning.
    await page.goto(new URL('/?level=1',url).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    for(const i of [6,7]){await tap(page,'tile-'+i);await step(20)}
    await step(190);await tap(page,'hint');await step(90);
    await capture('hint-line');
    await step(1320);await capture('hint-reaim');
    await step(319);assert.equal((await state(page)).run.matchCount,1);
    await step(1);await step(150);await capture('hint-strike');
    const after=(await state(page)).run;
    assert.equal(after.rush.total,1);
    assert.equal(after.board.cells[3],0);assert.equal(after.board.cells[4],0);
    for(const i of [3,4]){await tap(page,'tile-'+i);await step(85)}
    assert.equal((await state(page)).run.combo,2);

    // Play through the first finisher, then tap the next pair during its animation.
    await page.goto(new URL('/?level=2',url).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    const pair=async(a,b)=>{for(const i of [a,b]){await tap(page,'tile-'+i);await step(80)}};
    await pair(5,18);await step(460);await pair(1,6);
    await step(160);await step(330);await step(140);
    const first=(await state(page)).run;
    assert.equal(first.rush.assists,1);
    assert.equal(first.combo,2);
    await capture('lesson-pounce');
    await step(650);await pair(16,19);await step(1550);await pair(8,13);
    const finisher=(await state(page)).run;
    assert.equal(finisher.finalPairs,1);
    assert.equal(finisher.rush.total,2);
    assert.equal(finisher.board.cells.filter(x=>x!==null).length,8);
    await step(75);await capture('lesson-finish');
    await pair(15,17);await capture('lesson-follow');
    const follow=(await state(page)).run;
    assert.equal(follow.matchCount,7);assert.equal(follow.combo,5);
    await step(1100);await capture('lesson-total');

    for(const [a,tip] of [[30,'给月牙猫配一对'],[56,'给月牙猫让路']]){
      await page.goto(new URL('/?level=11',url).href);
      await page.waitForFunction(()=>window.__linkGame?.controls.length);
      await pair(a,58);await step(1250);
      assert.ok((await page.locator('#status').innerText()).includes(tip));
      await capture('nap-route-'+a);
    }
    await page.goto(new URL('/?level=50',url).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    await pair(79,80);await pair(51,58);await pair(61,66);await step(1000);
    await tap(page,'tile-15');await step(135);
    assert.match(await page.locator('#status').innerText(),/这只猫能连到茶笺/);
    await capture('tea-route');
    await tap(page,'tile-38');await step(135);
    assert.ok((await state(page)).run.goalMask);
  }
  for(const [b,count] of [[12,2],[40,4]]){
    await page.goto(new URL('/?level=7',url).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    for(const i of [39,b]){await tap(page,'tile-'+i);await step(20);}
    assert.equal((await state(page)).run.peakReveal,count);
    await step(420);await capture('sun-'+count);
    if(count===4)assert.match(await page.locator('#status').innerText(),/阳光照进来啦/);
  }
  await page.goto(new URL('/?level=11',url).href);
  await page.waitForFunction(()=>window.__linkGame?.controls.length);
  await capture('nap-start');
  for(const [a,b,mask] of [[54,57,0],[27,56,1],[30,58,1],[15,34,3]]){
    for(const i of [a,b]){await tap(page,'tile-'+i);await step(30);}
    assert.equal((await state(page)).run.goalMask??0,mask);
    await step(90);await capture('nap-'+a);
  }
  if(width===390)for(const [b,count] of [[5,4],[19,8]]){
    await page.goto(new URL('/?level=2',url).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    for(const i of [18,b]){await tap(page,'tile-'+i);await step(20)}
    assert.equal((await state(page)).run.bestReveal,count);
    assert.equal((await state(page)).run.peakReveal,count);
    assert.deepEqual(await page.evaluate(()=>window.vibrations),count===8?[12]:[]);
    for(const t of [40,120,210]){await step(t);await capture('peel-'+count+'-'+(t===40?60:t===120?180:390))}
  }
  for(const n of width===320?[4,67,140,12,24]:[4]){
    await page.goto(new URL('/?level='+n,url).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    const level=getLevel(n===140?'journey-68':String(n));
    const moves=level.stages[0].witness;
    let manual=0;
    const handCats=[];
    for(const pair of moves){
      // Aim can commit while the player is looking for the next pair.
      await step(550);
      const before=(await state(page)).run;
      if(before.board.cells[pair[0]]===null){
        assert.equal(before.board.cells[pair[1]],null);
        continue;
      }
      const i=manual++;
      handCats.push(before.board.cells[pair[0]]);
      for(const id of pair){await tap(page,'tile-'+id);await step(24);}
      const current=await state(page);
      assert.equal(current.run.matchCount,i+1+(current.run.rush?.total??0));
      assert.equal(current.run.combo,i+1);
      // A late witness pair may already have been caught by the cat. Do not
      // step another 550 ms through the reward before sampling its first frame.
      if(current.screen==='result'){
        assert.equal(current.run.phase,'won');
        assert.ok(current.run.board.cells.every(v=>v===null));
        break;
      }
      if(i===0&&n===4){
        assert.equal(current.run.bestReveal,6);
        await step(96);await capture('reveal');
      }
      if(i===2&&n===4){
        await capture('third');
        if(width===390){
          await step(56);await capture('third-80ms');
          await step(56);await capture('third-136ms');
        }
      }
      if(i===9&&n===4){
        if(width===390)await capture('tenth-24ms');
        await step(106);await capture('tenth');
        if(width===390){await step(160);await capture('tenth-290ms');}
        assert.equal(current.run.combo,10);
        const next=moves.find(([a])=>current.run.board.cells[a]!==null);
        assert.ok(next&&current.controls.some(c=>c.id==='tile-'+next[0]&&!c.disabled));
      }
      if(i===5){
        const pitch=await page.evaluate(()=>window.notes);
        if(current.run.rush){
          assert.ok(pitch.length>=8);
          assert.ok(pitch.some(p=>Math.abs(p-784/392)<.001));
        }else{
          assert.equal(pitch.length,6);assert.ok(pitch.every((p,i)=>!i||p>pitch[i-1]));
        }
        assert.ok(await page.evaluate(()=>window.audible));
        if(n===4&&width===390){
          await capture('sixth-24ms');
          await step(56);await capture('sixth-80ms');await step(72);
        }else await step(128);
        await capture('sixth-'+n);
      }
      if(n===140&&[19,29].includes(i)){
        assert.equal(current.run.peakCombo,i+1);
        await step(56);await capture('combo-'+(i+1));
      }
      if(n===67&&i===5||n===140&&i===29)break;
      if(n===4&&current.run.board.cells.filter(x=>x!==null).length===4&&width===320)await capture('last-two');
    }
    if(n===12||n===24){
      assert.equal((await state(page)).screen,'result');
      await capture('reward-'+n);
      await step(140);await capture('reward-mid-'+n);
      await step(1300);await capture('reward-end-'+n);
    }
    if(n===4){
      const win=await state(page);
      assert.equal(win.screen,'result');assert.equal(win.progress.records['4'].clears,1);
      assert.ok(win.controls.some(c=>c.id==='next'&&!c.disabled));
      assert.equal(win.run.peakCombo,manual);
      assert.equal(win.run.tail?.length,3);
      assert.deepEqual(win.run.tail,handCats.slice(-3));
      const endAt=await page.evaluate(()=>window.testAt-24);
      await step(125);await capture('gather');
      if(width!==320){
        let previous=149;
        for(const t of [220,280,360,400,460,520,610,710]){
          await step(t-previous);previous=t;
          if(t===360||t===520||t===710)await capture(t===360?'catch':t===520?'pounce':'seal');
        }
        const cues=await page.evaluate(end=>window.impacts.filter(([time])=>time>=end).map(([time,length,pitch])=>[time-end,length,+pitch.toFixed(2)]),endAt);
        assert.deepEqual(cues.filter(([,length])=>length===4631),[[280,4631,1],[400,4631,1.16],[520,4631,1.32]]);
        assert.ok(cues.some(([t,length])=>t===710&&length===5292));
        (report.results??=[]).push({width,cues});
        await step(1400);await capture('settled');
      }
      await tap(page,'next');await step(16);
      assert.equal((await state(page)).run.levelId,'5');
    }
  }
  await page.close();
}
try{
  await speed();
  if(!baseline&&!inputOnly){
    await density();
    for(const [w,h] of [[320,568],[390,844],[1440,900]])await scenes(w,h);
  }
  assert.deepEqual(errors,[]);
  report.passed=true;
}finally{
  await browser.close();
  await writeFile(resolve(dir,inputOnly?'input-only.json':baseline?'before.json':'checks.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}
