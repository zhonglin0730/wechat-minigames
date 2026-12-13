import {CAT_COLLECTION_PLAYTEST_V1_1,CAT_COLLECTION_V2,LEGACY_FIRST_RECRUITMENT_LEVEL,PERMANENT_FIRST_RECRUITMENT_GRANT, initialCatCollection, recruitmentPool, selectRecruitmentCat,
  type CatCollection, type CatCollectionRules, type CatId} from './cat-collection';
import type {RewardedResult} from './continue';

export type DrawSource = 'ticket' | 'video';
export interface DrawRequest {
  draw_request_id: string;
  source: DrawSource;
  poolVersion: string;
  mainLevelAtRequest: number;
  catId: CatId;
  reward: 'new-cat' | 'duplicate-mark';
  pity: boolean;
  phase: 'prepared' | 'granted' | 'dismissed' | 'unavailable';
}
export interface ExchangeReceipt {exchange_request_id: string; catId: CatId; marksSpent: number;}
export interface RecruitmentData {
  version: 2;
  rulesVersion: string;
  collection: CatCollection;
  draws: Record<string, DrawRequest>;
  exchanges: Record<string, ExchangeReceipt>;
  firstRecruitmentTicketGranted: boolean;
  pendingMainLevels: number[];
}
export type DrawView = Omit<DrawRequest, 'catId' | 'reward' | 'phase'> &
  ({phase: 'granted'; catId: CatId; reward: DrawRequest['reward']} | {phase: Exclude<DrawRequest['phase'], 'granted'>; catId?: never; reward?: never});
export type RecruitmentView = Omit<RecruitmentData, 'draws'> & {draws: Record<string, DrawView>};
export interface RecruitmentHost {
  random(): number;
  settle?(data: RecruitmentData): RecruitmentData;
  /** 单次同步替换整条本地合同；返回 false 或抛错都表示整条未提交。 */
  save(data: RecruitmentData): boolean;
}
export type RecruitmentStatus = 'ok' | 'write-failed' | 'stopped' | 'no-ticket' | 'busy' | 'unknown-request' | 'ineligible-cat' | 'insufficient-marks';
export interface DrawReply {status: RecruitmentStatus; request?: DrawView;}
export interface ExchangeReply {status: RecruitmentStatus; receipt?: ExchangeReceipt;}
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const isCounter = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,127}$/.test(value);
const own = <T>(record: Record<string, T>, id: string): T | undefined => Object.prototype.hasOwnProperty.call(record, id) ? record[id] : undefined;
function object(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw Error('invalid-recruitment-data');
  return value as Record<string, unknown>;
}

export function emptyRecruitmentData(rules = CAT_COLLECTION_PLAYTEST_V1_1): RecruitmentData {
  return {version: 2, rulesVersion: rules.version, collection: initialCatCollection(rules), draws: {}, exchanges: {},
    firstRecruitmentTicketGranted: false, pendingMainLevels: []};
}

