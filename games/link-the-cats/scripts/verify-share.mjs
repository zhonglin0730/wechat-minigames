// Local production bundle, disposable saves. No native share sheet or outgoing requests.
import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {legalPairs} from '../src/core/board.ts';
import {freshProgress,SAVE_KEY,loadProgress} from '../src/platform/store.ts';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {catNames} from '../src/copy.ts';

const out='artifacts/sharing',origin='https://localhost/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-proxy-server']});
const errors=[],checks=[];
try{
  for(const [width,height,levels] of [[320,568,[1,20,140]],[390,844,[4,5,8,67,1000]],[1280,800,[12]]]){
    const mobile=width<500;
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
    page.on('pageerror',e=>errors.push(e.message));
    if(width===390)page.on('download',()=>errors.push('unexpected download after cancellation'));
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url()),p=url.pathname;
      if(url.origin+'/'===origin&&(p==='/'||p==='/game.js'||p.startsWith('/assets/paper/')))
        await route.fulfill({path:'dist'+(p==='/'?'/index.html':p)});
      else await route.abort();
    });
    await page.addInitScript(native=>{
      window.at=1000;
      window.hour=12;
      Date.now=()=>new Date(2026,9,20,window.hour).getTime();
      const frame=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>frame(()=>cb(window.at));
      performance.now=()=>window.at;
      window.shares=[];
      Object.defineProperties(navigator,{
        canShare:{value:native?data=>data.files[0].type==='image/jpeg':undefined},
        share:{value:native?async ({title,text,url,files})=>{
          const r=new FileReader();
          r.readAsDataURL(files[0]);await new Promise(done=>r.onload=done);
          shares.push({title,text,url,image:r.result.split(',')[1]});
          throw new DOMException('Cancel','AbortError');
        }:undefined}
      });
    },width===390);
    const state=()=>page.evaluate(()=>window.__linkGame);
    const wait=ms=>page.evaluate(ms=>new Promise(done=>{
      function step(){const d=Math.min(ms,320);window.at+=d;ms-=d;requestAnimationFrame(ms>0?step:()=>done());}
      step();
    }),ms);
    async function open(path){
      await page.goto(origin+path);
      await page.waitForFunction(()=>window.__linkGame?.controls.length>0);
      await wait(800);
    }
    async function tap(id,ms=60){
      const {controls,screen}=await state(),b=controls.find(b=>b.id===id&&!b.disabled);
      assert.ok(b,screen+' lacks '+id+' in '+controls.map(c=>c.id));
      const box=await page.locator('canvas').boundingBox();
      await (mobile?page.touchscreen.tap(box.x+b.x+b.w/2,box.y+b.y+b.h/2):page.mouse.click(box.x+b.x+b.w/2,box.y+b.y+b.h/2));
      await wait(ms);
    }
    async function check(key,pattern,hour=12){
      await page.evaluate(h=>window.hour=h,hour);
      const before=await state(),b=before.controls.find(c=>c.id==='share');
      assert.ok(b&&b.w>=44&&b.h>=44);
      assert.ok(!before.controls.some(c=>c!==b&&b.x<c.x+c.w&&b.y<c.y+c.h&&b.x+b.w>c.x&&b.y+b.h>c.y),'overlap '+key);
      const base=out+'/'+key+'-'+width;
      await page.screenshot({path:base+'.png'});
      const jpg=base+'.jpg';
      let title;
      if(width===390){
        const count=await page.evaluate(()=>shares.length);
        await tap('share');await tap('share');
        await page.waitForFunction(n=>shares.length>n,count);
        const items=await page.evaluate(()=>shares.slice());
        assert.equal(items.length,count+1);
        const data=items.at(-1);
        assert.equal(data.title,data.text);assert.equal(data.url,origin);
        title=data.title;
        await writeFile(jpg,Buffer.from(data.image,'base64'));
      }else{
        const pending=page.waitForEvent('download',{timeout:5000});
        await tap('share');
        const file=await pending;
        title=file.suggestedFilename().replace(/\.jpg$/,'');
        await file.saveAs(jpg);
      }
      assert.match(title,pattern);
      const size=await page.evaluate(async b64=>{
        const img=new Image();img.src='data:image/jpeg;base64,'+b64;
        await img.decode();return [img.width,img.height];
      },(await readFile(jpg)).toString('base64'));
      assert.deepEqual(size,[1000,800]);
      await wait(950);
      const after=await state();
      assert.equal(after.screen,before.screen);
      assert.deepEqual(after.progress,before.progress);assert.deepEqual(after.run,before.run);
      const entry={width,key,title,hour,combo:before.run?.peakCombo,full:before.run?.fullHit};
      checks.push(entry);console.log(JSON.stringify(entry));
      return readFile(jpg);
    }
    async function play(n){
      assert.ok(!(await state()).controls.some(c=>c.id==='share'));
      for(let i=0;i<85;i++){
        const s=await state();
        if(s.screen==='result')break;
        if(s.run.phase==='reshuffling'){await wait(650);continue;}
        const pair=legalPairs(s.run.board)[0];
        assert.ok(pair,'pair missing '+n+' '+s.run.phase);
        await tap('tile-'+pair.a);await tap('tile-'+pair.b,n===4?2800:n===5||n===8?5500:165);
      }
      await wait(2100);
      const s=await state();
      assert.equal(s.screen,'result');
      return s;
    }
    for(const n of levels){
      await open('?level='+n+(n===20?'':'&cat='+({5:4,8:5,67:6,140:7,1000:2,12:3}[n]??0)));
      const s=await play(n);
      const expected={12:/风铃/,20:/花花/,140:/再访篇/,1000:/第1000关/}[n]??
        (s.run.peakCombo>=12?new RegExp('连了'+s.run.peakCombo+'对'):s.run.fullHit?/必杀/:new RegExp('第'+n+'关'));
      await check('win-'+n,expected);
      if([1,12,67,1000].includes(n))await check('night-'+n,expected,21);
      if(n===1){await tap('next');assert.equal((await state()).run.levelId,'2');}
    }
    await open('?preview=portrait');
    await check('family',/八只猫/);
    if(width===390){
      await check('family-night',/八只猫/,22);
      async function board(id,turn,best,wear=true){
        const p=freshProgress();
        Object.assign(p,{sequence:turn,owned:[0,1,2,3,4,5,6,7],comboBest:best});
        p.growth.cleared=72;
        for(let k=1;k<=40;k++)p.records[k]={stars:3,clears:1,score:1400,lastRunId:'ltc-'+k,orange:14};
        p.wardrobe={box:7,outfit:wear?3:0};
        p.wishes={tracks:[[1,2,3,4,5,6,7,8],[],[],[],[],[]],worn:wear};
        p.hideBell=!wear;
        p.active=createGame(getLevel(id),'ltc-'+turn).snapshot();p.active.companionAtStart=0;
        const raw=JSON.stringify(p);assert.ok(loadProgress({read:()=>raw}).ok);
        await page.evaluate(([key,value])=>localStorage.setItem(key,value),[SAVE_KEY,raw]);
        await open('');await tap('start');
        assert.equal((await state()).run.levelId,id);
        return play(id);
      }
      const won=await board('4',45,4);
      assert.equal(won.progress.comboBest,won.run.peakCombo);
      const a=await check('record-guest',/小橘.*新纪录/);
      const b=await check('retry-guest',/新纪录/);
      assert.ok(a.equals(b),'retry rerolled the picture');
      const dark=await check('record-night',/新纪录/,18);
      assert.ok(!a.equals(dark));
      await board('4',45,won.run.peakCombo);
      const tie=await check('tied',/^小橘(?!.*新纪录)/);
      assert.ok(!tie.equals(a));
      await board('4',45,won.run.peakCombo,false);
      const off=await check('no-accessories',/^小橘/);
      assert.ok(!off.equals(tie));
      await board('4',46,won.run.peakCombo,false);
      const solo=await check('no-visitor',/^小橘/);
      assert.ok(!off.equals(solo));
      await board('4',50,won.run.peakCombo,false);
      const tabby=await check('visitor-tabby',/^小橘/,6);
      assert.ok(!tabby.equals(solo)&&!tabby.equals(off),'visitor should rotate');
      await board('rescue-1',49,3);await check('rescue',/小猫得救/);
      await board('12',50,4);await check('bell-record',/风铃/,20);
    }
    const seed=freshProgress();seed.owned=[0,1];
    Object.assign(seed.growth,{cleared:72,journeyCleared:68,paws:3,tickets:1});
    await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[SAVE_KEY,JSON.stringify(seed)]);
    await open('');await tap('cats');await tap('recruit');
    assert.ok(!(await state()).controls.some(c=>c.id==='share'));
    await tap('redeem:2',1800);await check('arrival',new RegExp(catNames[2]));
    await tap('greet');assert.equal((await state()).screen,'room');
    await page.close();
  }
}finally{
  await writeFile(out+'/checks.json',JSON.stringify({checks,errors},null,2));
  await browser.close();
}
assert.deepEqual(errors,[]);
