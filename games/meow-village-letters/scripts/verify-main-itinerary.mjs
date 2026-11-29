import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MAIN_QUEST_STAGES} from '../src/content/open-world.ts';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';

await runCanvasChecks('main-itinerary',async({base,page,wait,click,shot,state})=>{
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype, clear=proto.clearRect, paint=proto.fillText;
    proto.clearRect=function(...args){if(this.canvas.id==='game')window.ink=[];return clear.apply(this,args);};
    proto.fillText=function(label,x,y,...args){if(this.canvas.id==='game')window.ink?.push({label,y});return paint.call(this,label,x,y,...args);};
  });
  const file=process.argv[2];
  if(file){await page.context().setOffline(true);await page.goto(file);}
  else{
    await page.goto(base+'/?skipTitle=1');await click('nav_quest');await click('quest_tab_main');
    await shot('first');assert.equal(await page.locator('[data-control-id="mq_act_mq_1"]').count(),0);
    const engine=new MeowVillageEngine({nowMs:Date.now});
    assert.ok(engine.buyShopIngredient('crucian_carp').ok);
    assert.ok(engine.cookIngredients(['crucian_carp','river_scallion']).ok);
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_STORAGE_KEY,engine.state]);
    await page.reload();await click('nav_quest');await click('quest_tab_main');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('mq_act_mq_1');
  const before=await state();await shot('ready');await click('mq_act_mq_1');
  const after=await state();
  assert.equal(after.world.coins,before.world.coins+50);assert.equal(after.paperBalance,before.paperBalance+25);
  assert.equal(await page.locator('[data-control-id="mq_act_mq_1"]').count(),0);await shot('received');
  for(const q of MAIN_QUEST_STAGES){
    await click('mq_stamp_'+q.id);
    const ink=await page.evaluate(()=>window.ink);
    const title=ink.findIndex(r=>r.label===q.title);
    let full='',lastY=0,n=title+1;
    for(;n<ink.length && full.length<q.objectiveText.length;n++){full+=ink[n].label;lastY=ink[n].y;}
    assert.equal(full,q.objectiveText);assert.ok(ink[n].y-lastY>=24,q.title+' 正文与进度挤在一起');
  }
  if(!file){
    await page.reload();await click('nav_quest');await click('quest_tab_main');await click('mq_stamp_mq_1');
    assert.equal((await state()).world.coins,after.world.coins);
    assert.equal(await page.locator('[data-control-id="mq_act_mq_1"]').count(),0);
  }
});
