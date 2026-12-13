import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {legalPairs} from '../src/core/board.ts';

const origin=new URL(process.argv[2]??'https://link-the-cats-play.zhonglin0730.workers.dev/').origin;
const output=resolve(import.meta.dirname,'../artifacts/runtime');
const location=origin.includes('127.0.0.1')?'local':'public';
const levelsOnly=process.argv.includes('--levels');
const traceLevels=levelsOnly&&process.argv.includes('--trace');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report={origin,scope:'桌面 Chrome、390×844、4倍CPU减速；不是手机真机或真人时长测试',samples:[],errors:[]};
try{
  const response=await fetch(origin+'/game.js',{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('game script unavailable');
  report.sha256=createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
  for(const [name,path] of levelsOnly?Array.from({length:traceLevels?1:5},()=>['levels','/']):[['home','/'],['dense-board','/?level=140'],['puzzle-board','/?level=118'],['room-lamp','/?preview=lamp'],['rain-sofa','/?preview=rooms&room=3&cat=4'],['roof-cat','/?preview=rooms&room=6&cat=5'],['aurora','/?preview=rooms&room=6&cat=7'],
    ['album','/?preview=album'],['finale','/?preview=album'],
    ['cats','/?preview=roster'],['levels','/'],['settings','/']]){
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    const page=await context.newPage();
    page.on('pageerror',error=>report.errors.push(error.message));
    await page.addInitScript(()=>{
      window.runtimeLongTasks=[];
      new PerformanceObserver(list=>{for(const e of list.getEntries())window.runtimeLongTasks.push({at:e.startTime,ms:e.duration});}).observe({type:'longtask',buffered:true});
    });
    const cdp=await context.newCDPSession(page);
    const trace=[];
    const tracing=traceLevels||process.argv.includes('--trace')&&name==='home';
    if(tracing){
      cdp.on('Tracing.dataCollected',event=>trace.push(...event.value));
      const profiling=traceLevels?',blink.user_timing,disabled-by-default-v8.cpu_profiler,disabled-by-default-devtools.timeline.stack':'';
      await cdp.send('Tracing.start',{categories:'toplevel,devtools.timeline,disabled-by-default-devtools.timeline,v8'+profiling,transferMode:'ReportEvents'});
    }
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    const started=Date.now();
    await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:45000});
    await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
    const controlsReadyMs=Date.now()-started;
    if(name==='room-lamp')await page.waitForFunction(()=>window.__linkGame.controls.some(c=>c.id==='room-lamp'),{},{timeout:30000});
    if(['cats','levels','settings'].includes(name)){
      await tap(name);await page.waitForFunction(name=>window.__linkGame.screen===name,name);
    }
    // Warm up caches before measuring steady-state animation; start-up remains separately reported.
    await page.evaluate(()=>new Promise(resolve=>{let left=45;function frame(){if(--left)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);}));
    const sampleStart=await page.evaluate(()=>{
      window.runtimeButtons={added:0,removed:0};
      window.runtimeObserver=new MutationObserver(records=>{
        for(const record of records){
          window.runtimeButtons.added+=record.addedNodes.length;
          window.runtimeButtons.removed+=record.removedNodes.length;
        }
      });
      window.runtimeObserver.observe(document.getElementById('controls'),{childList:true});
      window.runtimeFrames=[];window.runtimeSampling=true;let last=performance.now();
      function frame(now){if(!window.runtimeSampling)return;window.runtimeFrames.push(now-last);last=now;requestAnimationFrame(frame);}
      requestAnimationFrame(frame);return performance.now();
    });
    async function tap(id){
      const p=await page.evaluate(id=>{const c=window.__linkGame.controls.find(c=>c.id===id&&!c.disabled);if(!c)throw Error('missing '+id);const b=document.querySelector('canvas').getBoundingClientRect();return{x:b.x+c.x+c.w/2,y:b.y+c.y+c.h/2};},id);
      await page.touchscreen.tap(p.x,p.y);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
    }
    if(name==='dense-board'||name==='puzzle-board'){
      for(let i=0;i<12;i++){
        const run=await page.evaluate(()=>window.__linkGame.run),pair=legalPairs(run.board)[0];
        if(!pair)break;
        await tap('tile-'+pair.a);await tap('tile-'+pair.b);
      }
    }else if(name==='cats'){
      for(let id=1;id<8;id++)await tap('cat:'+id);
    }else if(name==='levels'){
      for(let i=0;i<5;i++){
        if(tracing)await page.evaluate(i=>performance.mark('chapter-'+(i+2)),i);
        await tap('chapter-next');
      }
      if(!await page.evaluate(()=>window.__linkGame.controls.some(c=>c.id==='level:72')))throw Error('未切到第六章');
    }else if(name==='settings'){
      await tap('sound');await tap('motion');await tap('sound');
    }else if(name==='room-lamp')await tap('room-lamp');
    else if(name==='rain-sofa'||name==='roof-cat')await tap('pet');
    else if(name==='album'){
      for(let i=0;i<6;i++){
        await tap('page:'+i);await tap('swap:'+(i%2));await tap('style:'+(i%4));
      }
    }else if(name==='finale'){
      await tap('album-finale');await page.waitForTimeout(1080);await tap('sky');
    }else if(name==='aurora'){
      await tap('room-light');
      if(!await page.evaluate(()=>window.__linkGame.controls.find(c=>c.id==='room-light')?.pressed))throw Error('极光切换失败');
      await tap('pet');
    }
    await page.waitForFunction(()=>window.runtimeFrames.length>=180,{},{timeout:15000});
    const result=await page.evaluate(start=>{
      window.runtimeObserver.disconnect();window.runtimeSampling=false;const frames=window.runtimeFrames.slice(1).sort((a,b)=>a-b);
      const quantile=q=>Number(frames[Math.min(frames.length-1,Math.floor(frames.length*q))].toFixed(2));
      return{buttons:window.runtimeButtons,frames:frames.length,p50FrameMs:quantile(.5),p95FrameMs:quantile(.95),maxFrameMs:quantile(1),
        framesOver50Ms:frames.filter(ms=>ms>50).length,longTasks:window.runtimeLongTasks.filter(e=>e.at>=start),
        screen:window.__linkGame.screen,matches:window.__linkGame.run?.matchCount};
    },sampleStart);
    report.samples.push({name,controlsReadyMs,...result});
    if(tracing){
      const complete=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
      await cdp.send('Tracing.end');await complete;
      await writeFile(resolve(output,name+'-trace-'+location+'.json'),JSON.stringify({traceEvents:trace}));
      report[name+'LongEvents']=trace.filter(e=>e.ph==='X'&&e.dur>=40000).map(e=>({name:e.name,ms:e.dur/1000,at:e.ts/1000,args:e.args}));
    }
    await context.close();
  }
  report.completed=true;
}finally{
  await writeFile(resolve(output,(traceLevels?'levels-profile-':levelsOnly?'levels-':'')+location+'.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));await browser.close();
}
