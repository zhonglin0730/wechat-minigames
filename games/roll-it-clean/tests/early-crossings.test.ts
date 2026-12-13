import { expect, it } from 'vitest';
import { campaignRounds } from '../src/content/campaign-rounds';
import { blockers } from '../src/core/game';
import { paperPoint, paperPolygon, polygonArea, polygonIntersection } from '../src/core/geometry';
import { canPackInLastSlots, createStorageSolver, findRecovery, replayStorage, storageAvailable, storageStep } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';

const lowerHalf = [9,20,19,17,1,23,18,24,8,12,14,21,22,10,11,13,16];
const twoWays = [19,22,18,17,21,20,10,9];
const crossings = [
  { level: 5, prefix: [24,22,23,16,20,18,14,12,10,6,4], upper: 21, lower: 19, traps: [2] },
  { level: 6, prefix: [24,21,22,18,19,23,20,17,16,13,10], upper: 15, lower: 12, traps: [14] },
  { level: 7, prefix: [24,20,21,22,19,8,23,18,14,12,15,10,13,11], upper: 17, lower: 1, traps: [9,16], revision: 3 as const },
  { level: 7, prefix: [9,20,19,18,10,12,14,21,22,23,11,24,8,13], upper: 17, lower: 1, traps: [4,15,16] },
  { level: 7, prefix: lowerHalf, upper: 15, lower: 5, traps: [3] },
  { level: 7, prefix: lowerHalf, upper: 15, lower: 7, traps: [3] },
  { level: 8, prefix: twoWays, upper: 11, lower: 2, traps: [12] },
  { level: 8, prefix: twoWays, upper: 24, lower: 23, traps: [12] },
  { level: 12, prefix: [27,21,14,23,22], upper: 26, lower: 25, traps: [17] },
];

for (const { level, prefix, upper, lower, traps, revision } of crossings) {
  it(`第 ${level} 关${revision ? '旧局' : ''}五格已占时，卷走 ${upper} 可露出 ${lower} 成包，选错开路纸会满架`, () => {
    const board = campaignRounds(level,8,true,revision)[0];
    const id = (z: number) => `sb${level}-${z}`;
    const history = prefix.map(id);
    const rack = replayStorage(board, history.map(id => ({ kind: 'take', id })));
    expect(rack.tray).toHaveLength(5);
    const legal = storageAvailable(board, history).map(r => r.id);
    expect(legal).toEqual(expect.arrayContaining([upper, ...traps].map(id)));
    if (level === 6) expect(board.ribbons[upper - 1].color).toBe(board.ribbons[traps[0] - 1].color);
    const removed = new Set(history);
    expect(blockers(board, id(lower), removed).map(r => r.id)).toEqual([id(upper)]);
    const hits = createHitMap(board.ribbons, removed);
    const end = hits.targets.find(target => target.ribbon.id === id(lower))!;
    const area = (polygons: typeof end.outline) => polygons.reduce((sum, p) => sum + polygonArea(p), 0);
    expect(area(end.exposed) / area(end.outline)).toBeGreaterThan(.95);
    const ribbon = end.ribbon;
    const mark = paperPoint(ribbon, ribbon.from === 'start' ? 3 : ribbon.length - 3, ribbon.width / 2);
    expect(hits.pick(mark.x, mark.y)?.ribbon.id).toBe(id(lower));
    if (level === 7) {
      const upperAngle = board.ribbons.find(r => r.id === id(upper))!.angle!;
      expect(Math.abs(upperAngle - ribbon.angle!)).toBeGreaterThanOrEqual(14);
    }
    const solver = createStorageSolver(board);
    const opened = storageStep(board, rack, { kind: 'take', id: id(upper) });
    expect(opened.tray).toHaveLength(6);
    const cleared = storageStep(board, opened, { kind: 'take', id: id(lower) });
    expect(cleared.tray).toHaveLength(4);
    expect(cleared.packed).toBe(rack.packed + 1);
    expect(solver.solve(cleared.removed, 7)).not.toBeNull();
    for (const trap of traps) expect(solver.solve([...history, id(trap)], 7)).toBeNull();
    if (level === 6) {
      // 选了斜绿纸才发现米白卷仍压着。再收横绿纸会满架，退回两卷还能换顺序。
      const wrong = storageStep(board, rack, { kind: 'take', id: id(traps[0]) });
      const full = storageStep(board, wrong, { kind: 'take', id: id(upper) });
      expect(full.tray).toHaveLength(7);
      const recovery = findRecovery(board, full, solver);
      expect(recovery?.steps).toBe(2);
      expect(recovery?.before.tray).toEqual(rack.tray);
      expect(recovery?.before.removed).toEqual(history);
    }
  });
}

