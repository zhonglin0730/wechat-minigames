import { expect, it } from 'vitest';
import { campaignRounds, campaignSlotTarget } from '../src/content/campaign-rounds';
import { buildSingleBoard } from '../src/content/single-board-generator';
import { singleBoardSpecs } from '../src/content/single-board-specs';
import { trayMainLevels } from '../src/content/tray-main';
import { clipPairs, validateLevel } from '../src/core/game';
import { createStorageSolver, emptyStorageBoard, storageAvailable, storageClear, storageStep } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';
import { paperPoint, polygonArea } from '../src/core/geometry';
import { minimumSevenSlots } from '../scripts/minimum-seven-slots';
import { exactCampaignDifficulty } from '../scripts/exact-campaign-difficulty';
import { auditMainlineDifficulty } from '../scripts/mainline-difficulty';

it('第 81 关在拆开双卷前能看清两端纸色和下层红卷头', () => {
  const board = campaignRounds(81)[0];
  const hits = createHitMap(board.ribbons, new Set());
  const available = storageAvailable(board, []).map(r => r.id);
  const area = (polygons: typeof hits.targets[number]['outline']) =>
    polygons.reduce((sum, polygon) => sum + polygonArea(polygon), 0);
  for (const id of ['sb81-41', 'sb81-44', 'sb81-50']) {
    const end = hits.targets.find(t => t.ribbon.id === id)!;
    expect(area(end.exposed) / area(end.outline), id).toBeGreaterThan(.95);
    expect(available).not.toContain(id);
    if (id !== 'sb81-41') {
      const r = end.ribbon;
      const eye = paperPoint(r, r.from === 'start' ? 17 : r.length - 17, r.width * .52);
      expect(hits.pick(eye.x, eye.y, true)?.ribbon.id).toBe(id);
    }
  }
});

it('第 81 关同盘七色保留夹子开路，提前取上方绿卷仍有机会自救', () => {
  const board = campaignRounds(81)[0];
  const original = buildSingleBoard(singleBoardSpecs[80], 6);
  expect(new Set(board.ribbons.map(r => r.color)).size).toBe(7);
  expect(board.ribbons.map(({color, ...r}) => r)).toEqual(original.ribbons.map(({color, ...r}) => r));
  expect(clipPairs(board)).toEqual(clipPairs(original));
  const six = structuredClone(board);
  for (const r of six.ribbons) if (r.color === 6) r.color = 3;
  const before = exactCampaignDifficulty(six), after = exactCampaignDifficulty(board);
  expect(after.random).toBeLessThan(before.random);
  expect(after.matching).toBeLessThan(before.matching * .8);
  expect(after.lookahead).toBeLessThan(before.lookahead);
  expect(after.lookahead).toBeGreaterThan(after.matching * 3);
  const take = (state: ReturnType<typeof emptyStorageBoard>, number: number) =>
    storageStep(board, state, { kind: 'take', id: `sb81-${number}` });
  const fork = [46, 47, 48, 37, 49, 38].reduce(take, emptyStorageBoard());
  const solver = createStorageSolver(board);
  expect(fork.tray).toHaveLength(4);
  const danger = [28, 51, 52, 54].reduce(take, fork);
  expect(danger.tray).toHaveLength(5);
  expect(take(danger, 44).tray).toHaveLength(7);
  const recovered = take(danger, 45);
  expect(recovered.tray).toHaveLength(3);
  expect(solver.solve(recovered.removed, 7)).toBeTruthy();
  const beforeClip = [51, 52, 54].reduce(take, fork);
  expect(beforeClip.tray).toHaveLength(4);
  const withClip = take(beforeClip, 44);
  expect(withClip.tray).toHaveLength(6);
  const withRed = take(withClip, 41);
  expect(withRed.tray).toHaveLength(4);
  expect(withRed.packed).toBe(withClip.packed + 1);
  expect(solver.solve(withRed.removed, 7)).toBeTruthy();
});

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

it('百关按教学顺序加色，每个重配关都比原盘更难靠同色清盘', () => {
  for (let level = 1; level <= 100; level++) {
    const board = campaignRounds(level)[0];
    const previous = campaignRounds(level, 8, false)[0];
    const expected = level === 1 ? 3 : level === 2 ? 4 : level <= 4 ? 5 : level <= 22 ? 6 : 7;
    expect(new Set(board.ribbons.map(r => r.color)).size, String(level)).toBe(expected);
    expect(board.ribbons.map(({color, ...r}) => r)).toEqual(previous.ribbons.map(({color, ...r}) => r));
    if (level === 1 || level === 81) { expect(board).toEqual(previous); continue; }
    const now = exactCampaignDifficulty(board), old = exactCampaignDifficulty(previous);
    expect(now.matching, String(level)).toBeLessThan(old.matching - 1e-10);
    expect(now.lookahead, String(level)).toBeLessThanOrEqual(old.lookahead + 1e-10);
    expect(now.random, String(level)).toBeLessThanOrEqual(old.random + 1e-10);
  }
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