/** 只在载入边界校验；未知版本或坏档不降级成空档，也不写入原有正式进度。 */
export function parseRecruitmentData(value: unknown, suppliedRules?: CatCollectionRules): RecruitmentData {
  const row = object(value);
  const rules = suppliedRules ?? (row.rulesVersion === CAT_COLLECTION_V2.version ? CAT_COLLECTION_V2 : CAT_COLLECTION_PLAYTEST_V1_1);
  if (row.version !== 2 || row.rulesVersion !== rules.version) throw Error('unsupported-recruitment-version');
  const collection = object(row.collection), draws = object(row.draws), exchanges = object(row.exchanges);
  const ownedCats = collection.ownedCats, highestMainLevelCleared = collection.highestMainLevelCleared;
  const ids = rules.cats.map(cat => cat.id);
  const firstLevel=rules.firstRecruitmentMainLevel??LEGACY_FIRST_RECRUITMENT_LEVEL;
  if (!isCounter(highestMainLevelCleared) || !isCounter(collection.freeTickets) || !isCounter(collection.duplicateMarks)
    || !isCounter(collection.consecutiveDuplicates) || collection.consecutiveDuplicates > rules.duplicateThreshold
    || !Array.isArray(ownedCats) || !ownedCats.every(id => ids.includes(id))
    || new Set(ownedCats).size !== ownedCats.length
    || rules.cats.some(cat => cat.acquisition === 'initial_owned' && !ownedCats.includes(cat.id)
      || cat.acquisition === 'achievement_unlocked_recruitment_pool' && ownedCats.includes(cat.id) && cat.unlockMainLevel > highestMainLevelCleared)) throw Error('invalid-recruitment-collection');
  const pendingMainLevels = row.pendingMainLevels;
  if (typeof row.firstRecruitmentTicketGranted !== 'boolean'
    || row.firstRecruitmentTicketGranted && highestMainLevelCleared < firstLevel
    || !Array.isArray(pendingMainLevels) || !pendingMainLevels.every(level => isCounter(level) && level > 0)
    || new Set(pendingMainLevels).size !== pendingMainLevels.length) throw Error('invalid-recruitment-completions');
  const data = clone(row) as unknown as RecruitmentData;
  let pending = 0;
  for (const [id, raw] of Object.entries(draws)) {
    const request = object(raw), cat = rules.cats.find(cat => cat.id === request.catId);
    if (!isId(id) || request.draw_request_id !== id || !['ticket', 'video'].includes(String(request.source))
      || !isCounter(request.mainLevelAtRequest) || request.mainLevelAtRequest > highestMainLevelCleared
      || !cat || cat.acquisition !== 'achievement_unlocked_recruitment_pool' || cat.unlockMainLevel > request.mainLevelAtRequest
      || !['new-cat', 'duplicate-mark'].includes(String(request.reward)) || typeof request.pity !== 'boolean'
      || !['prepared', 'granted', 'dismissed', 'unavailable'].includes(String(request.phase))
      || request.source === 'ticket' && (request.phase === 'dismissed' || request.phase === 'unavailable')
      || request.pity && request.reward !== 'new-cat'
      || request.phase === 'granted' && !data.collection.ownedCats.includes(cat.id)) throw Error('invalid-recruitment-request');
    const pool = recruitmentPool({...data.collection, highestMainLevelCleared: request.mainLevelAtRequest}, rules);
    if (request.poolVersion !== pool.poolVersion) throw Error('invalid-recruitment-pool-version');
    if (request.phase === 'prepared') {
      pending++;
      const current = recruitmentPool(data.collection, rules);
      if (!current.canDraw || current.poolVersion !== request.poolVersion || current.pity !== request.pity
        || (data.collection.ownedCats.includes(cat.id) ? 'duplicate-mark' : 'new-cat') !== request.reward
        || request.source === 'ticket' && data.collection.freeTickets < 1) throw Error('invalid-prepared-recruitment-request');
    }
  }
  if (pending > 1) throw Error('multiple-prepared-recruitment-requests');
  if (!pending && data.pendingMainLevels.length) throw Error('invalid-recruitment-completions');
  for (const [id, raw] of Object.entries(exchanges)) {
    const receipt = object(raw), cat = rules.cats.find(cat => cat.id === receipt.catId);
    if (!isId(id) || receipt.exchange_request_id !== id || receipt.marksSpent !== rules.exchangeCost
      || !cat || cat.acquisition !== 'achievement_unlocked_recruitment_pool' || cat.unlockMainLevel > data.collection.highestMainLevelCleared
      || !data.collection.ownedCats.includes(cat.id)) throw Error('invalid-recruitment-exchange');
  }
  return data;
}

