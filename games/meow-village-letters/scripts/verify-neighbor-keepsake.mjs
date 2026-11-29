import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('neighbor-keepsake',async({base,page,wait,click,state,shot})=>{
  const offline=process.argv.includes('--offline');
  if(offline)await page.context().setOffline(true);
  await page.goto(offline?new URL('../artifacts/courtyard-life/keepsake.html',import.meta.url).href:base+'/?yard=bakery');
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('town_npc_npc_mole');
  if(!offline){
    await click('npc_talk_btn');await click('npc_tab_gift');await click('npc_gift_farm_egg');await click('npc_gift_done');
  }
  const before=await state();
  await click('npc_claim_milestone');await shot('wrapped');await click('close_npc_modal');
  assert.equal((await state()).paperBalance,before.paperBalance);
  await click('npc_claim_milestone');await click('npc_untie_gift');await wait('npc_keepsake_done');
  await page.waitForTimeout(420);await shot('eggs');
  const after=await state();
  assert.equal(after.world.inventory.farm_egg,(before.world.inventory.farm_egg??0)+2);
  assert.equal(after.world.coins,before.world.coins+50);
  assert.equal(after.paperBalance,before.paperBalance+15);
  await click('npc_keepsake_done');
  if(offline){
    await click('npc_claim_milestone');await click('npc_unwrap_gift');await wait('npc_keepsake_done');
    await page.waitForTimeout(420);await shot('pancake');await click('npc_keepsake_done');
    assert.equal((await state()).world.inventory.dish_scallion_egg_cake,1);
  }
  const buttons=await page.evaluate(()=>window.__MVL_PILOT__.getButtons());
  assert.ok(!buttons.some(b=>b.id==='npc_claim_milestone'));
});
