import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {ISLANDS} from '../src/core/islands.ts';

await runCanvasChecks('island-log',async({page,click,shot,state,wait})=>{
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,paint=proto.fillText;
    proto.clearRect=function(...args){if(this.canvas.id==='game')window.ink=[];return clear.apply(this,args);};
    proto.fillText=function(label,x,y,...args){if(this.canvas.id==='game')window.ink?.push({label,y});return paint.call(this,label,x,y,...args);};
  });
  await page.context().setOffline(true);
  await page.goto(new URL('../artifacts/courtyard-life/pier.html',import.meta.url).href);
  await click('pier_journal');await shot('empty');await click('pier_log_close');await wait('pier_journal');
  await page.goto(new URL('../artifacts/courtyard-life/island-log.html',import.meta.url).href);
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('pier_log_next');
  const before=await state();
  const stamps={island_coral:'蟹钳瓜印',island_lotus:'荷叶合唱印',island_onsen:'小橘的湿爪印'};
  for(const id of before.world.islands.stories){
    const story=ISLANDS[id],ink=await page.evaluate(()=>window.ink);
    const labels=ink.map(r=>r.label).join('');
    assert.ok(labels.includes(stamps[id]) && labels.includes(story.storyText));
    const last=ink.findLast(r=>story.storyText.endsWith(r.label));
    const nav=await page.evaluate(()=>window.__MVL_PILOT__.getButtons().find(b=>b.id==='pier_log_next'));
    assert.ok(nav.y-last.y>=19);
    await shot(id);await click('pier_log_next');
  }
  await click('pier_log_prev');await click('pier_log_close');await wait('pier_journal');
  await click('pier_journal');await wait('pier_log_next');
  assert.deepEqual((await state()).world.islands.stories,before.world.islands.stories);
  assert.equal((await state()).paperBalance,before.paperBalance);
});
