import type {Progress} from './progress';
import {TEACHING_MIGRATION_ID} from './continue-ledger';
import {legacyIdentity} from './content';
import type {RecruitmentData} from './recruitment';

export const LOCAL_ACCOUNT_ID = 'local-development-account';
export const PERMANENT_RULES_VERSION = 'permanent-rewards-v1.1';
export const PERMANENT_MIGRATION_ID = 'p2-d-permanent-legacy-v1';
export const CHAPTER_TICKET_LEVELS = [20, 40, 60, 80, 100, 120] as const;
export const DECORATIONS = [
  '猫爪杯垫', '小陶花瓶', '月牙抱枕', '条纹软毯',
  '彩色笔筒', '纸卷托盘', '小木书架', '蘑菇台灯',
  '毛线篮', '猫掌靠垫', '低脚茶几', '云朵猫窝',
  '陶土花盆', '小风铃', '藤编坐垫', '阳光吊床',
  '陶瓷茶杯', '饼干盘', '磨砂暖灯', '格纹软椅',
  '星星摆件', '小夜灯', '月亮软垫', '星光帐篷',
].map((name, i) => ({id: `decor_c${Math.floor(i / 4) + 1}_${i % 4 + 1}`, name,
  chapterId: Math.floor(i / 4) + 1, slotIndex: i % 4 + 1, mainLevel: (i + 1) * 5}));

export const mainFirstClearKey = (id: string) => JSON.stringify([LOCAL_ACCOUNT_ID, id]);
export const chapterTicketKey = (chapterId: number) => JSON.stringify([LOCAL_ACCOUNT_ID, chapterId, 'chapter_first_clear_ticket']);
export const decorGrantKey = (id: string) => JSON.stringify([LOCAL_ACCOUNT_ID, id]);
export const legacyMainId = (level: number) => `main-${level}`;
type CompletionSource = 'whole-completion' | 'legacy-best' | 'whole-record' | 'pending-main';
export interface MainClear {key: string; permanentId: string; mainLevel: number; source: CompletionSource; recordKey: string;}
export interface PermanentGrant {
  key: string; kind: 'initial-cat' | 'direct-cat' | 'first-ticket' | 'chapter-ticket' | 'decor';
  itemId: string; clearKey: string | null; source: 'initial' | 'completion' | 'recruitment-receipt';
}
export interface PermanentData {
  version: 1; rulesVersion: typeof PERMANENT_RULES_VERSION; accountId: typeof LOCAL_ACCOUNT_ID;
  firstClears: MainClear[]; pendingClearKeys: string[]; grants: PermanentGrant[];
  migration: {id: typeof PERMANENT_MIGRATION_ID; legacyContentVersion: string; legacyBests: Record<string, number>;
    recruitmentImported: boolean; teachingMigrationId: typeof TEACHING_MIGRATION_ID; unmappedFields: Record<string, unknown>;};
}
export interface MainRecord {permanentId: string; mainLevel: number; recordKey: string;}
type RecruitmentFacts = Pick<RecruitmentData, 'collection' | 'firstRecruitmentTicketGranted' | 'pendingMainLevels'> & {draws: Record<string, {phase: string}>};
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const level = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 1 && Number(v) <= 120;
const catKey = (id: string) => JSON.stringify([LOCAL_ACCOUNT_ID, 'cat', id]);
const firstTicketKey = () => JSON.stringify([LOCAL_ACCOUNT_ID, 'first_recruitment_ticket']);

export function queueMainClear(data: PermanentData, record: MainRecord, source: CompletionSource): PermanentData {
  const key = mainFirstClearKey(record.permanentId), prior = data.firstClears.find(row => row.key === key);
  if (prior) {
    if (prior.mainLevel !== record.mainLevel) throw Error('permanent-main-identity-conflict');
    return data;
  }
  if (!level(record.mainLevel) || !text(record.permanentId) || !text(record.recordKey)) throw Error('invalid-permanent-main');
  return {...data, firstClears: [...data.firstClears, {...record, key, source}], pendingClearKeys: [...data.pendingClearKeys, key]};
}

