import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
await runCanvasChecks('neighbor-gift',async({base,page,click,shot,state,wait})=>{
  const offline=process.argv.includes('--offline');
  if(offline)await page.context().setOffline(true);
  await page.goto(offline?new URL('../artifacts/courtyard-life/bakery.html',import.meta.url).href:base+'/?yard=bakery&fresh=1');
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('town_npc_npc_mole');await click('npc_tab_gift');
  const before=await state();
  await shot('choose');await click('close_npc_modal');
  assert.deepEqual((await state()).world.inventory,before.world.inventory);
  for(const id of ['farm_egg','wild_chestnut','wheat_flour']){
    await click('npc_tab_gift');await click('npc_gift_'+id);await wait('npc_gift_done');
    if(id==='farm_egg'){await page.waitForTimeout(550);await shot('received');}
    await click('npc_gift_done');
  }
  const after=await state();
  assert.equal(after.world.inventory.farm_egg,before.world.inventory.farm_egg-1);
  assert.equal(after.paperBalance,before.paperBalance+8);
  await click('npc_tab_gift');await wait('npc_gift_done');
  assert.ok(!(await page.evaluate(()=>window.__MVL_PILOT__.getButtons())).some(b=>b.id==='npc_gift_farm_egg'));
});
