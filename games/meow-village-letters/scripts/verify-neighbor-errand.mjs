import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {NPC_RESIDENTS_CATALOG} from '../src/content/npcs.ts';
await runCanvasChecks('neighbor-errand',async({base,page,click,shot,state,wait,check})=>{
  if(process.argv.includes('--offline')){
    await page.context().setOffline(true);
    await page.goto(new URL('../artifacts/courtyard-life/rubbing.html',import.meta.url).href);
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
    await click('town_npc_npc_mole');await wait('npc_sq_sq_wf_rubbing');await shot('ready');
    const before=await state();await click('npc_sq_sq_wf_rubbing');await shot('thanks');
    const after=await state();
    assert.equal(after.world.inventory.mill_rubbing??0,0);
    assert.equal(after.world.coins,before.world.coins+90);
    assert.equal(after.paperBalance,before.paperBalance+25);
    const initialTickets=before.world.islands?.tickets??new Set(before.world.completedSideQuests).size;
    assert.equal(after.world.islands.tickets,initialTickets+1);
    await click('npc_tab_chat');await click('npc_tab_quest');
    assert.deepEqual((await state()).world.completedSideQuests,after.world.completedSideQuests);
    return;
  }
  await page.goto(base+'/?yard=directory');
  for(const npc of Object.values(NPC_RESIDENTS_CATALOG)){
    await click('npc_dir_town_'+npc.townId);await click('npc_dir_visit_'+npc.id);
    if(npc.id==='npc_rabbit')await click('bakery_details');
    await click('npc_tab_quest');
    for(const [i,id] of npc.linkedSideQuestIds.entries()){
      if(i)await click('npc_quest_next');
      await wait('npc_sq_'+id);await check();
      if(id==='sq_bs_bridge')await shot('bridge');
    }
    await click('npc_tab_chat');await click('npc_open_directory_btn');
  }
});
