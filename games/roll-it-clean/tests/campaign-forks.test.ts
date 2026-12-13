import { expect, it } from 'vitest';
import { campaignRounds } from '../src/content/campaign-rounds';
import { blockers } from '../src/core/game';
import { createStorageSolver, replayStorage, storageStep } from '../src/core/storage-game';
import { exactCampaignDifficulty } from '../scripts/exact-campaign-difficulty';

it('六个开路关沿用原来的步数，凑色难度比各自前一关更高', () => {
  for (const level of [7,61,62,63,99,100]) {
    const previous = exactCampaignDifficulty(campaignRounds(level - 1)[0]);
    const old = exactCampaignDifficulty(campaignRounds(level, 8, true, 1)[0]);
    const current = exactCampaignDifficulty(campaignRounds(level)[0]);
    expect(current.moves).toBe(old.moves);
    expect(current.matching, `第 ${level} 关`).toBeLessThan(previous.matching);
  }
});

const forks = [
  { level: 61, prefix: [45,48,47,43,41,30,39,37,35,33,31,44,29,27,42,38,36,25], cover: 23, third: 21, trap: 34 },
  { level: 62, prefix: [42,44,47,45], cover: 46, third: 38, trap: 35 },
  { level: 99, prefix: [58,59,55,57,60,50,40,52,53,49,51,45], cover: 47, third: 43, trap: 46 },
  { level: 100, prefix: [58,59,55,54,57,60,52,46,48,44,42,50,40,49,51], cover: 38, third: 36, trap: 47 },
];

for (const {level, prefix, cover, third, trap} of forks) {
  it(`第 ${level} 关，余两格时能先开路再收第三卷，先凑对子会断路`, () => {
    const board = campaignRounds(level)[0];
    const take = (n: number) => ({kind: 'take' as const, id: `sb${level}-${n}`});
    const fork = replayStorage(board, prefix.map(take));
    expect(fork.tray).toHaveLength(5);
    expect(blockers(board, take(third).id, new Set(fork.removed)).map(r => r.id)).toEqual([take(cover).id]);
    const opened = storageStep(board, fork, take(cover));
    const packed = storageStep(board, opened, take(third));
    const wrong = storageStep(board, fork, take(trap));
    expect(packed.packed).toBe(fork.packed + 1);
    expect(wrong.tray).toHaveLength(6);
    const solver = createStorageSolver(board);
    expect(solver.solve(packed.removed, 7)).not.toBeNull();
    expect(solver.solve(wrong.removed, 7)).toBeNull();
  });
}

it('第63关两条米白卷都能打包，取走盖住43号卷的那条才有后路', () => {
  const board = campaignRounds(63)[0];
  const take = (n: number) => ({kind: 'take' as const, id: `sb63-${n}`});
  const fork = replayStorage(board, [46,44,42].map(take));
  expect(fork.tray).toHaveLength(4);
  expect(blockers(board, take(43).id, new Set(fork.removed)).map(r => r.id)).toEqual([take(45).id]);
  const solver = createStorageSolver(board);
  for (const choice of [38,45]) {
    const next = storageStep(board, fork, take(choice));
    expect(next.packed).toBe(fork.packed + 1);
    expect(solver.solve(next.removed, 7) !== null).toBe(choice === 45);
  }
});
