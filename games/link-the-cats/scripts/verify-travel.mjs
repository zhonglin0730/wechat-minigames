import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import {campaignLevels,journeyLevels,getLevel} from '../src/content/levels.ts';
import {pawTask} from '../src/core/paw.ts';
import {photoLevels} from '../src/core/collection.ts';

const url=new URL(process.argv[2]??'http://127.0.0.1:5190/');
assert.ok(['127.0.0.1','localhost'].includes(url.hostname));
const out=resolve(import.meta.dirname,'../artifacts/travel');
await mkdir(out,{recursive:true});
const bytes=await readFile(resolve(import.meta.dirname,'../dist/game.js'));
const report={sha256:createHash('sha256').update(bytes).digest('hex'),pictures:[],errors:[],checks:[],passed:false};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
function before(n,reduced=false){
  const p=freshProgress(),level=getLevel(n>72?'journey-'+(n-72):String(n)),game=createGame(level,'ltc-1');
  const route=level.stages[0].witness;
  p.growth.cleared=Math.min(72,n-1);p.growth.journeyCleared=Math.max(0,n-73);
  p.growth.tickets=4;p.growth.repeats=2;p.reducedMotion=reduced;p.sound=!reduced;
  p.owned=Array.from({length:1+Math.floor((n-1)/20)},(_,i)=>i);
  p.companion=p.owned.at(-1);p.sequence=1;p.lastSampleId=level.id;
  let paws=0;
  for(const l of [...campaignLevels,...journeyLevels]){
    if(l.number<n&&pawTask(l)&&paws<20){
      p.records[l.id]={stars:2,score:2500,clears:1,lastRunId:'ltc-1',paw:true};paws++;
    }
  }
  game.state.companionAtStart=p.companion;
  for(const [a,b] of route.slice(0,-1)){game.select(a);game.select(b);game.advance(180);}
  p.active=game.snapshot();
  return {p,pair:route.at(-1)};
}
async function test(w,h,n,still=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:true});
  const {p,pair}=before(n,still);
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.addInitScript(({key,p})=>{
    if(!sessionStorage.getItem('seed')){
      localStorage.setItem(key,JSON.stringify(p));sessionStorage.setItem('seed','1');
    }
    window.t=1000;const raf=requestAnimationFrame.bind(window);
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
      if(img.src?.includes('a1-postcards.')||img.src?.includes('a1-landscapes.')){
        const wide=img.src.includes('landscapes'),cols=wide?2:3;
        const cw=img.width/cols,ch=img.height/(6/cols),[x,y,sw,sh,,,dw,dh]=args;
        window.printCell={wide,slot:Math.floor(y/ch)*cols+Math.floor(x/cw),
          inside:x%cw+sw<cw&&y%ch+sh<ch,ratio:Math.abs(sw/sh-dw/dh)};
      }
      return draw.call(this,img,...args);
    };
    window.requestAnimationFrame=cb=>raf(()=>cb(window.t));performance.now=()=>window.t;
    window.notes=0;const play=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...args){window.notes++;return play.apply(this,args);};
  },{key:SAVE_KEY,p});
  const state=()=>page.evaluate(()=>window.__linkGame);
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),SAVE_KEY);
  async function step(ms=0){await page.evaluate(ms=>new Promise(f=>{window.t+=ms;requestAnimationFrame(()=>f());}),ms);}
  async function open(q=''){
    const js=page.waitForResponse(r=>r.url()===url.origin+'/game.js');
    await page.goto(url.origin+'/'+q);
    assert.ok((await (await js).body()).equals(bytes));
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    await page.waitForLoadState('networkidle');await step();
  }
  async function tap(id){
    const at=await page.evaluate(id=>{
      const c=window.__linkGame.controls.find(c=>c.id===id&&!c.disabled);
      if(!c)throw Error('在 '+window.__linkGame.screen+' 找不到 '+id);
      const r=document.querySelector('canvas').getBoundingClientRect();
      return [r.x+c.x+c.w/2,r.y+c.y+c.h/2];
    },id);
    await page.touchscreen.tap(...at);await step();
  }
  async function shot(name){
    const s=await state();
    for(const c of s.controls){
      assert.ok(c.x>=-1&&c.y>=-1&&c.x+c.w<=s.width+1&&c.y+c.h<=s.height+1,name+' '+c.id+' 越界');
      if(!c.id.startsWith('tile-'))assert.ok(c.w>=44&&c.h>=44,name+' '+c.id+' 触区过小');
    }
    const file=name+'-'+n+'-'+w+(still?'-still':'')+'.png';
    await page.screenshot({path:resolve(out,file)});report.pictures.push(file);
  }
  try{
    await open();await tap('start');assert.equal((await state()).run.levelId,p.lastSampleId);
    for(const id of pair)await tap('tile-'+id);
    const end=await state();
    assert.equal(end.screen,'result');assert.ok(end.controls.some(c=>c.id==='album'));
    assert.equal(end.progress.records[p.lastSampleId].clears,1);
    const earned=await raw();
    if(n===140){
      await shot('start');await step(610);await shot('lift');
      await step(780);await shot('fireworks');await step(2600);await shot('quiet');
      if(!still){
        await tap('sky');await step(420);await shot('wish');
        assert.equal(await raw(),earned);
      }
      if(still){
        assert.equal(await page.evaluate(()=>window.notes),0);
        assert.ok((await readFile(resolve(out,report.pictures.at(-1)))).equals(await readFile(resolve(out,report.pictures.at(-4)))),'减少动态的终局需静止');
      }
    }else{await step(1200);await shot('award');}
    await tap('album');await shot('album');
    const slot=n<=72?n/12-1:photoLevels.indexOf(n);
    assert.ok((await state()).controls.find(c=>c.id==='page:'+slot).pressed);
    if(n<84){
      assert.ok(!(await state()).controls.some(c=>c.id==='swap:0'));
      await tap('page:5');await shot('locked');
      await tap('album-back');assert.equal((await state()).screen,'result');
      assert.equal(await raw(),earned);
    }else{
      const max=photoLevels.filter(v=>v<=n).length;
      for(let i=0;i<max;i++){
        await tap('page:'+i);await tap('swap:0');await tap('swap:1');
        const ids=(await state()).progress.photos[i];assert.equal(new Set(ids).size,2);
        assert.ok(ids.every(c=>p.owned.includes(c)));
        if(n===140&&!still){
          const print=await page.evaluate(()=>window.printCell);
          assert.equal(print.slot,i);assert.ok(print.inside&&print.ratio<1e-6);
          assert.equal(print.wide,w===320);
          await shot('page-'+i);
        }
      }
      await tap('style:1');await shot('jade');
      const skin=n===140?2:1;
      if(skin===2){await tap('style:2');await shot('rose');}
      else assert.ok((await state()).controls.find(c=>c.id==='style:2').disabled);
      const selected=await state();
      assert.ok(selected.controls.find(c=>c.id==='style:3').disabled);
      assert.equal(selected.progress.skin,skin);
      assert.equal(selected.progress.companion,p.companion);
      for(const k of ['records','growth','active','owned','memories'])assert.deepEqual(selected.progress[k],end.progress[k]);
      const chosen=await raw();
      if(n===140){
        await tap('album-finale');await step(1160);await shot('replay');await tap('finale-back');
        assert.equal(await raw(),chosen);
        await tap('album-back');await tap('next');assert.equal((await state()).screen,'room');
        await tap('room-back');assert.equal((await state()).screen,'result');
        assert.equal(await raw(),chosen);
      }else await tap('album-back');
      await tap('home');await open();
      assert.equal((await state()).progress.skin,skin);
      assert.deepEqual((await state()).progress.photos,selected.progress.photos);
      await tap('cats');await shot('entry');await tap('album');await tap('album-goal');
      assert.equal((await state()).screen,'game');await shot('skin');
      await tap('pause');await tap('home');
      await open('?preview=album');const normal=await raw();
      await tap('style:3');await shot('galaxy');
      await tap('album-finale');await step(1510);await shot('eight');
      await tap('finale-back');assert.equal(await raw(),normal);
      await open('?preview=finale');assert.equal((await state()).screen,'finale');assert.equal(await raw(),normal);
    }
    report.checks.push({w,h,n,still});console.log('通过',w,n,still);
  }finally{await page.close();}
}
try{
  for(const w of [[320,568],[390,844],[1440,900]])await test(...w,140);
  await test(320,568,140,true);
  await test(320,568,12);await test(390,844,72);await test(320,568,84);
  assert.deepEqual(report.errors,[]);report.passed=true;
}finally{
  await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();
}
