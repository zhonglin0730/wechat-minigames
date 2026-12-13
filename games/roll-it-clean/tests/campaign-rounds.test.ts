import { expect, it } from 'vitest';
import { campaignRounds, campaignSlotTarget, currentCampaignRevision } from '../src/content/campaign-rounds';
import { buildSingleBoard } from '../src/content/single-board-generator';
import { singleBoardSpecs } from '../src/content/single-board-specs';
import { trayMainLevels } from '../src/content/tray-main';
import { blockers, clipPairs, overlaps, validateLevel, type Level } from '../src/core/game';
import { parseMainTray, roundsForRun, type MainTrayRun } from '../src/core/main-tray';
import { createStorageSolver, emptyStorageBoard, replayStorage, storageAvailable, storageClear, storageStep, storageTakeFits, type StorageBoard } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';
import { paperPoint, polygonArea } from '../src/core/geometry';
import { minimumSevenSlots } from '../scripts/minimum-seven-slots';
import { exactCampaignDifficulty } from '../scripts/exact-campaign-difficulty';
import { auditMainlineDifficulty } from '../scripts/mainline-difficulty';

it('第 95 关灯笼盘把最上两层和两枚夹子露出来，所有纸的交叠、方向、颜色不变', () => {
  const old = campaignRounds(95, 8, true, 3)[0], board = campaignRounds(95)[0];
  const overlapGraph = (l: Level) => l.ribbons.map(a => l.ribbons.filter(b => b.z>a.z && overlaps(a,b)).map(b=>b.id));
  expect(overlapGraph(board)).toEqual(overlapGraph(old));
  expect(board.ribbons.map(({id,z,from,color})=>({id,z,from,color}))).toEqual(old.ribbons.map(({id,z,from,color})=>({id,z,from,color})));
  const hits = createHitMap(board.ribbons, new Set());
  const area = (p: typeof hits.targets[number]['outline']) => p.reduce((v,a)=>v+polygonArea(a),0);
  const visible = hits.targets.filter(t => area(t.exposed) / area(t.outline) > .95).map(t=>t.ribbon.id);
  expect(visible).toEqual(expect.arrayContaining(clipPairs(board).flat()));
  expect(visible.length).toBeGreaterThanOrEqual(44);
  expect(board.ribbons.slice(-20).filter(r=>visible.includes(r.id))).toHaveLength(19);
});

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
  const expectedShape = original.ribbons.map(({color, ...r}) =>
    r.id === 'sb81-26' || r.id === 'sb81-27' ? {...r, from: 'end'} : r);
  expect(board.ribbons.map(({color, ...r}) => r)).toEqual(expectedShape);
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
    const actualSlots = minimumSevenSlots(board);
    expect(campaignSlotTarget(level)).toBe(actualSlots);
    expect(exactCampaignDifficulty(board).minimumSlots, `第 ${level} 关最低占格`).toBe(actualSlots);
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
      expect(prev.matching - next.matching, pair).toBeGreaterThan(.01);
      expect(next.matchingForkSteps, pair).toBeGreaterThanOrEqual(i < 6 ? 2 : 3);
    }
    if (i < 8) expect(next.matchingForkSteps, pair).toBeGreaterThan(prev.matchingForkSteps);
    if (i < 20) expect(next.matchingSafeTail, pair).toBeLessThan(8);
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
    // 加色版只改颜色。之后重调的盘面另外验证开路、收尾和旧局续玩。
    const paletteBoard = campaignRounds(level, 8, true, 2)[0];
    expect(paletteBoard.ribbons.map(({color, ...r}) => r)).toEqual(previous.ribbons.map(({color, ...r}) => r));
    if (currentCampaignRevision(level) === 2) expect(board).toBe(paletteBoard);
    else {
      const now = exactCampaignDifficulty(board), before = exactCampaignDifficulty(paletteBoard);
      if (level <= 20) expect(now.matchingForkSteps, String(level)).toBeGreaterThan(before.matchingForkSteps);
      for (const policy of ['random', 'matching', 'lookahead'] as const) {
        expect(now[policy], `第 ${level} 关 ${policy}`).toBeLessThanOrEqual(before[policy]);
      }
    }
    if (level === 1 || level === 81) { expect(board).toEqual(previous); continue; }
    const now = exactCampaignDifficulty(board), old = exactCampaignDifficulty(previous);
    expect(now.matching, String(level)).toBeLessThan(old.matching - 1e-10);
    expect(now.lookahead, String(level)).toBeLessThanOrEqual(old.lookahead + 1e-10);
    expect(now.random, String(level)).toBeLessThanOrEqual(old.random + 1e-10);
  }
}, 180000);

