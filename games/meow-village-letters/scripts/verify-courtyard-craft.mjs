import assert from 'node:assert/strict';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { SAVE_STORAGE_KEY } from '../src/platform/storage.ts';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('courtyard-craft', async ({base,page,click,state,shot,wait})=>{
  const offline=process.argv[2];
  if(offline){
    await page.context().setOffline(true);
    await page.goto(offline);
  }else{
    let now=Date.now()-100000;
    const engine=new MeowVillageEngine({nowMs:()=>now});
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    await page.goto(base+'/clock');
    await page.evaluate(([key,save])=>localStorage.setItem(key,JSON.stringify(save)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');
    await click('open_decor_shortcut');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const before=await state();
  await shot('cabinet');
  await click('decor_act_decor_ribbon_flag');await shot('gate');
  await click('decor_trial_back');
  assert.deepEqual((await state()).equippedDecor,before.equippedDecor);
  assert.equal((await state()).paperBalance,before.paperBalance);
  await click('decor_act_decor_reed_chime');await shot('chime');
  await click('decor_trial_confirm');await wait('open_decor_shortcut');
  if(!offline){await page.reload();await wait('open_decor_shortcut');}
  const made=await state();
  assert.equal(made.equippedDecor.casement,'decor_reed_chime');
  assert.equal(made.paperBalance,before.paperBalance-80);
  await click('open_decor_shortcut');await click('decor_act_decor_photo_clip');
  await click('decor_trial_confirm');await wait('decor_trial_back');
  assert.deepEqual((await state()).ownedDecorIds,made.ownedDecorIds);
  await click('decor_trial_back');await click('decor_act_decor_reed_chime');
  await click('decor_trial_confirm');await wait('open_decor_shortcut');
  assert.notEqual((await state()).equippedDecor.casement,'decor_reed_chime');
  await click('open_decor_shortcut');await click('decor_act_decor_reed_chime');
  await click('decor_trial_confirm');await wait('open_decor_shortcut');
  assert.equal((await state()).paperBalance,made.paperBalance);
  assert.equal((await state()).equippedDecor.casement,'decor_reed_chime');
});
