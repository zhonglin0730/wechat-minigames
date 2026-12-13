import type { Level } from '../core/game';
import { buildSingleBoard } from './single-board-generator';
import { weaveCampaignCrossings } from './early-crossings';
import { singleBoardSlotTargets, singleBoardSpecs } from './single-board-specs';

import { applyCampaignPalette, campaignLayout, currentCampaignRevision, type CampaignRevision } from './campaign-palette';

export { currentCampaignRevision };

const cache = new Map<string, readonly Level[]>();

/**
 * 百关主线统一采用「一关一盘 · 多层厚叠」模式（每关返回长度为 1 的单盘数组）。
 * 100 关从 12 卷（3 色 2 层）平滑递进至 60 卷（7 色 6 层），全部经七格求解器与三策略模拟校准。
 */
export function campaignRounds(level: number, deal81: 6 | 7 | 8 = 8, currentPalette = true, revision: CampaignRevision = currentCampaignRevision(level)): readonly Level[] {
  const key = level === 81 ? `81:${deal81}` : `${level}:${currentPalette ? revision : 0}`;
  const saved = cache.get(key);
  if (saved) return saved;
  const spec = singleBoardSpecs[level - 1];
  if (!spec) throw Error('unknown-campaign-level');
  const layout = currentPalette ? campaignLayout(level, revision) : undefined;
  const board = buildSingleBoard(layout?.template === undefined ? spec : {
    ...spec, template: layout.template, seed: layout.seed ?? spec.seed,
  }, deal81);
  if (layout) {
    weaveCampaignCrossings(level, board.ribbons, revision);
    if (layout.clip) {
      const [a, b] = layout.clip;
      board.clip = [board.ribbons[a - 1].id, board.ribbons[b - 1].id];
    }
    for (const number of layout.reverse ?? []) {
      const strip = board.ribbons[number - 1];
      strip.from = strip.from === 'start' ? 'end' : 'start';
    }
  }
  if (currentPalette) applyCampaignPalette(board, revision);
  const rounds: readonly Level[] = [board];
  cache.set(key, rounds);
  return rounds;
}

export function campaignSlotTarget(level: number): number {
  const target = singleBoardSlotTargets[level - 1];
  if (target === undefined) throw Error('unknown-campaign-level');
  return target;
}
