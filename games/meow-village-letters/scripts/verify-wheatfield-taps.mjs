import assert from 'node:assert/strict';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('wheatfield-taps', async ({base,page,width,height,click,wait,check,shot}) => {
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const clear = proto.clearRect, text = proto.fillText;
    proto.clearRect = function(...args) {
      if (this.canvas.id === 'game') window.wheatfieldText = [];
      return clear.apply(this,args);
    };
    proto.fillText = function(word,...args) {
      if (this.canvas.id === 'game') window.wheatfieldText.push(word);
      return text.call(this,word,...args);
    };
  });
  await page.goto((process.argv[2] || base) + '/?map=1&hour=10&weather=clear');
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  await click('map_town_wheatfield');
  await click('map_go_town');
  console.log(width+' · '+await page.evaluate(() => window.__MVL_PILOT__.getScreen()));
  await wait('scenic_spot_wf_windmill');
  const buttons = await page.evaluate(() => window.__MVL_PILOT__.getButtons());
  const mill = buttons.find(b => b.id === 'scenic_spot_wf_windmill');
  const rabbit = buttons.find(b => b.id === 'town_npc_npc_rabbit');
  const x = mill.x + mill.w / 2;
  const rabbitBottom = rabbit.y + rabbit.h;
  const gap = mill.y - rabbitBottom;
  console.log(width+' · 风车与兔子间距 '+gap+'px');
  assert.ok(x > rabbit.x && x < rabbit.x + rabbit.w);
  assert.ok(gap >= 4, width+'px 风车与街坊之间的间距为 '+gap+'px');
  await check();

  const canvas = await page.locator('#game').boundingBox();
  const touch = await page.context().newCDPSession(page);
  await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true});
  const tap = async (x,y) => {
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:canvas.x+x,y:canvas.y+y}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const screen = name => page.waitForFunction(s => window.__MVL_PILOT__.getScreen() === s,name);
  const announced = word => page.waitForFunction(s => document.querySelector('#status').textContent === s,word);
  const windmillNote = visible => page.waitForFunction(v =>
    window.wheatfieldText.some(line => line.startsWith('老木风车：')) === v,visible);
  const status = page.locator('#status');
  // 两区之间先点留白：这里应该既不选风车，也不打开街坊。
  const before = await status.textContent();
  await tap(x,rabbitBottom+gap/2);
  await screen('town_scenic');
  assert.equal(await status.textContent(),before);

  // 在旧交叠带靠兔子一侧（默认视口 y=140）实点，并确认打开麦朵本人的名牌。
  await tap(x,rabbitBottom-4);
  await announced(rabbit.label);
  await screen('npc_modal');
  await wait('close_npc_modal');
  await page.waitForFunction(() => window.wheatfieldText.some(line => line.includes('麦朵') && line.includes('面包师')));
  await shot('rabbit');
  await click('close_npc_modal');
  await wait(mill.id);

  // 点最靠近兔子的风车上边缘，然后用中心点收起、再打开地标说明。
  await tap(x,mill.y+1);
  await announced(mill.label);
  await screen('town_scenic');
  await windmillNote(true);
  await shot('windmill');
  await tap(x,mill.y+mill.h/2);
  await windmillNote(false);
  await tap(x,mill.y+mill.h/2);
  await windmillNote(true);
  await screen('town_scenic');
  await check();
  await touch.detach();
  console.log(width+'×'+height+' · 街坊下沿 '+rabbitBottom+' / 风车上沿 '+mill.y+' / 间距 '+gap+'px');
});
