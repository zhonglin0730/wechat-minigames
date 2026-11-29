import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('first-walk',async({base,page,wait,click,shot,state,width})=>{
  const file=process.argv.includes('--offline');
  if(file)await page.context().setOffline(true);
  const url=file?new URL('../artifacts/courtyard-life/first-walk.html',import.meta.url).href:base+'/?weather='+(width===320?'snow':'rain');
  const start=async()=>{
    await page.goto(url);
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
    if(!file)await click('title_enter_game');
    await wait('welcome_together');
  };
  await start();await shot(file?'doorstep':'weather');
  await click('welcome_together');await wait('scenic_to_map');
  await wait('scenic_spot_boat');
  await wait('town_shop_btn');assert.equal((await state()).activeTrip,null);
  await click('back_to_courtyard');await click('nav_map');await wait('welcome_solo');
  await click('welcome_solo');await wait('bag_bento_nori_riceball');
  await click('bag_bento_nori_riceball');await shot('packing');
});
