import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('kitchen-spacing', async ({base,page,width,click,shot,wait}) => {
  const url = new URL(process.argv[2] || base);
  url.searchParams.set('kitchen','1');
  url.searchParams.set('packing','0');
  if (url.protocol === 'file:') await page.context().setOffline(true);
  await page.addInitScript(() => {
    // 缺少灶台图时才会显示纸页版。只屏蔽这张图，保留真实按钮和字体。
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', {...src, set(value) {
      const stove = value.endsWith('/kitchen-stove.webp') || value === window.__letterAssets?.['kitchen-stove.webp'];
      src.set.call(this, stove ? 'data:image/webp;base64,AA==' : value);
    }});
    const paint = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (label, x, y, ...args) {
      if (this.canvas.id === 'game' && label === '选两三样食材，放进锅里。') {
        const m = this.measureText(label);
        window.kitchenTip = {top:y-m.actualBoundingBoxAscent, bottom:y+m.actualBoundingBoxDescent};
      }
      return paint.call(this,label,x,y,...args);
    };
  });
  await page.goto(url.href);
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  await wait('cook_slot_0');
  await page.waitForFunction(() => !!window.kitchenTip);
  await shot('free');
  const gaps = await page.evaluate(() => {
    const rows = window.__MVL_PILOT__.getButtons();
    const tab = rows.find(b => b.id === 'cook_tab_free');
    const pot = rows.find(b => b.id === 'cook_slot_0');
    return [window.kitchenTip.top - (tab.y+tab.h), pot.y-window.kitchenTip.bottom];
  });
  assert.ok(gaps.every(gap => gap >= 14), width + ' 试菜说明的上下留白 ' + gaps);
  console.log(width + ' 试菜说明上下留白 ' + gaps.join(' / ') + ' px');
  await click('cook_tab_recipes');
  await shot('recipes');
  await click('cook_rec_next');
  await click('cook_tab_ration');
  await shot('ration');
  await click('cook_tab_free');
  await click('close_cook_modal');
});
