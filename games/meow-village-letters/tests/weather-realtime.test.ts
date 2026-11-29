// 《喵村来信》现实 6 时段 ＋ 杭州实时天气自动化校验
import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_NPC_IDS } from '../src/content/npcs.ts';
import { MeowVillageEngine } from '../src/core/engine.ts';
import {
  buildHangzhouFallbackWeather,
  buildWeatherOverrideSnapshot,
  getBeijingClockParts,
  getPeriodMeta,
  getWeatherEcoBonuses,
  mapWmoCodeToWeather,
  periodToLegacyMood,
  resolveRealTimePeriod,
  type RealTimePeriod,
  type WeatherKind,
} from '../src/core/weather.ts';
import {
  createHangzhouWeatherService,
  parseOpenMeteoHangzhouPayload,
} from '../src/platform/weather-service.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';

function makeStrictMockCtx(): CanvasRenderingContext2D {
  return {
    save() {},
    restore() {},
    clearRect() {},
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    translate() {},
    rotate() {},
    scale() {},
    clip() {},
    setLineDash() {},
    fillText() {},
    drawImage() {},
    measureText: (txt: string) => ({ width: txt.length * 12 } as TextMetrics),
    createLinearGradient: () => ({ addColorStop() {} } as unknown as CanvasGradient),
    createRadialGradient: () => ({ addColorStop() {} } as unknown as CanvasGradient),
  } as unknown as CanvasRenderingContext2D;
}

function makeMemoryStore() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

function rectsOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

test('北京时间 6 时段精确边界（05/09/14/17/19/23点切换）与 legacy mood 兼容映射', () => {
  const expectedByHour: Record<number, RealTimePeriod> = {
    0: 'midnight',
    1: 'midnight',
    2: 'midnight',
    3: 'midnight',
    4: 'midnight',
    5: 'early_morning',
    6: 'early_morning',
    7: 'early_morning',
    8: 'early_morning',
    9: 'noon',
    10: 'noon',
    11: 'noon',
    12: 'noon',
    13: 'noon',
    14: 'afternoon',
    15: 'afternoon',
    16: 'afternoon',
    17: 'dusk',
    18: 'dusk',
    19: 'evening',
    20: 'evening',
    21: 'evening',
    22: 'evening',
    23: 'midnight',
  };

  for (let h = 0; h < 24; h++) {
    const period = resolveRealTimePeriod(h);
    assert.equal(period, expectedByHour[h], `北京时间 ${h} 点时段映射错误`);
    const meta = getPeriodMeta(period);
    assert.ok(meta.label.length >= 2 && meta.icon.length >= 1 && meta.ambiance.length >= 6);
  }

  // 校验 UTC -> 北京时间 UTC+8 换算与边界切换（2026-06-15 00:00 BJT = 2026-06-14 16:00 UTC）
  const baseUtcMs = Date.UTC(2026, 5, 14, 16, 0, 0);
  const boundaryHours = [0, 4, 5, 8, 9, 13, 14, 16, 17, 18, 19, 22, 23];
  for (const h of boundaryHours) {
    const parts = getBeijingClockParts(baseUtcMs + h * 3600 * 1000 + 7 * 60 * 1000);
    assert.equal(parts.dayKey, '2026-06-15');
    assert.equal(parts.hour, h);
    assert.equal(parts.minute, 7);
    assert.equal(parts.timeText, `${String(h).padStart(2, '0')}:07`);
    assert.equal(resolveRealTimePeriod(parts.hour), expectedByHour[h]);
  }

  // periodToLegacyMood 兼容映射
  assert.equal(periodToLegacyMood('early_morning'), 'dawn');
  assert.equal(periodToLegacyMood('dusk'), 'dawn');
  assert.equal(periodToLegacyMood('noon'), 'day');
  assert.equal(periodToLegacyMood('afternoon'), 'day');
  assert.equal(periodToLegacyMood('evening'), 'night');
  assert.equal(periodToLegacyMood('midnight'), 'night');

  // Engine syncMoodToRealTime 与 debugHourOverride 生效
  const engine = new MeowVillageEngine({ nowMs: () => baseUtcMs + 6 * 3600 * 1000 });
  assert.equal(engine.syncMoodToRealTime(), 'early_morning');
  assert.equal(engine.state.settings.mood, 'dawn');
  engine.setDebugHourOverride(21);
  assert.equal(engine.getCurrentTimePeriod(), 'evening');
  assert.equal(engine.state.settings.mood, 'night');
  engine.setDebugHourOverride(null);
  assert.equal(engine.getCurrentTimePeriod(), 'early_morning');
});