const crossingCases = [
  { level: 32, prefix: [29,32,35,31,30,28,34,27,33,26,24,25,23,22,18,21,20,19,17], occupied: 5, gate: 16, goal: 15, decoy: 9 },
  { level: 47, prefix: [41,40,39,38,42,31,32,33,29,36,30,28,35,27,26,25,24], occupied: 4, gate: 23, goal: 22, decoy: 17 },
  { level: 91, prefix: [51,57,55,54,45,52,50,48,53], occupied: 5, gate: 44, goal: 41, decoy: 42 },
];

it.each(crossingCases)('第 $level 关的目标卷头可见；提前开路能续卷，另一条合法选择会失去解', point => {
  const board = campaignRounds(point.level)[0];
  const id = (n: number) => `sb${point.level}-${n}`;
  const rack = replayStorage(board, point.prefix.map(n => ({ kind: 'take', id: id(n) })));
  expect(rack.tray).toHaveLength(point.occupied);
  const gone = new Set(rack.removed), goal = id(point.goal), gate = id(point.gate);
  expect(blockers(board, goal, gone).map(r => r.id)).toEqual([gate]);
  const target = createHitMap(board.ribbons, gone).targets.find(t => t.ribbon.id === goal)!;
  const area = (pieces: typeof target.exposed) => pieces.reduce((sum,p) => sum + polygonArea(p), 0);
  expect(target.ribbon.kraft).toBeUndefined();
  expect(area(target.exposed) / area(target.outline)).toBeGreaterThan(.8);
  const solver = createStorageSolver(board);
  const wrong = storageStep(board, rack, { kind: 'take', id: id(point.decoy) });
  expect(wrong.tray.length).toBeLessThan(7);
  expect(solver.solve(wrong.removed)).toBeNull();
  const opened = storageStep(board, rack, { kind: 'take', id: gate });
  const through = storageStep(board, opened, { kind: 'take', id: goal });
  expect(solver.solve(through.removed)).not.toBeNull();
});

