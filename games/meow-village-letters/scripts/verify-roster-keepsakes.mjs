import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('roster-keepsakes', async ({base,page,width,wait,state,click,shot}) => {
  const url = new URL(process.argv[2] || base);
  if (url.protocol === 'file:') await page.context().setOffline(true);
  else url.searchParams.set('yard','home');
  await page.goto(url.href);
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  if (url.protocol !== 'file:') await click('open_cat_modal');
  await wait('roster_preview_pose');
  const before = await state();
  await shot('rice-bag');
  await click('roster_preview_pose');
  await page.waitForTimeout(510);
  await shot('rice-story');
  await click('roster_pick_momo');
  await page.waitForTimeout(510);
  await shot('old-photo');
  await click('roster_preview_pose');
  await page.waitForTimeout(510);
  await shot('photo-story');
  assert.deepEqual((await state()).recruitedCatIds, before.recruitedCatIds);
  assert.equal((await state()).activeCatId, before.activeCatId);
  await click('roster_pick_huahua');
  await wait('roster_confirm_partner');
  await click('roster_pick_momo');
  await click('roster_confirm_partner');
  assert.notEqual(await page.evaluate(()=>window.__MVL_PILOT__.getScreen()), 'cat_roster');
  if (url.protocol === 'file:') {
    await page.goto(new URL('bond.html',url).href);
    await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
    await click('roster_pick_momo');
    await click('roster_confirm_partner');
    await wait('bond_act1_choice_0');
    await click('bond_act1_choice_1');
    await wait('bond_start_puzzle');
    assert.equal((await state()).bondQuests.momo.chosenAct1OptionId,'dry_photo');
  }
  console.log(width+'px · 选看物件保留旅伴与结缘状态，寻访入口可达');
});