/** 只读准备迁移；首次成功的整档保存才同时提交回执和权益。 */
export function preparePermanentData(progress: Progress, recruitment: RecruitmentFacts, mainRecords: MainRecord[]): PermanentData {
  if (progress.permanentData !== undefined) return parsePermanentData(progress.permanentData, recruitment);
  let data: PermanentData = {version: 1, rulesVersion: PERMANENT_RULES_VERSION, accountId: LOCAL_ACCOUNT_ID,
    firstClears: [], pendingClearKeys: [], grants: [{key: catKey('orange'), kind: 'initial-cat', itemId: 'orange', clearKey: null, source: 'initial'}],
    migration: {id: PERMANENT_MIGRATION_ID, legacyContentVersion: legacyIdentity.contentVersion,
      legacyBests: {}, recruitmentImported: progress.recruitmentData !== undefined, teachingMigrationId: TEACHING_MIGRATION_ID,
      unmappedFields: clone(progress.legacyUnmappedFields ?? {})}};
  for (const [key, score] of Object.entries(progress.bests)) {
    const n = Number(key);
    if (n > 20) continue;
    data.migration.legacyBests[key] = score;
    data = queueMainClear(data, {permanentId: legacyMainId(n), mainLevel: n, recordKey: `${legacyIdentity.progressSlot}:bests:${key}`}, 'legacy-best');
  }
  const completed = (progress.wholeProgress as {completed?: string[]} | undefined)?.completed ?? [];
  for (const record of mainRecords) if (completed.includes(record.recordKey)) data = queueMainClear(data, record, 'whole-record');
  for (const n of recruitment.pendingMainLevels) {
    const record = mainRecords.find(row => row.mainLevel === n) ?? (n <= 20 ? {permanentId: legacyMainId(n), mainLevel: n, recordKey: `recruitment:pendingMainLevels:${n}`} : undefined);
    if (record) data = queueMainClear(data, record, 'pending-main');
  }
  if (recruitment.collection.ownedCats.includes('calico')) data.grants.push({key: catKey('calico'), kind: 'direct-cat', itemId: 'calico', clearKey: null, source: 'recruitment-receipt'});
  if (recruitment.firstRecruitmentTicketGranted) data.grants.push({key: firstTicketKey(), kind: 'first-ticket', itemId: 'draw_ticket', clearKey: null, source: 'recruitment-receipt'});
  return data;
}

export function settlePermanentRewards(data: PermanentData, recruitment: RecruitmentData) {
  if (!data.pendingClearKeys.length || Object.values(recruitment.draws).some(draw => draw.phase === 'prepared')) return {permanent: data, recruitment};
  const next = clone(data), result = clone(recruitment), keys = new Set(next.grants.map(g => g.key));
  function grant(receipt: PermanentGrant, apply: () => void) {
    if (keys.has(receipt.key)) return;
    apply(); keys.add(receipt.key); next.grants.push(receipt);
  }
  for (const clear of next.firstClears.filter(c => next.pendingClearKeys.includes(c.key))) {
    result.collection.highestMainLevelCleared = Math.max(result.collection.highestMainLevelCleared, clear.mainLevel);
    const receipt = {clearKey: clear.key, source: 'completion' as const};
    if (clear.mainLevel === 1) grant({...receipt, key: catKey('calico'), kind: 'direct-cat', itemId: 'calico'}, () => {
      if (!result.collection.ownedCats.includes('calico')) result.collection.ownedCats.push('calico');
    });
    if (clear.mainLevel === 3) grant({...receipt, key: firstTicketKey(), kind: 'first-ticket', itemId: 'draw_ticket'}, () => {
      if (!result.firstRecruitmentTicketGranted) {result.collection.freeTickets++; result.firstRecruitmentTicketGranted = true;}
    });
    if (CHAPTER_TICKET_LEVELS.some(n => n === clear.mainLevel)) grant({...receipt, key: chapterTicketKey(clear.mainLevel / 20), kind: 'chapter-ticket', itemId: 'draw_ticket'}, () => {result.collection.freeTickets++;});
    const decor = DECORATIONS.find(item => item.mainLevel === clear.mainLevel);
    if (decor) grant({...receipt, key: decorGrantKey(decor.id), kind: 'decor', itemId: decor.id}, () => {});
  }
  next.pendingClearKeys = [];
  return {permanent: next, recruitment: result};
}

