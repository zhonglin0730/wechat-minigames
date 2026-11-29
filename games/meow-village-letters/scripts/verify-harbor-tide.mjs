import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('harbor-tide',async({page,click,shot,wait})=>{
  await page.context().setOffline(true);
  for(const [hour,weather,sign] of [[8,'clear','班船在岸'],[11,'rain','12:00 开船'],[20,'snow','班船在岸']]){
    const url=new URL('../artifacts/courtyard-life/play.html',import.meta.url);
    url.search=new URLSearchParams({yard:'harbor-tide',hour,weather}).toString();
    await page.goto(url.href);
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
    await wait('scenic_spot_bp_pier');
    const label=await page.evaluate(()=>window.__MVL_PILOT__.getButtons().find(b=>b.id==='scenic_spot_bp_pier').label);
    assert.ok(label.includes(sign),label);
    await shot('hour-'+hour);
    await click('scenic_spot_bp_pier');
    await wait('pier_buy_ticket');
    await click('pier_close');
    await wait('scenic_spot_bp_pier');
  }
});
