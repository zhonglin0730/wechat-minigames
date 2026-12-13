import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {legalPairs} from '../src/core/board.ts';
const base=new URL(process.argv[2]);
const folder='artifacts/dash/'+base.hostname+'/';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
  for(const [width,height,n,cat] of [[390,844,67,3],[320,568,67,4],[390,844,67,5],[320,568,67,6],[390,844,67,7],[390,844,67,0],[390,844,4,0],[320,568,67,1],[390,844,67,2],[1024,800,35,7]]){
    const key=n+'-'+cat+'-'+width;
    const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
    await page.addInitScript(()=>{
      window.testAt=1000;window.sounds=[];
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>raf(()=>cb(window.testAt));
      performance.now=()=>window.testAt;
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer?.sampleRate===22050)sounds.push([testAt,Math.round(this.buffer.duration*1000),this.playbackRate.value]);
        return start.call(this,...args);
      };
    });
    const step=ms=>page.evaluate(ms=>new Promise(r=>{window.testAt+=ms;requestAnimationFrame(()=>r());}),ms);
    const state=()=>page.evaluate(()=>window.__linkGame.run);
    await page.goto(new URL('?level='+n+'&cat='+cat,base).href);
    await page.waitForFunction(()=>window.__linkGame?.controls.length);
    const bounds=await page.locator('canvas').boundingBox();
    if(n===67){
      const controls=await page.evaluate(()=>window.__linkGame.controls);
      const buttons=['cats','tool-bomb','tool-cat-clear','hint'].map(id=>controls.find(c=>c.id===id));
      buttons.forEach((b,i)=>assert.ok(b.w>=44&&b.h>=44&&(!i||buttons[i-1].x+buttons[i-1].w<b.x)));
      await page.screenshot({path:folder+key+'-idle.jpg',quality:92});
    }
    async function match(){
      const s=await page.evaluate(()=>window.__linkGame);
      const [pair]=legalPairs(s.run.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
      for(const j of [pair.a,pair.b]){
        const t=s.controls.find(x=>x.id==='tile-'+j&&!x.disabled);
        await page.touchscreen.tap(bounds.x+t.x+t.w/2,bounds.y+t.y+t.h/2);
        await step(16);
      }
      const after=await state(),diff=after.matchCount-s.run.matchCount;
      const auto=(after.rush?.total??0)-(s.run.rush?.total??0);
      if(diff>2)console.log({key,diff,auto,steps:after.rush.steps});
      assert.equal(diff-auto,1,JSON.stringify({key,diff,auto,pair,selected:after.selected}));
    }
    async function frames(name,times){
      let age=16;
      for(const t of times){
        while(age<t){const dt=Math.min(40,t-age);await step(dt);age+=dt}
        await page.screenshot({path:folder+key+'-'+name+t+'.jpg',quality:92});
      }
    }
    while(!(await state()).rush?.cap)await match();
    const initial=await state();
    assert.equal(await page.evaluate(()=>window.__linkGame.progress.companion),cat);
    const at=await page.evaluate(()=>testAt-16);
    await frames('run',[16,180,380,500,660,835,1030,1350,1510,1685,2920,3255,4610,4945,5500,5835,6700]);
    const end=await state();
    assert.equal(end.remainingMs,initial.remainingMs);
    assert.equal(end.rush.steps,0);
    assert.ok(end.rush.total>=2);
    assert.equal(end.matchCount-initial.matchCount,end.rush.total);
    const events=await page.evaluate(()=>sounds);
    await writeFile(folder+key+'.json',JSON.stringify({at,events}));
    const claws=events.filter(([t,d])=>t>=at&&d===115).map(([t])=>t-at);
    console.log({key,at,claws});assert.ok(claws.length>=4);
    for(let i=0;i<4;i+=2)assert.ok(Math.abs(claws[i+1]-claws[i]-175)<=40);
    if(n===67)assert.ok(claws.some(t=>t>4250));
    if(n===67){
      await page.reload();
      await page.waitForFunction(()=>window.__linkGame?.controls.length);
      while(!(await state()).rush?.cap)await match();
      const before=await state();
      for(let i=0;i<5;i++){for(let j=0;j<14;j++)await step(80);await match()}
      const after=await state();
      assert.equal(after.matchCount-before.matchCount-after.rush.total,5);
      assert.equal(after.rush.steps,5);
      assert.equal(after.remainingMs,before.remainingMs);
      await frames('blast',[16,160,260,335,520,1050]);
    }
    if(cat===7&&n===67){
      async function tap(id){
        const c=await page.evaluate(id=>window.__linkGame.controls.find(c=>c.id===id&&!c.disabled),id);
        assert.ok(c,id);
        await page.touchscreen.tap(bounds.x+c.x+c.w/2,bounds.y+c.y+c.h/2);await step(16);
      }
      const b=(await state()).board;
      for(const id of ['cats','cat:4','back','resume'])await tap(id);
      assert.equal((await state()).phase,'playing');
      assert.equal(await page.evaluate(()=>window.__linkGame.progress.companion),4);
      assert.deepEqual((await state()).board,b);
      await page.screenshot({path:folder+key+'-switch.jpg',quality:92});
    }
    await page.close();
  }
}finally{await browser.close()}
