import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {solvePlacementPuzzle} from '../src/core/solver.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
await runCanvasChecks('route-sketch',async({base,page,state,wait,click,shot})=>{
  const file=process.argv.includes('--offline');
  let now=Date.now()-5*3_600_000;
  const engine=new MeowVillageEngine({nowMs:()=>now});
  if(file){
    await page.context().setOffline(true);await page.goto(new URL('../artifacts/courtyard-life/route-sketch.html',import.meta.url).href);
  }else{
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.startTrip({townId:'wheatfield',charmId:'notebook',durationHours:2});now+=2*3_600_000+1000;
    assert.equal(engine.settleActiveTrip().discoveredBondCatId,'huahua');
    await page.goto(base+'/clock');await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');await click('open_cat_modal');await click('roster_pick_huahua');await click('roster_confirm_partner');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('bond_act1_choice_0');
  assert.equal((await state()).bondQuests.huahua.status,'clue_found');await shot('paper');
  await click(file?'bond_hold_sketch':'bond_act1_choice_1');
  assert.equal((await state()).bondQuests.huahua.chosenAct1OptionId,file?'hold_paper':'lend_pencil');
  await shot(file?'stone':'charcoal');await click('bond_start_puzzle');
  const att=(await state()).activeAttempt;assert.equal(att.bondCatId,'huahua');
  const puzzle=engine.getPuzzleById(att.puzzleId);
  for(const p of solvePlacementPuzzle(puzzle).solutions[0]){
    await click('piece_slot_'+p.pieceId);
    for(let i=0;i<p.rotation;i++)await click('boat_rotate');
    await click('board_cell_'+p.anchor.r+'_'+p.anchor.c);
  }
  await click('boat_submit');await click('boat_done_exit');await wait('bond_complete_recruit');await shot('folded');
  const before=await state();await click('bond_complete_recruit');
  assert.ok((await state()).recruitedCatIds.includes('huahua'));
  assert.equal((await state()).paperBalance,before.paperBalance+25);
});
