import test from 'node:test';
import assert from 'node:assert/strict';
import { CAT_BOND_INSTANCES, FULL_CAT_ROSTER } from '../src/content/catalog.ts';
import {
  AD_DAILY_TOTAL_CAP,
  BOND_COMPLETE_PAPER,
  COMMISSION_REWARD_PAPER,
  DECOR_POLISH_COST,
  MeowVillageEngine,
} from '../src/core/engine.ts';
import { solvePlacementPuzzle } from '../src/core/solver.ts';
import { MISTSONG_MEMORY_PUZZLES, STARHILL_OBSERVE_PUZZLES } from '../src/content/puzzles.ts';
import type { CatId } from '../src/core/types.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';

function makeClock(initialMs = Date.UTC(2026, 4, 18, 1, 0, 0)) {
  let now = initialMs;
  return {
    nowMs: () => now,
    advanceMs(ms: number) {
      now += Math.round(ms);
    },
    advanceHours(h: number) {
      now += Math.round(h * 3600 * 1000);
    },
  };
}

function makeMockCtx(): CanvasRenderingContext2D {
  return {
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
  } as unknown as CanvasRenderingContext2D;
}

test('新档单猫开局：只有小橘可出游，未结缘猫咪严禁切换，7 猫可通过传闻＋三幕结缘副本全解锁', () => {
  const clock = makeClock();
  const engine = new MeowVillageEngine(clock);

  assert.equal(engine.state.activeCatId, 'xiaoju');
  assert.deepEqual(engine.state.recruitedCatIds, ['xiaoju']);
  assert.equal(engine.isCatRecruited('momo'), false);

  // 未结缘禁止切换
  const blocked = engine.selectOrSwitchCat('momo', { requireRecruited: true });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'cat_not_recruited');

  // 小橘先走完村口序章
  assert.equal(engine.startTrip().ok, true);
  clock.advanceMs(95_000);
  assert.equal(engine.settleActiveTrip().ok, true);

  // 依次带着喜好小物去对应小镇，触发全部 7 只猫线索并完成三幕结缘副本（零广告）
  const order: Array<Exclude<CatId, 'xiaoju'>> = [
    'momo',
    'huahua',
    'diandian',
    'ali',
    'yindou',
    'tuantuan',
    'nuonuo',
  ];

  for (const cid of order) {
    const spec = CAT_BOND_INSTANCES[cid];
    assert.equal(engine.selectOrSwitchCat('xiaoju', { requireRecruited: true }).ok, true);
    assert.equal(
      engine.startTrip({
        townId: spec.encounterTownId,
        charmId: spec.preferredCharmId,
        durationHours: 2,
      }).ok,
      true
    );
    clock.advanceHours(2.1);
    const sRes = engine.settleActiveTrip();
    assert.equal(sRes.ok, true);
    assert.equal(sRes.discoveredBondCatId, cid, `带偏好小物去 ${spec.encounterTownId} 应发现 ${cid}`);
    assert.equal(engine.state.bondQuests[cid].status, 'clue_found');

    // 第 1 幕：街头偶遇
    assert.equal(engine.chooseBondAct1(cid, spec.act1Choices[0].id).ok, true);
    assert.equal(engine.state.bondQuests[cid].status, 'act1_done');

    // 第 2 幕：打通绑定解谜
    const started = engine.startBondPuzzle(cid);
    assert.equal(started.ok, true);
    if (started.theme === 'riverbend_boat') {
      const att = engine.state.activeAttempt!;
      const puz = engine.getPuzzleById(att.puzzleId);
      const sol = solvePlacementPuzzle(puz).solutions[0]!;
      for (const pl of sol) engine.placeBoatPiece(pl.pieceId, pl.rotation, pl.anchor);
      assert.equal(engine.submitBoatAttempt().won, true);
      engine.closeBoatGame();
    } else if (started.theme === 'mistsong_lantern') {
      const att = engine.state.activeMemoryAttempt!;
      const puz = MISTSONG_MEMORY_PUZZLES.find((p) => p.id === att.puzzleId)!;
      puz.targetItemIds.forEach((id, idx) => engine.placeMemorySlot(idx, id));
      assert.equal(engine.submitMemoryAttempt().won, true);
      engine.closeMemoryGame();
    } else {
      const att = engine.state.activeObserveAttempt!;
      const puz = STARHILL_OBSERVE_PUZZLES.find((p) => p.id === att.puzzleId)!;
      puz.rounds.forEach((r) => engine.chooseObserveOption(r.correctIndex));
      assert.equal(engine.submitObserveAttempt().won, true);
      engine.closeObserveGame();
    }
    assert.equal(engine.state.bondQuests[cid].status, 'act2_cleared');

    // 第 3 幕：分半颗饭团，零广告迎猫进院 + 赠 25 彩纸
    const beforePaper = engine.state.paperBalance;
    const recRes = engine.completeBondQuest(cid);
    assert.equal(recRes.ok, true);
    assert.equal(recRes.bonusPaper, BOND_COMPLETE_PAPER);
    assert.equal(engine.state.paperBalance, beforePaper + BOND_COMPLETE_PAPER);
    assert.equal(engine.isCatRecruited(cid), true);
  }

  assert.equal(engine.state.recruitedCatIds.length, 8);
  assert.equal(FULL_CAT_ROSTER.every((c) => engine.isCatRecruited(c.id)), true);
});

