'use strict';

// npm run build 后执行。以真实触点操作，读本地存档核对结果，保持正式计时速度。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('@playwright/test');

const out = path.join(__dirname, 'artifacts', 'bay');
const html = path.join(__dirname, 'play.html');

// 只录制游戏画布，无需安装 FFmpeg。先让浏览器实际解码，再交付录像。
async function record(page) {
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const stream = canvas.captureStream(30);
    const mimeType = ['video/mp4;codecs=avc1.42001f', 'video/webm;codecs=vp8']
      .find(type => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond: 5500000});
    const chunks = [];
    recorder.ondataavailable = event => chunks.push(event.data);
    window.finishCapture = () => new Promise((resolve, reject) => {
      recorder.onerror = reject;
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        const file = new Blob(chunks, {type: recorder.mimeType});
        const video = document.createElement('video');
        video.onerror = () => reject(new Error('无法播放本次录像'));
        video.onloadeddata = () => {
          URL.revokeObjectURL(video.src);
          const reader = new FileReader();
          reader.onload = () => resolve({
            size: [video.videoWidth, video.videoHeight],
            ext: file.type.includes('mp4') ? 'mp4' : 'webm',
            data: reader.result.split(',')[1]
          });
          reader.readAsDataURL(file);
        };
        video.src = URL.createObjectURL(file);
      };
      recorder.stop();
    });
    recorder.start();
  });
}