test('杭州 WMO 天气码映射、离线推演确定性、6 小时预报完整性与天气服务缓存降级', async () => {
  // 1. WMO 天气码全覆盖校验
  assert.equal(mapWmoCodeToWeather(0).kind, 'clear');
  assert.equal(mapWmoCodeToWeather(1).kind, 'clear');
  assert.equal(mapWmoCodeToWeather(2).kind, 'cloudy');
  assert.equal(mapWmoCodeToWeather(3).kind, 'cloudy');
  assert.equal(mapWmoCodeToWeather(45).kind, 'fog');
  assert.equal(mapWmoCodeToWeather(48).kind, 'fog');
  for (const code of [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]) {
    assert.equal(mapWmoCodeToWeather(code).kind, 'rain', `WMO ${code} 应映射为 rain`);
  }
  for (const code of [71, 73, 75, 77, 85, 86]) {
    assert.equal(mapWmoCodeToWeather(code).kind, 'snow', `WMO ${code} 应映射为 snow`);
  }
  assert.equal(mapWmoCodeToWeather(999).kind, 'cloudy');

  // 2. 离线推演确定性与 6 小时预报数组完整性
  const ts = Date.UTC(2026, 6, 18, 6, 30, 0); // 北京时间 14:30
  const s1 = buildHangzhouFallbackWeather(ts);
  const s2 = buildHangzhouFallbackWeather(ts);
  assert.deepEqual(s1, s2, '同一时间戳离线推演必须完全确定');
  assert.equal(s1.city, '杭州');
  assert.equal(s1.source, 'fallback');
  assert.equal(s1.hourly.length, 6, '未来预报必须恰好包含 6 小时');
  const startHour = getBeijingClockParts(ts).hour;
  for (let i = 0; i < 6; i++) {
    const pt = s1.hourly[i];
    assert.equal(pt.hour, (startHour + i + 1) % 24);
    assert.equal(pt.label, `${String(pt.hour).padStart(2, '0')}时`);
    assert.ok(Number.isFinite(pt.tempC) && pt.conditionLabel.length >= 2);
  }

  // 3. Open-Meteo 响应解析 + 30 分钟缓存 + 网络失败无缝降级
  const samplePayload = {
    current: {
      temperature_2m: 18.4,
      apparent_temperature: 17.6,
      relative_humidity_2m: 84,
      weather_code: 61,
    },
    hourly: {
      time: [
        '2026-07-18T14:00',
        '2026-07-18T15:00',
        '2026-07-18T16:00',
        '2026-07-18T17:00',
        '2026-07-18T18:00',
        '2026-07-18T19:00',
        '2026-07-18T20:00',
      ],
      temperature_2m: [18.4, 18.0, 17.5, 17.1, 16.6, 16.2, 15.8],
      weather_code: [61, 61, 51, 3, 2, 2, 0],
    },
  };
  const parsed = parseOpenMeteoHangzhouPayload(samplePayload, ts)!;
  assert.ok(parsed);
  assert.equal(parsed.source, 'live');
  assert.equal(parsed.kind, 'rain');
  assert.equal(parsed.tempC, 18.4);
  assert.equal(parsed.humidityPct, 84);
  assert.equal(parsed.hourly.length, 6);
  assert.equal(parsed.hourly[0].hour, 15);
  assert.equal(parsed.hourly[5].hour, 20);

  let fetchCalls = 0;
  let now = ts;
  const store = makeMemoryStore();
  const svc = createHangzhouWeatherService({
    store,
    nowMs: () => now,
    fetcher: async () => {
      fetchCalls += 1;
      return samplePayload;
    },
  });
  const initSnap = await svc.init();
  assert.equal(initSnap.source, 'live');
  assert.equal(fetchCalls, 1);

  // 10 分钟后非强制刷新应命中 30 分钟缓存
  now += 10 * 60 * 1000;
  const cachedRes = await svc.refresh(false);
  assert.equal(cachedRes.ok, true);
  assert.equal(cachedRes.fromCache, true);
  assert.equal(fetchCalls, 1);

  // 网络失败时无缝降级至杭州离线推演
  const failingSvc = createHangzhouWeatherService({
    store: makeMemoryStore(),
    nowMs: () => now,
    fetcher: async () => {
      throw new Error('network down');
    },
  });
  const failRes = await failingSvc.refresh(true);
  assert.equal(failRes.ok, false);
  assert.equal(failRes.snapshot.source, 'fallback');
  assert.equal(failRes.snapshot.hourly.length, 6);
});

