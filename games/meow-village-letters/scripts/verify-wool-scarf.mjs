import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
await runCanvasChecks('wool-scarf',async({base,page,state,wait,click,shot})=>{
  const file=process.argv.includes('--offline');
  let now=Date.now()-5*3_600_000;
  const engine=new MeowVillageEngine({nowMs:()=>now});
  if(file){
    await page.context().setOffline(true);await page.goto(new URL('../artifacts/courtyard-life/wool-scarf.html',import.meta.url).href);
  }else{
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.startTrip({townId:'starhill',charmId:'kite',durationHours:2});now+=2*3_600_000+1000;
    engine.settleActiveTrip();
    assert.ok(engine.startTrip({townId:'starhill',charmId:'kite',durationHours:2}).ok);
    now+=2*3_600_000+1000;engine.settleActiveTrip();
    await page.goto(base+'/clock');await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');await click('open_cat_modal');await click('roster_pick_nuonuo');await click('roster_confirm_partner');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('bond_act1_choice_0');
  assert.equal((await state()).bondQuests.nuonuo.status,'clue_found');await shot('scarf');
  await click('bond_act1_choice_'+(file?0:1));await shot(file?'wrapped':'lights');await click('bond_start_puzzle');
  const att=(await state()).activeObserveAttempt;assert.equal(att.bondCatId,'nuonuo');
  const puzzle=engine.getObservePuzzleById(att.puzzleId);
  for(const r of puzzle.rounds)await click('obs_opt_'+r.correctIndex);
  await click('obs_exit');await wait('bond_complete_recruit');await shot('shared');
  const before=await state();await click('bond_complete_recruit');
  assert.ok((await state()).recruitedCatIds.includes('nuonuo'));
  assert.equal((await state()).paperBalance,before.paperBalance+25);
});
