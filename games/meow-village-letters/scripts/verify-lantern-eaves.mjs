import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';

await runCanvasChecks('lantern-eaves',async({base,page,state,wait,shot,click,width})=>{
  const offline=process.argv.includes('--offline');
  if(offline)await page.context().setOffline(true);
  await page.goto(offline?new URL('../artifacts/courtyard-life/lantern-shop.html',import.meta.url).href:base+'/?yard=lantern-shop');
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  if(offline)await click('meet_otter_play');
  else {await click('town_npc_npc_fox');await click('npc_play_game_btn');}
  await click('mem_submit');await click('mem_retry');
  const engine=new MeowVillageEngine({nowMs:()=>Date.now()});
  const solve=async()=>{
    await page.waitForFunction(()=>window.__MVL_PILOT__.getState().activeMemoryAttempt.masked);
    const att=(await state()).activeMemoryAttempt;
    const target=engine.getMemoryPuzzleById(att.puzzleId).targetItemIds;
    for(const [i,id] of target.entries()){await click('mem_opt_'+id);await click('mem_hook_'+i);}
    await click('mem_submit');await wait('mem_exit');
    const result=(await state()).activeMemoryAttempt;
    assert.ok(result.won);assert.deepEqual(result.slots,target);
  };
  await solve();await page.waitForTimeout(1100);await shot('first');
  const first=await state();assert.ok(first.friends.fox.firstGiftClaimed);
  if(width===390){
    await click('mem_retry');await solve();await page.waitForTimeout(1100);await shot('next');
  }
  const paper=(await state()).paperBalance;
  await click('mem_exit');await wait(offline?'meet_otter_play':'npc_talk_btn');
  assert.equal((await state()).paperBalance,paper);
});
