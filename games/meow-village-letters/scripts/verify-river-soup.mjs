import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('river-soup', async ({base,page,click,shot,wait}) => {
  const offline = !!process.argv[2];
  if (offline) await page.context().setOffline(true);
  const url = new URL(process.argv[2] || base);
  url.searchParams.set(offline ? 'yard' : 'map', offline ? 'boat-dock' : '1');
  url.searchParams.set('weather',offline ? 'rain' : 'clear');
  url.searchParams.set('hour',offline ? '20' : '12');
  await page.addInitScript(() => {
    window.soupCurves = new Set();
    const proto = CanvasRenderingContext2D.prototype;
    const curve = proto.quadraticCurveTo;
    proto.quadraticCurveTo = function(...args) {
      if (this.canvas.id === 'game' && this.strokeStyle.startsWith('rgba(255, 248, 225,')) {
        window.soupCurves.add(args.map(v=>v.toFixed(1)).join(','));
      }
      return curve.apply(this,args);
    };
  });
  await page.goto(url.href);
  await page.waitForFunction(()=>window.__MVL_ASSETS_READY__);
  if (!offline) {
    await click('map_town_riverbend');
    await click('map_go_town');
  }
  await wait('scenic_spot_basket');
  await page.waitForFunction(()=>window.soupCurves.size > 6);
  await shot(offline?'rain':'day');
  await click('scenic_spot_basket');
  await shot(offline?'rain-note':'day-note');
  await click('scenic_spot_basket');
  assert.equal(await page.evaluate(()=>window.__MVL_PILOT__.getScreen()),'town_scenic');
});
