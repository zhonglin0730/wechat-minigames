import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

const offline=process.argv.includes('--offline');
await runCanvasChecks('pine-kiln',async({base,page,state,click,shot,wait})=>{
  await page.clock.setFixedTime(new Date(offline?'2026-11-28T11:30:00+08:00':'2026-11-28T20:30:00+08:00'));
  if(offline){
    await page.context().setOffline(true);
    await page.goto(new URL('../artifacts/courtyard-life/pine-kiln.html',import.meta.url).href);
  }else{
    await page.goto(base+'/?map=1');
    await click('map_town_mistsong');await click('map_go_town');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await shot(offline?'day-town':'night-town');await click('scenic_spot_kiln');
  const before=await state();
  await shot(offline?'day-embers':'night-embers');await click(offline?'kiln_fire':'kiln_stoke');
  await page.waitForTimeout(350);
  await shot(offline?'day-fire':'night-fire');await click('kiln_fire');await click('kiln_close');
  await wait('scenic_spot_kiln');await click('scenic_spot_kiln');
  const label=await page.evaluate(()=>window.__MVL_PILOT__.getButtons().find(b=>b.id==='kiln_stoke')?.label);
  assert.equal(label,'添一枝松柴');await click('kiln_close');
  assert.equal((await state()).world.stamina,before.world.stamina);
  await click('town_npc_npc_hedgehog');
});
