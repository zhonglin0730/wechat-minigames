import assert from 'node:assert/strict';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('return-letter', async ({base, page, click, shot, state, wait}) => {
  if (process.argv[2]) await page.context().setOffline(true);
  await page.goto(process.argv[2] || base + '/?letter=1&weather=clear&hour=10');
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  await shot('sealed');
  await click('letter_unseal');
  await page.waitForTimeout(500);
  await wait('letter_next');
  const tripId = (await state()).historyTrips[0].tripId;
  await shot('front');
  await click('letter_next');
  const hasNext = () => page.evaluate(() => window.__MVL_PILOT__.getButtons().some(b => b.id === 'letter_next'));
  while (await hasNext()) await click('letter_next');
  await wait('letter_reply_1');
  await shot('reply');
  await click('letter_prev');
  await click('letter_next');
  await click('letter_reply_1');
  assert.ok((await state()).cats.xiaoju.replies['1_1']);
  await click('letter_finish_back');
  assert.equal(await page.evaluate(() => window.__MVL_PILOT__.getScreen()), 'courtyard');
  assert.equal((await state()).historyTrips[0].tripId, tripId);
});
