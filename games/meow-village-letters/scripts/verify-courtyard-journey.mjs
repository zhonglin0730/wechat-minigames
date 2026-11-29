import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';
import {solvePlacementPuzzle} from '../src/core/solver.ts';


await runCanvasChecks('courtyard-journey',async({page,base,state,click,wait,shot,width})=>{
  const engine=new MeowVillageEngine({nowMs:Date.now});
  const has=id=>page.evaluate(id=>window.__MVL_PILOT__.getButtons().some(b=>b.id===id),id);
  await page.goto(base+'/?yard=commission&hour='+(width===390?'12&weather=clear':'20&weather=rain'));
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  if(width===320){
    // 用同样的序章初始状态从普通存档进入委托，走完后可重载检查。
    await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[SAVE_STORAGE_KEY,await state()]);
    await page.goto(base+'/?skipTitle=1&hour=20&weather=rain');
    await click('courtyard_open_notes');
  }
  await click('notes_ok_btn');
  for(let tripNumber=1;tripNumber<=3;tripNumber++){
    assert.equal(await has('welcome_otter_gate'),false);
    await click('courtyard_bento_basket');await click('bag_bento_sesame_riceball');
    await click('bag_route');await click('bag_town_riverbend');await click('bag_dur_2');await click('bag_tag_done');
    await click('confirm_depart');await wait('nav_map');
    const trip=(await state()).activeTrip;
    assert.equal(trip.townId,'riverbend');
    await page.evaluate(delta=>window.__MVL_PILOT__.advanceClock(delta),trip.returnAtMs-trip.startAtMs+1000);
    await click('claim_returned_mailbox');await click('letter_unseal');
    while(await has('letter_next'))await click('letter_next');
    if(await has('letter_reply_0'))await click('letter_reply_0');
    await click('letter_open_boat');
    const attempt=(await state()).activeAttempt;
    for(const piece of solvePlacementPuzzle(engine.getPuzzleById(attempt.puzzleId)).solutions[0]){
      await click('piece_slot_'+piece.pieceId);
      for(let i=0;i<piece.rotation;i++)await click('boat_rotate');
      await click('board_cell_'+piece.anchor.r+'_'+piece.anchor.c);
    }
    await click('boat_submit');await click('boat_done_exit');
  }
  assert.equal((await state()).friends.otter.familiarUnlocked,true);
  await wait('quick_open_bond');await shot('invitation');
  await click('welcome_otter_gate');
  assert.equal((await state()).activeVisit.friendId,'otter');
  await click('visit_take_boat');await click('visit_heading_door');await click('visit_open_photo');await shot('photo');
  await click('finish_visit_scene');await wait('nav_cooking');
  assert.equal(await has('welcome_otter_gate'),false);
  await click('nav_cooking');
  const ingredients=width===390?['wheat_flour','river_scallion']:['river_scallion','wheat_flour'];
  const before=(await state()).world;
  for(const item of ingredients) await click('cook_add_'+item);
  await click('cook_fire_btn');
  await wait('cook_next_pot');await page.waitForTimeout(400);await shot('supper');
  const saved=await state();
  const portions=saved.world.totalDishesCooked-before.totalDishesCooked;
  assert.ok(portions===1 || portions===2);
  assert.equal(saved.world.inventory.dish_scallion_pancake,portions);
  for (const item of ingredients) assert.equal(saved.world.inventory[item]||0,before.inventory[item]-1);
  assert.ok(saved.world.discoveredRecipes.includes('rec_scallion_pancake'));
  assert.ok(saved.claims['gift:otter_familiar_boat']);
  await click('cook_next_pot');await click('cook_tab_recipes');
  await click('cook_rec_rec_scallion_pancake');
  const again=await state();
  assert.ok(again.world.inventory.dish_scallion_pancake>portions);
  if(width===320){
    await page.reload({waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
    await wait('nav_cooking');
    const loaded=await state();
    assert.equal(loaded.friends.otter.firstVisitCompleted,true);
    assert.deepEqual(loaded.world.inventory,again.world.inventory);
    assert.deepEqual(loaded.ownedIllustrations,again.ownedIllustrations);
    assert.ok(loaded.world.discoveredRecipes.includes('rec_scallion_pancake'));
    assert.equal(await has('welcome_otter_gate'),false);
  }
  console.log(width+'：委托、三趟河湾、门口迎客、合影、首锅及食谱再做通过'+(width===320?'；重载核对通过':''));
});
