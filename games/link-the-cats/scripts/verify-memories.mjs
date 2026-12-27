import {roomKeys,ASSET_FILES} from '../src/platform/assets.ts';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from '@playwright/test';
import {createGame} from '../src/core/game.ts';
import {memoryRoutes,classicRoutes,earnMemory,saveMemory,countMemories} from '../src/core/memories.ts';
import {legalPairs,tileCount} from '../src/core/board.ts';
import {getLevel} from '../src/content/levels.ts';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';

const origin=new URL(process.argv[2]??'http://127.0.0.1:5191').origin;
const output=resolve(import.meta.dirname,'../artifacts/memories');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report={origin,kind:'real-chrome-input-and-solver-replay',humanPlaytest:false,wechatDevice:false,
  passed:false,checks:[],screenshots:[],errors:[]};
const idFor=number=>number>72?'journey-'+(number-72):String(number);

function beforeLevel(number){
  const progress=freshProgress();progress.growth.cleared=Math.min(72,number-1);
  if(number>73)progress.growth.journeyCleared=number-73;
  progress.owned=number>72?[0,1,2,3]:[0];
  if(number>80)progress.owned.push(4);
  if(number>100)progress.owned.push(5);
  if(number>120)progress.owned.push(6);
  progress.growth.tickets=3;progress.growth.repeats=2;progress.growth.paws=2;
  return progress;
}

async function bounded(operation,label,ms=15000){
  let timer;
  try{return await Promise.race([operation,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out')),ms);})]);}
  finally{clearTimeout(timer);}
}

async function fixture(width,height,progress,path='/'){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<768,deviceScaleFactor:1});
  await context.addInitScript(({key,raw})=>{
    if(!sessionStorage.getItem('journey-fixture')){
      localStorage.setItem(key,raw);sessionStorage.setItem('journey-fixture','1');
    }
    window.journeyText=new Set();window.journeyArt=new Set();
    window.memoryAudioStarts=0;
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){window.memoryAudioStarts++;return start.apply(this,args);};
    const paint=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(value,...args){
      window.journeyText.add(String(value));return paint.call(this,value,...args);
    };
    const image=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      if(source.src)window.journeyArt.add(source.src.split('/').pop());
      return image.call(this,source,...args);
    };
  },{key:SAVE_KEY,raw:JSON.stringify(progress)});
  const page=await context.newPage();page.setDefaultNavigationTimeout(30000);
  page.on('pageerror',error=>report.errors.push(error.message));
  async function goto(path){
    assert.equal((await page.goto(origin+path,{waitUntil:'domcontentloaded'})).status(),200);
    await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
  }
  await goto(path);
  const state=()=>page.evaluate(()=>window.__linkGame);
  const caption=()=>page.locator('#status').innerText();
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
  async function tap(id){
    await page.waitForFunction(id=>window.__linkGame?.controls.some(c=>c.id===id&&!c.disabled),id,{timeout:12000});
    const point=await page.evaluate(id=>{
      const c=window.__linkGame.controls.find(c=>c.id===id);
      const box=document.querySelector('canvas').getBoundingClientRect();
      return {x:box.x+c.x+c.w/2,y:box.y+c.y+c.h/2};
    },id);
    if(width<768)await page.touchscreen.tap(point.x,point.y);else await page.mouse.click(point.x,point.y);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  }
  async function bounds(){
    const s=await state(),ids=s.controls.map(c=>c.id);
    assert.equal(new Set(ids).size,ids.length,'control IDs must be unique');
    for(const c of s.controls)assert.ok(c.x>=-1&&c.y>=-1&&c.x+c.w<=s.width+1&&c.y+c.h<=s.height+1,'offscreen '+c.id);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),true);
    assert.equal(await page.evaluate(()=>Array.from(window.journeyText).some(s=>/undefined|NaN/.test(s))),false,'invalid visible text');
  }
  async function shot(name){
    await bounds();
    const {screen,run}=await state();
    const chapter=run?getLevel(run.levelId).chapter:0;
    const bg=['',...roomKeys.map(key=>ASSET_FILES[key])];
    const expected=screen==='home'?'a1-courtyard.webp':['game','result'].includes(screen)?bg[chapter]:undefined;
    await page.waitForFunction(({expected,bg})=>expected?window.journeyArt.has(expected):bg.some(f=>f&&window.journeyArt.has(f)),{expected,bg});
    const filename=name+'-'+width+'.png';
    await page.screenshot({path:resolve(output,filename),timeout:60000});report.screenshots.push(filename);
  }
  async function reload(){await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__linkGame?.controls.length>0);}
  const seen=pattern=>page.evaluate(source=>Array.from(window.journeyText).some(text=>new RegExp(source).test(text)),pattern.source);
  return {page,state,caption,raw,tap,bounds,shot,reload,goto,seen,close:()=>bounded(context.close(),'context close')};
}