test('温控激励视频：4 大点位全链路、90s冷却、单趟/单局限额、每日总封顶6次与家具精装/每日委托长线闭环', () => {
  const clock = makeClock();
  const engine = new MeowVillageEngine(clock);

  // 走完村口教学 + 超过 15 分钟新手安静保护期
  assert.equal(engine.startTrip().ok, true);
  clock.advanceMs(95_000);
  assert.equal(engine.settleActiveTrip().ok, true);
  assert.equal(engine.canOfferAd('bag_broth').reason, 'onboarding_protection');
  clock.advanceMs(16 * 60 * 1000);

  // 1. 出发行囊鲜鱼暖汤（+30 额外彩纸加成）
  assert.equal(engine.canOfferAd('bag_broth').available, true);
  assert.equal(engine.performSimulatedAd('bag_broth', 'completed').ok, true);
  assert.equal(engine.state.ads.nextTripBrothPrepared, true);

  assert.equal(engine.startTrip({ townId: 'riverbend', durationHours: 2 }).ok, true);
  assert.equal(engine.state.ads.nextTripBrothPrepared, false);
  assert.equal(engine.state.activeTrip?.brothBonusPaper, 30);

  // 冷却 90s 内被拒绝 -> 过 95s 后可看顺风捎一程直接把 2h 旅程送到门口
  assert.equal(engine.canOfferAd('trip_speedup').reason, 'cooldown_90s');
  clock.advanceMs(95_000);
  assert.equal(engine.canOfferAd('trip_speedup').available, true);
  const spd = engine.performSimulatedAd('trip_speedup', 'completed');
  assert.equal(spd.ok, true);
  assert.equal(engine.getTripPhase(), 'returned_pending');

  const beforeSettle = engine.state.paperBalance;
  const settle = engine.settleActiveTrip();
  assert.equal(settle.ok, true);
  assert.equal(engine.state.paperBalance, beforeSettle + 20 + 30);

  // 2. 解谜行家锦囊（在装船、挂灯、观星三类关卡中均可触发，每局限 1 次）
  clock.advanceMs(95_000);
  engine.openOrResumeBoatGame({ isReplay: true, puzzleIndex: 0 });
  assert.equal(engine.canOfferAd('puzzle_assist').available, true);
  assert.equal(engine.performSimulatedAd('puzzle_assist', 'completed').ok, true);
  assert.equal(engine.state.activeAttempt?.placements.length, 1);
  clock.advanceMs(95_000);
  assert.equal(engine.canOfferAd('puzzle_assist').reason, 'puzzle_assist_used');
  engine.submitBoatAttempt();
  engine.closeBoatGame();

  // 3. 相册多洗一张（第 4 次） + 添彩纸（第 5 次） + 出发前加餐（第 6 次）-> 达到每日 6 次总上限封顶
  clock.advanceMs(95_000);
  assert.equal(engine.performSimulatedAd('extra_photo', 'completed').ok, true);
  clock.advanceMs(95_000);
  assert.equal(engine.performSimulatedAd('extra_paper', 'completed').grantedPaper, 35);
  clock.advanceMs(95_000);
  assert.equal(engine.performSimulatedAd('bag_broth', 'completed').ok, true);
  assert.equal(engine.state.ads.totalShownToday, AD_DAILY_TOTAL_CAP);

  clock.advanceMs(95_000);
  assert.equal(engine.canOfferAd('extra_paper').available, false);
  assert.equal(engine.canOfferAd('extra_paper').reason, 'daily_total_cap');

  // 4. 家具制作 + 精装焕新（60 彩纸）幂等校验
  assert.equal(engine.craftOrToggleDecor('decor_photo_clip').ok, true);
  const prePolish = engine.state.paperBalance;
  assert.equal(engine.polishDecor('decor_photo_clip').ok, true);
  assert.equal(engine.state.paperBalance, prePolish - DECOR_POLISH_COST);
  assert.equal(engine.state.polishedDecorIds.includes('decor_photo_clip'), true);
  assert.equal(engine.polishDecor('decor_photo_clip').ok, false);

  // 5. 每日邮差委托完成与领奖幂等（前往当日委托小镇或通关对应主题解谜）
  const dcTown = engine.state.dailyCommission.townId;
  assert.equal(engine.startTrip({ townId: dcTown, durationHours: 2 }).ok, true);
  clock.advanceHours(2.1);
  assert.equal(engine.settleActiveTrip().ok, true);
  assert.equal(engine.state.dailyCommission.completed, true);

  const preComm = engine.state.paperBalance;
  const commRes = engine.claimDailyCommission();
  assert.equal(commRes.ok, true);
  assert.equal(commRes.bonusPaper, COMMISSION_REWARD_PAPER);
  assert.equal(engine.state.paperBalance, preComm + COMMISSION_REWARD_PAPER);
  assert.equal(engine.state.postmanStamps, 1);
  // 重复领奖幂等不重发
  assert.equal(engine.claimDailyCommission().bonusPaper, 0);
});

