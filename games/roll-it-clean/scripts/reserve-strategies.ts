import { clipPartner, emptyColorCounts, kraftCovers, type Level, type Ribbon } from '../src/core/game';
import { emptyStorageBoard, storageAvailable, storageClear, storageFull, storageStep, storageTakeFits, type StorageBoard } from '../src/core/storage-game';
import { createHitMap } from '../src/render/hit';

// 只在离线校验中使用。策略可以观察下一手的压叠关系，但不能读到下面尚未揭开的颜色。
export function createReserveChoices(level: Level) {
  const strips = new Map(level.ribbons.map(r => [r.id, r]));
  const covers = new Map(level.ribbons.filter(r => r.kraft).map(r => [r, kraftCovers(level, r)]));
  const visibleHeads = (removed: ReadonlySet<string>) => new Set(createHitMap(level.ribbons, removed)
    .targets.filter(t => t.exposed.length).map(t => t.ribbon));
  // 移走纸条不会重新遮住卷头。
  const initial = visibleHeads(new Set());
  function counts(board: StorageBoard) {
    const values = emptyColorCounts();
    for (const id of board.tray) values[strips.get(id)!.color]++;
    return values;
  }

  return (board: StorageBoard) => {
    if (storageFull(board)) return [];
    const available = storageAvailable(level, board.removed);
    const rack = counts(board);
    const removed = new Set(board.removed);
    let heads: Set<Ribbon> | undefined;
    function visible(r: Ribbon) {
      if (available.includes(r)) return true;
      if (covers.get(r)?.some(upper => !removed.has(upper.id))) return false;
      return initial.has(r) || (heads ??= visibleHeads(removed)).has(r);
    }

    return available.filter(r => storageTakeFits(level, board, r.id)).map(r => {
      const partner = clipPartner(level, r.id);
      const match = Math.max(rack[r.color], partner ? rack[strips.get(partner)!.color] : 0);
      const after = storageStep(level, board, { kind: 'take', id: r.id });
      const free = after.capacity - after.tray.length;
      const next = counts(after);
      let follow = -1;
      if (free > 0) {
        for (const q of storageAvailable(level, after.removed)) {
          if (next[q.color] <= follow || !storageTakeFits(level, after, q.id) || !visible(q)) continue;
          follow = next[q.color];
          if (follow === 2) break;
        }
      }
      // 按整夹入架后的余量判断。若所有选择都危险，两种策略仍依据各自的偏好继续。
      const risk = free <= 1 && follow < 2;
      const lateReserve = match - (risk ? 10 : 0);
      // 沿用首章试玩的排序，依次看风险、本手包数、下一手、当前凑色和余格。
      const earlyReserve = (after.packed - board.packed) * 40 + follow * 10 + match * 2 + free - (risk ? 200 : 0);
      return { id: r.id, after, match, follow, lateReserve, earlyReserve };
    });
  };
}

// 同分时每个可点的卷头等概率。只展开本策略会走的分支，不用求解器替玩家避开无解局。
export function auditReserveStrategies(level: Level) {
  const choices = createReserveChoices(level);
  const memo = new Map<string, ReturnType<typeof choices>>();
  function probability(policy: 'match' | 'lateReserve' | 'earlyReserve') {
    const rates = new Map<string, number>();
    function walk(board: StorageBoard): number {
      if (storageClear(level, board)) return 1;
      if (storageFull(board)) return 0;
      const key = board.removed.slice().sort().join(',');
      const cached = rates.get(key);
      if (cached !== undefined) return cached;
      const options = memo.get(key) ?? choices(board);
      memo.set(key, options);
      const best = Math.max(...options.map(o => o[policy]));
      const ties = options.filter(o => o[policy] === best);
      const chance = ties.length ? ties.reduce((sum, o) => sum + walk(o.after), 0) / ties.length : 0;
      rates.set(key, chance);
      return chance;
    }
    return walk(emptyStorageBoard());
  }
  return { matching: probability('match'), lateReserve: probability('lateReserve'), earlyReserve: probability('earlyReserve') };
}

export const reserveLabels = {
  lateShortcut: '临满才看也容易过',
  lateSpike: '临满留格比上关容易至少25个百分点',
};
export type ReserveWarning = keyof typeof reserveLabels;

// 触发时复看盘面，不强求两种留格策略也逐关单调。
export function reserveWarnings(row: { matching: number; lateReserve: number }, previous?: { lateReserve: number }) {
  const warnings: ReserveWarning[] = [];
  if (row.matching < .5 && row.lateReserve >= .9) warnings.push('lateShortcut');
  if (previous && row.lateReserve - previous.lateReserve >= .25) warnings.push('lateSpike');
  return warnings;
}
