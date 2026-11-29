import test from 'node:test';
import assert from 'node:assert/strict';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { solvePlacementPuzzle } from '../src/core/solver.ts';

function makeFakeClock(initialMs = Date.UTC(2026, 4, 10, 0, 30, 0)) {
  // UTC 00:30 = 北京时间 08:30，保证同一自然日走完 6 趟 2h 旅行（08:30 -> 20:30）
  let now = initialMs;
  return {
    nowMs: () => now,
    advanceHours(h: number) {
      now += Math.round(h * 3600 * 1000);
    },
    advanceSeconds(s: number) {
      now += Math.round(s * 1000);
    },
  };
}

function winCurrentBoatGame(engine: MeowVillageEngine) {
  const att = engine.state.activeAttempt!;
  const puzzle = engine.getPuzzleById(att.puzzleId);
  const sol = solvePlacementPuzzle(puzzle).solutions[0];
  assert.ok(sol, '题目必须有解');
  for (const pl of sol) {
    const res = engine.placeBoatPiece(pl.pieceId, pl.rotation, pl.anchor);
    assert.equal(res.ok, true);
  }
  return engine.submitBoatAttempt();
}

test('饭兜独行：首趟能指定河湾、半路读信、重开后领一次奖励并继续主线', () => {
  const clock = makeFakeClock();
  const engine = new MeowVillageEngine(clock);
  engine.selectOrSwitchCat('xiaoju');
  const start = engine.startTrip({ solo: true, townId: 'riverbend', bentoId: 'sesame_riceball' });
  assert.equal(start.ok, true);
  const trip = engine.state.activeTrip!;
  assert.equal(trip.townId, 'riverbend');
  assert.equal(trip.returnAtMs - trip.startAtMs, 90_000);
  assert.equal(trip.bentoId, 'sesame_riceball');
  assert.equal(engine.readMidpointNote().ok, false);
  clock.advanceSeconds(45);
  assert.equal(engine.readMidpointNote().encounterTheme, 'riverbend_boat');
  const restored = new MeowVillageEngine(clock, structuredClone(engine.state));
  clock.advanceSeconds(45);
  assert.equal(restored.settleActiveTrip().ok, true);
  assert.equal(restored.getLetterView(trip.tripId)?.encounterTheme, 'riverbend_boat');
  assert.equal(restored.state.tutorialDone, true);
  assert.equal(restored.state.paperBalance, 80);
  assert.equal(restored.settleActiveTrip().ok, false);
  assert.equal(restored.state.paperBalance, 80);
  assert.equal(restored.state.friends.otter.visitedTripIds.length, 1);
  assert.equal(restored.startTrip({ solo: true, townId: 'riverbend' }).ok, true);
  assert.equal(restored.state.activeTrip?.durationHours, 2);
});

test('猫自己选去处时，出门回执把目的地留到拆信', () => {
  const engine = new MeowVillageEngine(makeFakeClock());
  engine.selectOrSwitchCat('xiaoju');
  const start = engine.startTrip({ solo: true });
  assert.equal(start.ok, true);
  assert.notEqual(engine.state.activeTrip?.townId, 'courtyard_edge');
  assert.doesNotMatch(start.message!, /河湾|雾松|星坡|竹影|麦穗|晚风/);
});

