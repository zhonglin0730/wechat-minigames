import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('river-parcel',async({page,click,shot,state})=>{
  await page.context().setOffline(true);
  await page.goto(new URL('../artifacts/courtyard-life/river-parcel.html',import.meta.url).href);
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('town_npc_npc_otter');
  const before=await state();
  await shot('tied');
  await click('roam_lift_lid');
  await page.waitForTimeout(1600);
  const after=await state();
  assert.equal(after.paperBalance,before.paperBalance+10);
  assert.equal(after.world.inventory.river_shrimp,(before.world.inventory.river_shrimp??0)+1);
  await shot('open');
  await click('roam_close_promise');
  await click('town_npc_npc_otter');
  await click('npc_roam_memory');
  assert.equal((await state()).paperBalance,after.paperBalance);
  assert.ok(!(await page.evaluate(()=>window.__MVL_PILOT__.getButtons())).some(b=>b.id==='roam_claim_gift'));
  await click('roam_optional_game');
});