async function verify(browser, url, width, height, scenario = 'base') {
  const errors = [];
  const context = await browser.newContext({
    viewport: {width, height}, hasTouch: true, isMobile: true, deviceScaleFactor: 2
  });
  context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  let page = await context.newPage();
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('quiz-ticket-v1')));
  const read = async () => (await save()).bay;
  const wait = phase => page.waitForFunction(name =>
    JSON.parse(localStorage.getItem('quiz-ticket-v1'))?.bay?.phase === name,
    phase, {timeout: 12000});
  const shot = name => page.screenshot({path: path.join(out, width+'-'+name+'.png')});
  const button = id => page.locator('[data-action="'+id+'"]').first();
  async function tap(id) {
    const box = await button(id).boundingBox({timeout: 3500});
    assert.ok(box && box.width >= 24 && box.height >= 24 &&
      box.x >= -1 && box.x+box.width <= width+1 && box.y >= -1 && box.y+box.height <= height+1,
      width+' / '+id+' 触区异常 '+JSON.stringify(box));
    await page.touchscreen.tap(box.x+box.width/2, box.y+box.height/2);
  }
  async function answer(correct, delay = 250) {
    await wait('quiz');
    const before = await read();
    assert.equal(before.paused, false);
    await page.waitForTimeout(delay);
    const {answer: solution, hidden = []} = before.question;
    const index = correct ? solution : [0,1,2,3].find(i => i !== solution && !hidden.includes(i));
    await tap('opt'+index);
    await wait('feedback');
    const result = await read();
    assert.equal(result.picked, index);
    assert.deepEqual(result.results, [...before.results, correct]);
  }
  async function saveMovie(name) {
    const capture = await page.evaluate(() => window.finishCapture());
    assert.deepEqual(capture.size, [width*2, height*2]);
    const file = path.join(out, name+'.'+capture.ext);
    fs.writeFileSync(file, Buffer.from(capture.data, 'base64'));
    console.log('实速无声录像', file);
  }
  // node verify-bay.js --places。沿途每次舍 3 取 2，避开道具，单独验证地点。
  async function placeRun(movie) {
    const names = {2:'小鸭湾', 6:'风帆港', 10:'鲸鱼湾'};
    const visits = {};
    async function stop(to, tag) {
      // 小屏在鲸宝宝还没靠岸时已经再掷，不能被追船挡住。
      if (to !== 12 || movie) await tap('roll');
      await wait('choose');
      const choice = await read();
      assert.deepEqual(choice.dice, [2, 3]);
      assert.equal(choice.routes[0].to, to);
      assert.deepEqual(choice.visits, visits);
      if (names[to]) {
        assert.ok((await button('route0').textContent()).includes(names[to]), '选科没显示'+names[to]);
        if (to === 6 || to === 10) assert.match(await button('route0').textContent(), /鲸宝宝.*追/);
      }
      await page.waitForTimeout(movie ? 1200 : 320);
      if (names[to]) await shot(tag+'-choice');
      await tap('route0');
      await answer(true, movie ? 1150 : 250);
      await answer(true, movie ? 1150 : 250);
      if (to === 10 && !movie) await record(page);
      await wait('walking');
      const moving = await read();
      assert.deepEqual(moving.visits, visits, '落地前不应登记到访');
      assert.equal(moving.sail, choice.sail);
      await wait(to === 12 ? 'finish' : 'ready');
      const landed = await read();
      assert.equal(landed.pos, to);
      assert.equal(landed.reward, null);
      assert.equal(landed.sail, to < 6 ? null : to < 10 ? 'waiting' : 'chased');
      if (names[to]) visits[to] = (visits[to] || 0) + 1;
      assert.deepEqual(landed.visits, visits);
      if (to === 10) {
        assert.match(await page.locator('#status').textContent(), /鲸宝宝追上红帆船/);
        if (!movie) {
          await tap('roll');
          await wait('rolling');
        }
        await page.waitForTimeout(140);
        await shot('chase');
        await page.waitForTimeout(1020);
      } else await page.waitForTimeout(movie ? 1350 : 450);
      if (names[to] || to === 12) await shot(tag);
      if (to === 10 && !movie) await saveMovie('chase');
    }
    const route = [2, 4, 6, 8, 10, 12];
    for (const to of route) await stop(to, 'place-'+(to === 12 ? 'finish' : to));
    assert.deepEqual((await read()).stops, route);
    await tap('again');
    await wait('ready');
    const next = await read();
    assert.equal(next.trip, 1);
    assert.equal(next.pos, 0);
    assert.equal(next.sail, null);
    assert.deepEqual(next.visits, visits);
    await page.waitForTimeout(movie ? 1100 : 400);
    await shot('place-again');
    await stop(2, 'place-revisit');
    assert.deepEqual((await read()).visits, {2:2, 6:1, 10:1});
    if (movie) await saveMovie('places');
    assert.deepEqual(errors, []);
    console.log(width+'×'+height, '三处地点选科、升帆和追船、到校重开和再次到访小鸭湾通过');
  }
  async function rewardRun(movie) {
    const linger = ms => page.waitForTimeout(movie ? ms : 280);
    async function roll(expected) {
      await tap('roll');
      await wait('choose');
      const state = await read();
      assert.deepEqual(state.dice, expected);
      assert.equal(await page.locator('[data-action^="route"]').count(), expected.length);
      await linger(1200);
      return state;
    }
    async function clearRound() {
      await answer(true, movie ? 1250 : 260);
      await answer(true, movie ? 1300 : 260);
      await wait('walking');
    }
    async function reopen(action) {
      const before = await read();
      await page.close();
      page = await context.newPage();
      await page.goto(url);
      await button(action).waitFor();
      assert.deepEqual(await read(), before);
    }

    const first = await roll([1, 3]);
    assert.equal(first.trip, 0);
    assert.equal(first.reward, null);
    assert.match(await button('route0').textContent(), /冲刺鞋/);
    await shot('reward-choice');
    // 同时验证底部按键和第一格的实际桥面触点。
    if (movie) await tap('route0');
    else await page.touchscreen.tap(134, 373);
    await wait('quiz');
    assert.equal((await read()).target.to, 1);
    await clearRound();
    assert.equal((await read()).reward, null);
    await wait('ready');
    assert.equal((await read()).reward, 'shoe');
    await linger(950);
    await shot('earned');
    if (!movie) await reopen('roll');

    const second = await roll([1, 2]);
    assert.equal(second.pos, 1);
    await shot('boost-choice');
    await tap('route0');
    await clearRound();
    const walking = await read();
    assert.equal(walking.pos, 1);
    assert.equal(walking.target.to, 2);
    assert.equal(walking.landing, 5);
    await page.waitForTimeout(390);
    await shot('sprint');
    await wait('ready');
    const landed = await read();
    assert.deepEqual(landed.stops, [1, 5]);
    assert.equal(landed.reward, 'lucky');
    assert.equal(landed.sprintSteps, 3);
    await linger(850);
    await shot('boosted');

    const lucky = await roll([1, 2, 3]);
    assert.equal(new Set(lucky.routes.map(r => r.subject)).size, 3);
    if (!movie) await reopen('route2');
    await shot('lucky');
    await tap('route2');
    await wait('quiz');
    assert.deepEqual((await read()).target, lucky.routes[2]);
    // 记下普通四选一的四个原触点，稍后直接点被二选一卡禁用的两处。
    const slots = await Promise.all([0,1,2,3].map(i => button('opt'+i).boundingBox()));
    await clearRound();
    await wait('ready');
    assert.equal((await read()).reward, null);
    await linger(850);

    const fourth = await roll([1, 3]);
    assert.equal(fourth.pos, 8);
    assert.match(await button('route0').textContent(), /二选一/);
    await shot('half-choice');
    await tap('route0');
    await clearRound();
    await wait('ready');
    assert.equal((await read()).reward, 'half');
    await linger(850);
    if (!movie) await reopen('roll');

    const fifth = await roll([2, 3]);
    assert.equal(fifth.pos, 9);
    await tap('route1');
    for (let n=0; n<2; ++n) {
      await wait('quiz');
      const before = await read();
      const {hidden, answer: correct} = before.question;
      assert.equal(before.reward, 'half');
      assert.equal(new Set(hidden).size, 2);
      assert.ok(!hidden.includes(correct));
      assert.equal(await page.locator('[data-action^="opt"]').count(), 2);
      await page.waitForTimeout(250);
      if (!n) await shot('half');
      if (!movie) {
        for (const index of hidden) {
          assert.equal(await button('opt'+index).count(), 0);
          const slot = slots[index];
          await page.touchscreen.tap(slot.x+slot.width/2, slot.y+slot.height/2);
          await page.keyboard.press(String(index+1));
          await page.keyboard.press('abcd'[index]);
          assert.deepEqual(await read(), before, '禁用项不得触发作答或换题');
        }
        for (const index of [0,1,2,3].filter(i => !hidden.includes(i))) {
          assert.deepEqual(await button('opt'+index).boundingBox(), slots[index]);
        }
      }
      await answer(true, movie ? 1100 : 160);
    }
    await wait('finish');
    const finish = await read();
    assert.deepEqual(finish.stops, [1, 5, 8, 9, 12]);
    assert.equal(finish.sprintSteps, 3);
    assert.equal(finish.reward, null);
    await linger(1100);
    await shot('finish');
    if (movie) await saveMovie('rewards');
    await tap('again');
    const next = await read();
    assert.equal(next.trip, 1);
    assert.equal(next.pos, 0);
    assert.equal(next.sprintSteps, 0);
    assert.equal(next.reward, null);
    assert.deepEqual(next.history,finish.history);
    await roll([1, 3]);
    assert.match(await button('route0').textContent(), /幸运/);
    assert.deepEqual(errors, []);
    console.log(width+'×'+height, '三种奖励顺序生效，触摸第三条路，二选一过关，再开轮换通过');
  }
  try {
    if (scenario !== 'base') await context.addInitScript(places => {
      // 只复现选路时的骰子组合，仍让游戏自己抽题和打乱选项。
      const random=Math.random;
      Math.random=()=>{
        const bay=JSON.parse(localStorage.getItem('quiz-ticket-v1'))?.bay;
        if(!bay||bay.phase==='ready')return places || bay?.pos===9 ? 0.99 : 0.42;
        return random();
      };
    }, scenario === 'places');
    await page.goto(url);
    await button('roll').waitFor();
    assert.deepEqual(await page.evaluate(() => [
      innerWidth, innerHeight, document.documentElement.scrollWidth, document.documentElement.scrollHeight
    ]), [width, height, width, height]);
    const movie = width === 390;
    if (movie) await record(page);
    await page.waitForTimeout(800);
    if (scenario === 'places') {
      await placeRun(movie);
      return;
    }
    if (scenario === 'rewards') {
      await rewardRun(movie);
      return;
    }
    await shot('ready');
    await tap('roll');
    await wait('choose');
    const first = await read();
    assert.notEqual(first.routes[0].subject, first.routes[1].subject);
    assert.ok(first.dice[0] < first.dice[1]);
    await page.waitForTimeout(650);
    await shot('choose');
    await tap('route1');
    await wait('quiz');
    assert.deepEqual((await read()).target, first.routes[1]);
    await page.waitForTimeout(280);
    await shot('quiz');
    await answer(true, 1150);
    await shot('right');
    await answer(true, 1400);
    await wait('walking');
    await page.waitForTimeout(180);
    await shot('walking');
    await wait('ready');
    const landing = await read();
    assert.equal(landing.pos, first.routes[1].to);
    assert.deepEqual(landing.stops, [landing.pos]);
    const log = (await save()).bayLog;
    assert.ok(log.firstStop && !log.secondRoll);
    await page.waitForTimeout(550);
    await shot('landed');
    await tap('roll');
    await wait('choose');
    const second = await read();
    const secondRoll = (await save()).bayLog.secondRoll;
    assert.ok(secondRoll.at > log.firstStop.at && secondRoll.session === log.firstStop.session);
    await page.waitForTimeout(800);
    await shot('again');
    if (movie) await saveMovie('round');

    // 同一个 HTTP 地址，关闭页面、重新打开。再在答题中刷新，续答不能重抽。
    await page.close();
    page = await context.newPage();
    await page.goto(url);
    await button('route0').waitFor();
    assert.deepEqual((await read()).routes, second.routes);
    assert.equal((await read()).pos, landing.pos);
    await tap('route0');
    await wait('quiz');
    const next = await read();
    assert.deepEqual(next.target, second.routes[0]);
    await tap('pause');
    await button('resume').waitFor();
    await shot('pause');
    const paused = await read();
    assert.equal(paused.paused, true);
    await page.waitForTimeout(450);
    await tap('resume');
    await button('opt'+next.question.answer).waitFor();
    assert.equal((await read()).paused, false);
    await page.reload();
    await button('resume').waitFor();
    const reopened = await read();
    assert.equal(reopened.paused, true);
    assert.deepEqual(reopened.question, next.question);
    assert.deepEqual(reopened.results, []);
    await tap('resume');
    await answer(false);
    await shot('wrong');
    if (width === 320) {
      await wait('quiz');
      await wait('feedback');
      assert.equal((await read()).picked, -1);
      await shot('timeout');
    } else {
      await answer(false);
    }
    await wait('failed');
    await shot('failed');
    assert.equal((await read()).pos, landing.pos);
    await tap('retry');
    await wait('quiz');
    const retry = await read();
    assert.notEqual(retry.question.text, next.question.text);
    assert.deepEqual(retry.target, next.target);
    assert.deepEqual(retry.results, []);
    await answer(false);
    await answer(false);
    await wait('failed');
    await tap('choose');
    await wait('choose');
    assert.deepEqual((await read()).routes, second.routes);
    await tap('route1');
    await wait('quiz');
    assert.deepEqual((await read()).target, second.routes[1]);
    await answer(true);
    await answer(true);
    await wait('ready');
    assert.deepEqual((await read()).stops, [landing.pos, second.routes[1].to]);
    assert.deepEqual(errors, []);
    console.log(width+'×'+height, '首轮', first.routes[1], '次轮重试', second.routes[0],
      '换路通过', second.routes[1], '暂停、关页重开和刷新均通过');
  } finally {
    await context.close();
  }
}

async function main() {
  fs.mkdirSync(out, {recursive:true});
  const server = http.createServer((req, res) => {
    if (req.url !== '/play.html') {res.writeHead(404);res.end();return;}
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    fs.createReadStream(html).pipe(res);
  });
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const url = 'http://127.0.0.1:'+server.address().port+'/play.html';
    const scenarios = process.argv.includes('--places') ? ['places'] : ['base', 'rewards'];
    for (const scenario of scenarios) {
      await verify(browser, url, 390, 844, scenario);
      await verify(browser, url, 320, 568, scenario);
    }
  } finally {
    server.close();
    await browser.close();
  }
}
main().catch(e => {console.error(e);process.exitCode=1;});
