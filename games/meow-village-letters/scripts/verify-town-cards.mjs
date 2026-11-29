import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {WORLD_TOWNS_MAP} from '../src/content/catalog.ts';
import {OPEN_TOWNS_CONFIG,TOOLS_CATALOG} from '../src/content/open-world.ts';

await runCanvasChecks('town-cards',async({page,base,click,wait,shot})=>{
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype, paint=proto.fillText,clear=proto.clearRect;
    proto.clearRect=function(...args){if(this.canvas.id==='game')window.ink=[];return clear.apply(this,args);};
    proto.fillText=function(txt,...args){if(this.canvas.id==='game')window.ink?.push(txt);return paint.call(this,txt,...args);};
  });
  if(process.argv.includes('--offline')){
    await page.context().setOffline(true);
    await page.goto(new URL('../artifacts/courtyard-life/wind-letters.html',import.meta.url).href);
  } else {
    await page.goto(base+'/?skipTitle=1');await click('nav_map');
    if(await page.locator('[data-control-id="welcome_together"]').count()){
      await click('welcome_together');await click('scenic_to_map');
    }
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const ink=()=>page.evaluate(()=>window.ink.join(''));
  for(const town of WORLD_TOWNS_MAP){
    const cfg=OPEN_TOWNS_CONFIG[town.id];
    await click('map_town_'+town.id);
    assert.ok((await ink()).includes(town.residentLabel));
    if(town.id==='wheatfield')await shot('front');
    await click('map_flip_card');
    const back=await ink();
    for(const label of [town.sceneryDesc,cfg.fishingSpotName,cfg.gatherSpotName,TOOLS_CATALOG[cfg.secretSpot.requiredTool].name]){
      assert.ok(back.includes(label),town.id+' 缺 '+label);
    }
    if(town.id==='wheatfield')await shot('back');
  }
  await click('map_flip_card');await click('map_go_town');await wait('scenic_to_map');
  await click('scenic_to_map');
  assert.ok((await ink()).includes(WORLD_TOWNS_MAP.at(-1).residentLabel));
});
