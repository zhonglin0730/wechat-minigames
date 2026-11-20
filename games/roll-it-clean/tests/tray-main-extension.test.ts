import { expect, it } from 'vitest';
import { TRAY_MAIN_EXTENSION_SECONDS, trayMainExtension } from '../src/content/tray-main-extension';
import { kraftCovers, validateLevel, type Level } from '../src/core/game';
import { createStorageSolver, emptyStorageBoard, storageAvailable, storageClear, storageStep, type StorageBoard } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';

// 七格，无辅助、忽略倒计时。每一步等概率选任意可拿的纸带，仅用于比较关卡。
// 数组依次为关卡、最少取卷数、可达盘面数、死局盘面数、随机成功率（万分比）。
const expected = [
 [21, 6, 33, 0, 10000],
 [22, 9, 17, 0, 10000],
 [23, 12, 30, 0, 10000],
 [24, 15, 23, 0, 10000],
 [25, 9, 21, 0, 10000],
 [26, 12, 60, 1, 7576],
 [27, 15, 75, 2, 6210],
 [28, 12, 32, 0, 10000],
 [29, 15, 175, 10, 7234],
 [30, 18, 111, 9, 6499],
 [31, 12, 50, 3, 8848],
 [32, 12, 106, 1, 8002],
 [33, 15, 118, 5, 6449],
 [34, 15, 181, 8, 6860],
 [35, 18, 206, 12, 4821],
 [36, 12, 44, 1, 7778],
 [37, 15, 148, 13, 7494],
 [38, 15, 66, 6, 5788],
 [39, 12, 38, 1, 6921],
 [40, 18, 187, 7, 4343],
] as const;

function audit(level: Level) {
 const solver = createStorageSolver(level);
 const memo = new Map<string, number>();
 let deadlocks = 0;
 function visit(board: StorageBoard): number {
  // 在无辅助七格中，已取集合决定几何阻挡与每色在架余数。
  const key = [...board.removed].sort().join(',');
  const known = memo.get(key);
  if (known !== undefined) return known;
  let chance = 1;
  if (!storageClear(level, board)) {
   if (!solver.solve(board.removed, 7)) {
    deadlocks++;
    chance = 0;
   } else {
    const targets = createHitMap(level.ribbons, new Set(board.removed));
    const choices = storageAvailable(level, board.removed);
    const sum = choices.reduce((total, ribbon) => {
     const point = targets.point(ribbon.id);
     expect(targets.pick(point.x, point.y)?.ribbon.id).toBe(ribbon.id);
     return total + visit(storageStep(level, board, {kind:'take', id:ribbon.id}));
    }, 0);
    chance = sum / choices.length;
   }
  }
  memo.set(key, chance);
  return chance;
 }
 const chance = visit(emptyStorageBoard());
 return {states: memo.size, deadlocks, chance: Math.round(chance * 10000)};
}

it.each(expected)('第 %i 关的几何、七格最短解、死局数和可触控卷头', (id, steps, states, deadlocks, chance) => {
 const level = trayMainExtension[id - 21];
 expect(level.id).toBe(id);
 expect(validateLevel(level)).toEqual([]);
 expect(new Set(level.ribbons.map(ribbon => ribbon.z)).size).toBe(steps);
 expect(TRAY_MAIN_EXTENSION_SECONDS[id - 21]).toBeGreaterThanOrEqual(45);
 expect(TRAY_MAIN_EXTENSION_SECONDS[id - 21]).toBeLessThanOrEqual(120);
 for (const ribbon of level.ribbons.filter(ribbon => ribbon.kraft)) {
  expect(kraftCovers(level, ribbon)).not.toHaveLength(0);
 }
 const route = createStorageSolver(level).solve([], 7);
 // 每一步只取一卷，清盘必须取完每一卷，因此有效路线的长度就是最少步数。
 expect(route).toHaveLength(steps);
 const cleared = route!.reduce((board, id) => storageStep(level, board, {kind:'take', id}), emptyStorageBoard());
 expect(storageClear(level, cleared)).toBe(true);
 expect(audit(level)).toEqual({states, deadlocks, chance});
});

it('第 21 关三个直接可及的朱橘卷连收后立刻扎出第一包', () => {
 const [level] = trayMainExtension;
 const immediatePicks = ['m21-1','m21-2','m21-3'];
 const available = storageAvailable(level, []);
 expect(available.filter(ribbon => ribbon.color === 0).map(ribbon => ribbon.id)).toEqual(immediatePicks);
 const firstBundle = immediatePicks.reduce((board, id) => storageStep(level, board, {kind:'take', id}), emptyStorageBoard());
 expect(firstBundle).toMatchObject({packed:1, tray:[], capacity:7});
 expect(storageClear(level, firstBundle)).toBe(false);
});
