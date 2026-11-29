import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
await runCanvasChecks('observatory-sky',async({base,page,state,wait,shot,click,width})=>{
  const file=process.argv.includes('--offline');
  if(file)await page.context().setOffline(true);
  await page.goto(file?new URL('../artifacts/courtyard-life/observatory.html',import.meta.url).href:base+'/?yard=observatory');
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  if(file)await click('meet_otter_play');
  else{await click('town_npc_npc_deer');await click('npc_play_game_btn');}
  const engine=new MeowVillageEngine({nowMs:()=>Date.now()});
  const play=async(count)=>{
    const att=(await state()).activeObserveAttempt;
    const puzzle=engine.getObservePuzzleById(att.puzzleId);
    for(const [i,r] of puzzle.rounds.entries())await click('obs_opt_'+(i<count?r.correctIndex:(r.correctIndex+1)%r.options.length));
    const end=(await state()).activeObserveAttempt;
    assert.equal(end.correctCount,count);assert.equal(end.won,count>=2);
  };
  await play(1);await click('obs_retry');
  await play(2);await page.waitForTimeout(900);await shot(file?'two-dock':'two-friend');
  assert.ok((await state()).friends.deer.firstGiftClaimed);
  if(width===390){await click('obs_retry');await play(3);await page.waitForTimeout(900);await shot('three');}
  const paper=(await state()).paperBalance;
  await click('obs_exit');await wait(file?'meet_otter_play':'npc_talk_btn');
  assert.equal((await state()).paperBalance,paper);
});
