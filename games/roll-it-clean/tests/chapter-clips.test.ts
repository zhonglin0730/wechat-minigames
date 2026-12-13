import { expect, it } from 'vitest';
import { campaignRounds } from '../src/content/campaign-rounds';
import { blockers, clipPairs, clipPartner, type Level } from '../src/core/game';
import { paperPoint, paperPolygon, polygonArea, polygonIntersection } from '../src/core/geometry';
import { createStorageSolver, emptyStorageBoard, findRecovery, storageStep, type StorageBoard } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';

const cases = [
  { level: 24, name: '满六格也能从夹子先收蓝包', prefix: [33,32,31,30,27,26],
    picks: [25,24,23,22,18], slots: [4,5,6,5,3], wrong: [24], visible: [25,24], crossings: [] },
  { level: 28, name: '三条紫纸中选压蓝纸的一条', prefix: [33,32,31,30,29,28,27,26,23,25],
    picks: [22,19], slots: [6,4], wrong: [21,22], visible: [20,21,22,19], crossings: [[22,19]] },
  { level: 30, name: '先收靛蓝，再取米白和金黄', prefix: [33,32,31,30,28,25,23],
    picks: [29,26], slots: [5,3], wrong: [27,29], visible: [26,29], crossings: [[29,26]] },
  { level: 45, name: '紫橘夹子打开两包', prefix: [42,41,40,39,38,37,35,33,31],
    picks: [36,30,28], slots: [6,4,2], wrong: [29,36], visible: [30,28], crossings: [[32,30],[30,28]] },
  { level: 58, name: '攒绿黄两对，一夹收两包', prefix: [48,47,46,44],
    picks: [42,45], slots: [5,1], wrong: [], visible: [42], crossings: [] },
  { level: 60, name: '散橘纸先开米白', prefix: [47,46,44,48],
    picks: [40,30,45], slots: [6,4,3], wrong: [41,40], visible: [40,41,30], crossings: [[40,30]] },
  { level: 67, name: '同色双蓝夹先腾格', prefix: [54,53,52,51,46],
    picks: [50,41,48], slots: [4,5,4], wrong: [49], visible: [41], crossings: [[50,41]] },
  { level: 80, name: '留三格开米白和金黄', prefix: [54,53,52,51,47,46],
    picks: [49,45,42], slots: [6,4,2], wrong: [43,49], visible: [45,42], crossings: [[49,45],[45,42]] },
  { level: 95, name: '先取能打开散紫纸的夹子', prefix: [60,56,55],
    picks: [54,44,59], slots: [5,6,5], wrong: [59,54], visible: [44], crossings: [[54,44]] },
];

function visibleHeads(board: Level, removed: string[], ids: string[]) {
  const map = createHitMap(board.ribbons, new Set(removed));
  const area = (pieces: typeof map.targets[number]['outline']) => pieces.reduce((sum,p) => sum + polygonArea(p), 0);
  for (const id of ids) {
    const head = map.targets.find(t => t.ribbon.id === id)!;
    expect(head.ribbon.kraft, id).toBeUndefined();
    expect(area(head.exposed) / area(head.outline), id).toBeGreaterThan(.8);
    const r = head.ribbon;
    const center = paperPoint(r, r.from === 'start' ? 3 : r.length - 3, r.width / 2);
    expect(map.pick(center.x, center.y)?.ribbon.id, id).toBe(id);
  }
}

it.each(cases)('第 $level 关 · $name', ({level, prefix, picks, slots, wrong, visible, crossings}) => {
  const board = campaignRounds(level)[0], solver = createStorageSolver(board);
  const strip = (n: number) => board.ribbons[n - 1];
  const id = (n: number) => strip(n).id;
  const colors = (s: StorageBoard) => s.tray.map(key => board.ribbons.find(r => r.id === key)!.color).sort();
  const take = (s: StorageBoard, n: number) => {
    const next = storageStep(board, s, {kind:'take', id:id(n)});
    const other = clipPartner(board,id(n));
    if (other) {
      const alt = storageStep(board, s, {kind:'take', id:other});
      expect(alt.packed).toBe(next.packed);
      // 同色夹刚好成包时，留在架上的可能是另一端。比较剩余纸色和桌面，保留真实卷号。
      expect(colors(alt)).toEqual(colors(next));
      expect(alt.score).toBe(next.score);
      expect([...alt.removed].sort()).toEqual([...next.removed].sort());
    }
    return next;
  };
  visibleHeads(board, [], clipPairs(board).flat());
  const fork = prefix.reduce(take, emptyStorageBoard());
  visibleHeads(board, fork.removed, visible.map(id));
  for (const [top, bottom] of crossings) {
    const a = strip(top), b = strip(bottom);
    expect(blockers(board,b.id,new Set(fork.removed))).toContain(a);
    const overlap = polygonArea(polygonIntersection(paperPolygon(a),paperPolygon(b)));
    expect(overlap / (a.width * b.width)).toBeGreaterThan(.5);
  }
  let s = fork;
  for (const [i,n] of picks.entries()) {
    s = take(s,n);
    expect(s.tray).toHaveLength(slots[i]);
  }
  expect(solver.solve(s.removed,7)).not.toBeNull();
  if (wrong.length) {
    expect(solver.solve(take(fork,wrong[0]).removed,7)).toBeNull();
    const full = wrong.reduce(take,fork);
    expect(full.tray).toHaveLength(7);
    expect(findRecovery(board,full,solver)?.steps).toBe(wrong.length);
  }
  if (level === 24) {
    const last = picks.slice(0,3).reduce(take,fork);
    expect(last.tray).toHaveLength(6);
    expect(solver.solve(take(last,18).removed,7)).not.toBeNull();
  }
  if (level === 28) {
    for (const n of [20,21]) {
      expect(strip(n).color).toBe(strip(22).color);
      expect(solver.solve(take(fork,n).removed,7)).toBeNull();
    }
  }
  if (level === 58) {
    const early = take(fork,45), late = take(fork,42);
    expect(early.packed - fork.packed).toBe(1);
    expect(s.packed - late.packed).toBe(2);
    expect(take(early,42).tray).toEqual(s.tray);
  }
  if (level === 60) {
    expect(strip(40).color).toBe(strip(41).color);
    expect(take(fork,45).tray).toHaveLength(7);
  }
  if (level === 80) {
    const tight = prefix.slice(0,4).reduce(take,emptyStorageBoard());
    expect(tight.tray).toHaveLength(5);
    expect(take(tight,49).tray).toHaveLength(7);
  }
  if (level === 95) {
    expect(strip(54).color).toBe(strip(59).color);
    expect(take(fork,59).tray).toHaveLength(5);
  }
});