test('完整复现 docs/riverbend-readthrough.md 新账户序章与六趟河湾走读闭环', () => {
  const clock = makeFakeClock();
  const engine = new MeowVillageEngine(clock);

  // 初始 60 彩纸 -> 选小橘 -> 村口 90 秒序章试走 -> +20 彩纸 = 80 -> 制作木夹底座 -> 余额 0，河湾到访 0
  assert.equal(engine.state.paperBalance, 60);
  assert.equal(engine.selectOrSwitchCat('xiaoju').ok, true);
  assert.equal(engine.startTrip({ bentoId: 'sesame_riceball', charmId: 'umbrella' }).ok, true);
  assert.equal(engine.state.activeTrip?.townId, 'courtyard_edge');

  clock.advanceSeconds(46);
  const prolMid = engine.readMidpointNote();
  assert.equal(prolMid.ok, true);
  assert.match(prolMid.note ?? '', /饭团还是颠散了一个角/);

  clock.advanceSeconds(50);
  const prolSettle = engine.settleActiveTrip();
  assert.equal(prolSettle.ok, true);
  assert.equal(engine.state.tutorialDone, true);
  assert.equal(engine.state.paperBalance, 80);
  assert.equal(engine.state.otter.visitedTripIds.length, 0);

  const craftClip = engine.craftOrToggleDecor('decor_photo_clip');
  assert.equal(craftClip.ok, true);
  assert.equal(engine.state.paperBalance, 0);
  assert.equal(engine.state.equippedDecor.desk, 'decor_photo_clip');

  // 第 1 趟：小橘 2h 去河湾，略过装船，选「问问汤是怎么煮的」(soup) -> 到访 1，余额 20
  assert.equal(engine.startTrip({ townId: 'riverbend', durationHours: 2 }).ok, true);
  clock.advanceHours(1.1);
  const m1 = engine.readMidpointNote();
  assert.equal(m1.canMeetOtter, true);
  clock.advanceHours(1.0);
  const s1 = engine.settleActiveTrip();
  assert.equal(s1.ok, true);
  assert.equal(engine.state.otter.visitedTripIds.length, 1);
  assert.equal(engine.state.paperBalance, 20);
  assert.equal(engine.replyToLetter(s1.trip!.tripId, 'soup').ok, true);
  assert.match(engine.state.cats.xiaoju.bookmarkText, /热汤是怎么煮的/);

  // 第 2 趟：换墨墨 2h 去河湾，首次玩装船并赢一局 -> 领小木桨 +10 彩纸，归家 +20 -> 到访 2，余额 50，选「看看栏杆底下」(rail)
  assert.equal(engine.selectOrSwitchCat('momo').ok, true);
  assert.equal(engine.startTrip({ townId: 'riverbend', durationHours: 2 }).ok, true);
  clock.advanceHours(1.1);
  engine.openOrResumeBoatGame({ isReplay: false });
  const boatWin1 = winCurrentBoatGame(engine);
  assert.equal(boatWin1.won, true);
  assert.equal(boatWin1.paperEarned, 10);
  assert.equal(boatWin1.receivedPaddle, true);
  assert.equal(engine.state.ownedDecorIds.includes('gift_otter_paddle'), true);
  engine.closeBoatGame();

  clock.advanceHours(1.0);
  const s2 = engine.settleActiveTrip();
  assert.equal(s2.ok, true);
  assert.equal(engine.state.otter.visitedTripIds.length, 2);
  assert.equal(engine.state.paperBalance, 50);
  assert.equal(engine.replyToLetter(s2.trip!.tripId, 'rail').ok, true);

  // 第 3 趟：换回小橘 2h 去河湾，略过装船 -> 到访 3，余额 70，解锁水獭来访；小橘在家接待选船头朝院门 -> 收小木船与合影
  assert.equal(engine.selectOrSwitchCat('xiaoju').ok, true);
  assert.equal(engine.startTrip({ townId: 'riverbend', durationHours: 2 }).ok, true);
  clock.advanceHours(2.1);
  const s3 = engine.settleActiveTrip();
  assert.equal(s3.ok, true);
  const lv3 = engine.getLetterView(s3.trip!.tripId)!;
  assert.match(lv3.body, /他让我自己舀/);
  assert.equal(engine.state.otter.visitedTripIds.length, 3);
  assert.equal(engine.state.paperBalance, 70);
  assert.equal(engine.state.otter.familiarUnlocked, true);

  assert.equal(engine.startOtterVisit(false).ok, true);
  const visitDone = engine.chooseVisitBoatHeading('door');
  assert.equal(visitDone.ok, true);
  assert.equal(visitDone.receivedBoat, true);
  assert.equal(engine.state.ownedDecorIds.includes('gift_otter_boat'), true);
  assert.equal(engine.state.ownedIllustrations.includes('illust_otter_visit'), true);
  assert.equal(engine.state.otter.hostCatId, 'xiaoju');
  engine.closeVisitScene();

  // 第 4 趟：换墨墨 2h 去河湾，装船再赢一局 -> 当日 20 彩纸领满，小木桨仍只有一件 -> 到访 4，余额 100
  assert.equal(engine.selectOrSwitchCat('momo').ok, true);
  assert.equal(engine.startTrip({ townId: 'riverbend', durationHours: 2 }).ok, true);
  clock.advanceHours(1.1);
  engine.openOrResumeBoatGame({ isReplay: false, forceNew: true });
  const boatWin2 = winCurrentBoatGame(engine);
  assert.equal(boatWin2.won, true);
  assert.equal(boatWin2.paperEarned, 10);
  assert.equal(boatWin2.receivedPaddle, false);
  assert.equal(engine.state.dailyMinigame.winPaperEarned, 20);
  assert.equal(engine.state.ownedDecorIds.filter((id) => id === 'gift_otter_paddle').length, 1);
  engine.closeBoatGame();

  clock.advanceHours(1.0);
  const s4 = engine.settleActiveTrip();
  assert.equal(s4.ok, true);
  const lv4 = engine.getLetterView(s4.trip!.tripId)!;
  assert.match(lv4.body, /趴到肚皮沾水才看清/);
  assert.equal(engine.state.otter.visitedTripIds.length, 4);
  assert.equal(engine.state.paperBalance, 100);

  // 第 5 趟：墨墨完成第一章，再赢一局装船（满额 0 彩纸但可免费玩） -> 到访 5，余额 120，章末插画入册，回看来访仍是小橘
  assert.equal(engine.startTrip({ townId: 'riverbend', durationHours: 2 }).ok, true);
  clock.advanceHours(1.1);
  engine.openOrResumeBoatGame({ isReplay: false, forceNew: true });
  const boatWin3 = winCurrentBoatGame(engine);
  assert.equal(boatWin3.won, true);
  assert.equal(boatWin3.paperEarned, 0);
  engine.closeBoatGame();

  clock.advanceHours(1.0);
  const s5 = engine.settleActiveTrip();
  assert.equal(s5.ok, true);
  assert.equal(engine.state.cats.momo.chapterStep, 3);
  assert.equal(engine.state.ownedIllustrations.includes('illust_momo_ch1'), true);
  assert.equal(engine.state.otter.visitedTripIds.length, 5);
  assert.equal(engine.state.paperBalance, 120);

  assert.equal(engine.startOtterVisit(true).ok, true);
  assert.equal(engine.state.activeVisit?.hostCatId, 'xiaoju');
  assert.equal(engine.state.activeVisit?.heading, 'door');
  engine.closeVisitScene();

  // 第 6 趟：换小橘完成第一章 -> 到访 6，余额 140，章末插画入册；再去河湾进入日常见闻
  assert.equal(engine.selectOrSwitchCat('xiaoju').ok, true);
  assert.equal(engine.startTrip({ townId: 'riverbend', durationHours: 2 }).ok, true);
  clock.advanceHours(2.1);
  const s6 = engine.settleActiveTrip();
  assert.equal(s6.ok, true);
  assert.equal(engine.state.cats.xiaoju.chapterStep, 3);
  assert.equal(engine.state.ownedIllustrations.includes('illust_xiaoju_ch1'), true);
  assert.equal(engine.state.otter.visitedTripIds.length, 6);
  assert.equal(engine.state.paperBalance, 140);

  assert.equal(engine.startTrip({ townId: 'riverbend', durationHours: 2 }).ok, true);
  assert.equal(engine.state.activeTrip?.storyKind, 'daily');
});

