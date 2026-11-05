import {CAT_COLLECTION_PLAYTEST_V1_1, initialCatCollection, recruitmentPool, selectRecruitmentCat,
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
  version: 1;
  rulesVersion: string;
  collection: CatCollection;
  draws: Record<string, DrawRequest>;
  exchanges: Record<string, ExchangeReceipt>;
}
export interface RecruitmentHost {
  random(): number;
  /** 单次同步替换整条本地合同；返回 false 或抛错都表示整条未提交。 */
  save(data: RecruitmentData): boolean;
}
export type RecruitmentStatus = 'ok' | 'write-failed' | 'stopped' | 'no-ticket' | 'busy' | 'unknown-request' | 'ineligible-cat' | 'insufficient-marks';
export interface DrawReply {status: RecruitmentStatus; request?: DrawRequest;}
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
  return {version: 1, rulesVersion: rules.version, collection: initialCatCollection(rules), draws: {}, exchanges: {}};
}

/** 只在载入边界校验；未知版本或坏档不降级成空档，也不写入原有正式进度。 */
export function parseRecruitmentData(value: unknown, rules = CAT_COLLECTION_PLAYTEST_V1_1): RecruitmentData {
  const row = object(value);
  if (row.version !== 1 || row.rulesVersion !== rules.version) throw Error('unsupported-recruitment-version');
  const collection = object(row.collection), draws = object(row.draws), exchanges = object(row.exchanges);
  const ownedCats = collection.ownedCats, highestMainLevelCleared = collection.highestMainLevelCleared;
  const ids = rules.cats.map(cat => cat.id);
  if (!isCounter(highestMainLevelCleared) || !isCounter(collection.freeTickets) || !isCounter(collection.duplicateMarks)
    || !isCounter(collection.consecutiveDuplicates) || collection.consecutiveDuplicates > rules.duplicateThreshold
    || !Array.isArray(ownedCats) || !ownedCats.every(id => ids.includes(id))
    || new Set(ownedCats).size !== ownedCats.length
    || rules.cats.some(cat => cat.acquisition === 'initial_owned' && !ownedCats.includes(cat.id)
      || cat.acquisition === 'achievement_unlocked_recruitment_pool' && ownedCats.includes(cat.id) && cat.unlockMainLevel > highestMainLevelCleared)) throw Error('invalid-recruitment-collection');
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
  let data = parseRecruitmentData(initial, rules), saved = true;
  const pending = () => Object.values(data.draws).some(request => request.phase === 'prepared');
  function write(next: RecruitmentData) {
    try {saved = host.save(clone(next));} catch {saved = false;}
    if (saved) data = next;
    return saved;
  }
  function beginDraw(draw_request_id: string, source: DrawSource): DrawReply {
    if (!isId(draw_request_id) || source !== 'ticket' && source !== 'video') throw Error('invalid-draw-request');
    const existing = own(data.draws, draw_request_id);
    if (existing) {
      if (existing.source !== source) throw Error('draw-request-conflict');
      return {status: saved || write(data) ? 'ok' : 'write-failed', request: clone(existing)};
    }
    if (pending()) return {status: 'busy'};
    const pool = recruitmentPool(data.collection, rules);
    if (!pool.canDraw) return {status: 'stopped'};
    if (source === 'ticket' && data.collection.freeTickets < 1) return {status: 'no-ticket'};
    const catId = selectRecruitmentCat(pool.drawProbabilities, host.random());
    const request: DrawRequest = {draw_request_id, source, poolVersion: pool.poolVersion,
      mainLevelAtRequest: data.collection.highestMainLevelCleared, catId,
      reward: data.collection.ownedCats.includes(catId) ? 'duplicate-mark' : 'new-cat', pity: pool.pity, phase: 'prepared'};
    data = {...data, draws: {...data.draws, [draw_request_id]: request}};
    return {status: write(data) ? 'ok' : 'write-failed', request: clone(request)};
  }
  function resolveDraw(draw_request_id: string, result?: RewardedResult): DrawReply {
    const request = own(data.draws, draw_request_id);
    if (!request) return {status: 'unknown-request'};
    if (request.phase !== 'prepared') return {status: 'ok', request: clone(request)};
    const resolution = result ?? (request.source === 'ticket' ? 'rewarded' : undefined);
    if (!resolution || !['rewarded', 'dismissed', 'unavailable'].includes(resolution) || request.source === 'ticket' && resolution !== 'rewarded') throw Error('invalid-draw-resolution');
    if (!saved && !write(data)) return {status: 'write-failed', request: clone(request)};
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
    return write(next) ? {status: 'ok', request: clone(receipt)} : {status: 'write-failed', request: clone(request)};
  }
  function exchange(exchange_request_id: string, catId: CatId): ExchangeReply {
    if (!isId(exchange_request_id)) throw Error('invalid-exchange-request');
    const existing = own(data.exchanges, exchange_request_id);
    if (existing) {
      if (existing.catId !== catId) throw Error('exchange-request-conflict');
      return {status: 'ok', receipt: clone(existing)};
    }
    if (pending()) return {status: 'busy'};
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
    if (pending()) return 'busy';
    const gifts = rules.cats.filter(cat => cat.acquisition === 'first_clear_direct_grant' && cat.unlockMainLevel === mainLevel && !data.collection.ownedCats.includes(cat.id));
    if (mainLevel <= data.collection.highestMainLevelCleared && gifts.length === 0) return 'ok';
    const next = clone(data);
    next.collection.highestMainLevelCleared = Math.max(next.collection.highestMainLevelCleared, mainLevel);
    next.collection.ownedCats.push(...gifts.map(cat => cat.id));
    return write(next) ? 'ok' : 'write-failed';
  }
  return {beginDraw, resolveDraw, exchange, completeMainLevel,
    state: () => ({data: clone(data), saved}),
    pool: () => recruitmentPool(clone(data.collection), clone(rules)),
  };
}
