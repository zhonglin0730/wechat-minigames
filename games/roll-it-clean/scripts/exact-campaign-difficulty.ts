import { blockers, emptyColorCounts, clipPairs, clipPartner, type Level } from '../src/core/game';

type Outcome = { random: number; matching: number; lookahead: number; bestRank: number };
const clear: Outcome = { random: 1, matching: 1, lookahead: 1, bestRank: 0 };
const stuck: Outcome = { random: 0, matching: 0, lookahead: 0, bestRank: 0 };

// 每个已取集合唯一决定各色在架的余数。缓存所有走法，包括选错后尚可继续点的状态。
// 计算三种选卷策略的清盘概率。平分选择机会，可避免固定随机种子造成的相邻关假回落。
export function exactCampaignDifficulty(level: Level) {
  const ribbons = level.ribbons;
  const index = new Map(ribbons.map((r, i) => [r.id, i]));
  const bits = ribbons.map((_, i) => 1n << BigInt(i));
  const all = (1n << BigInt(ribbons.length)) - 1n;
  const options = ribbons.map((r, i) => {
    const other = clipPartner(level, r.id);
    const partner = other === undefined ? undefined : index.get(other);
    const deps = blockers(level, r.id, new Set()).reduce((mask, b) => mask | bits[index.get(b.id)!], 0n);
    return { color: r.color, partnerColor: partner === undefined ? undefined : ribbons[partner].color,
      take: bits[i] | (partner === undefined ? 0n : bits[partner]), deps };
  });
  const memo = new Map<bigint, Outcome>();
  function visit(mask: bigint, counts: number[], space: number): Outcome {
    if (mask === all) return clear;
    if (space === 0) return stuck;
    const cached = memo.get(mask);
    if (cached) return cached;
    let sum = 0, choices = 0;
    let bestRank = -1, bestPlan = -1;
    let matchSum = 0, matchPlanSum = 0, matchChoices = 0;
    let planSum = 0, planChoices = 0;
    for (const { take, deps, color, partnerColor } of options) {
      if ((mask & take) !== 0n || (mask & deps) !== deps) continue;
      const rank = Math.max(counts[color], partnerColor === undefined ? 0 : counts[partnerColor]);
      // 双卷仅剩一格时，运行时会先收能立即打包的那一卷。
      if (partnerColor !== undefined && space === 1 && rank !== 2) continue;
      const next = counts.slice();
      next[color] = (next[color] + 1) % 3;
      let free = space - 1 + (next[color] === 0 ? 3 : 0);
      if (partnerColor !== undefined) {
        next[partnerColor] = (next[partnerColor] + 1) % 3;
        free += next[partnerColor] === 0 ? 2 : -1;
      }
      const child = visit(mask | take, next, free);
      const plan = 10 * rank + child.bestRank;
      sum += child.random;
      choices++;
      if (rank > bestRank) {
        bestRank = rank;
        matchSum = matchPlanSum = matchChoices = 0;
      }
      if (rank === bestRank) {
        matchSum += child.matching;
        matchPlanSum += child.lookahead;
        matchChoices++;
      }
      if (plan > bestPlan) {
        bestPlan = plan;
        planSum = planChoices = 0;
      }
      if (plan === bestPlan) {
        planSum += child.lookahead;
        planChoices++;
      }
    }
    const result = choices === 0 ? stuck : { random: sum / choices, matching: matchSum / matchChoices,
      lookahead: .75 * planSum / planChoices + .25 * matchPlanSum / matchChoices, bestRank };
    memo.set(mask, result);
    return result;
  }
  const { random, matching, lookahead } = visit(0n, emptyColorCounts(), 7);
  return { random, matching, lookahead, moves: ribbons.length - clipPairs(level).length, states: memo.size };
}