test('3+1 轻度正向生态联动：雨天钓鱼加成、油布小伞雨中彩蛋、夜色风物与 12 位 NPC 应景台词', () => {
  const now = Date.UTC(2026, 5, 15, 4, 0, 0); // 北京时间 12:00 (noon)
  const engine = new MeowVillageEngine({ nowMs: () => now });

  // 1. 生态加成计算（正向绝不惩罚）
  const rainWithUmbrella = getWeatherEcoBonuses('noon', 'rain', true);
  assert.equal(rainWithUmbrella.fishingRareBonusPct, 15);
  assert.equal(rainWithUmbrella.umbrellaRainPaperBonus, 4);
  assert.ok(rainWithUmbrella.items.some((i) => i.id === 'rain_fishing'));
  assert.ok(rainWithUmbrella.items.some((i) => i.id === 'rain_umbrella'));

  const rainNoUmbrella = getWeatherEcoBonuses('noon', 'rain', false);
  assert.equal(rainNoUmbrella.fishingRareBonusPct, 15);
  assert.equal(rainNoUmbrella.umbrellaRainPaperBonus, 0);

  for (const p of ['dusk', 'evening', 'midnight'] as const) {
    const nightEco = getWeatherEcoBonuses(p, 'clear', true);
    assert.ok(nightEco.nightRareBonusPct > 0 && nightEco.nightForageBonusChancePct > 0);
    assert.ok(nightEco.items.some((i) => i.id === 'night_forage'));
  }

  // 2. 雨天钓鱼加成提示，晴天无惩罚
  engine.setWeatherSnapshot(buildWeatherOverrideSnapshot('rain', now));
  const fishRain = engine.castFishing('riverbend', 'good');
  assert.equal(fishRain.ok, true);
  assert.ok(fishRain.message?.includes('细雨垂钓稀货率↑'), `雨天垂钓应带加成提示，实际: ${fishRain.message}`);

  engine.setWeatherSnapshot(buildWeatherOverrideSnapshot('clear', now));
  const fishClear = engine.castFishing('riverbend', 'good');
  assert.equal(fishClear.ok, true);
  assert.equal(fishClear.message?.includes('细雨垂钓稀货率↑'), false);

  // 3. 携带《油布小伞》雨中探险彩蛋（+4 彩纸与暖心旁白）；无伞雨天仍正常完成不惩罚
  engine.restInCourtyard();
  engine.setWeatherSnapshot(buildWeatherOverrideSnapshot('rain', now));
  assert.equal(engine.hasTool('umbrella'), true);
  const expRainUmbrella = engine.goTownExpedition('riverbend');
  assert.equal(expRainUmbrella.ok, true);
  assert.ok(
    expRainUmbrella.report?.toolBonusLine?.includes('伞下暖心彩蛋'),
    `雨天带伞探险应触发伞下暖心彩蛋，实际: ${expRainUmbrella.report?.toolBonusLine}`
  );
  // 已解锁全部故事后对比有伞与无伞的彩纸差值恰好为 +4
  engine.state.world.discoveredStories = [
    'exp_rb_1',
    'exp_rb_2',
    'exp_rb_3',
    'exp_rb_4',
  ];
  engine.restInCourtyard();
  const expRepeatWithUmbrella = engine.goTownExpedition('riverbend');
  assert.equal(expRepeatWithUmbrella.report?.paperGained, 8); // 基础 4 + 油布小伞彩蛋 4

  engine.state.world.ownedTools = engine.state.world.ownedTools.filter((t) => t !== 'umbrella');
  engine.restInCourtyard();
  const expRepeatNoUmbrella = engine.goTownExpedition('riverbend');
  assert.equal(expRepeatNoUmbrella.ok, true);
  assert.equal(expRepeatNoUmbrella.report?.paperGained, 4);

  // 4. 黄昏/晚上/凌晨采集与探险偶遇夜光/星露风物（night_matsutake / wild_honey）
  engine.setDebugHourOverride(21);
  engine.setWeatherSnapshot(buildWeatherOverrideSnapshot('clear', now));
  let hitNightItem = false;
  for (let i = 0; i < 30; i++) {
    engine.restInCourtyard();
    engine.state.world.inventory = {};
    const g = engine.gatherInTown('mistsong');
    if (g.nightBonusItemId === 'night_matsutake' || g.nightBonusItemId === 'wild_honey') {
      hitNightItem = true;
      break;
    }
  }
  assert.equal(hitNightItem, true, '夜色时段多次采集应能偶遇夜光肥松茸或星露蜜露');

  // 5. 12 位 NPC 结合天气与时段的应景闲聊问候
  assert.equal(ALL_NPC_IDS.length, 12);
  const scenarios: Array<{ hour: number; kind: WeatherKind; keyword: string }> = [
    { hour: 21, kind: 'rain', keyword: '油布小伞' },
    { hour: 1, kind: 'snow', keyword: '暖炉' },
    { hour: 6, kind: 'fog', keyword: '雾' },
    { hour: 1, kind: 'clear', keyword: '凌晨' },
    { hour: 18, kind: 'clear', keyword: '晚霞' },
  ];
  for (let idx = 0; idx < ALL_NPC_IDS.length; idx++) {
    const npcId = ALL_NPC_IDS[idx];
    const sc = scenarios[idx % scenarios.length];
    engine.setDebugHourOverride(sc.hour);
    engine.setWeatherSnapshot(buildWeatherOverrideSnapshot(sc.kind, now));
    engine.getNpcBond(npcId).chatCursor = 0;
    const talk = engine.talkToNpc(npcId);
    assert.equal(talk.ok, true);
    assert.ok(
      talk.line.includes(sc.keyword),
      `NPC ${npcId} 在 ${sc.hour}点/${sc.kind} 下应含应景词「${sc.keyword}」，实际: ${talk.line}`
    );
  }
});

