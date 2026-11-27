import { expect, it } from 'vitest';
import { campaignRounds, campaignSlotTarget } from '../src/content/campaign-rounds';
import { trayMainLevels } from '../src/content/tray-main';
import { clipPairs, validateLevel } from '../src/core/game';
import { createStorageSolver, emptyStorageBoard, storageAvailable, storageClear, storageStep } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';
import { minimumSevenSlots } from '../scripts/minimum-seven-slots';
import { exactCampaignDifficulty } from '../scripts/exact-campaign-difficulty';
import { auditMainlineDifficulty } from '../scripts/mainline-difficulty';

it('百关统一为一关一盘多层厚叠，可直接抬卷、七格清盘且机关按教学次序出现', async () => {
  for (const original of trayMainLevels) {
    await new Promise(resolve => setTimeout(resolve, 0));
    const level = original.id;
    const rounds = campaignRounds(level);
    expect(rounds.length, `第 ${level} 关应为一关一盘`).toBe(1);
    const board = rounds[0];
    expect(campaignSlotTarget(level)).toBe(minimumSevenSlots(board));
    expect(board.id).toBe(level);
    expect(board.liftAfterRoll).toBe(true);
    if (level === 7) {
      const hits = createHitMap(board.ribbons, new Set());
      const entrances = storageAvailable(board, []).map(r => hits.point(r.id));
      expect(entrances.length, '第 7 关开场应能从多个露出的卷头着手').toBeGreaterThanOrEqual(3);
      expect(entrances.some(a => entrances.some(b => Math.hypot(a.x - b.x, a.y - b.y) >= 100))).toBe(true);
    }
    expect(validateLevel(board)).toEqual([]);
    const kraft = board.ribbons.filter(r => r.kraft).length;
    expect(kraft).toBeLessThanOrEqual(level < 5 ? 0 : level < 27 ? 1 : 2);
    expect(clipPairs(board).length).toBeLessThanOrEqual(level < 23 ? 0 : level < 42 ? 1 : 2);
    const route = createStorageSolver(board).solve([], 7);
    expect(route, `第 ${level} 关七格无解`).toBeTruthy();
    let state = emptyStorageBoard();
    for (const id of route!) state = storageStep(board, state, { kind: 'take', id });
    expect(storageClear(board, state)).toBe(true);
    expect(state.packed).toBe(board.ribbons.length / 3);
  }
}, 180000);

it('七格单盘的实际点击数和三种策略逐关比较，含章末到下一章', () => {
  const curves = trayMainLevels.map(({ id }) => exactCampaignDifficulty(campaignRounds(id)[0]));
  for (let i = 1; i < curves.length; i++) {
    const prev = curves[i - 1], next = curves[i];
    const pair = `第 ${i} → ${i + 1} 关`;
    expect(next.moves, pair).toBeGreaterThanOrEqual(prev.moves);
    for (const policy of ['random', 'matching', 'lookahead'] as const) {
      expect(next[policy], `${pair} ${policy} 回落`).toBeLessThanOrEqual(prev[policy] + 1e-10);
    }
    expect(next.moves > prev.moves || next.lookahead < prev.lookahead - 1e-10, pair).toBe(true);
    if (i >= 4 && i <= 7) {
      expect(prev.random - next.random, pair).toBeLessThanOrEqual(.15);
      expect(prev.matching - next.matching, pair).toBeLessThanOrEqual(.10);
      expect(prev.lookahead - next.lookahead, pair).toBeLessThanOrEqual(.065);
    }
  }
  expect(campaignRounds(1)[0].ribbons.length).toBe(12);
  expect(curves[0].random).toBeCloseTo(1, 10);
  expect(campaignRounds(100)[0].ribbons.length).toBe(60);
  expect(curves[99].lookahead).toBeGreaterThan(.03);
}, 180000);

it('精确概率与按实盘动作回放的策略审计一致，覆盖普通卷和回形针', () => {
  const clipBoard = trayMainLevels.find(board => clipPairs(board).length && board.ribbons.length <= 21)!;
  expect(clipBoard).toBeDefined();
  for (const board of [campaignRounds(3)[0], clipBoard]) {
    const actual = exactCampaignDifficulty(board);
    const reference = auditMainlineDifficulty(board, () => {});
    expect(actual.moves).toBe(reference.moves);
    expect(Math.round(actual.random * 10000)).toBe(reference.chance);
    expect(Math.round(actual.matching * 10000)).toBe(reference.matching);
    expect(Math.round(actual.lookahead * 10000)).toBe(reference.lookahead);
  }
});