const revisedFirstChapter = [2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const reserveLevels = [10, 11, 12, 17, 19];
it.each([...revisedFirstChapter, 24, 28, 30, 32, 45, 47, 58, 60, 67, 72, 80, 91, 95])('第 %i 关在途局沿用旧盘，新开的盘也能保持当前纸架', level => {
  const older = campaignRounds(level, 8, true, 2)[0], latest = campaignRounds(level)[0];
  const reserve = reserveLevels.includes(level);
  const streak = [7,12,15].includes(level);
  const fifth = streak || level === 95;
  expect(currentCampaignRevision(level)).toBe(fifth ? 5 : reserve ? 4 : 3);
  if (streak) {
    const old = campaignRounds(level,8,true,reserve ? 4 : 3)[0];
    expect(old.ribbons).not.toEqual(latest.ribbons);
    expect(old.ribbons.map(({color,...r})=>r)).toEqual(latest.ribbons.map(({color,...r})=>r));
  }
  if (reserve) expect(campaignRounds(level, 8, true, 3)[0].ribbons).not.toEqual(latest.ribbons);
  if (revisedFirstChapter.includes(level)) {
    expect(latest.ribbons).not.toEqual(older.ribbons);
  } else if ([45, 58, 67, 95].includes(level)) {
    const covered = (l: Level) => l.ribbons.map(r => blockers(l, r.id, new Set()).map(b => b.id));
    expect(covered(latest)).toEqual(covered(older));
    expect(clipPairs(latest)).toEqual(clipPairs(older));
    expect(latest.ribbons.map(r => r.color)).not.toEqual(older.ribbons.map(r => r.color));
  } else if (level === 72) {
    expect(latest.ribbons.map(({color, ...r}) => r)).toEqual(older.ribbons.map(({color, ...r}) => r));
    expect(clipPairs(latest)).toEqual(clipPairs(older));
    expect(latest.ribbons.filter((r,i) => r.color !== older.ribbons[i].color).map(r => r.id))
      .toEqual([1,12,16,23].map(n => `sb72-${n}`));
  } else {
    expect(latest.ribbons.map(r => blockers(latest, r.id, new Set()).map(b => b.id)))
      .not.toEqual(older.ribbons.map(r => blockers(older, r.id, new Set()).map(b => b.id)));
  }
  const revisions = [2, 3, ...(reserve ? [4] as const : []), ...(fifth ? [5] as const : [])] as const;
  for (const revision of revisions) {
    const board = campaignRounds(level, 8, true, revision)[0];
    if (revision === currentCampaignRevision(level)) expect(board).toBe(latest);
    const events = createStorageSolver(board).solve()!.slice(0, level <= 20 ? 8 : 12).map(id => ({ kind: 'take' as const, id }));
    const run: MainTrayRun = { level, campaignPalette: revision, challengeId: 'challenge-1', roundIndex: 0,
      initialCapacity: 7, events, elapsedMs: 6000 };
    const data = { ...parseMainTray(undefined, trayMainLevels), current: run };
    const restored = parseMainTray(JSON.parse(JSON.stringify(data)), trayMainLevels).current!;
    expect(restored).toEqual(run);
    expect(roundsForRun(restored)[0]).toBe(board);
    expect(replayStorage(roundsForRun(restored)[0],restored.events)).toEqual(replayStorage(board,events));
  }
});

it('第 72 关的两条完整走法均可原样清盘，收尾要到最后五步才能任意点', () => {
  const traces = [
    { oldTail: 17, rolls: [48,47,54,53,51,50,49,45,52,43,40,39,44,36,42,41,32,38,31,30,35,34,33,29,27,26,28,25,24,23,22,21,20,18,16,9,19,17,15,14,13,12,11,8,7,5,10,6,4,3,2,1] },
    { oldTail: 20, rolls: [48,47,54,46,51,50,49,45,36,52,43,44,40,39,42,41,32,35,34,33,38,31,29,27,30,28,26,25,24,23,18,16,22,21,20,17,15,14,13,19,9,12,8,11,7,5,10,6,4,3,2,1] },
  ];
  function everyMoveStillWins(board: Level, state: StorageBoard, memo = new Map<string, boolean>()): boolean {
    if (storageClear(board,state)) return true;
    if (state.tray.length >= state.capacity) return false;
    const key = state.removed.slice().sort().join(',');
    const cached = memo.get(key);
    if (cached !== undefined) return cached;
    const choices = storageAvailable(board,state.removed).filter(r => storageTakeFits(board,state,r.id));
    const wins = choices.length > 0 && choices.every(r =>
      everyMoveStillWins(board,storageStep(board,state,{ kind:'take',id:r.id }),memo));
    memo.set(key,wins);
    return wins;
  }
  for (const { oldTail, rolls } of traces) {
    const events = rolls.map(n => ({ kind: 'take' as const, id: `sb72-${n}` }));
    for (const [revision, remaining] of [[2, oldTail], [3, 5]] as const) {
      const board = campaignRounds(72, 8, true, revision)[0];
      const boundary = events.length - remaining;
      expect(everyMoveStillWins(board,replayStorage(board,events.slice(0,boundary-1)))).toBe(false);
      expect(everyMoveStillWins(board,replayStorage(board,events.slice(0,boundary)))).toBe(true);
      expect(storageClear(board,replayStorage(board,events))).toBe(true);
    }
  }
});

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
