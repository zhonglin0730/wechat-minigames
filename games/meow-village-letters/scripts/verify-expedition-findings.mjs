import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
import {ITEMS_CATALOG} from '../src/content/open-world.ts';

await runCanvasChecks('expedition-findings',async({base,page,width,wait,state,click,shot})=>{
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText,clear=proto.clearRect;
    proto.clearRect=function(...args){if(this.canvas.id==='game')window.ink=[];return clear.apply(this,args);};
    proto.fillText=function(word,...args){if(this.canvas.id==='game')window.ink?.push(word);return paint.call(this,word,...args);};
  });
  const file=process.argv[2];
  if(file){await page.context().setOffline(true);await page.goto(file);}
  else{
    let t=Date.now()-100000;
    const engine=new MeowVillageEngine({nowMs:()=>t});
    engine.startTrip();t+=95000;engine.settleActiveTrip();
    engine.state.world.stamina=2;engine.state.world.fieldwork.buffs.breeze=1;
    engine.state.world.inventory={wheat_flour:engine.getMaxBagSlots()};
    await page.goto(base+'/clock');
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1&weather=rain');await click('nav_map');
    if(await page.locator('[data-control-id="welcome_together"]').count())await click('nav_map');
    await click('map_town_wheatfield');await click('map_go_town');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const before=await state();await click('town_expedition_btn');await wait('exp_read_story');
  const saved=await state(),report=saved.world.lastExpedition;
  assert.equal(before.world.stamina-saved.world.stamina,report.staminaSpent);
  assert.equal(saved.paperBalance-before.paperBalance,report.paperGained);
  assert.equal(saved.world.coins-before.world.coins,report.coinsGained);
  const labels=await page.evaluate(()=>window.ink.join(''));
  if(!file){assert.equal(report.staminaSpent,2);assert.ok(!report.loot.length && labels.includes('已折成喵币'));}
  for(const item of report.loot)assert.ok(labels.includes(ITEMS_CATALOG[item.itemId].name+' ×'+item.qty));
  await shot(file?'opened':'full');await click('exp_read_story');await shot('story');
  let full='';
  for(let i=0;i<12;i++){
    full+=await page.evaluate(()=>window.ink.join(''));
    const more=await page.evaluate(()=>window.__MVL_PILOT__.getButtons().find(b=>b.id==='exp_story_next').label==='继续翻页');
    await click('exp_story_next');if(!more)break;
  }
  assert.ok(full.includes(report.storyText));
  for(const phrase of (report.toolBonusLine??'').split(' ').filter(Boolean))assert.ok(full.includes(phrase));
  await wait('exp_read_story');assert.equal((await state()).paperBalance,saved.paperBalance);
  await click('exp_again_btn');
  if(file)assert.equal((await state()).world.totalExpeditions,saved.world.totalExpeditions+1);
  else assert.deepEqual((await state()).world.lastExpedition,report);
  await click('exp_done_btn');await wait('town_expedition_btn');
  if(!file){await page.reload();await wait('nav_map');assert.equal((await state()).world.lastExpedition.id,report.id);}
  console.log(width+'px '+report.title+' · '+report.loot.length+' 样物产');
});