it.each([
  {level:7, prefix:[9,21,23,24], rolls:[22,11,8,13,15]},
  {level:12, prefix:[17,23,22,26,25,20,24,16,19,27,21,14,13,12,5,7], rolls:[6,18,11,10,9]},
  {level:15, prefix:[17,23,22,26,25,27,21,14,20,24,19,13,18,11,12,7], rolls:[5,16,10,4,9]},
])('第 $level 关收工前能看到三对的机会，亲手连收三包后仍有余盘', ({level,prefix,rolls})=>{
  const board=campaignRounds(level)[0];
  const take=(z:number)=>({kind:'take' as const,id:board.ribbons[z-1].id});
  let rack=replayStorage(board,prefix.map(take));
  const initial=rack.packed, heads=createHitMap(board.ribbons,new Set(rack.removed)).targets;
  const area=(polys:typeof heads[number]['outline'])=>polys.reduce((sum,p)=>sum+polygonArea(p),0);
  for(const n of rolls){
    const target=heads.find(t=>t.ribbon.z===n)!;
    expect(target.ribbon.kraft).toBeFalsy();
    expect(area(target.exposed)/area(target.outline)).toBeGreaterThan(.8);
  }
  expect(rolls.some(n=>blockers(board,take(n).id,new Set(rack.removed)).length)).toBe(true);
  expect(rolls.map(n=>{
    rack=storageStep(board,rack,take(n));
    return rack.tray.length;
  })).toEqual([5,6,4,2,0]);
  expect(rack.packed-initial).toBe(3);
  expect(createStorageSolver(board).solve(rack.removed,7)!.length).toBeGreaterThanOrEqual(6);
});

it('第 7 关先收蓝包后，留三格能揭开黄纸两端。先凑紫对则要回到这个分叉', () => {
  const board = campaignRounds(7)[0], solver = createStorageSolver(board);
  const take = (z: number) => ({ kind: 'take' as const, id: board.ribbons[z - 1].id });
  const fork = replayStorage(board, [23,24,8,20,22,21,15,13,11,19,17,18,12].map(take));
  expect(fork.tray).toHaveLength(4);
  expect(fork.packed).toBe(3);
  expect(blockers(board, take(7).id, new Set(fork.removed)).map(r => r.z).sort((a,b) => a-b)).toEqual([9,16]);
  for (const order of [[16,9],[9,16]]) {
    const open = order.reduce((s,z) => storageStep(board,s,take(z)), fork);
    expect(open.tray).toHaveLength(6);
    const packed = storageStep(board,open,take(7));
    expect(packed.tray).toHaveLength(4);
    expect(packed.packed).toBe(4);
    expect(solver.solve(packed.removed,7)).not.toBeNull();
  }
  const purple = storageStep(board,fork,take(10));
  expect(purple.tray).toHaveLength(5);
  expect(solver.solve(purple.removed,7)).toBeNull();
  const full = [16,14].reduce((s,z) => storageStep(board,s,take(z)), purple);
  expect(full.tray).toHaveLength(7);
  const recovery = findRecovery(board,full,solver);
  expect(recovery?.steps).toBe(3);
  // 撤回会还原纸架、得分和连击，曾经占满七格仍计入本盘峰值。
  expect(recovery?.before).toEqual({...fork,peakSlots:7});
});

it('第 4 关分辨最后一格能否成包，扩格后按实际容量重新判断', () => {
  const level = campaignRounds(4)[0];
  const take = (n: number) => ({ kind: 'take' as const, id: `sb4-${n}` });
  const fork = replayStorage(level, [17,16,20,15,21,14,8,19,13,12,5,18,11,10].map(take));
  const upper = storageStep(level, fork, take(9));
  const lower = storageStep(level, fork, take(7));
  expect(canPackInLastSlots(level, upper)).toBe(false);
  expect(canPackInLastSlots(level, lower)).toBe(true);
  expect(canPackInLastSlots(level, storageStep(level, upper, take(7)))).toBe(false);
  expect(canPackInLastSlots(level, storageStep(level, upper, { kind: 'expand' }))).toBe(true);
  expect(canPackInLastSlots(level, storageStep(level, fork, { kind: 'expand' }))).toBeUndefined();
});

const reserveForks = [
  // 两条米白都能卷。26 号压着绿纸，16 号只会放开橘纸。
  { level: 10, used: 3, prefix: [27,21,25,23,20,18], trap: 16, paths: [[26,24,22,19,17]], wrongPath: [13,11,26] },
  { level: 10, used: 4, prefix: [27,21,25,23,20,18,26], trap: 16, paths: [[24,22,19,17]] },
  { level: 11, used: 4, prefix: [17,27,21,23,22,26,25], trap: 20, paths: [[14,24,16,15], [24,14,16,15]] },
  { level: 12, used: 4, prefix: [17,26,25,20,23,22,24,16,15,27], trap: 8, paths: [[19,18,11,21], [19,18,21,11]] },
  { level: 17, used: 4, prefix: [29,28,30,24,22,27,21,23,26,25,15,19,18], trap: 17,
    paths: [[16,20,14,8], [16,20,14,12], [20,16,14,8], [20,16,14,12]] },
  { level: 19, used: 4, prefix: [17,1,24,25,27,28,29], trap: 9, packs: 3,
    paths: [[26,30,18,19,8], [30,26,8,18,19], [8,26,30,19,18]] },
];

