import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('kitchen-journey',async({base,page,width,state,click,shot,wait})=>{
  if(process.argv[2]) await page.context().setOffline(true);
  const url=new URL(process.argv[2]||base);url.searchParams.set('kitchen','1');
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  const before=(await state()).world;
  assert.equal(before.inventory.crucian_carp,2);
  await shot('empty');
  await page.evaluate(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    window.kitchenObjects=[];
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(this.canvas.id==='game' && args.length===8 && (image.src===window.__letterAssets?.['kitchen-food.webp'] || image.src?.endsWith('/kitchen-food.webp'))){
        window.kitchenObjects.push({cell:args[0]/args[2]+3*args[1]/args[3], y:args[5]+args[7]/2});
      }
      return draw.call(this,image,...args);
    };
  });
  await click('cook_add_crucian_carp');
  await click('cook_fire_btn');
  assert.deepEqual((await state()).world.inventory,before.inventory,'一份食材不开锅');
  await click('cook_slot_0');
  await click('cook_add_river_scallion');
  await click('cook_add_crucian_carp');
  await click('cook_add_river_scallion');
  await click('cook_add_crucian_carp');
  await page.waitForTimeout(350);
  await shot('three');
  await click('cook_slot_2');
  await shot('ready');
  assert.deepEqual((await state()).world.inventory,before.inventory,'试放、拿出和满锅不扣料');
  await click('cook_fire_btn');
  await wait('cook_next_pot');
  await page.waitForTimeout(370);
  await shot('served');
  const layers=await page.evaluate(()=>({objects:window.kitchenObjects,h:window.innerHeight}));
  for (const cell of [0,1]) assert.ok(layers.objects.some(o=>o.cell===cell && o.y>layers.h*.25 && o.y<layers.h*.42),'食材实际绘制在锅口');
  assert.ok(layers.objects.some(o=>o.cell===4 && o.y>layers.h*.62),'熟汤实际绘制在灶沿');
  const cooked=(await state()).world;
  assert.equal(cooked.inventory.crucian_carp,1);
  assert.equal(cooked.inventory.river_scallion,1);
  assert.ok(cooked.discoveredRecipes.includes('rec_01'));
  assert.ok(cooked.inventory.dish_scallion_fish_soup>=1);
  await click('cook_next_pot');
  await click('cook_tab_recipes');
  await click('cook_rec_rec_01');
  assert.ok((await state()).world.inventory.dish_scallion_fish_soup > cooked.inventory.dish_scallion_fish_soup,'食谱快做入包');
  await click('cook_tab_free');
  await shot('no-stock');
  await click('cook_tab_ration');
  await click('cook_tab_free');
  await click('close_cook_modal');
  await click('nav_cooking');
  assert.deepEqual((await state()).world.discoveredRecipes,cooked.discoveredRecipes);
  await page.goto(url.href);
  await wait('cook_add_crucian_carp');
  await click('cook_add_crucian_carp');
  await click('cook_add_river_scallion');
  await click('cook_add_river_scallion');
  await click('cook_fire_btn');
  await wait('cook_next_pot');
  assert.ok((await state()).world.inventory.dish_mystery_ball>=1,'三料自由组合按规则出奇味料理');
  await click('cook_next_pot');
  await click('cook_taste_mystery_btn');
  console.log(width+' 灶台投料、三料上限、出锅、食谱快做与空库存通过');
});
