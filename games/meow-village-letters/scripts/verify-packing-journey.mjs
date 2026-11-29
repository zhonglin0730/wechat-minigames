import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {runCanvasChecks} from './browser-canvas-checks.mjs';

await runCanvasChecks('packing-journey', async ({base, page, width, wait, state, shot, click}) => {
  if (process.argv[2]) await page.context().setOffline(true);
  const url = new URL(process.argv[2] || base);
  url.searchParams.set('packing', '1');
  const yardBrightness = async (weather, hour) => {
    url.searchParams.set('weather', weather);
    url.searchParams.set('hour', hour);
    await page.goto(url.href);
    await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
    return page.evaluate(async () => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const source = document.querySelector('#game');
      const sampler = document.createElement('canvas');
      sampler.width = 32; sampler.height = 32;
      const ctx = sampler.getContext('2d');
      ctx.drawImage(source, source.width * .15, source.height * .1, source.width * .3, source.height * .12, 0, 0, 32, 32);
      const rgba = ctx.getImageData(0, 0, 32, 32).data;
      let sum = 0;
      for (let i = 0; i < rgba.length; i += 4) sum += rgba[i] + rgba[i+1] + rgba[i+2];
      return sum / (32 * 32);
    });
  };
  const noon = await yardBrightness('clear', '12');
  const wet = await yardBrightness('rain', '12');
  const night = await yardBrightness('rain', '21');
  assert.ok(noon > wet && wet > night, '晴昼、雨昼、雨夜应有可辨别的门槛光色 ' + [noon, wet, night]);
  url.searchParams.set('hour', width === 390 ? '12' : '21');
  const weather = process.env.MVL_VERIFY_WEATHER || (width === 390 ? 'clear' : 'rain');
  url.searchParams.set('weather', weather);
  await page.goto(url.href);
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  const has = id => page.evaluate(id => window.__MVL_PILOT__.getButtons().some(b => b.id === id), id);
  const touch = await page.context().newCDPSession(page);
  await touch.send('Emulation.setTouchEmulationEnabled', {enabled: true});
  const tap = async id => {
    await wait(id);
    const b = await page.evaluate(id => window.__MVL_PILOT__.getButtons().find(b => b.id === id), id);
    const canvas = await page.locator('#game').boundingBox();
    const point = {x: canvas.x + b.x + b.w / 2, y: canvas.y + b.y + b.h / 2};
    await touch.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [point]});
    await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await page.waitForTimeout(80);
  };
  assert.equal(await has('confirm_depart'), false);
  await shot('choose');
  await tap('bag_bento_sesame_riceball');
  await tap('bag_unpack');
  assert.equal(await has('confirm_depart'), false);
  await click('bag_bento_nori_riceball');
  await click('bag_route');
  await click('bag_charm_notebook');
  await click('bag_dur_6');
  await click('bag_tag_done');
  const bento = width === 390 ? 'nori_riceball' : 'sesame_riceball';
  await click('bag_bento_' + bento);
  await page.waitForTimeout(300);
  await shot('packed');
  await page.evaluate(() => {
    const originals = new Map();
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    const tracked = ['xiaoju-raincoat.webp','wrap-cloth.webp','xiaoju-sendoff.webp','open-courtyard-gate.webp'];
    window.journeyDraws = [];
    CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
      if (this.canvas.id === 'game' && image instanceof HTMLImageElement) {
        if (!originals.has(image)) originals.set(image, tracked.find(file =>
          image.src.endsWith('/' + file) || image.src === window.__letterAssets?.[file]));
        const file = originals.get(image);
        if (file) {
          const {a,b,c,d,e,f} = this.getTransform();
          window.journeyDraws.push({file, args, matrix: [a,b,c,d,e,f]});
        }
      }
      return draw.call(this, image, ...args);
    };
  });
  await page.waitForTimeout(80);
  const capture = width === 390 && process.env.MVL_CAPTURE_SENDOFF === '1';
  if (capture) await page.evaluate(() => {
    const source = document.querySelector('#game');
    const copy = document.createElement('canvas');
    copy.width = 300; copy.height = Math.round(copy.width * source.height / source.width);
    const ctx = copy.getContext('2d');
    window.sendoffFrames = [];
    const start = performance.now();
    let last = -100;
    function capture(now) {
      if (now - last >= 25) {
        ctx.drawImage(source, 0, 0, copy.width, copy.height);
        window.sendoffFrames.push(copy.toDataURL('image/jpeg', .91).split(',')[1]);
        last = now;
      }
      if (now - start < 3150) requestAnimationFrame(capture);
    }
    requestAnimationFrame(capture);
  });
  await tap('confirm_depart');
  const trip = (await state()).activeTrip;
  assert.equal(trip.bentoId, bento);
  assert.equal(trip.charmId, 'notebook');
  assert.equal(trip.durationHours, 6);
  assert.equal(trip.townId, 'riverbend');
  await shot('leaving');
  await page.waitForFunction(() => window.journeyDraws.some(d => d.file.startsWith('xiaoju-') && d.args[0] === 2 * d.args[2]));
  await shot(weather + '-jump');
  await wait('letter_unseal');
  const draws = await page.evaluate(() => window.journeyDraws);
  assert.equal(draws.some(d => d.file === 'xiaoju-raincoat.webp'), ['rain','snow'].includes(weather));
  const sprite = ['rain','snow'].includes(weather) ? 'xiaoju-raincoat.webp' : 'xiaoju-sendoff.webp';
  const pickup = draws.findIndex(d => d.file === sprite);
  assert.ok(pickup > 0 && draws.slice(0,pickup).some(d => d.file === 'wrap-cloth.webp'));
  assert.ok(!draws.slice(pickup).some(d => d.file === 'wrap-cloth.webp'), '装进挎包后桌面不应再绘制蓝布');
  let yard;
  let yardMatrix;
  const steps = [];
  for (const {file, args: a, matrix} of draws) {
    if (file === 'open-courtyard-gate.webp') { yard = a; yardMatrix = matrix; }
    if (!yard || file !== sprite) continue;
    if (a[1] % a[2] !== 0) {
      const step = steps.at(-1);
      step.legPieces = (step.legPieces || 0) + 1;
      // 从晴/雨图集实际读取的六个承重姿态爪垫像素，投回石板坐标。
      const pads = weather === 'clear' ? [[20,97],[20,96],[19,94],[38,95],[38,96],[38,97]]
        : [[18,96],[18,95],[18,94],[37,95],[37,96],[38,97]];
      const phase = (step.pose - 4) % 8, far = step.pose >= 12;
      if (phase >= 1 && phase <= 3) {
        const [px,py] = pads[phase - 1 + (far ? 3 : 0)];
        // 两只爪的测量点分别位于第一、第二块网格的右边缘。
        if (step.legPieces === (far ? 3 : 1)) {
          const tx = a[4] + a[6] * px / 112, ty = (py - a[1] % a[2]) * a[6] / 112;
          step.rear = [((matrix[0]*tx + matrix[2]*ty + matrix[4] - yardMatrix[4]) / yardMatrix[0] - yard[0])/yard[2],
            ((matrix[1]*tx + matrix[3]*ty + matrix[5] - yardMatrix[5]) / yardMatrix[3] - yard[1])/yard[3]];
        }
      }
      // 承重爪的对侧应已向腹下收回，核对原画爪尖在渲染后的位置。
      if (phase === 2 && step.legPieces === (far ? 1 : 3)) {
        const px = far ? 18 : weather === 'clear' ? 43 : 41;
        const py = far ? 93 : weather === 'clear' ? 96 : 95;
        const tx = a[4] + a[6] * px / 112, ty = (py - a[1] % a[2]) * a[6] / 112;
        const ux = (matrix[0]*tx + matrix[2]*ty + matrix[4] - yardMatrix[4])/yardMatrix[0];
        const uy = (matrix[1]*tx + matrix[3]*ty + matrix[5] - yardMatrix[5])/yardMatrix[3];
        step.tuck = [(ux-tx)/a[6], (uy-step.top)/a[6] - py/112];
      }
      const x = a[4] + a[6] / 2, y = (.91 - (a[1] % a[2]) / a[2]) * a[6];
      const screenX = matrix[0] * x + matrix[2] * y + matrix[4];
      const screenY = matrix[1] * x + matrix[3] * y + matrix[5];
      steps.at(-1).paw = [((screenX - yardMatrix[4]) / yardMatrix[0] - yard[0]) / yard[2],
        ((screenY - yardMatrix[5]) / yardMatrix[3] - yard[1]) / yard[3]];
      continue;
    }
    steps.push({
      u: (a[4] + a[6] / 2 - yard[0]) / yard[2],
      v: (a[5] + (a[3] < a[2] ? a[6] : a[7]) * .91 - yard[1]) / yard[3],
      top: a[5], tilt: matrix[1] / yardMatrix[3], pose: a[3] < a[2] ? 4 + a[0] / a[2] + 6 * (a[1] / a[2] - 4) : a[0] / a[2] + 3 * a[1] / a[2], size: a[6], view: yard[2],
    });
  }
  const pickupSize = draws[pickup].args[6];
  assert.ok(Math.abs(steps[0].size / pickupSize - 1) < .05, '切到台阶时保持装包近景尺寸');
  const firstStep = steps.findIndex(p => p.pose >= 4);
  assert.ok(firstStep > 0 && steps.slice(0,firstStep + 1).every(p => p.size >= pickupSize * .95 &&
    Math.abs(p.view - steps[0].view) < 1), '腾空、落地与第一步均保持近景');
  const pull = steps.slice(firstStep);
  assert.ok(pull.at(-1).view < pull[0].view * .6 && pull.every((p,i) => !i || p.view <= pull[i-1].view + .01),
    '走上石板路之后连续拉远');
  for (let i = 1; i < pull.length; i++) {
    const prev = pull[i-1], next = pull[i];
    // 支撑点在交接期间也应连续，不能在相邻两格直接跳去下一个落点。
    if (prev.pose === next.pose || next.pose === 4 + (prev.pose - 3) % 16)
      assert.ok(Math.hypot(prev.paw[0]-next.paw[0], prev.paw[1]-next.paw[1]) < .040, '平滑交接支撑点');

  }
  assert.ok(pull.some(p => p.tilt > .04) && pull.some(p => p.tilt < -.04),
    '短跑中肩胯随左右换脚轮流承重');
  assert.ok(steps.slice(0, firstStep).every(p => Math.abs(p.tilt) < .0001), '起跳落地不提前摆胯');
  const grips = [];
  for (const step of pull) {
    if (!step.rear) continue;
    const prev = grips.at(-1);
    if (!prev || prev.far !== (step.pose >= 12)) grips.push({far: step.pose >= 12, first: step, last: step});
    else prev.last = step;
  }
  assert.equal(grips.length, 6, '有六次交替后爪支撑');
  for (const {first,last} of grips) {
    assert.ok(last.v > first.v + .001, '后爪支撑时身体已向前');
    assert.ok(Math.hypot(first.rear[0]-last.rear[0],first.rear[1]-last.rear[1]) < .0002, '蹬地期间爪垫留在同一块石板');
  }
  for (const far of [false,true]) {
    assert.ok(pull.some(p => (p.pose >= 12) === far && p.tuck && p.tuck[0] > .01 && p.tuck[1] < -.025),
      '另一只爪承重时，离地爪向前上方收回');
  }
  const changes = pull.map(p => p.pose).filter((p,i) => !i || p !== pull[i-1].pose);
  const phaseTravel = changes.slice(1).reduce((sum,p,i) => sum + (p - changes[i] + 16) % 16, 0);
  assert.ok(changes.every(p => p >= 4 && p < 20) && changes.length >= 24 && phaseTravel >= 44 && phaseTravel <= 47,
    '三个跑动周期依次经过换脚中间姿势');
  assert.ok(pull.every((p,i) => !i || p.v >= pull[i-1].v - .000001), '躯干连续向院门前进');
  assert.ok(steps.some(p => p.pose === 2 && p.v < .41), '有离开门槛的腾空姿态');
  assert.ok(steps.some(p => p.pose === 3 && Math.abs(p.v - .487) < .008), '爪子着地在阶下石板');
  assert.ok(steps.some(p => p.v > .675 && p.v < .705 && p.u > .55 && p.u < .70), '穿过两扇院门之间');
  assert.ok(steps.at(-1).v > .71 && steps.at(-1).v < .80, '穿门后在第一段石板路收镜');
  await shot('returned');
  if (capture) {
    const frames = await page.evaluate(() => window.sendoffFrames);
    assert.ok(frames.length > 12, '送行动作必须能连续观察');
    await writeFile(resolve(tmpdir(), 'mvl-sendoff-frames.json'), JSON.stringify(frames));
  }
  assert.equal((await state()).historyTrips[0].tripId, trip.tripId);
  await tap('letter_unseal');
  await page.waitForTimeout(550);
  await shot('home-letter');
  await click('letter_next');
  while (await has('letter_next')) await click('letter_next');
  await click('letter_reply_1');
  await click('letter_finish_back');
  assert.equal(await page.evaluate(() => window.__MVL_PILOT__.getScreen()), 'courtyard');
});
