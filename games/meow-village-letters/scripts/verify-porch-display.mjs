import assert from 'node:assert/strict';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {courtyardCollection} from '../src/core/courtyard-collection.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('porch-display',async({page,base,state,click,shot,wait})=>{
  const offline=process.argv[2];
  if(offline){
    await page.context().setOffline(true);
    await page.goto(offline);
  }else{
    let now=Date.now()-100000;
    const engine=new MeowVillageEngine({nowMs:()=>now});
    engine.startTrip();now+=95000;engine.settleActiveTrip();
    engine.state.claims.otter_paddle=true;
    engine.state.world.inventory={crucian_carp:1,river_scallion:1};
    assert.ok(engine.cookIngredients(['crucian_carp','river_scallion']).ok);
    await page.goto(base+'/clock');
    await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_STORAGE_KEY,engine.state]);
    await page.goto(base+'/?skipTitle=1');
  }
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const before=await state(), choices=[null,...courtyardCollection(before).map(p=>p.id)];
  const dish='dish_scallion_fish_soup';
  async function choose(from,to) {
    assert.ok(choices.includes(to));
    const steps=(choices.indexOf(to)-choices.indexOf(from)+choices.length)%choices.length;
    for(let i=0;i<steps;i++) await click('frame_next');
  }
  await click('yard_display_table');await choose(null,dish);
  await shot('soup');await click('display_close');
  assert.equal((await state()).world.neighbors.table,null);
  await click('yard_display_table');await choose(null,'paddle');
  await shot('paddle');await click('frame_place');
  if(!offline) await page.reload();
  await wait('yard_display_table');
  assert.equal((await state()).world.neighbors.table.id,'paddle');
  await shot('placed');
  await click('yard_display_wall');await choose(null,'paddle');await click('display_close');
  assert.equal((await state()).world.neighbors.table.id,'paddle');
  await click('yard_display_wall');await choose(null,'paddle');await click('frame_place');
  assert.equal((await state()).world.neighbors.table,null);
  assert.equal((await state()).world.neighbors.wall.id,'paddle');
  assert.deepEqual((await state()).world.inventory,before.world.inventory);
});
