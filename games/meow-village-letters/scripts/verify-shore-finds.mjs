import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('shore-finds',async({page,state,click,wait,shot})=>{
  await page.context().setOffline(true);
  for(const island of ['coral','lotus','onsen']){
    await page.goto(new URL('../artifacts/courtyard-life/shore-'+island+'.html',import.meta.url).href);
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await wait('island_fish');
    assert.equal((await state()).world.islands.active.islandId,'island_'+island);
    await shot(island+'-arrival');
    const spot=id=>page.evaluate(id=>window.__MVL_PILOT__.getButtons().find(b=>b.id===id),id);
    const fish=await spot('island_fish');
    for(const kind of ['specialty','fish']){
      const mark=await spot('island_'+kind),canvas=await page.locator('#game').boundingBox();
      if(kind==='fish'){assert.ok(Math.abs(mark.y-fish.y)<2);assert.ok(Math.abs(mark.x-fish.x)<2);}
      await page.mouse.click(canvas.x+mark.x+mark.w/2,canvas.y+mark.y+17);
      await page.waitForFunction(kind=>window.__MVL_PILOT__.getState().world.islands.active[kind],kind);
      await page.waitForFunction(id=>!window.__MVL_PILOT__.getButtons().some(b=>b.id===id),'island_'+kind);
    }
    await click('island_story');await click('island_story_close');
    const before=await state();await click('island_story');await click('island_story_close');
    assert.deepEqual((await state()).world.inventory,before.world.inventory);
    assert.equal((await state()).world.islands.stories.length,1);
    await page.waitForTimeout(2300);await shot(island+'-collected');
    await click('island_return');await wait('scenic_spot_bp_pier');
  }
});
