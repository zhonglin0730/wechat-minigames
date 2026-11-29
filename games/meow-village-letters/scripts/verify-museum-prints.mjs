import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {recordSpecimen} from '../src/core/fieldwork.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';

await runCanvasChecks('museum-prints',async({page,base,width,wait,state,click,shot})=>{
  const offline=!!process.argv[2];
  if(offline){
    await page.context().setOffline(true);
    await page.goto(process.argv[2]);
  }else{
    const engine=new MeowVillageEngine({nowMs:Date.now});
    for(const id of ['river_shrimp','otter_watch','island_lotus_seed','golden_koi']){
      recordSpecimen(engine.state.world.fieldwork,id,35);
      engine.state.world.inventory[id]=1;
    }
    engine.donateToMuseum('river_shrimp');
    engine.donateToMuseum('otter_watch');
    delete engine.state.world.inventory.golden_koi;
    await page.goto(base+'/clock');
    await page.evaluate(([key,save])=>localStorage.setItem(key,JSON.stringify(save)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');
    await click('nav_backpack');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('bag_museum_tab');
  await shot('index');
  await click('museum_next');
  await click('museum_prev');
  const id=offline?'crucian_carp':'island_lotus_seed';
  const before=await state();
  await click('museum_donate_'+id);
  await wait('museum_index');
  const after=await state();
  assert.equal(after.world.fieldwork.records[id].donated,true);
  assert.equal(after.world.inventory[id]??0,before.world.inventory[id]-1);
  assert.equal(after.paperBalance-before.paperBalance,offline?0:12);
  await page.waitForTimeout(3000);
  await shot(offline?'carp':'lotus');
  await click('museum_index');
  await click('museum_donate_'+id);
  assert.deepEqual((await state()).world.inventory,after.world.inventory);
  assert.equal((await state()).paperBalance,after.paperBalance);
  await click('museum_index');
  await click('museum_donate_'+(offline?'otter_watch':'golden_koi'));
  if(!offline) assert.equal((await state()).world.fieldwork.records.golden_koi.donated,false);
  await shot(offline?'watch':'record-only');
  await click('museum_island_log');
  await click('pier_log_close');
  await click('museum_close');
  await click('close_backpack_modal');
  if(!offline){
    await page.reload();
    await click('nav_backpack');
    await click('bag_museum_tab');
    await click('museum_donate_'+id);
    assert.deepEqual((await state()).world.fieldwork.records[id],after.world.fieldwork.records[id]);
  }
  console.log(width+'px · 首捐、重读、库存与里程奖励通过');
});
