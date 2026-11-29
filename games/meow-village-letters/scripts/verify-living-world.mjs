// 在独立浏览器存档中操作实际发行画布。只替换现实钟，不注入游戏状态。
import {courtyardCollection} from '../src/core/courtyard-collection.ts';
import assert from 'node:assert/strict';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('living-world', async ({page, base, width, height, time, wait, state, click, shot}) => {
  const town=async()=>{
    await click('nav_map');
    if(await page.locator('[data-control-id="welcome_together"]').count())await click('welcome_together');
    else {await click('map_town_riverbend');await click('map_go_town');}
  };
  await time('28T10:30:00');
  await page.goto(base+'/?weather=clear');
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('title_enter_game');
  await time('28T10:47:00');
  await wait('roam_paper_note');
  assert.equal((await state()).roaming.active.card.townId,'riverbend');
  await shot('01-departure');await click('roam_paper_note');await shot('01-note');await click('roam_unfold_note');await shot('01-note-open');await click('roam_close_note');
  await time('28T12:00:00');
  await click('nav_cooking');await click('cook_add_wheat_flour');await click('cook_add_river_scallion');
  await click('cook_fire_btn');await click('cook_tab_ration');
  const ration = (await state()).world.neighbors.dishes[0];
  await click('roam_pack_'+ration);await shot('02-rations');await click('close_cook_modal');
  await click('nav_stall');await click('close_stall_modal');await town();
  await click('roam_meet_xiaoju');await shot('02-meeting');await click('field_secret_riverbend_0');
  await click('town_fish_btn');await click('fish_pull_btn');
  await click('close_fish_modal');await click('back_to_courtyard');
  await click('courtyard_open_notes');await wait('roam_close_note');await shot('03-postcard');await click('roam_turn_card');await shot('03-postcard-back');await click('roam_close_note');
  await time('28T19:15:00');
  await page.waitForFunction(()=>!window.__MVL_PILOT__.getState().roaming.active);
  await page.reload();await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await click('title_enter_game');
  await town();await click('town_npc_npc_otter');await shot('04-promise');await click('roam_claim_gift');
  await wait('roam_optional_game');assert.ok((await state()).roaming.cards[0].claimed);
  await shot('04-gift');await click('roam_close_promise');await click('town_shop_btn');
  await click('shop_tab_tea');await click('tea_buy');await shot('tea');await click('tea_sell');
  await click('close_shop_modal');await click('back_to_courtyard');await click('nav_backpack');
  await click('bag_museum_tab');
  const caught = Object.keys((await state()).world.fieldwork.records)[0];
  await click('museum_donate_'+caught);assert.ok((await state()).world.fieldwork.records[caught].donated);
  await shot('museum');await click('museum_close');await click('close_backpack_modal');
  await click('yard_display_table');
  const giftIndex=courtyardCollection(await state()).findIndex(p=>p.id==='gift_riverbend');
  assert.ok(giftIndex>=0);
  for(let i=0;i<=giftIndex;i++) await click('frame_next');
  await click('frame_place');
  assert.equal((await state()).world.neighbors.table.id,'gift_riverbend');
  await click('courtyard_visitor_npc');await shot('visitor');await click('close_npc_modal');
  await page.goto(base+'/?meteor=1');await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);await click('title_enter_game');
  await click('open_weather_modal');await shot('meteor-forecast');await click('close_weather_modal');
  await wait('wish_meteor');await shot('meteor');await click('wish_meteor');await time('29T08:00:00');
  await click('collect_stardust');assert.equal((await state()).world.neighbors.stardust,1);
  
  console.log(width+'×'+height+' 四幕及茶市、博物、陈列、访客、流星通过');
});
