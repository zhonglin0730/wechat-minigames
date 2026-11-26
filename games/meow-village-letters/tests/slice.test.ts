import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseLetterReply,
  computeHudLayout,
  createInitialSliceState,
  cycleMood,
  focusSpot,
  getCameraTarget,
  getReplyKey,
  LETTERS,
  stepSliceEffects,
  toggleCat,
  toggleLantern,
  toggleLetterDrawer,
  toggleMute,
  toggleReducedMotion,
  toggleTown,
  triggerPetCat,
  triggerWaterRipple,
} from '../src/core/slice.ts';

test('初始状态为河湾镇白昼小橘且镜头居中', () => {
  const state = createInitialSliceState();
  assert.equal(state.townId, 'riverbend');
  assert.equal(state.mood, 'day');
  assert.equal(state.catId, 'xiaoju');
  assert.equal(state.focusedSpotId, null);
  assert.deepEqual(getCameraTarget(state), { x: 0.5, y: 0.5, zoom: 1 });
});

test('切换小镇与昼夜光色同步重置聚焦并触发夜灯点亮', () => {
  const state = createInitialSliceState();
  focusSpot(state, 'bollard');
  assert.equal(state.focusedSpotId, 'bollard');
  assert.ok(getCameraTarget(state).zoom > 1.1);

  toggleTown(state);
  assert.equal(state.townId, 'mistsong');
  assert.equal(state.focusedSpotId, null);

  cycleMood(state, 'night');
  assert.equal(state.mood, 'night');
  assert.equal(state.catPoseIndex, 3);
  assert.equal(state.lanterns['mist-eave-chain'], true);
  assert.equal(state.lanterns['mist-eave-right'], true);
  assert.equal(state.lanterns['mist-kiln-hearth'], true);
  assert.equal(state.lanterns['mist-shop-win'], true);

  cycleMood(state);
  assert.equal(state.mood, 'dawn');

  cycleMood(state, 'night');
  toggleTown(state);
  assert.equal(state.townId, 'riverbend');
  assert.equal(state.lanterns['river-pavilion-left'], true);
  assert.equal(state.lanterns['river-pavilion-right'], true);
});

test('五声音阶随互动递增并在 0..5 循环', () => {
  const state = createInitialSliceState();
  const steps = [];
  for (let i = 0; i < 8; i++) {
    const res = triggerWaterRipple(state, 0.4, 0.35);
    steps.push(res.toneStep);
  }
  assert.deepEqual(steps, [0, 1, 2, 3, 4, 5, 0, 1]);
  assert.equal(state.ripples.length, 8);
  for (let i = 0; i < 20; i++) stepSliceEffects(state, 0.1);
  assert.equal(state.ripples.length, 0);
});

test('地标聚焦可再次点击复位，灯笼与摸猫轮换多帧姿态', () => {
  const state = createInitialSliceState();
  focusSpot(state, 'basket');
  assert.equal(state.focusedSpotId, 'basket');
  focusSpot(state, 'basket');
  assert.equal(state.focusedSpotId, null);

  const prev = state.lanterns['river-pavilion-left'];
  toggleLantern(state, 'river-pavilion-left');
  assert.equal(state.lanterns['river-pavilion-left'], !prev);

  assert.equal(state.catPoseIndex, 2);
  triggerPetCat(state, 0.47, 0.65);
  assert.equal(state.catPoseIndex, 1);
  triggerPetCat(state, 0.47, 0.65);
  assert.equal(state.catPoseIndex, 2);

  toggleCat(state);
  assert.equal(state.catId, 'momo');
  triggerPetCat(state, 0.47, 0.65);
  assert.equal(state.catBounce, 1);
  assert.equal(state.puffs.length, 3);
  assert.equal(state.puffs[0].kind, 'heart');
});

test('短笺抽屉与回信盖章按镇与猫独立记录', () => {
  const state = createInitialSliceState();
  toggleLetterDrawer(state, true);
  assert.equal(state.letterOpen, true);

  const key = getReplyKey(state);
  const optId = LETTERS[key].options[0].id;
  const res = chooseLetterReply(state, optId);
  assert.ok(res);
  assert.equal(res.cue, 'stampChord');
  assert.equal(state.replies['riverbend:xiaoju'], optId);
  assert.equal(state.stampAnim, 1);

  toggleCat(state);
  assert.equal(state.replies[getReplyKey(state)], undefined);
});

test('静音与减少动态开关工作正常', () => {
  const state = createInitialSliceState();
  const r1 = toggleMute(state);
  assert.equal(state.muted, true);
  assert.equal(r1.cue, null);
  const r2 = toggleMute(state);
  assert.equal(state.muted, false);
  assert.equal(r2.cue, 'paperTap');

  toggleReducedMotion(state);
  assert.equal(state.reducedMotion, true);
});

test('320px 与 390px 布局不重叠且触区 >= 44px，零/NaN 尺寸安全回退', () => {
  for (const [w, h] of [
    [320, 568],
    [390, 844],
  ]) {
    const l = computeHudLayout(w, h);
    const btns = [
      l.catBtn,
      l.muteBtn,
      l.motionBtn,
      l.townBtn,
      l.moodBtn,
      l.letterBtn,
      l.drawerCloseBtn,
      ...l.replyOptionRects,
    ];
    for (const b of btns) {
      assert.ok(b.h >= 44, `${w}x${h} 存在高度小于 44px 的按钮`);
      assert.ok(b.w >= 44, `${w}x${h} 存在宽度小于 44px 的按钮`);
      assert.ok(b.x >= 0 && b.x + b.w <= w, `${w}x${h} 按钮越出横向边界`);
      assert.ok(b.y >= 0 && b.y + b.h <= h, `${w}x${h} 按钮越出纵向边界`);
    }
    // 底部三按钮互不横向重叠
    assert.ok(l.townBtn.x + l.townBtn.w < l.moodBtn.x);
    assert.ok(l.moodBtn.x + l.moodBtn.w < l.letterBtn.x);
    // 顶部三按钮互不重叠
    assert.ok(l.catBtn.x + l.catBtn.w < l.muteBtn.x);
    assert.ok(l.muteBtn.x + l.muteBtn.w < l.motionBtn.x);
  }

  const fallback0 = computeHudLayout(0, 0, 0, 0, { width: 360, height: 740 });
  assert.deepEqual(fallback0.viewport, { width: 360, height: 740 });
  const fallbackNaN = computeHudLayout(Number.NaN, -50);
  assert.deepEqual(fallbackNaN.viewport, { width: 390, height: 844 });
});
