import {readFileSync} from 'node:fs';
import {describe, it, expect} from 'vitest';
import {proveRecruitmentBound, replayRecruitmentWitness} from '../src/analysis/recruitment-proof';

describe('P2-A1 六池全开放的有限条件上界，不代表日历承诺', () => {
  const spec = JSON.parse(readFileSync(new URL('../docs/commercial-v1/revision.json', import.meta.url), 'utf8')).cat_collection.worst_case_bound;
  it.each([false, true])('逐身份枚举所有正概率抽取和兑换选择（及时兑换=%s），并回放最坏见证', promptExchange => {
    const proof = proveRecruitmentBound(promptExchange);
    const expected = promptExchange ? spec.with_prompt_exchange_max_draws : spec.without_any_exchange_max_draws;
    expect(proof.maxDraws).toBe(expected);
    expect(proof.witness).toHaveLength(expected);
    expect(proof.states).toBeGreaterThan(100);
    expect(proof.drawBranches).toBeGreaterThan(proof.states);
    const replay = replayRecruitmentWitness(proof);
    expect(replay.collection.ownedCats.filter(id => id !== 'orange')).toHaveLength(6);
    expect(replay.collection.freeTickets).toBe(32 - expected);
    expect(Object.values(replay.draws).every(request => request.phase === 'granted')).toBe(true);
    expect(Object.keys(replay.exchanges)).toHaveLength(promptExchange ? 2 : 0);
    if (promptExchange) {
      expect(proof.witness.filter(step => step.exchanges.length).map(step => step.draw)).toEqual(spec.exchange_after_draws_in_witness);
      expect(proof.witness.map(step => step.outcome === 'new-cat' ? 'new' : 'duplicate')).toEqual(spec.ten_draw_witness);
      expect(proof.exchangeBranches).toBeGreaterThan(0);
    } else {
      expect(proof.witness.filter(step => step.outcome === 'new-cat').map(step => step.draw)).toEqual([1, 4, 7, 10, 13, 16]);
      expect(proof.exchangeBranches).toBe(0);
    }
  });
  it('独立枚举N/D类别，核对及时兑换所有分支≤10，避免把单条见证当上界证明', () => {
    const visit = (owned: number, marks: number, pity: number): number => {
      if (owned === 6) return 0;
      const after = (newOwned: number, newMarks: number, newPity: number) => {
        if (newMarks >= 3 && newOwned < 6) return visit(newOwned + 1, newMarks - 3, newPity);
        return visit(newOwned, newMarks, newPity);
      };
      const possibilities = [after(owned + 1, marks, 0)];
      if (owned > 0 && pity < 2) possibilities.push(after(owned, marks + 1, pity + 1));
      return 1 + Math.max(...possibilities);
    };
    expect(visit(0, 0, 0)).toBe(10);
  });
});
