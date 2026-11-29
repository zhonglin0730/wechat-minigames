import assert from 'node:assert/strict';
import { ITEMS_CATALOG } from '../src/content/open-world.ts';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('market-stall', async ({page, base, wait, click, state, shot}) => {
  const file = process.argv[2];
  if (file) {
    await page.context().setOffline(true);
    await page.goto(file);
  } else {
    await page.goto(base + '/?skipTitle=1');
    await click('nav_map');
    if (await page.locator('[data-control-id="welcome_together"]').count()) await click('welcome_together');
    else {
      await click('map_town_riverbend');
      await click('map_go_town');
    }
    await click('town_shop_btn');
  }
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  const item = 'crucian_carp';
  const buy = 'shop_buy_item_' + item;
  await wait(buy);
  await shot('buy');
  const before = (await state()).world;
  await click('shop_upgrade_bag');
  assert.equal((await state()).world.coins, before.coins);
  assert.equal((await state()).world.bagCapacity, before.bagCapacity);
  await click(buy);
  const bought = (await state()).world;
  assert.equal(bought.coins, before.coins - ITEMS_CATALOG[item].buyPrice);
  assert.equal(bought.inventory[item], (before.inventory[item] ?? 0) + 1);
  await click('shop_tab_sell');
  await page.waitForTimeout(2400);
  await shot('sell');
  await click('shop_sell_' + item);
  const sold = (await state()).world;
  const expected = Math.round(ITEMS_CATALOG[item].sellPrice * (before.marketHotTownId === 'riverbend' ? 1.35 : 1));
  assert.equal(sold.coins, bought.coins + expected);
  assert.equal(sold.inventory[item] ?? 0, before.inventory[item] ?? 0);
});
