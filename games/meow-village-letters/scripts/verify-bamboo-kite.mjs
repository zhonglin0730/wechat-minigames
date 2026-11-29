import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
await runCanvasChecks('bamboo-kite',async({base,page,state,wait,click,shot})=>{
  const file=process.argv.includes('--offline');
  let now=Date.now()-5*3_600_000;
  const engine=new MeowVillageEngine({nowMs:()=>now});
  if(file){
    await page.context().setOffline(true);await page.goto(new URL('../artifacts/courtyard-life/bamboo-kite.html',import.meta.url).href);
  }else{
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.startTrip({townId:'bambooshade',charmId:'kite',durationHours:2});now+=2*3_600_000+1000;
    assert.equal(engine.settleActiveTrip().discoveredBondCatId,'ali');
    await page.goto(base+'/clock');await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');await click('open_cat_modal');await click('roster_pick_ali');await click('roster_confirm_partner');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('bond_act1_choice_0');
  assert.equal((await state()).bondQuests.ali.status,'clue_found');await shot('tail');
  await click(file?'bond_untie_tail':'bond_act1_choice_1');
  assert.equal((await state()).bondQuests.ali.chosenAct1OptionId,file?'untie_tail':'test_wind');
  await shot(file?'ribbon':'wind');await click('bond_start_puzzle');
  const att=(await state()).activeMemoryAttempt;assert.equal(att.bondCatId,'ali');
  const puzzle=engine.getMemoryPuzzleById(att.puzzleId);
  await page.waitForFunction(()=>window.__MVL_PILOT__.getState().activeMemoryAttempt.masked);
  for(const [i,id] of puzzle.targetItemIds.entries()){
    await click('mem_opt_'+id);await click('mem_hook_'+i);
  }
  await click('mem_submit');await click('mem_exit');await wait('bond_complete_recruit');await shot('flying');
  const before=await state();await click('bond_complete_recruit');
  assert.ok((await state()).recruitedCatIds.includes('ali'));
  assert.equal((await state()).paperBalance,before.paperBalance+25);
});
