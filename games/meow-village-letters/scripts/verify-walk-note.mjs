import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('walk-note',async({page,wait,click,state,shot})=>{
  await page.context().setOffline(true);
  await page.goto(new URL('../artifacts/courtyard-life/walk-note.html',import.meta.url).href);
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  await click('roam_paper_note');
  const before=(await state()).roaming.active;
  assert.equal(before.card.townId,'riverbend');
  await shot('stone');
  await click('roam_note_stone');
  await page.waitForFunction(()=>window.__MVL_PILOT__.getButtons().some(b=>b.label==='折好压回去'));
  await shot('open');
  await click('roam_unfold_note');
  await click('roam_close_note');
  await wait('roam_paper_note');
  assert.equal((await state()).roaming.active.card.id,before.card.id);
});