test('新增界面（结缘副本、在途加速、行囊暖汤、解谜锦囊、精装列表）在 390x844 与 320x568 下零越界且 >=44px', () => {
  const clock = makeClock();
  const engine = new MeowVillageEngine(clock);
  engine.startTrip();
  clock.advanceMs(95_000);
  engine.settleActiveTrip();
  engine.state.settings.bypassFirstDayAdGuard = true;
  engine.state.paperBalance = 400;
  engine.craftOrToggleDecor('decor_photo_clip');
  engine.state.bondQuests.momo.status = 'clue_found';

  const app = new PilotAppRenderer(engine, () => ({
    image: {} as HTMLCanvasElement,
    ctx: makeMockCtx(),
  }));

  for (const [w, h] of [
    [390, 844],
    [320, 568],
  ] as const) {
    // 1. 结缘副本 1/2/3 幕
    for (const status of ['clue_found', 'act1_done', 'act2_cleared'] as const) {
      engine.state.bondQuests.momo.status = status;
      app.screen = 'bond_quest';
      app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
      for (const b of app.getButtons()) {
        assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `bond(${status})/${b.id}@${w}x${h} <44`);
        assert.ok(
          b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
          `bond(${status})/${b.id}@${w}x${h} 越界: ${JSON.stringify(b.rect)}`
        );
      }
    }

    // 2. 带鲜鱼暖汤选项的 bag_modal
    app.screen = 'bag_modal';
    app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
    const tag = app.getButtons().find(b => b.id === 'bag_route');
    assert.ok(tag, '能从门槛打开行李签');
    tag.run();
    app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
    assert.ok(app.getButtons().some((b) => b.id === 'ad_bag_broth'), `应渲染加带鲜鱼暖汤 @ ${w}x${h}`);
    for (const b of app.getButtons()) {
      assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `bag/${b.id}@${w}x${h} <44`);
      assert.ok(
        b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
        `bag/${b.id}@${w}x${h} 越界: ${JSON.stringify(b.rect)}`
      );
    }

    app.getButtons().find(b => b.id === 'bag_tag_done')!.run();
    // 3. 带精装按钮的 decor_modal
    app.screen = 'decor_modal';
    app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
    assert.ok(app.getButtons().some((b) => b.id === 'decor_polish_next'));
    for (const b of app.getButtons()) {
      assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `decor/${b.id}@${w}x${h} <44`);
      assert.ok(
        b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
        `decor/${b.id}@${w}x${h} 越界: ${JSON.stringify(b.rect)}`
      );
    }
  }
});
