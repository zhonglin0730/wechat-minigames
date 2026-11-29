import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';

await runCanvasChecks('stall-trays',async({base,page,width,state,click,wait,shot})=>{
  if (process.argv[2]) {
    await page.context().setOffline(true);
    await page.goto(process.argv[2]);
  } else {
    const engine = new MeowVillageEngine({nowMs:Date.now});
    engine.state.world.inventory = {crucian_carp:2,river_scallion:2,dish_scallion_fish_soup:1,farm_egg:1,wheat_flour:2};
    await page.goto(base+'/clock');
    await page.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');
    await click('nav_stall');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await wait('stall_put_crucian_carp');
  const before=await state();
  await click('stall_pick_next');
  await wait('stall_put_wheat_flour');
  await click('stall_pick_next');
  await click('stall_put_crucian_carp');
  await click('stall_put_crucian_carp');
  assert.equal((await state()).world.inventory.crucian_carp,1);
  await click('stall_slot_1');
  await click('stall_put_dish_scallion_fish_soup');
  await click('stall_slot_2');
  await click('stall_put_river_scallion');
  await page.waitForTimeout(1600);
  await shot('ready');
  await click('stall_call_buyers');
  const sold=await state();
  assert.equal(sold.world.stallSlots.filter(s=>s.itemId).length,1);
  assert.equal(sold.world.coins,before.world.coins);
  assert.ok(sold.world.stallPendingCoins>0);
  await shot('sold');
  await click('close_stall_modal');
  if (!process.argv[2]) await page.reload();
  await click('nav_stall');
  assert.equal((await state()).world.stallPendingCoins,sold.world.stallPendingCoins);
  await click('stall_collect');
  await click('stall_collect');
  const done=await state();
  assert.equal(done.world.coins,before.world.coins+sold.world.stallPendingCoins);
  assert.equal(done.paperBalance,before.paperBalance+5);
  assert.equal(done.world.stallPendingCoins,0);
  console.log(width+'px · 上货、成交留款、返回收钱、重复点击通过');
});
