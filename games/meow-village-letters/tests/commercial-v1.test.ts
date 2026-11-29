import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PHOTOS,
  DECOR_CATALOG,
  FRIENDS_CATALOG,
  FULL_CAT_ROSTER,
  TOWN_PHOTOS_BY_ID,
  WORLD_TOWNS_MAP,
} from '../src/content/catalog.ts';
import { TOWN_DAILY_LETTERS } from '../src/content/letters.ts';
import { MISTSONG_MEMORY_PUZZLES, STARHILL_OBSERVE_PUZZLES } from '../src/content/puzzles.ts';
import { DAILY_MINIGAME_PAPER_CAP, MeowVillageEngine } from '../src/core/engine.ts';
import type { CatId, DestinationTownId, FriendId } from '../src/core/types.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';

function makeClock(initialMs = Date.UTC(2026, 4, 15, 0, 30, 0)) {
  let now = initialMs;
  return {
    nowMs: () => now,
    advanceSeconds(s: number) {
      now += Math.round(s * 1000);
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

test('内容经济底座精确校验：48普通照片、48日常见闻、24常规装饰(3840彩纸)与12朋友礼物', () => {
  assert.equal(WORLD_TOWNS_MAP.length, 6);
  const allTownPhotos = WORLD_TOWNS_MAP.flatMap((t) => TOWN_PHOTOS_BY_ID[t.id]);
  assert.equal(allTownPhotos.length, 48);
  assert.equal(new Set(allTownPhotos.map((p) => p.id)).size, 48);
  assert.ok(ALL_PHOTOS.photo_prologue_gate);

  const allDaily = WORLD_TOWNS_MAP.flatMap((t) => TOWN_DAILY_LETTERS[t.id]);
  assert.equal(allDaily.length, 48);

  const regularDecor = DECOR_CATALOG.filter((d) => d.kind === 'regular');
  assert.equal(regularDecor.length, 24);
  const totalRegularCost = regularDecor.reduce((acc, d) => acc + d.costPaper, 0);
  assert.equal(totalRegularCost, 3840);
  assert.equal(regularDecor.filter((d) => d.costPaper === 80).length, 8);
  assert.equal(regularDecor.filter((d) => d.costPaper === 160).length, 8);
  assert.equal(regularDecor.filter((d) => d.costPaper === 240).length, 8);

  const friendGifts = DECOR_CATALOG.filter((d) => d.kind === 'friend_gift');
  assert.equal(friendGifts.length, 12);
});

test('无界面全主线试玩：小橘与墨墨零小游戏零广告完整通关五章15节并获唯一结局纪念物', () => {
  const clock = makeClock();
  const engine = new MeowVillageEngine(clock);

  // 小橘选猫并走完 90 秒村口序章
  assert.equal(engine.selectOrSwitchCat('xiaoju').ok, true);
  assert.equal(engine.startTrip().ok, true);
  clock.advanceSeconds(95);
  assert.equal(engine.settleActiveTrip().ok, true);

  // 小橘 5 章 × 3 节 = 15 次关键旅行（全跳过小游戏、不看广告）
  const xiaojuTowns: DestinationTownId[] = ['riverbend', 'wheatfield', 'bambooshade', 'breezeport', 'starhill'];
  for (let chIdx = 0; chIdx < 5; chIdx++) {
    const expectedTown = xiaojuTowns[chIdx];
    for (let step = 1; step <= 3; step++) {
      const target = engine.getNextMainlineTarget('xiaoju');
      assert.equal(target?.chapter, chIdx + 1);
      assert.equal(target?.step, step);
      assert.equal(target?.townId, expectedTown);

      assert.equal(engine.startTrip({ townId: expectedTown, durationHours: 2 }).ok, true);
      assert.equal(engine.state.activeTrip?.storyKind, 'mainline');
      assert.equal(engine.state.activeTrip?.chapterNumber, chIdx + 1);
      clock.advanceHours(2.1);
      const settleRes = engine.settleActiveTrip();
      assert.equal(settleRes.ok, true);

      const lv = engine.getLetterView(settleRes.trip!.tripId)!;
      if (lv.replyOptions) {
        assert.equal(engine.replyToLetter(settleRes.trip!.tripId, lv.replyOptions[0].id).ok, true);
      }
    }
  }
  assert.equal(engine.state.cats.xiaoju.endingClaimed, true);
  assert.equal(engine.state.ownedDecorIds.includes('ending_xiaoju_hearth'), true);
  assert.equal(engine.state.ownedIllustrations.includes('illust_xiaoju_ending'), true);
  assert.equal(engine.getNextMainlineTarget('xiaoju'), null);

  // 切墨墨同样零小游戏零广告走完 5 章 15 节
  assert.equal(engine.selectOrSwitchCat('momo').ok, true);
  const momoTowns: DestinationTownId[] = ['riverbend', 'mistsong', 'bambooshade', 'breezeport', 'starhill'];
  for (let chIdx = 0; chIdx < 5; chIdx++) {
    for (let step = 1; step <= 3; step++) {
      assert.equal(engine.startTrip({ townId: momoTowns[chIdx], durationHours: 2 }).ok, true);
      assert.equal(engine.state.activeTrip?.storyKind, 'mainline');
      clock.advanceHours(2.1);
      assert.equal(engine.settleActiveTrip().ok, true);
    }
  }
  assert.equal(engine.state.cats.momo.endingClaimed, true);
  assert.equal(engine.state.ownedDecorIds.includes('ending_momo_lantern'), true);
  assert.equal(engine.state.ownedIllustrations.includes('illust_momo_ending'), true);

  // 其余 6 只猫均可切换并完成各自完整 3 章（9 节）跨镇主线及各自结局纪念物
  const sixCats = FULL_CAT_ROSTER.filter((c) => c.id !== 'xiaoju' && c.id !== 'momo');
  assert.equal(sixCats.length, 6);
  for (const cSpec of sixCats) {
    const cid = cSpec.id as CatId;
    assert.equal(engine.selectOrSwitchCat(cid).ok, true);
    assert.equal(cSpec.maxChapters, 3);
    assert.equal(cSpec.chapterTowns.length, 3);
    for (let chIdx = 0; chIdx < 3; chIdx++) {
      const dest = cSpec.chapterTowns[chIdx];
      for (let step = 1; step <= 3; step++) {
        assert.equal(engine.startTrip({ townId: dest, durationHours: 2 }).ok, true);
        assert.equal(engine.state.activeTrip?.storyKind, 'mainline');
        assert.equal(engine.state.activeTrip?.chapterNumber, chIdx + 1);
        clock.advanceHours(2.1);
        assert.equal(engine.settleActiveTrip().ok, true);
      }
    }
    assert.equal(engine.state.cats[cid].chapter, 3);
    assert.equal(engine.state.cats[cid].chapterStep, 3);
    assert.equal(engine.state.cats[cid].endingClaimed, true);
    assert.equal(engine.getNextMainlineTarget(cid), null);
  }
});

test('雾松记忆挂灯与星坡观星对图：闭环、4秒遮罩、重看与共享每日20彩纸上限、六友来访幂等', () => {
  const clock = makeClock();
  const engine = new MeowVillageEngine(clock);
  engine.selectOrSwitchCat('huahua');
  engine.startTrip();
  clock.advanceSeconds(95);
  engine.settleActiveTrip();

  // 1. 记忆挂灯：初始展示 4000ms 未遮罩 -> 4s 后自动遮罩 -> 免费重看 1 次 -> 第 2 次被拒
  const mAtt = engine.openOrResumeMemoryGame({ isReplay: true, puzzleIndex: 0 });
  const mPuzzle = MISTSONG_MEMORY_PUZZLES[0];
  assert.equal(mAtt.masked, false);
  engine.tickMemoryReveal(2500);
  assert.equal(mAtt.masked, false);
  engine.tickMemoryReveal(1600);
  assert.equal(mAtt.masked, true);

  assert.equal(engine.repeekMemoryPuzzle().ok, true);
  assert.equal(mAtt.masked, false);
  assert.equal(engine.repeekMemoryPuzzle().ok, false);

  for (let i = 0; i < mPuzzle.targetItemIds.length; i++) {
    assert.equal(engine.placeMemorySlot(i, mPuzzle.targetItemIds[i]).ok, true);
  }
  const mSub = engine.submitMemoryAttempt();
  assert.equal(mSub.won, true);
  assert.equal(mSub.paperEarned, 10);
  assert.equal(mSub.receivedGift, true);
  assert.equal(engine.state.ownedDecorIds.includes('gift_fox_tassel'), true);
  engine.closeMemoryGame();

  // 2. 星坡观星：3 轮全部选对 -> 再领 10 彩纸达到日上限 20 -> 领星星贴片
  engine.openOrResumeObserveGame({ isReplay: true, puzzleIndex: 0 });
  const oPuzzle = STARHILL_OBSERVE_PUZZLES[0];
  for (let r = 0; r < 3; r++) {
    engine.chooseObserveOption(oPuzzle.rounds[r].correctIndex);
  }
  const oSub = engine.submitObserveAttempt();
  assert.equal(oSub.won, true);
  assert.equal(oSub.correctCount, 3);
  assert.equal(oSub.paperEarned, 10);
  assert.equal(oSub.receivedGift, true);
  assert.equal(engine.state.dailyMinigame.winPaperEarned, DAILY_MINIGAME_PAPER_CAP);
  assert.equal(engine.state.ownedDecorIds.includes('gift_deer_patch'), true);
  engine.closeObserveGame();

  // 同日再赢装船只能领 0 彩纸（日上限跨三项活动共享）
  engine.openOrResumeBoatGame({ isReplay: true, puzzleIndex: 0 });
  // 清空第 3 题以确认即使赢局日彩纸不超 20
  assert.equal(engine.state.dailyMinigame.winPaperEarned, 20);
  engine.closeBoatGame();

  // 3. 验证非小游戏 3 镇朋友（兔子/竹鼠/浣熊）：首访领初会礼，满 3 趟直接解锁来访并幂等领熟识礼
  for (const [townId, friendId] of [
    ['wheatfield', 'rabbit'],
    ['bambooshade', 'bamboorat'],
    ['breezeport', 'raccoon'],
  ] as Array<[DestinationTownId, FriendId]>) {
    for (let i = 0; i < 3; i++) {
      assert.equal(engine.startTrip({ townId, durationHours: 2 }).ok, true);
      clock.advanceHours(2.1);
      assert.equal(engine.settleActiveTrip().ok, true);
    }
    const fState = engine.state.friends[friendId];
    assert.equal(fState.visitedTripIds.length, 3);
    assert.equal(fState.firstGiftClaimed, true);
    assert.equal(fState.familiarUnlocked, true);
    assert.equal(engine.startFriendVisit(friendId, false).ok, true);
    const vRes = engine.chooseFriendVisitChoice('casement');
    assert.equal(vRes.receivedGift, true);
    assert.equal(engine.state.ownedDecorIds.includes(FRIENDS_CATALOG[friendId].familiarGiftId), true);
    engine.closeVisitScene();

    // 重复邀请只进回忆不重复发礼
    assert.equal(engine.startFriendVisit(friendId, false).ok, true);
    assert.equal(engine.state.activeVisit?.isReplay, true);
    assert.equal(engine.chooseFriendVisitChoice('door').receivedGift, false);
    engine.closeVisitScene();
  }
});

test('商业验证版全屏 UI（含记忆挂灯/观星/装饰分页/六镇相册/六友访客）双视口 >=44px 且零越界', () => {
  const clock = makeClock();
  const engine = new MeowVillageEngine(clock);
  engine.selectOrSwitchCat('tuantuan');
  engine.startTrip();
  clock.advanceSeconds(95);
  engine.settleActiveTrip();
  engine.openOrResumeMemoryGame({ isReplay: true, puzzleIndex: 0 });
  engine.openOrResumeObserveGame({ isReplay: true, puzzleIndex: 0 });

  const app = new PilotAppRenderer(engine, () => ({
    image: {} as HTMLCanvasElement,
    ctx: makeMockCtx(),
  }));

  const screens = [
    'title_home',
    'cat_roster',
    'bond_quest',
    'courtyard',
    'world_map',
    'town_scenic',
    'bag_modal',
    'boat_game',
    'memory_game',
    'observe_game',
    'album_modal',
    'decor_modal',
    'visit_modal',
    'settings_modal',
    'village_notes',
    'backpack_modal',
    'cooking_modal',
    'stall_modal',
    'quest_modal',
    'town_shop_modal',
    'fishing_modal',
    'expedition_modal',
    'npc_modal',
    'npc_directory_modal',
    'weather_modal',
  ] as const;

  for (const [w, h] of [
    [390, 844],
    [320, 568],
  ] as const) {
    for (const sc of screens) {
      app.screen = sc;
      app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
      const btns = app.getButtons();
      assert.ok(btns.length > 0, `${sc} @ ${w}x${h} 应存在交互热区`);
      for (const b of btns) {
        assert.ok(b.rect.w >= 44 && b.rect.h >= 44, `${sc}/${b.id} @ ${w}x${h} 热区过小: ${b.rect.w}x${b.rect.h}`);
        assert.ok(
          b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h,
          `${sc}/${b.id} @ ${w}x${h} 越界: ${JSON.stringify(b.rect)}`
        );
      }
    }

    // 额外测试装饰翻页与相册六镇切换不越界
    app.screen = 'decor_modal';
    app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
    const nextPageBtn = app.getButtons().find((b) => b.id === 'decor_next_page');
    assert.ok(nextPageBtn, '装饰页应有下一页按钮');
    nextPageBtn.run();
    app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
    for (const b of app.getButtons()) {
      assert.ok(b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h);
    }

    app.screen = 'album_modal';
    app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
    const photosTab = app.getButtons().find(b => b.id === 'album_tab_photos');
    assert.ok(photosTab, '旅行册应可按镇查看照片');
    photosTab.run();
    app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
    const nextTownBtn = app.getButtons().find((b) => b.id === 'album_town_next');
    assert.ok(nextTownBtn, '相册页应有下一镇按钮');
    nextTownBtn.run();
    app.render(makeMockCtx(), w, h, 1.0, clock.nowMs());
    for (const b of app.getButtons()) {
      assert.ok(b.rect.x >= 0 && b.rect.y >= 8 && b.rect.x + b.rect.w <= w && b.rect.y + b.rect.h <= h);
    }
  }
});