test('weather_modal 与全场景新「时间与天气」入口在双视口及异常视口下 >=44×44px、零越界、零重叠', () => {
  const now = Date.UTC(2026, 5, 15, 13, 0, 0); // 北京时间 21:00
  const engine = new MeowVillageEngine({ nowMs: () => now });
  engine.state.tutorialDone = true;
  let refreshCount = 0;
  const app = new PilotAppRenderer(
    engine,
    () => ({
      image: {} as HTMLCanvasElement,
      ctx: makeStrictMockCtx(),
    }),
    {
      onRefreshWeather: (onDone) => {
        refreshCount += 1;
        onDone?.({
          ok: true,
          message: '杭州实况已刷新',
          snapshot: engine.getWeatherSnapshot(),
        });
      },
    }
  );

  // 1. 验证首页/小院/外镇/设置页入口均可打开 weather_modal，刷新与关闭闭环正常
  const entryCases = [
    { screen: 'title_home' as const, btnId: 'title_open_weather' },
    { screen: 'courtyard' as const, btnId: 'open_weather_modal' },
    { screen: 'town_scenic' as const, btnId: 'scenic_open_weather' },
    { screen: 'settings_modal' as const, btnId: 'set_open_weather' },
  ];

  for (const c of entryCases) {
    app.screen = c.screen;
    app.render(makeStrictMockCtx(), 390, 844, 0.5, now);
    const entryBtn = app.getButtons().find((b) => b.id === c.btnId);
    assert.ok(entryBtn, `${c.screen} 应存在「时间与天气」入口按钮 ${c.btnId}`);
    entryBtn.run();
    assert.equal(app.screen, 'weather_modal', `点击 ${c.btnId} 应打开 weather_modal`);
  }

  // 点击刷新与关闭按钮
  app.screen = 'weather_modal';
  app.render(makeStrictMockCtx(), 390, 844, 0.5, now);
  const refreshBtn = app.getButtons().find((b) => b.id === 'weather_refresh_btn');
  const closeBtn = app.getButtons().find((b) => b.id === 'close_weather_modal');
  assert.ok(refreshBtn && closeBtn, 'weather_modal 应包含刷新与关闭按钮');
  refreshBtn.run();
  assert.equal(refreshCount, 1, '点击刷新按钮应触发 onRefreshWeather 回调');
  closeBtn.run();
  assert.notEqual(app.screen, 'weather_modal', '点击关闭按钮应退出 weather_modal');

  // 2. 双标准视口 + 异常窄/矮视口校验 >= 44x44px、零越界、弹窗按钮零重叠
  const viewports: Array<readonly [number, number]> = [
    [390, 844],
    [320, 568],
    [360, 640],
    [320, 520],
    [430, 932],
  ];
  const checkScreens = ['title_home', 'courtyard', 'world_map', 'town_scenic', 'weather_modal'] as const;
  const allPeriods = [6, 12, 15, 18, 21, 1];
  const allWeathers: WeatherKind[] = ['clear', 'cloudy', 'fog', 'rain', 'snow'];

  for (const [w, h] of viewports) {
    for (let idx = 0; idx < allPeriods.length; idx++) {
      engine.setDebugHourOverride(allPeriods[idx]);
      engine.setWeatherSnapshot(buildWeatherOverrideSnapshot(allWeathers[idx % allWeathers.length], now));
      for (const sc of checkScreens) {
        app.screen = sc;
        app.render(makeStrictMockCtx(), w, h, 0.4 + idx * 0.2, now);
        const btns = app.getButtons();
        assert.ok(btns.length > 0, `${sc} @ ${w}x${h} 应存在交互按钮`);
        for (const b of btns) {
          assert.ok(
            b.rect.w >= 44 && b.rect.h >= 44,
            `${sc}/${b.id} @ ${w}x${h} 热区过小: ${b.rect.w}x${b.rect.h}`
          );
          assert.ok(
            b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
            `${sc}/${b.id} @ ${w}x${h} 越界: ${JSON.stringify(b.rect)}`
          );
        }
        if (sc === 'weather_modal') {
          for (let i = 0; i < btns.length; i++) {
            for (let j = i + 1; j < btns.length; j++) {
              assert.equal(
                rectsOverlap(btns[i].rect, btns[j].rect),
                false,
                `weather_modal @ ${w}x${h} 按钮 ${btns[i].id} 与 ${btns[j].id} 发生重叠`
              );
            }
          }
        }
      }
    }
  }

  // 3. 异常 0 / NaN 视口安全回退检查
  for (const [w, h] of [
    [0, 0],
    [Number.NaN, Number.NaN],
  ] as const) {
    app.screen = 'weather_modal';
    app.render(makeStrictMockCtx(), w, h, 0.5, now);
    const btns = app.getButtons();
    assert.ok(btns.length >= 2, `weather_modal @ ${w}x${h} 异常视口应安全回退并渲染按钮`);
    for (const b of btns) {
      assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `weather_modal/${b.id} @ ${w}x${h} 异常视口热区过小`);
      assert.ok(Number.isFinite(b.rect.x) && Number.isFinite(b.rect.y));
    }
  }
});
