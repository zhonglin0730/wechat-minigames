import test from 'node:test';
import assert from 'node:assert/strict';
import { RIVERBEND_PHOTOS } from '../src/content/catalog.ts';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { loadSaveState, SAVE_STORAGE_KEY } from '../src/platform/storage.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';

test('归家结算与模拟激励视频频控、15分钟安静保护、目录集齐关闭及待恢复奖励幂等', () => {
  let now = Date.UTC(2026, 4, 10, 1, 0, 0);
  const clock = { nowMs: () => now };
  const engine = new MeowVillageEngine(clock);

  engine.selectOrSwitchCat('xiaoju');
  engine.startTrip();
  now += 95_000;
  const firstSettle = engine.settleActiveTrip();
  assert.equal(firstSettle.ok, true);
  assert.equal(engine.state.paperBalance, 80);

  // 造出一趟真实河湾归家记录
  engine.startTrip({ townId: 'riverbend', durationHours: 2 });
  now += 2.1 * 3600 * 1000;
  engine.settleActiveTrip();
  assert.equal(engine.state.paperBalance, 100);

  // 如果时间尚未跨过新手 15 分钟保护期，默认不开放广告（上方已过 2.1h，这里专门验证刚完成教学但未满 15m 的账户）
  const freshNow = Date.UTC(2026, 4, 10, 1, 0, 0);
  let freshTime = freshNow;
  const onboardingEngine = new MeowVillageEngine({ nowMs: () => freshTime });
  onboardingEngine.startTrip();
  freshTime += 95_000;
  onboardingEngine.settleActiveTrip();
  assert.equal(onboardingEngine.canOfferAd('extra_paper').available, false);
  assert.equal(onboardingEngine.canOfferAd('extra_paper').reason, 'onboarding_protection');

  // 原测试主引擎已过 2.1h > 15 分钟，已出安静保护期
  assert.equal(engine.canOfferAd('extra_paper').available, true);

  // 2. 加载失败不计展示次数
  const failRes = engine.performSimulatedAd('extra_paper', 'load_failed');
  assert.equal(failRes.ok, false);
  assert.equal(engine.state.ads.totalShownToday, 0);

  // 3. 模拟写盘失败 -> 推入 pendingAdRecovery -> 启动恢复幂等补发且不超发
  const writeFail = engine.performSimulatedAd('extra_paper', 'completed', {
    adEventId: 'ad_evt_recover_1',
    simulateWriteFailure: true,
  });
  assert.equal(writeFail.ok, false);
  assert.equal(engine.state.pendingAdRecovery.length, 1);
  assert.equal(engine.state.paperBalance, 100);

  const recoveredCount = engine.recoverPendingAdRewards();
  assert.equal(recoveredCount, 1);
  assert.equal(engine.state.paperBalance, 135);
  assert.equal(engine.recoverPendingAdRewards(), 0);
  assert.equal(engine.state.paperBalance, 135);

  // 4. 90 秒冷却期内拦截另一广告位
  now += 30_000;
  assert.equal(engine.canOfferAd('extra_photo').available, false);
  assert.equal(engine.canOfferAd('extra_photo').reason, 'cooldown_90s');

  now += 65_000;
  assert.equal(engine.canOfferAd('extra_photo').available, true);
  const photoAd = engine.performSimulatedAd('extra_photo', 'completed');
  assert.equal(photoAd.ok, true);
  assert.ok(photoAd.grantedPhotoId);

  // 5. 当河湾 8 张照片集齐后，多洗一张自动关闭
  for (const p of RIVERBEND_PHOTOS) {
    if (!engine.state.ownedPhotoIds.includes(p.id)) {
      engine.state.ownedPhotoIds.push(p.id);
    }
  }
  now += 100_000;
  assert.equal(engine.canOfferAd('extra_photo').available, false);
  assert.equal(engine.canOfferAd('extra_photo').reason, 'photo_pool_completed');
});

test('未知高版本存档安全保留彩纸余额与收藏，不清空重置', () => {
  const futureSave = {
    schemaVersion: 99,
    contentVersion: 99,
    accountId: 'acc_future',
    paperBalance: 320,
    ownedDecorIds: ['decor_photo_clip', 'gift_otter_boat'],
    ownedPhotoIds: ['rb_photo_1', 'rb_photo_2'],
    ownedIllustrations: ['illust_otter_visit'],
    claims: { 'gift:otter_familiar_boat': true },
  };
  const fakeStore = {
    getItem: (k: string) => (k === SAVE_STORAGE_KEY ? JSON.stringify(futureSave) : null),
    setItem: () => {},
  };
  const loaded = loadSaveState(fakeStore, Date.now());
  assert.ok(loaded.versionWarning);
  assert.equal(loaded.state.paperBalance, 320);
  assert.deepEqual(loaded.state.ownedDecorIds, ['decor_photo_clip', 'gift_otter_boat']);
  assert.deepEqual(loaded.state.ownedIllustrations, ['illust_otter_visit']);
});

test('PilotAppRenderer 在 390x844、320x568 与 0/NaN 异常视口下所有触控热区 >=44px 且不越界', () => {
  const makeMockCtx = () =>
    ({
      clearRect() {},
      fillRect() {},
      strokeRect() {},
      drawImage() {},
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      scale() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      quadraticCurveTo() {}, bezierCurveTo() {},
      arc() {},
      ellipse() {},
      fill() {},
      stroke() {},
      clip() {},
      setLineDash() {},
      fillText() {},
      measureText: (txt: string) => ({ width: txt.length * 12 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      createPattern: () => null,
    }) as unknown as CanvasRenderingContext2D;

  const clock = { nowMs: () => Date.UTC(2026, 4, 10, 2, 0, 0) };
  const engine = new MeowVillageEngine(clock);
  engine.selectOrSwitchCat('xiaoju');

  const app = new PilotAppRenderer(engine, () => ({
    image: {} as HTMLCanvasElement,
    ctx: makeMockCtx(),
  }));

  const screens = ['title_home', 'cat_roster', 'courtyard', 'world_map', 'town_scenic', 'bag_modal', 'boat_game', 'album_modal', 'decor_modal', 'visit_modal', 'settings_modal', 'village_notes'] as const;
  for (const [w, h] of [
    [390, 844],
    [320, 568],
  ] as const) {
    for (const sc of screens) {
      app.screen = sc;
      const vp = app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
      assert.equal(vp.width, w);
      assert.equal(vp.height, h);
      const btns = app.getButtons();
      assert.ok(btns.length > 0, `${sc} @ ${w}x${h} 应注册交互按钮`);
      for (const b of btns) {
        assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `${sc}/${b.id} 热区小于 44px: ${b.rect.w}x${b.rect.h}`);
        assert.ok(
          b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
          `${sc}/${b.id} @ ${w}x${h} 越出安全视口: ${JSON.stringify(b.rect)}`
        );
      }
    }
  }

  // 异常 0 / NaN 视口回退至上一合法尺寸
  const fallbackVp = app.render(makeMockCtx(), 0, Number.NaN, 1.2, clock.nowMs());
  assert.equal(fallbackVp.width, 320);
  assert.equal(fallbackVp.height, 568);
});