it.each(reserveForks)('第 $level 关占 $used 格时能预判连收，选错可完整退回', ({ level, used, prefix, trap, paths, wrongPath, packs = 2 }) => {
  const board = campaignRounds(level)[0], solver = createStorageSolver(board);
  const take = (z: number) => ({ kind: 'take' as const, id: `sb${level}-${z}` });
  const start = replayStorage(board, prefix.map(take));
  expect(start.tray).toHaveLength(used);
  const hits = createHitMap(board.ribbons, new Set(start.removed));
  for (const z of new Set([trap, ...paths.flat()])) {
    const target = hits.targets.find(t => t.ribbon.id === take(z).id)!;
    const r = target.ribbon;
    expect(r.kraft).toBeFalsy();
    const area = (polys: typeof target.outline) => polys.reduce((sum, poly) => sum + polygonArea(poly), 0);
    expect(area(target.exposed) / area(target.outline)).toBeGreaterThan(.8);
    const center = paperPoint(r, r.from === 'start' ? 3 : r.length - 3, r.width / 2);
    expect(hits.pick(center.x, center.y)?.ribbon.id).toBe(r.id);
  }
  for (const path of paths) {
    let boardState = start;
    const occupied = path.map(z => {
      boardState = storageStep(board, boardState, take(z));
      return boardState.tray.length;
    });
    const opening = used === 3 ? [4,5,6] : [5,6];
    expect(occupied).toEqual([...opening, ...[4,2,0].slice(0, packs)]);
    expect(boardState.packed).toBe(start.packed + packs);
    expect(solver.solve(boardState.removed, 7)).not.toBeNull();
  }
  const wrong = storageStep(board, start, take(trap));
  expect(solver.solve(wrong.removed, 7)).toBeNull();
  const mistakes = wrongPath ?? paths[0].slice(0, 2);
  const full = mistakes.reduce((b,z) => storageStep(board,b,take(z)), wrong);
  expect(full.tray).toHaveLength(7);
  const recovery=findRecovery(board, full, solver);
  expect(recovery?.steps).toBe(mistakes.length + 1);
  expect(recovery?.before.removed).toEqual(start.removed);
  expect(recovery?.after.removed).toEqual(wrong.removed);
  let back = full;
  for (let i = 0; i <= mistakes.length; i++) back = storageStep(board,back,{ kind: 'undo' });
  expect(back.removed).toEqual(start.removed);
  expect(back.tray).toEqual(start.tray);
});

it.each([
  { level: 17, upper: [16,20], lower: [14] },
  { level: 19, upper: [26,30], lower: [18,19] },
])('第 $level 关两条开路纸都明显压过成包纸，不能只搭上一个角', ({ level, upper, lower }) => {
  const board = campaignRounds(level)[0];
  const prefix = reserveForks.find(fork => fork.level === level)!.prefix;
  const removed = new Set(prefix.map(z => board.ribbons[z - 1].id));
  for (const z of lower) {
    const strip = board.ribbons[z - 1];
    const above = blockers(board, strip.id, removed);
    expect(above.map(r => r.z)).toEqual(upper);
    for (const top of above) {
      const overlap = polygonIntersection(paperPolygon(top), paperPolygon(strip));
      expect(polygonArea(overlap)).toBeGreaterThan(.8 * top.width * strip.width);
    }
  }
});

it('第 8 关先收黄包再误卷紫纸，满架时能退回到开橘包的选择', () => {
  const board = campaignRounds(8)[0];
  const take = (n: number) => ({ kind: 'take' as const, id: `sb8-${n}` });
  const fork = replayStorage(board, [...twoWays, 11, 2, 1].map(take));
  const purple = storageStep(board, fork, take(12));
  expect(storageAvailable(board, purple.removed).map(r => r.id)).not.toContain(take(3).id);
  const full = storageStep(board, purple, take(24));
  const solver = createStorageSolver(board);
  expect(full.tray).toHaveLength(7);
  expect(findRecovery(board, full, solver)?.steps).toBe(2);
  const saved = storageStep(board, storageStep(board, fork, take(24)), take(23));
  expect(saved.tray).toHaveLength(4);
  expect(solver.solve(saved.removed, 7)).not.toBeNull();
});
