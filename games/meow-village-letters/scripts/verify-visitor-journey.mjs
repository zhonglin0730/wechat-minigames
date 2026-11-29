import {writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('visitor-journey', async ({base,page,width,state,shot,click}) => {
  if (process.argv[2]) await page.context().setOffline(true);
  const url = new URL(process.argv[2] || base);
  url.searchParams.set('visitor','1');
  url.searchParams.set('weather', width === 390 ? 'clear' : 'rain');
  url.searchParams.set('hour','12');
  await page.goto(url.href, {waitUntil: 'domcontentloaded', timeout: 60000});
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  await page.waitForTimeout(350);
  await shot('offered');
  if (width === 320) {
    await click('visit_take_boat');
    await click('close_visit_scene');
    assert.equal((await state()).friends.otter.firstVisitCompleted,false);
    await click('open_visit_shortcut');
    await click('invite_otter_now');
  }
  await page.evaluate(() => {
    window.handoffPoses = [];
    const original = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(image,...args) {
      if (this.canvas.id === 'game' && image.src && image.src === window.__letterAssets?.['visitor-handoff.webp'] && args.length === 8) {
        const [x,y,fw] = args, fh = image.height / 4;
        if (y % fh === 0) window.handoffPoses.push(x/fw + 4*y/fh);
      }
      return original.call(this,image,...args);
    };
  });
  const capture = width === 390 && process.env.MVL_CAPTURE_HANDOFF === '1';
  if (capture) await page.evaluate(() => {
    const source = document.querySelector('#game');
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = Math.round(300 * source.height/source.width);
    const ctx = canvas.getContext('2d');
    const start = performance.now();
    window.handoffFrames = [];
    let last = -100;
    function sample(now) {
      if (now-last >= 36) {
        ctx.drawImage(source,0,0,canvas.width,canvas.height);
        window.handoffFrames.push({time:now, data:canvas.toDataURL('image/jpeg',.89).split(',')[1]});
        last = now;
      }
      if (now-start < 1850) requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await click('visit_take_boat');
  await page.waitForTimeout(260);
  await shot('push');
  assert.ok(!await page.evaluate(() => window.__MVL_PILOT__.getButtons().some(b => b.id.startsWith('visit_heading_'))));
  await page.waitForTimeout(420);
  await shot('look');
  await page.waitForFunction(() => window.__MVL_PILOT__.getButtons().some(b => b.id === 'visit_heading_door'));
  const poses = await page.evaluate(() => window.handoffPoses);
  if (process.argv[2]) {
    const push = poses.findIndex(f => f > 0 && f < 6), look = poses.findIndex(f => f >= 8 && f <= 10);
    assert.ok(push >= 0 && look > push && poses.indexOf(15) > look, '实画顺序为水獭推船、小橘低头、伸爪接稳');
  }
  await shot('holding');
  assert.equal((await state()).friends.otter.firstVisitCompleted,false);
  if (width === 320) {
    await click('close_visit_scene');
    assert.equal((await state()).friends.otter.firstVisitCompleted,false);
    await click('open_visit_shortcut');
    await click('invite_otter_now');
    await click('visit_take_boat');
  }
  const heading = width === 390 ? 'door' : 'casement';
  await click('visit_heading_'+heading);
  const saved = await state();
  assert.equal(saved.friends.otter.chosenHeading,heading);
  assert.equal(saved.friends.otter.firstVisitCompleted,true);
  assert.ok(saved.claims['gift:otter_familiar_boat']);
  assert.ok(saved.ownedIllustrations.includes('illust_otter_visit'));
  await page.waitForTimeout(340);
  await shot('placed');
  await click('visit_open_photo');
  await shot('photo');
  await click('finish_visit_scene');
  await click('open_visit_shortcut');
  await click('replay_otter_visit');
  await shot('replay');
  assert.equal((await state()).activeVisit.isReplay,true);
  assert.deepEqual((await state()).ownedDecorIds,saved.ownedDecorIds);
  assert.deepEqual((await state()).ownedIllustrations,saved.ownedIllustrations);
  if (capture) await writeFile(resolve(tmpdir(),'mvl-visitor-handoff.json'),
    JSON.stringify(await page.evaluate(() => window.handoffFrames)));
  await click('finish_visit_scene');
});