/** D07：单实例串行的本地合同，不是可信随机、服务器账本或跨设备钱包。 */
export function createRecruitmentLedger(initial: unknown, host: RecruitmentHost, suppliedRules = CAT_COLLECTION_PLAYTEST_V1_1) {
  const rules = clone(suppliedRules);
  const firstLevel=rules.firstRecruitmentMainLevel??LEGACY_FIRST_RECRUITMENT_LEVEL;
  let data = parseRecruitmentData(initial, rules), saved = true;
  const completionIntents = new Set<number>();
  const pending = () => Object.values(data.draws).some(request => request.phase === 'prepared');
  function view(request: DrawRequest): DrawView {
    if (request.phase === 'granted') return {...request, phase: 'granted'};
    const {catId, reward, ...visible} = request;
    return {...visible, phase: request.phase};
  }
  function write(next: RecruitmentData) {
    next = host.settle?.(next) ?? next;
    try {saved = host.save(clone(next));} catch {saved = false;}
    if (saved) data = next;
    return saved;
  }
  function settleCompletions(next: RecruitmentData) {
    for (const mainLevel of next.pendingMainLevels) {
      next.collection.highestMainLevelCleared = Math.max(next.collection.highestMainLevelCleared, mainLevel);
      for (const cat of rules.cats) if (cat.acquisition === 'first_clear_direct_grant' && cat.unlockMainLevel === mainLevel && !next.collection.ownedCats.includes(cat.id)) next.collection.ownedCats.push(cat.id);
      if (mainLevel === firstLevel && !next.firstRecruitmentTicketGranted) {
        next.collection.freeTickets += PERMANENT_FIRST_RECRUITMENT_GRANT.tickets;
        next.firstRecruitmentTicketGranted = true;
      }
    }
    next.pendingMainLevels = [];
  }
  function flush() {
    const next = clone(data);
    next.pendingMainLevels = [...new Set([...next.pendingMainLevels, ...completionIntents])];
    if (!pending()) settleCompletions(next);
    if (!write(next)) return false;
    completionIntents.clear();
    return true;
  }
  function beginDraw(draw_request_id: string, source: DrawSource): DrawReply {
    if (!isId(draw_request_id) || source !== 'ticket' && source !== 'video') throw Error('invalid-draw-request');
    const existing = own(data.draws, draw_request_id);
    if (existing) {
      if (existing.source !== source) throw Error('draw-request-conflict');
      return {status: saved || flush() ? 'ok' : 'write-failed', request: view(existing)};
    }
    if (completionIntents.size && !flush()) return {status: 'write-failed'};
    if (pending()) return {status: 'busy'};
    const pool = recruitmentPool(data.collection, rules);
    if (!pool.canDraw) return {status: 'stopped'};
    if (source === 'ticket' && data.collection.freeTickets < 1) return {status: 'no-ticket'};
    const catId = selectRecruitmentCat(pool.drawProbabilities, host.random());
    const request: DrawRequest = {draw_request_id, source, poolVersion: pool.poolVersion,
      mainLevelAtRequest: data.collection.highestMainLevelCleared, catId,
      reward: data.collection.ownedCats.includes(catId) ? 'duplicate-mark' : 'new-cat', pity: pool.pity, phase: 'prepared'};
    data = {...data, draws: {...data.draws, [draw_request_id]: request}};
    return {status: write(data) ? 'ok' : 'write-failed', request: view(request)};
  }
  function resolveDraw(draw_request_id: string, result?: RewardedResult): DrawReply {
    const request = own(data.draws, draw_request_id);
    if (!request) return {status: 'unknown-request'};
    if (request.phase !== 'prepared') return {status: 'ok', request: view(request)};
    const resolution = result ?? (request.source === 'ticket' ? 'rewarded' : undefined);
    if (!resolution || !['rewarded', 'dismissed', 'unavailable'].includes(resolution) || request.source === 'ticket' && resolution !== 'rewarded') throw Error('invalid-draw-resolution');
    if ((!saved || completionIntents.size) && !flush()) return {status: 'write-failed', request: view(request)};
    const next = clone(data), receipt = next.draws[draw_request_id], collection = next.collection;
    receipt.phase = resolution === 'rewarded' ? 'granted' : resolution;
    if (resolution === 'rewarded') {
      if (request.source === 'ticket') collection.freeTickets--;
      if (request.reward === 'new-cat') {
        collection.ownedCats.push(request.catId);
        collection.consecutiveDuplicates = 0;
      } else {
        collection.duplicateMarks += rules.marksPerDuplicate;
        collection.consecutiveDuplicates++;
      }
    }
    settleCompletions(next);
    return write(next) ? {status: 'ok', request: view(receipt)} : {status: 'write-failed', request: view(request)};
  }
  function exchange(exchange_request_id: string, catId: CatId): ExchangeReply {
    if (!isId(exchange_request_id)) throw Error('invalid-exchange-request');
    const existing = own(data.exchanges, exchange_request_id);
    if (existing) {
      if (existing.catId !== catId) throw Error('exchange-request-conflict');
      return {status: 'ok', receipt: clone(existing)};
    }
    if (pending()) return {status: 'busy'};
    if (completionIntents.size && !flush()) return {status: 'write-failed'};
    if (!recruitmentPool(data.collection, rules).unowned.some(cat => cat.id === catId)) return {status: 'ineligible-cat'};
    if (data.collection.duplicateMarks < rules.exchangeCost) return {status: 'insufficient-marks'};
    const next = clone(data), receipt = {exchange_request_id, catId, marksSpent: rules.exchangeCost};
    next.collection.duplicateMarks -= rules.exchangeCost;
    next.collection.ownedCats.push(catId);
    next.exchanges[exchange_request_id] = receipt;
    return write(next) ? {status: 'ok', receipt: clone(receipt)} : {status: 'write-failed'};
  }
  function completeMainLevel(mainLevel: number): RecruitmentStatus {
    if (!Number.isSafeInteger(mainLevel) || mainLevel < 1) throw Error('invalid-main-level-completion');
    const gifts = rules.cats.filter(cat => cat.acquisition === 'first_clear_direct_grant' && cat.unlockMainLevel === mainLevel && !data.collection.ownedCats.includes(cat.id));
    const ticket = mainLevel === firstLevel && !data.firstRecruitmentTicketGranted;
    if (mainLevel <= data.collection.highestMainLevelCleared && gifts.length === 0 && !ticket && !completionIntents.size) return 'ok';
    if (data.pendingMainLevels.includes(mainLevel) && !completionIntents.size) return 'ok';
    completionIntents.add(mainLevel);
    return flush() ? 'ok' : 'write-failed';
  }
  function relayUnlocked() {
    return data.firstRecruitmentTicketGranted && !pending() && rules.cats.every(cat =>
      cat.acquisition !== 'achievement_unlocked_recruitment_pool' || data.collection.ownedCats.includes(cat.id));
  }
  return {beginDraw, resolveDraw, exchange, completeMainLevel, flush, relayUnlocked,
    startRelay() {
      if (!relayUnlocked() || data.collection.freeTickets < 1 || completionIntents.size) return false;
      const next = clone(data);
      next.collection.freeTickets--;
      return write(next);
    },
    state: (): {data: RecruitmentView; saved: boolean; pendingMainLevels: number[]} => ({
      data: {...clone(data), draws: Object.fromEntries(Object.entries(data.draws).map(([id, request]) => [id, view(request)]))},
      saved, pendingMainLevels: [...new Set([...data.pendingMainLevels, ...completionIntents])],
    }),
    pool: () => recruitmentPool(clone(data.collection), clone(rules)),
  };
}
