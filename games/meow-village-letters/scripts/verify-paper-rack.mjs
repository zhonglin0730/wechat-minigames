import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

const offline=process.argv.includes('--offline');
await runCanvasChecks('paper-rack',async({base,page,state,click,shot,wait})=>{
  await page.clock.setFixedTime(new Date(offline?'2026-11-28T11:30:00+08:00':'2026-11-28T20:30:00+08:00'));
  if(offline){
    await page.context().setOffline(true);
    await page.goto(new URL('../artifacts/courtyard-life/paper-rack.html',import.meta.url).href);
  }else{
    await page.goto(base+'/?map=1');
    await click('map_town_bambooshade');await click('map_go_town');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await shot(offline?'day-town':'night-town');await click('scenic_spot_bs_rack');
  const before=await state();
  await shot(offline?'day-sheet':'night-sheet');await click(offline?'rack_touch_sheet':'rack_turn');
  await page.waitForTimeout(350);
  await shot(offline?'day-corner':'night-corner');await click('rack_touch_sheet');await click('rack_close');
  await wait('scenic_spot_bs_rack');await click('scenic_spot_bs_rack');
  const label=await page.evaluate(()=>window.__MVL_PILOT__.getButtons().find(b=>b.id==='rack_turn')?.label);
  assert.equal(label,'捻起纸角');await click('rack_close');
  assert.equal((await state()).world.stamina,before.world.stamina);
  await click('town_npc_npc_panda');
});