async function clear(f,number){
  const initial=await f.state();assert.equal(initial.run.levelId,idFor(number));
  const limit=tileCount(initial.run.board)/2+6,changes=[];
  for(let step=0;step<limit;step++){
    let s=await f.state();if(s.screen==='result')return changes;
    if(s.run.phase==='reshuffling'){
      await f.page.waitForFunction(()=>window.__linkGame.run.phase==='playing');s=await f.state();
    }
    assert.equal(s.screen,'game');assert.equal(s.run.phase,'playing');
    const pair=legalPairs(s.run.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    assert.ok(pair,'playing must offer a legal pair');
    await f.tap('tile-'+pair.a);await f.tap('tile-'+pair.b);
    const after=(await f.state()).run;
    if((after.goalMask??0)!==(s.run.goalMask??0))changes.push({mask:after.goalMask,left:tileCount(after.board)});
  }
  assert.equal((await f.state()).screen,'result','bounded actual clicks must finish');
  return changes;
}

function completeProgress(cat=0){
  const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=68;
  p.owned=[0,1,2,3,4,5,6,7];p.companion=cat;
  return p;
}
async function openMemories(f){await f.tap('cats');await f.tap('memories');}
async function memoryLoop(width,height,cat,index,{quiet=false}={}){
  const p=completeProgress(cat);p.sound=!quiet;p.reducedMotion=quiet;
  const f=await fixture(width,height,p),route=memoryRoutes[cat][index],number=getLevel(route.levelId).number;
  try{
    await f.tap('cats');await f.shot('cats-'+cat);await f.tap('memories');await f.shot('memories-'+cat);
    await f.tap('memory:'+index);
    let entrance='memory:'+index;
    if(!route.home){
    assert.equal((await f.state()).run.companionAtStart,cat);
    await clear(f,number);await f.shot('ready-'+cat);
    assert.equal((await f.state()).progress.memories[cat].readyMask,1<<index);
    assert.equal(countMemories((await f.state()).progress.memories),0);
    entrance=(await f.state()).controls.some(c=>c.id==='result-memory')?'result-memory':number===3?'curtain-room':number===12?'bell-room':'lamp-room';
    await f.tap(entrance);
    }else assert.equal((await f.state()).run,undefined);
    assert.equal(countMemories((await f.state()).progress.memories),0);
    await f.shot('room-before-'+cat);
    const wrong=route.chapter===5?'room-moon':route.chapter===2?'room-rug':route.chapter===0?(route.action==='room-plant'?'room-basket':'room-plant'):(route.action==='room-pencil'?'room-lamp':'room-pencil');
    await f.tap(wrong);assert.equal(countMemories((await f.state()).progress.memories),0);
    await f.tap(route.action);await f.shot('room-saved-'+cat);
    assert.equal((await f.state()).progress.memories[cat].savedMask,1<<index);
    await f.tap('room-back');assert.equal((await f.state()).screen,route.home?'memories':'result');
    if(!route.home){await f.tap('home');await openMemories(f);}
    await f.shot('memory-saved-'+cat);
    await f.tap('memory-next');assert.equal((await f.state()).controls.filter(c=>c.id.startsWith('memory:')).length,3);
    assert.equal(countMemories((await f.state()).progress.memories,(cat+1)%8),0);
    await f.tap('memory-prev');await f.tap('memory:'+index);
    assert.equal((await f.state()).screen,'room');await f.shot('memory-replay-'+cat);
    assert.equal(countMemories((await f.state()).progress.memories),1);
    const audioStarts=await f.page.evaluate(()=>window.memoryAudioStarts);
    if(quiet)assert.equal(audioStarts,0,'muted play and interactions schedule no audio');
    else assert.ok(audioStarts>0,'sound-enabled interactions should play audio');
    await f.reload();assert.equal(countMemories((await f.state()).progress.memories),1);
    await openMemories(f);await f.shot('memory-reloaded-'+cat);
    assert.equal((await f.state()).progress.sound,!quiet);assert.equal((await f.state()).progress.reducedMotion,quiet);
    report.checks.push({width,height,cat,number,action:route.action,entrance,quiet,audioStarts,wrongActionIgnored:true,replay:true,refreshPreserved:true});
    console.log('verified memory',width,cat,number);
  }finally{await f.close();}
}

try{
  const build=await fetch(origin+'/game.js',{signal:AbortSignal.timeout(30000)});assert.equal(build.status,200);
  const bytes=Buffer.from(await build.arrayBuffer());report.gameScript={bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  for(const [width,height] of [[320,568],[390,844],[1440,900]])await memoryLoop(width,height,0,0);
  for(const [cat,index] of [[1,0],[1,2],[3,0],[7,2]])await memoryLoop(390,844,cat,index,{quiet:cat===7});
  const old=completeProgress();old.growth.journeyCleared=0;old.sequence=1;
  old.active=createGame(getLevel('4'),'ltc-1').snapshot();
  const legacy=await fixture(390,844,old);
  try{
    await legacy.tap('start');assert.equal((await legacy.state()).run.companionAtStart,undefined);
    await clear(legacy,4);assert.equal(countMemories((await legacy.state()).progress.memories),0);
    assert.equal((await legacy.state()).controls.some(c=>c.id==='result-memory'),false);
    await legacy.shot('legacy-no-attribution');report.checks.push({oldRunNoAttribution:true});
  }finally{await legacy.close();}
  const switched=completeProgress();switched.memories={0:{readyMask:1,savedMask:0}};
  switched.records['4']={score:1000,stars:3,clears:1,lastRunId:'ltc-1'};
  switched.sequence=2;switched.active=createGame(getLevel('4'),'ltc-2').snapshot();switched.active.companionAtStart=0;
  const switcher=await fixture(320,568,switched);
  try{
    await switcher.tap('cats');await switcher.tap('cat:1');await switcher.shot('switch-companion-note');
    assert.equal((await switcher.state()).progress.companion,1);
    assert.equal((await switcher.state()).run.companionAtStart,0);
    assert.ok(await switcher.seen(/本局回忆记给小橘/));
    await switcher.tap('back');await switcher.tap('room');
    for(let i=0;i<5;i++)await switcher.tap('room-prev');
    await switcher.tap('room-curtain');assert.equal(countMemories((await switcher.state()).progress.memories),0);
    await switcher.tap('room-back');await switcher.tap('cats');await switcher.tap('cat:0');await switcher.tap('memories');
    await switcher.tap('memory:0');await switcher.tap('room-curtain');
    assert.equal(countMemories((await switcher.state()).progress.memories,0),1);
    assert.equal(countMemories((await switcher.state()).progress.memories,1),0);
    report.checks.push({actualCatSwitch:true,originalRunBindingPreserved:true,wrongCompanionActionIgnored:true});
  }finally{await switcher.close();}
  for(const [width,height] of [[320,568],[390,844],[1440,900]]){
    const full=completeProgress();full.memories={};
    for(let cat=0;cat<8;cat++){
      full.memories[cat]={readyMask:7,savedMask:7};
      for(const route of classicRoutes[cat])full.records[route.levelId]={score:1000,stars:3,clears:1,lastRunId:'ltc-1'};
    }
    const f=await fixture(width,height,full);
    try{
      await f.tap('cats');await f.shot('full-cats');
      assert.ok((await f.state()).controls.filter(c=>c.id.startsWith('cat:')).every(c=>c.label.includes('3/3')));
      await f.tap('memories');await f.shot('full-memories');await f.tap('memory-prev');await f.shot('full-memories-last-cat');
      await f.tap('memory:2');await f.shot('full-long-caption');
      assert.equal(countMemories((await f.state()).progress.memories),24);
      report.checks.push({width,all24SavedVisible:true,longCaption:true});
    }finally{await f.close();}
  }
  for(const [width,height] of [[320,568],[390,844]]){
    const full=completeProgress(7);full.memories={};
    for(let i=0;i<8;i++){
      for(const r of memoryRoutes[i]){
        full.records[r.levelId]={score:1000,stars:3,clears:1,lastRunId:'ltc-1'};
        full.memories=saveMemory(earnMemory(full.memories,i,r.levelId),i,r.action,140);
      }
    }
    const f=await fixture(width,height,full);
    try{
      await f.tap('room');
      let expected=0;
      for(let room=6;room>=1;room--){
        await f.tap('room-light');expected|=1<<(room-1);
        assert.equal((await f.state()).progress.roomLight,expected);
        await f.shot('light-'+room);
        if(room>1)await f.tap('room-prev');
      }
      await f.reload();assert.equal((await f.state()).progress.roomLight,63);
      await f.tap('room');await f.tap('room-light');
      assert.equal((await f.state()).progress.roomLight,31);
      await f.tap('room-back');await openMemories(f);
      for(let i=0;i<8;i++){await f.tap('memory-next');await f.shot('cushion-'+i);}
      assert.equal(countMemories((await f.state()).progress.memories),24);
      report.checks.push({width,secondLight:6,persistent:true,independent:true,cushions:8});
    }finally{await f.close();}
  }
  assert.deepEqual(report.errors,[]);report.passed=true;
}finally{
  await writeFile(resolve(output,origin.includes('127.0.0.1')?'local.json':'public.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));await bounded(browser.close(),'browser close',60000);
}
