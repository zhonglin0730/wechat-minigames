import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {teaQuote} from '../src/core/neighbors.ts';

await runCanvasChecks('tea-counter',async({page,base,click,state,wait,time,shot})=>{
  const file=process.argv[2],dayKey='2026-11-28';
  await time('28T11:55:00');
  if(file){await page.context().setOffline(true);await page.goto(file);}
  else{
    await page.goto(base+'/?skipTitle=1');await click('nav_map');
    if(await page.locator('[data-control-id="welcome_together"]').count())await click('welcome_together');
    else{await click('map_town_riverbend');await click('map_go_town');}
    await click('town_shop_btn');await click('shop_tab_tea');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('tea_buy');
  const initial=await state();await shot('empty');
  await click('tea_sell');assert.equal((await state()).world.coins,initial.world.coins);
  await click('tea_buy');assert.equal((await state()).world.neighbors.teaCakes,1);
  const morning=teaQuote({dayKey,hour:11}).price,noon=teaQuote({dayKey,hour:12}).price;
  assert.equal((await state()).world.coins,initial.world.coins-morning);
  await time('28T12:01:00');await page.waitForTimeout(3000);await shot('filled');
  await click('tea_sell');const final=await state();
  assert.equal(final.world.neighbors.teaCakes,0);
  assert.equal(final.world.coins,initial.world.coins-morning+noon);
  await click('shop_tab_buy');await click('shop_tab_tea');await wait('tea_sell');
  if(!file){
    await click('tea_buy');const buy=await state();await page.reload();await wait('nav_map');
    assert.equal((await state()).world.neighbors.teaCakes,1);assert.equal((await state()).world.coins,buy.world.coins);
  }
});
