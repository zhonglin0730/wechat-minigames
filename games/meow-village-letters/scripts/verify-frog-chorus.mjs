import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('frog-chorus', async ({base,page,width,state,wait,check,click,shot}) => {
  const origin = process.argv[2] || base;
  // 读取真正提交给画布与音频上下文的反馈，保留游戏自己的输入和计时。
  await page.addInitScript(() => {
    const probe = window.chorusProbe = {pressed:null, frames:[], voices:[], earlyHint:false, pondDrawn:false};
    window.addEventListener('pointerdown', () => { probe.pressed = performance.now(); }, true);
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
      if (this.canvas.id === 'game' && text === '刚才早了，等白圈碰到叶沿再拍。') probe.earlyHint=true;
      if (this.canvas.id === 'game' && probe.pressed !== null && ['正合拍','早了半步','慢了半步'].includes(text)) {
        probe.frames.push(performance.now() - probe.pressed);
        probe.pressed = null;
      }
      return fillText.call(this,text,...args);
    };
    const drawImage=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args) {
      const result=drawImage.call(this,image,...args);
      if (this.canvas.id==='game' && image.src?.endsWith('/island-lotus.webp')) probe.pondDrawn=true;
      return result;
    };
    const schedule = AudioParam.prototype.setValueAtTime;
    const ramp = AudioParam.prototype.linearRampToValueAtTime;
    let voiceOnset=null;
    probe.attacks=[];
    AudioParam.prototype.setValueAtTime = function(value,time) {
      const voice = [196,246.94,293.66].findIndex(pitch => Math.abs(pitch * 1.25 - value) < .01);
      if (voice >= 0) {
        probe.voices.push(voice + 1);
        voiceOnset=time;
      }
      return schedule.call(this,value,time);
    };
    AudioParam.prototype.linearRampToValueAtTime = function(value,time) {
      if (voiceOnset!==null) {
        probe.attacks.push((time-voiceOnset)*1000);
        voiceOnset=null;
      }
      return ramp.call(this,value,time);
    };
  });
  let resumePond;
  const gate=new Promise(resolve=>{resumePond=resolve;});
  const pondRoute='**/island-lotus.webp';
  await page.route(pondRoute,async route=>{await gate; await route.continue();});
  const backgroundPixel=()=>page.evaluate(()=>{
    const canvas=document.querySelector('#game');
    return Array.from(canvas.getContext('2d').getImageData(Math.floor(canvas.width*.04),Math.floor(canvas.height*.44),1,1).data);
  });
  const pondGreen=[33,69,56,255];
  try {
    await page.goto(origin + '/?island=lotus&play=chorus',{waitUntil:'domcontentloaded'});
    await wait('chorus_start');
    assert.equal(await page.evaluate(()=>window.chorusProbe.pondDrawn),false);
    assert.deepEqual(await backgroundPixel(),pondGreen,'荷塘尚未解码时应画深绿色塘面');
    // 故意挂起图片请求时，页面级截图可能等待字体就绪；直接保留这一帧画布。
    await check();
    const png=await page.locator('#game').evaluate(canvas=>canvas.toDataURL('image/png').split(',')[1]);
    await writeFile(new URL('../artifacts/frog-chorus/'+width+'-pond-loading.png',import.meta.url),Buffer.from(png,'base64'));
  } finally {
    resumePond();
  }
  await page.waitForFunction(() => window.__MVL_ASSETS_READY__);
  await page.waitForFunction(()=>window.chorusProbe.pondDrawn);
  assert.notDeepEqual(await backgroundPixel(),pondGreen,'原画解码后应覆盖垫色');
  await page.unroute(pondRoute);
  const snapshot = () => page.evaluate(() => window.__MVL_PILOT__.getFrogChorus());
  assert.equal((await snapshot()).phase,'ready');
  if (width === 320) {
    // 从正常存档的设置静音、减少动态，再从码头买票上岛。
    await page.goto(origin + '/?hour=14&weather=rain');
    await click('title_open_settings');
    await click('set_toggle_sfx');
    await click('set_toggle_motion');
    await click('close_settings_modal');
    await click('title_enter_game');
    await click('nav_map');
    if (await page.evaluate(() => window.__MVL_PILOT__.getButtons().some(b => b.id === 'welcome_together'))) {
      await click('welcome_together');
      await click('scenic_to_map');
    }
    await click('map_town_breezeport');
    await click('map_go_town');
    await click('scenic_spot_bp_pier');
    await click('pier_buy_ticket');
    await click('pier_board');
    await click('island_frog_chorus');
    assert.equal((await state()).settings.muted,true);
    assert.equal((await state()).settings.reducedMotion,true);
  }
  await shot('pond');
  const visit = (await state()).world.islands.day.visits;
  await click('chorus_start');
  await wait('chorus_beat');
  await check();
  const b = await page.evaluate(() => window.__MVL_PILOT__.getButtons().find(b => b.id === 'chorus_beat'));
  const canvas = await page.locator('#game').boundingBox();
  const point = {x:canvas.x + b.x + b.w * .91,y:canvas.y + b.y + b.h / 2};
  const touch = width === 320 ? await page.context().newCDPSession(page) : null;
  if (touch) await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true});
  else await page.mouse.move(point.x,point.y);
  const press = () => touch ? touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]}) : page.mouse.down();
  const release = () => touch ? touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}) : page.mouse.up();
  await press();
  await page.waitForFunction(()=>window.chorusProbe.earlyHint);
  assert.equal((await snapshot()).phraseResults.length,0);
  assert.notEqual((await snapshot()).lastTapTime,null);
  assert.equal((await snapshot()).phase,'playing');
  await shot('early-hint');
  await release();
  await page.waitForFunction(() => {
    const s = window.__MVL_PILOT__.getFrogChorus();
    return s.ripple > .40 && s.ripple < .85;
  });
  await shot('ripple');
  await page.waitForFunction(() => window.__MVL_PILOT__.getFrogChorus().attempt >= 2);
  assert.equal((await snapshot()).phrase,0);

  // 真实按下后握住直到下一句开始，验证松手不补算一拍。
  const expected = ['early','perfect','late'];
  for (const [phrase,offset] of [-.142,-.015,.101].entries()) {
    await page.waitForFunction(({phrase,offset}) => {
      const s = window.__MVL_PILOT__.getFrogChorus();
      return s.phase === 'playing' && s.phrase === phrase && s.time >= s.targetTime + offset
        && s.time < s.targetTime + offset + .05;
    },{phrase,offset});
    await press();
    const s = await snapshot();
    assert.equal(s.phase,'feedback');
    assert.equal(s.result,expected[phrase], '第'+(phrase+1)+'句，偏差 '+(s.time-s.targetTime));
    if (phrase === 1) await shot('beat');
    await page.waitForFunction(() => window.__MVL_PILOT__.getFrogChorus().phase !== 'feedback');
    await release();
    assert.equal((await snapshot()).phraseResults.length,phrase+1);
  }
  await wait('chorus_replay');
  await shot('stamp');
  assert.deepEqual((await snapshot()).phraseResults,expected);
  const islands = (await state()).world.islands;
  assert.equal(islands.lotusChorusStamp,true);
  assert.deepEqual(islands.stories,['island_lotus']);
  const metrics = await page.evaluate(() => window.chorusProbe);
  assert.deepEqual(metrics.voices,width === 320 ? [] : [1,2,1,2,3,1,2,3,1,2,3]);
  assert.equal(metrics.frames.length,3);
  assert.equal(metrics.attacks.length,metrics.voices.length);
  assert.ok(metrics.attacks.every(ms=>ms>=0 && ms<9),'蛙声第一音节须清晰起拍');
  console.log(width+'px · 指针按下到首次绘制判定 '+metrics.frames.map(ms=>ms.toFixed(1)+' ms').join(' / '));
  if (touch) await touch.send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await click('chorus_replay');
  assert.equal((await snapshot()).phase,'playing');
  assert.deepEqual((await snapshot()).phraseResults,[]);
  await click('chorus_back');
  await page.waitForFunction(label=>window.__MVL_PILOT__.getButtons().some(b=>b.id==='island_story' && b.label===label),'看荷叶印');
  await shot('shore-stamp');
  const stamped=await state();
  await click('island_story');await shot('shore-entry');await click('island_story_close');
  assert.deepEqual((await state()).world.inventory,stamped.world.inventory);
  await click('island_frog_chorus');
  assert.equal((await snapshot()).phase,'ready');
  assert.equal((await state()).world.islands.day.visits,visit);
  await click('chorus_back');
  await click('island_return');
  await click('scenic_spot_bp_pier');
  await click('pier_journal');
  await shot('journal');
});
