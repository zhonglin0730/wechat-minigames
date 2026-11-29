import assert from 'node:assert/strict';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('orange-float', async ({base,page,click,wait,check,shot,state,width}) => {
  await page.goto(base + '/?island=onsen&play=orange');
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  const snapshot = () => page.evaluate(() => window.__MVL_PILOT__.getOrangeFloat());
  const phase = name => page.waitForFunction(name => window.__MVL_PILOT__.getOrangeFloat()?.phase === name, name);
  await phase('ready');
  await shot('pool');
  const swipe = async (dx,dy) => {
    const {pool,x,y} = await snapshot();
    const canvas = await page.locator('#game').boundingBox();
    const cx = canvas.x + pool.x + pool.w * x, cy = canvas.y + pool.y + pool.h * y;
    await page.mouse.move(cx,cy);
    await page.mouse.down();
    await page.mouse.move(cx+dx,cy+dy,{steps:4});
    await page.mouse.up();
  };
  await page.evaluate(() => {
    const metrics = window.orangeTestMetrics = {release:0,latency:null,intervals:[]};
    document.addEventListener('pointerup',() => { if (!metrics.release) metrics.release = performance.now(); },{capture:true,once:true});
    new MutationObserver(() => {
      if (metrics.release && metrics.latency === null && document.querySelector('[data-control-id="orange_reset"]')) {
        metrics.latency = performance.now() - metrics.release;
      }
    }).observe(document.querySelector('#controls'),{childList:true});
    let last = 0;
    function frame(now) {
      if (last) metrics.intervals.push(now-last);
      last = now;
      if (metrics.intervals.length < 180) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  await swipe(-32,4);
  await phase('drifting');
  await page.waitForFunction(() => window.__MVL_PILOT__.getOrangeFloat().x < .12);
  await phase('whirlpool');
  await shot('eddy');
  await click('orange_wood_1');
  await swipe(-30,-40);
  await phase('drifting');
  await phase('returning');
  await shot('paw');
  await phase('caught');
  assert.equal((await state()).world.islands.onsenPawStamp,true);
  await click('orange_reset');
  await phase('ready');
  assert.deepEqual((await snapshot()).woods,[true,true]);
  const {pool} = await snapshot();
  // 实际拖动两次，让暖橘从第一根木片旁边冲过，不接触板心。
  await swipe(pool.w*.20,-pool.h*.032);
  await page.waitForFunction(() => window.__MVL_PILOT__.getOrangeFloat().x > .223);
  await swipe(pool.w*.272,-pool.h*.064);
  const passing = await page.evaluate(() => new Promise((resolve,reject) => {
    const until=performance.now()+3500;
    function sample(){
      const s=window.__MVL_PILOT__.getOrangeFloat();
      if (s.destination==='second') return resolve({x:s.x,y:s.y});
      if (performance.now()>until) return reject(new Error('斜拨没有进入第二段水流'));
      requestAnimationFrame(sample);
    }
    sample();
  }));
  assert.ok(Math.hypot(passing.x-.33,passing.y-.61)>.05, '应从木片旁越线而非倒吸回板心');
  await phase('caught');
  await click('orange_reset');
  await phase('ready');
  await wait('orange_release');
  const release=await page.evaluate(() => window.__MVL_PILOT__.getButtons().find(b=>b.id==='orange_release'));
  const canvas=await page.locator('#game').boundingBox();
  await page.mouse.move(canvas.x+release.x+release.w/2,canvas.y+release.y+release.h/2);
  await page.mouse.down();
  await phase('drifting');
  await page.waitForFunction(() => {
    const s=window.__MVL_PILOT__.getOrangeFloat();
    return s.x>.14 && s.y<.80 && s.vx>0 && s.vy<0;
  },null,{timeout:500});
  await page.mouse.up();
  await phase('caught');
  await click('orange_back');
  await wait('island_return');
  await page.waitForFunction(label=>window.__MVL_PILOT__.getButtons().some(b=>b.id==='island_story' && b.label===label),'看湿爪印');
  await shot('shore-stamp');
  const stamped=await state();
  await click('island_story');await shot('shore-entry');await click('island_story_close');
  assert.deepEqual((await state()).world.inventory,stamped.world.inventory);
  await click('island_orange_float');
  await phase('ready');
  await check();
  const m = await page.evaluate(() => window.orangeTestMetrics);
  const frames = m.intervals.sort((a,b) => a-b);
  console.log(width+'px · 松手至画布更新 '+m.latency?.toFixed(1)+' ms · 帧间隔 P95 '+frames[Math.floor(frames.length*.95)]?.toFixed(1)+' ms');
});
