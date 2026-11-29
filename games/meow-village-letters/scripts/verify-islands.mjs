import assert from 'node:assert/strict';
import { runCanvasChecks } from './browser-canvas-checks.mjs';

await runCanvasChecks('tidal-islands', async ({page, base, width, height, time, click, wait, shot, state}) => {
  const has = id => page.evaluate(id => window.__MVL_PILOT__.getButtons().some(b => b.id === id), id);
  const ready = () => page.waitForFunction(() => window.__MVL_ASSETS_READY__ && window.__MVL_PILOT__?.getButtons().length > 0);
  const port = () => click('scenic_spot_bp_pier');
  const loadDay = async (stamp, weather) => {
    console.log(width + ' · 北京时间 ' + stamp + ' · ' + weather);
    if (page.url() !== 'about:blank') await page.goto(base + '/clock');
    await time(stamp);
    await page.goto(base + '/?weather=' + weather);
    await ready();
  };
  const toMap = async () => {
    if (await has('title_enter_game')) await click('title_enter_game');
    await click('nav_map');
    if (await has('welcome_together')) {
      await click('welcome_together');
      await click('scenic_to_map');
    }
    await wait('map_town_breezeport');
  };
  const toPort = async (checkSign = false) => {
    await click('map_town_breezeport');
    await click('map_go_town');
    if (checkSign) {
      const buttons=await page.evaluate(()=>window.__MVL_PILOT__.getButtons());
      assert.equal(buttons.find(b=>b.id==='town_gather_btn')?.label,'🌿 采黑海带');
      assert.equal(buttons.find(b=>b.id==='town_secret_btn')?.label,'🔒 需防风灯笼');
      await shot('port-labels');
    }
    await port();
  };
  // 等待短时获得反馈消失，让截图记录原画和文案的常态。
  const stableShot = async name => {
    await page.waitForTimeout(3300);
    await shot(name);
  };
  await loadDay('28T08:30:00', 'clear');
  await click('title_open_weather');
  await shot('forecast');
  await click('close_weather_modal');
  await toMap();
  await click('map_town_breezeport');
  await shot('map');
  for (const id of ['snow','coral','tea']) {
    await click('map_mist_' + id);
    await shot('letter-' + id);
    await click('map_close_wind');
  }
  await toPort(true);
  assert.equal(await has('pier_ad_ticket'), false, '新手保护期间可以正常买票');
  await shot('morning-pier');
  const money = (await state()).world.coins;
  await click('pier_buy_ticket');
  assert.equal((await state()).world.coins, money - 40);
  await click('pier_board');
  await wait('island_fish');
  await stableShot('coral');
  await click('island_specialty');
  await page.reload();
  await ready();
  await wait('island_fish');
  let world = (await state()).world;
  assert.equal(world.islands.day.visits, 1);
  assert.equal(world.islands.active.specialty, true);
  await click('island_fish');
  await click('island_story');
  await shot('coral-story');
  await click('island_story_close');
  await click('island_return');
  await click('back_to_courtyard');
  await click('nav_backpack');
  await click('bag_museum_tab');
  const fish = 'island_coral_wrasse';
  for (let i = 0; i < 5 && !await has('museum_donate_' + fish); i++) await click('museum_next');
  await click('museum_donate_' + fish);
  assert.equal((await state()).world.fieldwork.records[fish].donated, true);
  await stableShot('museum');
  await click('museum_island_log');
  await shot('museum-story');
  await click('pier_log_close');
  await wait('museum_close');

  // 经已有设置自愿体验顺风服务。全程均由真实画布触点驱动。
  await loadDay('28T11:20:00', 'clear');
  await click('title_open_settings');
  await click('set_toggle_ad_guard');
  await click('close_settings_modal');
  await toMap();
  await toPort();
  assert.equal(await has('pier_board'), false);
  await stableShot('low-tide');
  await click('pier_ad_speedboat');
  await wait('island_return');
  assert.equal((await state()).world.islands.day.usedSpeedboat, true);
  await click('island_return');
  await port();
  await stableShot('daily-cap');
  assert.equal((await state()).world.islands.day.visits, 2);
  for (const id of ['pier_board','pier_ad_ticket','pier_ad_speedboat']) assert.equal(await has(id), false);

  for (const [stamp, weather, id] of [['29T12:20:00','rain','lotus'], ['30T19:15:00','snow','onsen']]) {
    await loadDay(stamp, weather);
    await toMap();
    await toPort();
    const coins = (await state()).world.coins;
    await click('pier_ad_ticket');
    assert.equal((await state()).world.islands.tickets, 1);
    await click('pier_board');
    await wait('island_return');
    world = (await state()).world;
    assert.equal(world.islands.active.islandId, 'island_' + id);
    assert.equal(world.coins, coins);
    await stableShot(id);
    await click('island_specialty');
    await click('island_fish');
    await click('island_story');
    await click('island_story_close');
    await click('island_return');
  }
  world = (await state()).world;
  assert.equal(world.islands.stories.length, 3);
  assert.equal(Object.keys(world.fieldwork.records).filter(id => id.startsWith('island_')).length, 6);
  console.log(width + '×' + height + ' 三岛采获、读信、博物首捐、顺风船票和退潮快艇通过');
});
