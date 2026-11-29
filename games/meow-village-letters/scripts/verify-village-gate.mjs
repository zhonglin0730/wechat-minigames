import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';

await runCanvasChecks('village-gate',async({base,page,wait,state,click,shot})=>{
  const file=process.argv.includes('--offline');
  if(file){
    await page.context().setOffline(true);
    await page.goto(new URL('../artifacts/courtyard-life/village-gate.html',import.meta.url).href);
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await shot('new');
    await click('title_pet_cat');await click('title_open_weather');await click('close_weather_modal');
    await click('title_open_settings');await click('close_settings_modal');
    await click('title_open_notes');await click('close_notes_modal');
    await click('title_enter_game');await wait('welcome_solo');
    return;
  }
  for(const [name,age,expected] of [
    ['away',10,'小橘去了河湾镇'],['midpoint',75,'河湾镇捎来了途中信'],['returned',125,'小橘带着信回来了']
  ]){
    let t=Date.now()-age*60000-95000;
    const engine=new MeowVillageEngine({nowMs:()=>t});
    engine.selectOrSwitchCat('xiaoju');assert.ok(engine.startTrip().ok);
    t+=95000;engine.settleActiveTrip();assert.ok(engine.startTrip({townId:'riverbend',durationHours:2}).ok);
    await page.goto(base+'/clock');
    await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?weather=rain');await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
    await wait('title_enter_game');
    const buttons=await page.evaluate(()=>window.__MVL_PILOT__.getButtons());
    assert.ok(buttons.find(b=>b.id==='title_enter_game').label.includes(expected));
    assert.equal(buttons.some(b=>b.id==='title_pet_cat'),name==='returned');
    await shot(name);await click('title_enter_game');await wait('nav_backpack');
    assert.equal((await state()).activeTrip.tripId,engine.state.activeTrip.tripId);
    if(name==='midpoint'){await click('open_midpoint_letter');}
    if(name==='returned'){await click('claim_returned_mailbox');await wait('letter_unseal');}
  }
});
