import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';

await runCanvasChecks('bakery-counter',async({base,page,wait,click,shot,state})=>{
  const file=process.argv[2];
  if(file){
    await page.context().setOffline(true);await page.goto(file);
  }else{
    let now=Date.now()-100000;
    const engine=new MeowVillageEngine({nowMs:()=>now});
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.state.world.inventory={farm_egg:2,wheat_flour:2,wild_chestnut:1};
    await page.goto(base+'/clock');
    await page.evaluate(([key,val])=>localStorage.setItem(key,JSON.stringify(val)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');
    await click('nav_map');
    if(await page.locator('[data-control-id="welcome_together"]').count()){
      await click('nav_map');
    }
    await click('map_town_wheatfield');await click('map_go_town');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('town_npc_npc_rabbit');await wait('bakery_details');await shot('hello');
  const before=await state();
  await click('npc_talk_btn');await click('npc_talk_btn');assert.equal((await state()).paperBalance,before.paperBalance+4);
  await click('npc_tab_gift');await shot('bag');await click('bakery_close_bag');
  assert.deepEqual((await state()).world.inventory,before.world.inventory);
  await click('npc_tab_gift');await click('npc_gift_farm_egg');await page.waitForTimeout(480);await shot('egg');
  assert.equal((await state()).world.inventory.farm_egg,1);
  await click('npc_tab_gift');await click('npc_gift_wild_chestnut');
  assert.equal((await state()).paperBalance,before.paperBalance+12);
  await click('npc_tab_gift');await click('npc_gift_wheat_flour');
  await click('npc_tab_gift');await click('npc_gift_farm_egg');await wait('bakery_close_bag');
  assert.equal((await state()).world.inventory.farm_egg,1);
  await click('bakery_close_bag');await click('bakery_details');await click('npc_tab_quest');
  await wait('npc_sq_sq_wf_cake');await click('close_npc_modal');
  await wait('town_npc_npc_rabbit');
  if(!file){await page.reload();await wait('nav_map');assert.equal((await state()).world.inventory.farm_egg,1);}
});
