import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('postman-slip',async({base,page,wait,click,shot,state})=>{
  const file=process.argv[2];
  await page.clock.setFixedTime(new Date('2026-11-'+(process.env.MVL_DAY??'28')+'T09:00:00+08:00'));
  if(file){await page.context().setOffline(true);await page.goto(file);}
  else{await page.goto(base+'/?skipTitle=1');await click('courtyard_open_notes');}
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await wait('notes_go_town');await shot('open');
  const dc=(await state()).dailyCommission;console.log('委托目的地 '+dc.townId);
  await click('notes_go_town');await click('town_expedition_btn');
  const explored=await state();
  assert.equal(explored.world.lastExpedition.townId,dc.townId);
  assert.ok(explored.dailyCommission.completed);
  assert.equal(explored.dailyCommission.claimed,false);
  await click('close_exp_modal');await click('back_to_courtyard');await click('courtyard_open_notes');
  await wait('notes_claim_commission');await shot('ready');
  await click('notes_claim_commission');await shot('sealed');
  const claimed=await state();
  assert.equal(claimed.postmanStamps,explored.postmanStamps+1);
  assert.equal(claimed.paperBalance,explored.paperBalance+dc.bonusPaper);
  assert.ok(claimed.dailyCommission.claimed);
  await click('notes_ok_btn');
  if(!file)await page.reload();
  await click('courtyard_open_notes');await wait('notes_ok_btn');
  assert.equal((await state()).postmanStamps,claimed.postmanStamps);
  assert.equal((await state()).paperBalance,claimed.paperBalance);
  assert.equal(await page.locator('[data-control-id="notes_claim_commission"]').count(),0);
});