export function parsePermanentData(value: unknown, recruitment: RecruitmentFacts): PermanentData {
  if (!object(value) || value.version !== 1 || value.rulesVersion !== PERMANENT_RULES_VERSION || value.accountId !== LOCAL_ACCOUNT_ID) throw Error('unsupported-permanent-data');
  const migration = value.migration;
  if (!object(migration) || migration.id !== PERMANENT_MIGRATION_ID || migration.legacyContentVersion !== legacyIdentity.contentVersion
    || migration.teachingMigrationId !== TEACHING_MIGRATION_ID || typeof migration.recruitmentImported !== 'boolean'
    || !object(migration.unmappedFields) || !object(migration.legacyBests)
    || !Object.entries(migration.legacyBests).every(([k, n]) => /^[1-9]\d*$/.test(k) && Number(k) <= 20 && Number.isSafeInteger(n) && Number(n) >= 0)
    || !Array.isArray(value.firstClears) || !Array.isArray(value.pendingClearKeys) || !Array.isArray(value.grants)) throw Error('invalid-permanent-migration');
  const clears = value.firstClears, grants = value.grants, pendingClearKeys = value.pendingClearKeys;
  if (!clears.every(c => object(c) && text(c.permanentId) && level(c.mainLevel) && c.key === mainFirstClearKey(c.permanentId) && text(c.recordKey)
    && ['whole-completion', 'legacy-best', 'whole-record', 'pending-main'].includes(String(c.source)))
    || new Set(clears.map(c => c.key)).size !== clears.length || new Set(grants.map(g => object(g) ? g.key : null)).size !== grants.length
    || !value.pendingClearKeys.every(k => typeof k === 'string' && clears.some(c => c.key === k)) || new Set(value.pendingClearKeys).size !== value.pendingClearKeys.length
    || value.pendingClearKeys.length > 0 && !Object.values(recruitment.draws).some(d => d.phase === 'prepared')
    || Object.keys(migration.legacyBests).some(k => !clears.some(c => c.key === mainFirstClearKey(legacyMainId(Number(k)))))) throw Error('invalid-permanent-clears');
  for (const g of grants) {
    if (!object(g)) throw Error('invalid-permanent-grant');
    const c = clears.find(c => c.key === g.clearKey), imported = g.clearKey === null && g.source === 'recruitment-receipt' && migration.recruitmentImported;
    const decor = DECORATIONS.find(d => d.id === g.itemId);
    const valid = g.kind === 'initial-cat' ? g.key === catKey('orange') && g.itemId === 'orange' && g.clearKey === null && g.source === 'initial'
      : g.kind === 'direct-cat' ? g.key === catKey('calico') && g.itemId === 'calico' && recruitment.collection.ownedCats.includes('calico') && (imported || c?.mainLevel === 1)
      : g.kind === 'first-ticket' ? g.key === firstTicketKey() && g.itemId === 'draw_ticket' && recruitment.firstRecruitmentTicketGranted && (imported || c?.mainLevel === 3)
      : g.kind === 'chapter-ticket' ? c && CHAPTER_TICKET_LEVELS.some(n => n === c.mainLevel) && g.itemId === 'draw_ticket' && g.key === chapterTicketKey(c.mainLevel / 20)
      : g.kind === 'decor' ? decor && c?.mainLevel === decor.mainLevel && g.key === decorGrantKey(decor.id) : false;
    if (!valid || g.kind !== 'initial-cat' && !imported && g.source !== 'completion') throw Error('invalid-permanent-grant');
  }
  if (!grants.some(g => g.kind === 'initial-cat')) throw Error('missing-initial-cat');
  const keys = new Set(grants.map(g => g.key));
  for (const c of clears.filter(c => !pendingClearKeys.includes(c.key))) {
    const decor = DECORATIONS.find(d => d.mainLevel === c.mainLevel);
    if (c.mainLevel === 1 && !keys.has(catKey('calico')) || c.mainLevel === 3 && !keys.has(firstTicketKey())
      || CHAPTER_TICKET_LEVELS.some(n => n === c.mainLevel) && !keys.has(chapterTicketKey(c.mainLevel / 20))
      || decor && !keys.has(decorGrantKey(decor.id))) throw Error('missing-permanent-receipt');
  }
  return clone(value) as unknown as PermanentData;
}
