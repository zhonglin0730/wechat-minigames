import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('roam-postcard',async({page,state,click,shot,wait})=>{
  await page.context().setOffline(true);
  await page.goto(new URL('../artifacts/courtyard-life/postcard.html',import.meta.url).href);
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await wait('roam_turn_card');
  const initial=await state();
  assert.equal(initial.roaming.cards[0].townId,'riverbend');
  assert.equal(initial.roaming.cards[0].read,false);
  await shot('photo');
  await click('roam_turn_card');
  await page.waitForFunction(()=>window.__MVL_PILOT__.getButtons().some(b=>b.id==='roam_flip_mail' && b.label==='看镇景'));
  assert.ok((await state()).roaming.cards[0].read);
  await shot('letter');
  await click('roam_flip_mail');
  await page.waitForFunction(()=>window.__MVL_PILOT__.getButtons().some(b=>b.id==='roam_flip_mail' && b.label==='翻过来读信'));
  await click('roam_close_note');
  await click('courtyard_open_notes');
  await click('notes_roam_archive');
  await wait('roam_turn_card');
  assert.deepEqual((await state()).roaming.cards, initial.roaming.cards.map(card=>({...card,read:true})));
});
