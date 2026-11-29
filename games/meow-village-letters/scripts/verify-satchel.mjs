import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';

await runCanvasChecks('satchel',async({base,page,wait,state,click,shot})=>{
  const file=process.argv[2], dish='dish_scallion_fish_soup';
  if(file){await page.context().setOffline(true);await page.goto(file);}
  else{
    const engine=new MeowVillageEngine({nowMs:Date.now});
    engine.state.world.inventory={};engine.state.world.stamina=2;
    const seed=async()=>{
      await page.goto(base+'/clock');
      await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_STORAGE_KEY,engine.state]);
      await page.goto(base+'/?skipTitle=1');await click('nav_backpack');
    };
    await seed();await shot('empty');
    engine.state.world.inventory={crucian_carp:2,river_scallion:1,farm_egg:1,wheat_flour:1,wild_chestnut:1,otter_watch:1,[dish]:1};
    await seed();
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await wait('bag_next_page');const before=await state();await shot(file?'pockets':'full');
  for(const id of ['bag_tool_lantern','bag_tool_fishing_rod','bag_item_otter_watch']){
    await click(id);await wait('bag_put_back');await click('bag_put_back');
  }
  await click('bag_next_page');await click('bag_item_'+dish);await shot('meal');
  assert.deepEqual((await state()).world.inventory,before.world.inventory);
  await click('bag_eat');await wait('bag_item_crucian_carp');
  const after=await state();
  assert.equal(after.world.inventory[dish]??0,0);
  assert.ok(after.world.stamina>before.world.stamina);assert.equal(after.world.fieldwork.buffs.fishing,3);
  assert.equal(await page.locator('[data-control-id="bag_next_page"]').count(),0);
  await click('bag_museum_tab');await click('museum_close');await click('bag_go_world');await wait('map_town_riverbend');
});
