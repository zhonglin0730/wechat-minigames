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
const bytes=await readFile(resolve(import.meta.dirname,'../dist/game.js'));
assert.ok(Buffer.from(await (await fetch(new URL('/game.js',url))).arrayBuffer()).equals(bytes));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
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
  const moves=getLevel('journey-68').stages[0].witness.slice(0,12);
  for(const [i,pair] of moves.entries()){
    for(const id of pair){
      await tap(page,'tile-'+id);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
    }
    assert.equal((await state(page)).run.matchCount,i+1);
  }
  const ms=await page.evaluate(()=>window.delay);
  assert.equal(ms.length,moves.length*2);
  const sorted=[...ms].sort((a,b)=>a-b);
  report.input={method:'Chrome 390 × 844，CPU 减速 4 倍，触摸抬起事件至下一次 Canvas 绘制结束，不含屏幕扫描',pairs:moves.length,ms,p95:sorted[Math.ceil(ms.length*.95)-1],max:sorted.at(-1)};
  await page.close();
  assert.ok(report.input.max<100);
}
async function scenes(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.on('pageerror',e=>errors.push(e.message));
  // Pin only presentation time for repeatable mid-animation screenshots. The timing sample uses real rAF.
  await page.addInitScript(()=>{
    window.testAt=1000;
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>raf(()=>cb(window.testAt));
    performance.now=()=>window.testAt;
    const start=AudioBufferSourceNode.prototype.start;
    window.notes=[];
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate===22050){
        if(!window.notes.length)window.audible=this.buffer.getChannelData(0).some(v=>Math.abs(v)>.01);
        window.notes.push(this.playbackRate.value);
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
  for(const n of width===320?[4,67,140,12,24]:[4]){
    await page.goto(new URL('/?level='+n,url).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    const level=getLevel(n===140?'journey-68':String(n));
    const moves=level.stages[0].witness;
    for(const [i,pair] of moves.entries()){
      await step(550);
      for(const id of pair){await tap(page,'tile-'+id);await step(24);}
      const current=await state(page);
      assert.equal(current.run.matchCount,i+1);
      assert.equal(current.run.combo,i+1);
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
        assert.ok(current.controls.some(c=>c.id==='tile-'+moves[10][0]&&!c.disabled));
      }
      if(i===5){
        const pitch=await page.evaluate(()=>window.notes);
        assert.equal(pitch.length,6);assert.ok(pitch.every((p,i)=>!i||p>pitch[i-1]));
        assert.ok(await page.evaluate(()=>window.audible));
        if(n===4&&width===390){
          await capture('sixth-24ms');
          await step(56);await capture('sixth-80ms');await step(72);
        }else await step(128);
        await capture('sixth-'+n);
      }
      if(n>=67&&i===5)break;
      if(n===4&&i===moves.length-3&&width===320)await capture('last-two');
    }
    if(n===12||n===24){
      assert.equal((await state(page)).screen,'result');
      await capture('reward-'+n);
      await step(140);await capture('reward-mid-'+n);
    }
    if(n===4){
      const win=await state(page);
      assert.equal(win.screen,'result');assert.equal(win.progress.records['4'].clears,1);
      assert.ok(win.controls.some(c=>c.id==='next'&&!c.disabled));
      await step(125);await capture('gather');
      if(width!==320){
        await step(420);await capture('pounce');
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
  if(!baseline)for(const [w,h] of [[320,568],[390,844],[1440,900]])await scenes(w,h);
  assert.deepEqual(errors,[]);
  report.passed=true;
}finally{
  await browser.close();
  await writeFile(resolve(dir,baseline?'before.json':'checks.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}
