import {CAT_COLLECTION_PLAYTEST_V1_1, recruitmentPool, type CatId} from '../core/cat-collection';
import {createRecruitmentLedger, emptyRecruitmentData, type RecruitmentData} from '../core/recruitment';

const rules = CAT_COLLECTION_PLAYTEST_V1_1;
const cats = rules.cats.filter(cat => cat.acquisition === 'achievement_unlocked_recruitment_pool');
interface ProofState {owned: CatId[]; marks: number; pity: number;}
export interface ProofStep {
  draw: number;
  sample: number;
  catId: CatId;
  outcome: 'new-cat' | 'duplicate-mark';
  pityUsed: boolean;
  exchanges: CatId[];
  ownedAfter: CatId[];
  marksAfter: number;
  pityAfter: number;
}
export interface RecruitmentProof {
  promptExchange: boolean;
  maxDraws: number;
  states: number;
  drawBranches: number;
  exchangeBranches: number;
  witness: ProofStep[];
}
const key = (state: ProofState) => JSON.stringify([cats.map(cat => state.owned.includes(cat.id) ? 1 : 0).join(''), state.marks, state.pity]);
function fixture(state: ProofState): RecruitmentData {
  const data = emptyRecruitmentData(rules);
  data.collection.highestMainLevelCleared = Math.max(...cats.map(cat => cat.unlockMainLevel));
  data.collection.ownedCats.push(...state.owned);
  data.collection.duplicateMarks = state.marks;
  data.collection.consecutiveDuplicates = state.pity;
  data.collection.freeTickets = 32;
  return data;
}
const stateOf = (data: RecruitmentData): ProofState => ({owned: data.collection.ownedCats.filter(id => cats.some(cat => cat.id === id)),
  marks: data.collection.duplicateMarks, pity: data.collection.consecutiveDuplicates});
function ledger(data: RecruitmentData, random = () => 0) {
  let durable = data;
  const local = createRecruitmentLedger(data, {random, save: next => {durable = next; return true;}}, rules);
  return {...local, durable: () => durable};
}

/** 正权重候选的每个区间都取中点；兑换枚举全部可选猫，按状态合并而不按概率采样。 */
export function proveRecruitmentBound(promptExchange: boolean): RecruitmentProof {
  const memo = new Map<string, {draws: number; witness: ProofStep[]}>();
  let drawBranches = 0, exchangeBranches = 0;
  function promptExchanges(data: RecruitmentData): {data: RecruitmentData; exchanges: CatId[]}[] {
    const pool = recruitmentPool(data.collection, rules);
    if (!promptExchange || data.collection.duplicateMarks < rules.exchangeCost || !pool.canDraw) return [{data, exchanges: []}];
    return pool.unowned.flatMap(cat => {
      exchangeBranches++;
      const local = ledger(data);
      if (local.exchange(`exchange-${Object.keys(data.exchanges).length}`, cat.id).status !== 'ok') throw Error('proof-exchange-failed');
      return promptExchanges(local.durable()).map(next => ({...next, exchanges: [cat.id, ...next.exchanges]}));
    });
  }
  function visit(state: ProofState): {draws: number; witness: ProofStep[]} {
    const id = key(state), cached = memo.get(id);
    if (cached) return cached;
    const data = fixture(state), pool = recruitmentPool(data.collection, rules);
    if (!pool.canDraw) {
      const end = {draws: 0, witness: []}; memo.set(id, end); return end;
    }
    const candidates = pool.drawProbabilities.filter(cat => cat.weight > 0), total = candidates.reduce((sum, cat) => sum + cat.weight, 0);
    let offset = 0, longest = {draws: -1, witness: [] as ProofStep[]};
    for (const candidate of candidates) {
      drawBranches++;
      const sample = (offset + candidate.weight / 2) / total;
      offset += candidate.weight;
      const local = ledger(data, () => sample), requestId = 'proof-draw';
      if (local.beginDraw(requestId, 'ticket').status !== 'ok') throw Error('proof-prepare-failed');
      const drawn = local.resolveDraw(requestId);
      if (drawn.status !== 'ok' || drawn.request?.catId !== candidate.catId) throw Error('proof-draw-failed');
      for (const exchanged of promptExchanges(local.durable())) {
        const after = stateOf(exchanged.data), rest = visit(after);
        if (1 + rest.draws > longest.draws) longest = {draws: 1 + rest.draws, witness: [
          {draw: 0, sample, catId: candidate.catId, outcome: drawn.request.reward, pityUsed: drawn.request.pity,
            exchanges: exchanged.exchanges, ownedAfter: after.owned, marksAfter: after.marks, pityAfter: after.pity}, ...rest.witness,
        ]};
      }
    }
    memo.set(id, longest);
    return longest;
  }
  const result = visit({owned: [], marks: 0, pity: 0});
  return {promptExchange, maxDraws: result.draws, states: memo.size, drawBranches, exchangeBranches,
    witness: result.witness.map((step, index) => ({...step, draw: index + 1}))};
}

/** 用一个持续账本回放见证，检查枚举合并没有掩盖请求、资源或保底问题。 */
export function replayRecruitmentWitness(proof: RecruitmentProof) {
  let sample = 0;
  const local = ledger(fixture({owned: [], marks: 0, pity: 0}), () => sample);
  let exchangeIndex = 0;
  for (const step of proof.witness) {
    sample = step.sample;
    const requestId = `witness-${step.draw}`;
    if (local.beginDraw(requestId, 'ticket').status !== 'ok') throw Error('witness-prepare-failed');
    const reply = local.resolveDraw(requestId);
    if (reply.status !== 'ok' || reply.request?.catId !== step.catId || reply.request.reward !== step.outcome || reply.request.pity !== step.pityUsed) throw Error('witness-draw-mismatch');
    for (const catId of step.exchanges) if (local.exchange(`witness-exchange-${++exchangeIndex}`, catId).status !== 'ok') throw Error('witness-exchange-failed');
    const after = stateOf(local.durable());
    if (key(after) !== key({owned: step.ownedAfter, marks: step.marksAfter, pity: step.pityAfter})) throw Error('witness-state-mismatch');
  }
  if (local.pool().canDraw || local.pool().unowned.length) throw Error('witness-not-complete');
  return local.durable();
}