test('三条短路边界路径：①全程跳过装船可通主线 ②回忆三次未胜领木桨不加到访 ③在途拒邀与中退重邀只发一次小船', () => {
  // 短路 ①：全程跳过装船，两猫各走 3 趟共得 120 彩纸，之后补玩 1 局解锁来访
  {
    const clock = makeFakeClock();
    const engine = new MeowVillageEngine(clock);
    engine.selectOrSwitchCat('xiaoju');
    engine.startTrip();
    clock.advanceSeconds(95);
    engine.settleActiveTrip();
    engine.craftOrToggleDecor('decor_photo_clip'); // 余额 0

    for (const cid of ['xiaoju', 'momo'] as const) {
      engine.selectOrSwitchCat(cid);
      for (let i = 0; i < 3; i++) {
        engine.startTrip({ townId: 'riverbend', durationHours: 2 });
        clock.advanceHours(2.1);
        engine.settleActiveTrip();
      }
    }
    assert.equal(engine.state.cats.xiaoju.chapterStep, 3);
    assert.equal(engine.state.cats.momo.chapterStep, 3);
    assert.equal(engine.state.paperBalance, 120);
    assert.equal(engine.state.otter.familiarUnlocked, false);

    engine.openOrResumeBoatGame({ isReplay: true, forceNew: true });
    engine.submitBoatAttempt();
    assert.equal(engine.state.otter.familiarUnlocked, true);
  }

  // 短路 ②：回忆册连续 3 次未获胜完整提交领小木桨，主动离开不计参与，不增加到访次数
  {
    const clock = makeFakeClock();
    const engine = new MeowVillageEngine(clock);
    engine.selectOrSwitchCat('xiaoju');
    engine.startTrip();
    clock.advanceSeconds(95);
    engine.settleActiveTrip();
    engine.startTrip({ townId: 'riverbend', durationHours: 2 });
    clock.advanceHours(2.1);
    engine.settleActiveTrip();
    assert.equal(engine.state.otter.visitedTripIds.length, 1);

    // 主动离开不算完整参与
    engine.openOrResumeBoatGame({ isReplay: true, forceNew: true });
    engine.closeBoatGame();
    assert.equal(engine.state.otter.completedAttempts, 0);

    for (let i = 1; i <= 3; i++) {
      engine.openOrResumeBoatGame({ isReplay: true, forceNew: true });
      const sub = engine.submitBoatAttempt();
      assert.equal(sub.won, false);
      assert.equal(sub.receivedPaddle, i === 3);
      // 同一局重复点击提交不增加次数
      engine.submitBoatAttempt();
      assert.equal(engine.state.otter.completedAttempts, i);
      engine.closeBoatGame();
    }
    assert.equal(engine.state.ownedDecorIds.includes('gift_otter_paddle'), true);
    assert.equal(engine.state.otter.visitedTripIds.length, 1);
  }

  // 短路 ③：第 3 次到访解锁后，在途拒邀，归家可邀，中途退出重邀只发一次小船与合影
  {
    const clock = makeFakeClock();
    const engine = new MeowVillageEngine(clock);
    engine.selectOrSwitchCat('xiaoju');
    engine.startTrip();
    clock.advanceSeconds(95);
    engine.settleActiveTrip();

    for (let i = 0; i < 3; i++) {
      engine.startTrip({ townId: 'riverbend', durationHours: 2 });
      if (i === 0) {
        clock.advanceHours(1.1);
        engine.openOrResumeBoatGame({ isReplay: false });
        engine.submitBoatAttempt();
        engine.closeBoatGame();
        clock.advanceHours(1.0);
      } else {
        clock.advanceHours(2.1);
      }
      engine.settleActiveTrip();
    }
    assert.equal(engine.state.otter.familiarUnlocked, true);

    // 下一趟出发在途时邀请被温和拦截
    engine.startTrip({ townId: 'mistsong', durationHours: 2 });
    const blocked = engine.startOtterVisit(false);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.reason, 'cat_away');

    clock.advanceHours(2.1);
    engine.settleActiveTrip();

    // 归家后邀请，中途退出再重新邀请
    assert.equal(engine.startOtterVisit(false).ok, true);
    engine.closeVisitScene();
    assert.equal(engine.state.otter.firstVisitCompleted, false);

    assert.equal(engine.startOtterVisit(false).ok, true);
    const firstGrant = engine.chooseVisitBoatHeading('casement');
    assert.equal(firstGrant.receivedBoat, true);
    engine.closeVisitScene();

    // 再次邀请自动进入回忆，绝不二次发放
    assert.equal(engine.startOtterVisit(false).ok, true);
    assert.equal(engine.state.activeVisit?.isReplay, true);
    const secondGrant = engine.chooseVisitBoatHeading('door');
    assert.equal(secondGrant.receivedBoat, false);
    assert.equal(engine.state.ownedDecorIds.filter((id) => id === 'gift_otter_boat').length, 1);
  }
});
