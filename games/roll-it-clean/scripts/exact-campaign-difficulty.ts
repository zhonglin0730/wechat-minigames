import { blockers, emptyColorCounts, clipPairs, clipPartner, type Level } from '../src/core/game';

type Outcome = {
  random: number; matching: number; lookahead: number; bestRank: number;
  allSafe: boolean; forks: number; tail: number; minimumSlots: number;
};
const clear: Outcome = { random: 1, matching: 1, lookahead: 1, bestRank: 0, allSafe: true, forks: 0, tail: 0, minimumSlots: 0 };
const stuck: Outcome = { random: 0, matching: 0, lookahead: 0, bestRank: 0, allSafe: false, forks: 0, tail: 0, minimumSlots: Infinity };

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
    let sum = 0, choices = 0, minimumSlots = Infinity;
    let bestRank = -1, bestPlan = -1;
    let matchSum = 0, matchPlanSum = 0, matchChoices = 0;
    let forkSum = 0, tailSum = 0, hasLosingMove = false, allSafe = true;
    let planSum = 0, planChoices = 0;
    for (const { take, deps, color, partnerColor } of options) {
      if ((mask & take) !== 0n || (mask & deps) !== deps) continue;
      const rank = Math.max(counts[color], partnerColor === undefined ? 0 : counts[partnerColor]);
      // 先计入第三卷，再腾出三格。夹子有一端可立即成包时，实盘会先收那一端。
      const incoming = partnerColor !== undefined && rank !== 2 ? 2 : 1;
      if (space < incoming) continue;
      const next = counts.slice();
      next[color] = (next[color] + 1) % 3;
      let free = space - 1 + (next[color] === 0 ? 3 : 0);
      if (partnerColor !== undefined) {
        next[partnerColor] = (next[partnerColor] + 1) % 3;
        free += next[partnerColor] === 0 ? 2 : -1;
      }
      const child = visit(mask | take, next, free);
      minimumSlots = Math.min(minimumSlots, Math.max(7 - space + incoming, child.minimumSlots));
      // 随机策略对每个合法选择都给正概率，因而概率为零才表示选后彻底无解。
      if (child.random === 0) hasLosingMove = true;
      if (!child.allSafe) allSafe = false;
      const plan = 10 * rank + child.bestRank;
      sum += child.random;
      choices++;
      if (rank > bestRank) {
        bestRank = rank;
        matchSum = matchPlanSum = matchChoices = 0;
        forkSum = tailSum = 0;
      }
      if (rank === bestRank) {
        matchSum += child.matching;
        matchPlanSum += child.lookahead;
        forkSum += child.forks;
        tailSum += child.tail;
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
    // 按凑色成功的路径加权。分岔步有可解和无解两种走法，收尾步从任意点都能通关时起算。
    const result = choices === 0 ? stuck : {
      random: sum / choices, matching: matchSum / matchChoices, minimumSlots,
      lookahead: .75 * planSum / planChoices + .25 * matchPlanSum / matchChoices, bestRank,
      allSafe, forks: (forkSum + (hasLosingMove ? matchSum : 0)) / matchChoices,
      tail: (tailSum + (allSafe ? matchSum : 0)) / matchChoices,
    };
    memo.set(mask, result);
    return result;
  }
  const { random, matching, lookahead, forks, tail, minimumSlots } = visit(0n, emptyColorCounts(), 7);
  return { random, matching, lookahead, minimumSlots, moves: ribbons.length - clipPairs(level).length, states: memo.size,
    matchingForkSteps: matching ? forks / matching : 0, matchingSafeTail: matching ? tail / matching : 0 };
}
