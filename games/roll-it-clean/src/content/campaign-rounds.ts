import type { Level } from '../core/game';
import { buildSingleBoard } from './single-board-generator';
import { singleBoardSlotTargets, singleBoardSpecs } from './single-board-specs';

const cache = new Map<number, readonly Level[]>();

/**
 * 百关主线统一采用「一关一盘 · 多层厚叠」模式（每关返回长度为 1 的单盘数组）。
 * 100 关从 12 卷（3 色 2 层）平滑递进至 60 卷（6 色 6 层），全部经七格求解器与三策略模拟校准。
 */
export function campaignRounds(level: number): readonly Level[] {
  const saved = cache.get(level);
  if (saved) return saved;
  const spec = singleBoardSpecs[level - 1];
  if (!spec) throw Error('unknown-campaign-level');
  const rounds: readonly Level[] = [buildSingleBoard(spec)];
  cache.set(level, rounds);
  return rounds;
}

export function campaignSlotTarget(level: number): number {
  const target = singleBoardSlotTargets[level - 1];
  if (target === undefined) throw Error('unknown-campaign-level');
  return target;
}
