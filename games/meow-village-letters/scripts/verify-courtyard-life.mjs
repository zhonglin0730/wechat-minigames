import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';
import {MeowVillageEngine} from '../src/core/engine.ts';
import {SAVE_STORAGE_KEY} from '../src/platform/storage.ts';

await runCanvasChecks('courtyard-life',async({base,page,width,state,wait,shot,click})=>{
  if (process.argv[2]) await page.context().setOffline(true);
  const url = new URL(process.argv[2] || base);
  const enter = async mode => {
    url.searchParams.set('yard',mode);
    url.searchParams.set('weather',width === 320 ? 'rain' : 'clear');
    url.searchParams.set('hour',width === 320 ? '17' : '12');
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  };
  await enter('home');
  await wait('pet_home_cat');
  await shot('home');
  await click('courtyard_bento_basket');
  await wait('bag_bento_nori_riceball');
  if (width === 390) {
    await click('close_bag_modal');
    await wait('pet_home_cat');
  } else {
    await click('bag_bento_nori_riceball');
    await click('confirm_depart');
    await wait('nav_map');
    assert.ok((await state()).activeTrip);
  }
  await enter('away');
  const trip = (await state()).activeTrip;
  assert.ok(trip && trip.townId === 'riverbend');
  await shot('away');
  assert.ok(!await page.evaluate(()=>window.__MVL_PILOT__.getButtons().some(b=>b.id==='pet_home_cat')));
  await page.evaluate(delta=>window.__MVL_PILOT__.advanceClock(delta),trip.midpointAtMs-trip.startAtMs+1000);
  await click('open_midpoint_letter');
  await shot('midpoint-note');
  assert.equal((await state()).activeTrip.midpointRead,true);
  await click('close_midpoint');
  await click('open_midpoint_letter');
  assert.equal((await state()).activeTrip.tripId,trip.tripId);
  await click('close_midpoint');
  await page.evaluate(()=>window.__MVL_PILOT__.advanceClock(2*3600000));
  await wait('claim_returned_mailbox');
  await shot('return');
  await click('claim_returned_mailbox');
  await wait('letter_unseal');
  assert.equal((await state()).historyTrips[0].tripId,trip.tripId);
  await enter('return');
  await click('nav_map');
  await wait('letter_unseal');
  await enter('midpoint');
  await click('open_midpoint_letter');
  await click('accept_midpoint_invite');
  assert.equal(await page.evaluate(()=>window.__MVL_PILOT__.getScreen()),'boat_game');
  if (!process.argv[2]) {
    const now = Date.now() - 50_000;
    const fresh = new MeowVillageEngine({nowMs:()=>now});
    fresh.startTrip();
    await page.evaluate(([key,save])=>localStorage.setItem(key,JSON.stringify(save)),[SAVE_STORAGE_KEY,fresh.state]);
    await page.goto(base+'/?skipTitle=1');
    await wait('open_midpoint_letter');
    await click('open_midpoint_letter');
    await wait('close_midpoint');
    assert.ok(!await page.evaluate(()=>window.__MVL_PILOT__.getButtons().some(b=>b.id==='accept_midpoint_invite')));
    await shot('first-note');
    await click('close_midpoint');
  }
});
