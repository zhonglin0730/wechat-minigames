import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
await runCanvasChecks('village-press',async({base,page,state,wait,click,shot})=>{
  const file=process.argv.includes('--offline');
  let now=Date.now()-5*3_600_000;
  const engine=new MeowVillageEngine({nowMs:()=>now});
  if(file){
    await page.context().setOffline(true);await page.goto(new URL('../artifacts/courtyard-life/village-press.html',import.meta.url).href);
  }else{
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.startTrip({townId:'mistsong',charmId:'notebook',durationHours:2});now+=2*3_600_000+1000;
    assert.equal(engine.settleActiveTrip().discoveredBondCatId,'diandian');
    await page.goto(base+'/clock');await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');await click('open_cat_modal');await click('roster_pick_diandian');await click('roster_confirm_partner');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('bond_act1_choice_0');
  assert.equal((await state()).bondQuests.diandian.status,'clue_found');await shot('pages');
  await click(file?'bond_clip_pages':'bond_act1_choice_1');
  assert.equal((await state()).bondQuests.diandian.chosenAct1OptionId,file?'sort_pages':'dictate_note');
  await shot(file?'clip':'voice');await click('bond_start_puzzle');
  const att=(await state()).activeMemoryAttempt;assert.equal(att.bondCatId,'diandian');
  const puzzle=engine.getMemoryPuzzleById(att.puzzleId);
  await page.waitForFunction(()=>window.__MVL_PILOT__.getState().activeMemoryAttempt.masked);
  for(const [i,id] of puzzle.targetItemIds.entries()){
    await click('mem_opt_'+id);await click('mem_hook_'+i);
  }
  await click('mem_submit');await click('mem_exit');await wait('bond_complete_recruit');await shot('issue');
  const before=await state();await click('bond_complete_recruit');
  assert.ok((await state()).recruitedCatIds.includes('diandian'));
  assert.equal((await state()).paperBalance,before.paperBalance+25);
});
