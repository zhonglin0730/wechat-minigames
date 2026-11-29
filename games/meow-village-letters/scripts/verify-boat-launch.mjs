import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {solvePlacementPuzzle} from '../src/core/solver.ts';
await runCanvasChecks('boat-launch',async({base,page,state,wait,shot,click})=>{
  const file=process.argv.includes('--offline');
  if(file)await page.context().setOffline(true);
  await page.goto(file?new URL('../artifacts/courtyard-life/boat-dock.html',import.meta.url).href:base+'/?yard=boat-dock');
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  if(file)await click('scenic_spot_boat');
  else{await click('town_npc_npc_otter');await click('npc_play_game_btn');}
  await click('boat_submit');await click('boat_play_again');
  const before=await state();
  const engine=new MeowVillageEngine({nowMs:()=>Date.now()});
  const puzzle=engine.getPuzzleById(before.activeAttempt.puzzleId);
  for(const p of solvePlacementPuzzle(puzzle).solutions[0]){
    await click('piece_slot_'+p.pieceId);
    for(let i=0;i<p.rotation;i++)await click('boat_rotate');
    await click('board_cell_'+p.anchor.r+'_'+p.anchor.c);
  }
  await click('boat_submit');await wait('boat_done_exit');
  assert.equal((await state()).activeAttempt.won,true);
  await page.waitForTimeout(900);await shot('win');
  const won=await state();assert.ok(won.otter.firstGiftClaimed);
  await click('boat_done_exit');await wait(file?'scenic_spot_boat':'npc_talk_btn');
  assert.equal((await state()).paperBalance,won.paperBalance);
});
