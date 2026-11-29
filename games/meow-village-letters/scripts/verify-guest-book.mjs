import assert from 'node:assert/strict';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { SAVE_STORAGE_KEY } from '../src/platform/storage.ts';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('guest-book',async({base,page,state,wait,click,shot})=>{
  const file=process.argv[2];
  if(file){
    await page.context().setOffline(true);
    await page.goto(file);
  }else{
    let now=Date.now()-100000;
    const engine=new MeowVillageEngine({nowMs:()=>now});
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.state.friends.otter.familiarUnlocked=true;
    await page.goto(base+'/clock');
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');await click('open_visit_shortcut');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await wait('invite_otter_now');await shot('invitation');
  const initial=await state();
  for(const friend of ['fox','deer','rabbit','bamboorat','raccoon']){
    await click('visit_pick_'+friend);await wait('visit_back_courtyard');
    if(friend==='rabbit') await shot('wheatfield');
  }
  assert.deepEqual((await state()).friends,initial.friends);
  await click('visit_pick_otter');await click('invite_otter_now');
  await click('visit_take_boat');await click('visit_heading_door');
  await click('visit_open_photo');await click('finish_visit_scene');
  if(!file)await page.reload();
  await click('open_visit_shortcut');await wait('replay_otter_visit');await shot('scrapbook');
  const first=await state();assert.ok(first.friends.otter.firstVisitCompleted);
  await click('replay_otter_visit');assert.ok((await state()).activeVisit.isReplay);
  await click('finish_visit_scene');
  assert.deepEqual((await state()).ownedDecorIds,first.ownedDecorIds);
  assert.deepEqual((await state()).ownedIllustrations,first.ownedIllustrations);
});
