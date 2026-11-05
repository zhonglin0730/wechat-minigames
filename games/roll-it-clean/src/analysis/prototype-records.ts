import type {ContinueSource} from '../core/continue-ledger';
import {sampleIdentity, type WholeLevel} from '../core/content';
import {obstruction, tryRemove} from '../core/game';

export const measurementPolicy = {
  observationWindowMs: 24 * 60 * 60 * 1000, idleAfterMs: 30_000,
  status: 'D05暂定，仅用于测量，不改变玩法、失败或动画',
  clock: 'atMs为同一观察批次的UTC毫秒；同时间按数组顺序处理，禁止倒序；跨进程保留原时间轴。',
  precedence: '后台 > 广告 > 加载 > 暂停 > 闲置 > 切幕 > 观察/操作；每段只计一类。',
  idle: '最后一次真实活动后前30秒仍计观察/操作；第30秒起计闲置，下一次活动恢复。长思考也可能被截断，保留此测量局限。',
  overlays: 'rolling仅统计有效观察/操作内动画区间的并集，不从有效用时再扣。切幕独立计时；同时给出含切幕的前台有效总时。',
  missingLifecycle: '跨session恢复而缺少离开标记，间隔记unobservedMs，不猜测为观察、广告或后台。计时止于最后一条事件，不外推到asOfMs。',
} as const;

export interface TimingState {
  mode: 'observation' | 'operation' | 'paused'; foreground: boolean;
  advertising: boolean; loading: boolean; transition: boolean; rolling: boolean;
}
interface Payloads {
  first_start: {};
  restart: {previousChallengeId: string};
  resumed: {from: 'snapshot' | 'pending-original'};
  stage_started: {};
  stage_completed: {};
  level_completed: {};
  input: {outcome: 'removed' | 'blocked' | 'cancelled' | 'blank'; ribbonId: string | null; reason: 'covered' | 'exit' | 'both' | null};
  failed: {};
  continue_granted: {source: ContinueSource; requestId: string; delivery: 'initial' | 'pending-original'};
  hint_used: {};
  host_intervention: {note: string};
  choice: {choice: 'restart' | 'continue' | 'finish' | 'next-level' | 'replay'; extraReward: boolean};
  saved_exit: {};
  abandoned: {};
  activity: {};
  timing_state: TimingState;
  checkpoint: {};
}
export type RecordEvent = {[K in keyof Payloads]: {
  type: K; eventId: string; sessionId: string; atMs: number;
  levelId: string; stageId: string; challengeId: string; data: Payloads[K];
}}[keyof Payloads];
export interface Observation {
  levelId: string; stageId: string; naturalStart: string | null; failureUnderstanding: string | null;
  transfer: string | null; voluntaryContinuation: string | null; diagnosticOnly: boolean | null; fatigue: string | null;
}
export interface PrototypeRecords {
  schemaVersion: 1; set: 'revision-1.1'; contentVersion: string; rulesVersion: string;
  dataKind: 'template' | 'human-observation' | 'synthetic-contract-example';
  participantId: string; priorExperience: string | null; plannedOrder: string[];
  events: RecordEvent[]; observations: Observation[];
}
type Field = {type: string | string[]; enum?: readonly unknown[]; minLength?: number; minimum?: number};
const string: Field = {type: 'string', minLength: 1}, nullableString: Field = {type: ['string', 'null']};
const boolean: Field = {type: 'boolean'}, integer: Field = {type: 'integer', minimum: 0};
const enumeration = (...values: (string | null)[]): Field => ({type: values.includes(null) ? ['string', 'null'] : 'string', enum: values});
export const eventPayloadFields: {[K in keyof Payloads]: {[P in keyof Payloads[K]]: Field}} = {
  first_start: {}, restart: {previousChallengeId: string}, resumed: {from: enumeration('snapshot', 'pending-original')},
  stage_started: {}, stage_completed: {}, level_completed: {},
  input: {outcome: enumeration('removed', 'blocked', 'cancelled', 'blank'), ribbonId: nullableString, reason: enumeration('covered', 'exit', 'both', null)},
  failed: {}, continue_granted: {source: enumeration('tutorial', 'emergency', 'video'), requestId: string, delivery: enumeration('initial', 'pending-original')},
  hint_used: {}, host_intervention: {note: string}, choice: {choice: enumeration('restart', 'continue', 'finish', 'next-level', 'replay'), extraReward: boolean},
  saved_exit: {}, abandoned: {}, activity: {}, checkpoint: {},
  timing_state: {mode: enumeration('observation', 'operation', 'paused'), foreground: boolean, advertising: boolean, loading: boolean, transition: boolean, rolling: boolean},
};
const eventFields = {type: enumeration(...Object.keys(eventPayloadFields)), eventId: string, sessionId: string, atMs: integer, levelId: string, stageId: string, challengeId: string};
const observationFields = {levelId: string, stageId: string, naturalStart: nullableString, failureUnderstanding: nullableString, transfer: nullableString, voluntaryContinuation: nullableString, diagnosticOnly: {type: ['boolean', 'null']}, fatigue: nullableString};
const objectSchema = <T extends Record<string, unknown>>(properties: T) => ({type: 'object', additionalProperties: false, required: Object.keys(properties), properties});

export function recordsSchema() {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema', title: 'P1-16 离线试玩记录合同',
    ...objectSchema({
      schemaVersion: {const: 1}, set: {const: 'revision-1.1'}, contentVersion: {const: sampleIdentity.contentVersion}, rulesVersion: {const: sampleIdentity.rulesVersion},
      dataKind: enumeration('template', 'human-observation', 'synthetic-contract-example'), participantId: string, priorExperience: nullableString, plannedOrder: {type: 'array', items: string},
      events: {type: 'array', items: {oneOf: Object.entries(eventPayloadFields).map(([type, fields]) => objectSchema({...eventFields, type: {const: type}, data: objectSchema(fields)}))}},
      observations: {type: 'array', items: objectSchema(observationFields)},
    }),
    $comment: '结构schema与parsePrototypeRecords共享字段定义；跨字段归属、时间及挑战生命周期另由summarizeRecords校验。',
  };
}

export function recordsTemplate(levels: readonly WholeLevel[]): PrototypeRecords {
  return {
    schemaVersion: 1, set: 'revision-1.1', contentVersion: sampleIdentity.contentVersion, rulesVersion: sampleIdentity.rulesVersion,
    dataKind: 'template', participantId: '填写匿名参与者编号', priorExperience: null, plannedOrder: [], events: [],
    observations: levels.flatMap(l => l.stages.map(s => ({levelId: l.id, stageId: s.stageId, naturalStart: null, failureUnderstanding: null, transfer: null, voluntaryContinuation: null, diagnosticOnly: null, fatigue: null}))),
  };
}

function object(value: unknown): value is Record<string, unknown> {return typeof value === 'object' && value !== null && !Array.isArray(value);}
function fields(value: unknown, shape: Record<string, Field>, path: string, extras: string[] = []) {
  if (!object(value)) throw Error(`${path}必须是对象`);
  for (const key of Object.keys(value)) if (!Object.hasOwn(shape, key) && !extras.includes(key)) throw Error(`${path}.${key}为未知字段`);
  for (const [key, field] of Object.entries(shape)) {
    const item = value[key], types = Array.isArray(field.type) ? field.type : [field.type];
    const valid = types.some(type => type === 'null' ? item === null : type === 'integer' ? typeof item === 'number' && Number.isSafeInteger(item) && item >= (field.minimum ?? 0) : typeof item === type);
    if (!valid || field.enum && !field.enum.includes(item) || typeof item === 'string' && field.minLength && !item.trim()) throw Error(`${path}.${key}不符合字段合同`);
  }
  return value;
}

/** 外部JSON边界只校验一次；分析器复用返回的已验证记录。 */
export function parsePrototypeRecords(raw: unknown, levels: readonly WholeLevel[]): PrototypeRecords {
  const row = fields(raw, {schemaVersion: {...integer, enum: [1]}, set: enumeration('revision-1.1'), contentVersion: enumeration(sampleIdentity.contentVersion), rulesVersion: enumeration(sampleIdentity.rulesVersion), dataKind: enumeration('template', 'human-observation', 'synthetic-contract-example'), participantId: string, priorExperience: nullableString}, 'records', ['plannedOrder', 'events', 'observations']);
  const catalog = new Map(levels.map(l => [l.id, l]));
  if (!Array.isArray(row.plannedOrder) || !row.plannedOrder.every(id => typeof id === 'string' && catalog.has(id))) throw Error('plannedOrder必须使用可玩样板ID');
  if (!Array.isArray(row.events) || !Array.isArray(row.observations)) throw Error('events/observations必须是数组');
  if (row.dataKind === 'template' && row.events.length) throw Error('含事件时必须标明真人观察或合成合同示例');
  const eventIds = new Set<string>(); let previousMs = -1;
  for (const [i, value] of row.events.entries()) {
    const event = fields(value, eventFields, `events[${i}]`, ['data']);
    fields(event.data, eventPayloadFields[event.type as keyof Payloads], `events[${i}].data`);
    const level = catalog.get(event.levelId as string), stage = level?.stages.find(s => s.stageId === event.stageId);
    if (!stage) throw Error(`events[${i}]整关/幕归属不符`);
    if (eventIds.has(event.eventId as string)) throw Error('eventId重复；导入前应按原eventId去重，恢复不能回放');
    if ((event.atMs as number) < previousMs) throw Error('事件时间倒序');
    previousMs = event.atMs as number; eventIds.add(event.eventId as string);
    if (event.type === 'input') {
      const data = event.data as Payloads['input'];
      if (data.ribbonId !== null && !stage.level.ribbons.some(r => r.id === data.ribbonId)) throw Error('输入纸带不属于当前幕');
      if (['removed', 'blocked'].includes(data.outcome) && !data.ribbonId || (data.outcome === 'blocked') !== (data.reason !== null)) throw Error('明确受阻才记录误卷原因；取消/空白不计误卷');
    }
  }
  for (const [i, value] of row.observations.entries()) {
    const note = fields(value, observationFields, `observations[${i}]`);
    if (!catalog.get(note.levelId as string)?.stages.some(s => s.stageId === note.stageId)) throw Error('观察记录幕归属不符');
  }
  return raw as PrototypeRecords;
}

export const emptyTiming = () => ({observationMs: 0, operationMs: 0, advertisingMs: 0, backgroundMs: 0, idleMs: 0, loadingMs: 0, pausedMs: 0, transitionMs: 0, unobservedMs: 0, rollingDuringEffectiveMs: 0});
type Timing = ReturnType<typeof emptyTiming>;
const effective = (t: Timing) => t.observationMs + t.operationMs;
const defaultTimingState = (): TimingState => ({mode: 'observation', foreground: true, advertising: false, loading: false, transition: false, rolling: false});
const usable = (s: TimingState) => s.foreground && !s.advertising && !s.loading && s.mode !== 'paused';
function addTime(timing: Timing, state: TimingState, from: number, to: number, lastActivity: number, unknown: boolean) {
  if (unknown) {timing.unobservedMs += to - from; return;}
  let bucket: keyof Timing | undefined;
  if (!state.foreground) bucket = 'backgroundMs';
  else if (state.advertising) bucket = 'advertisingMs';
  else if (state.loading) bucket = 'loadingMs';
  else if (state.mode === 'paused') bucket = 'pausedMs';
  if (bucket) {timing[bucket] += to - from; return;}
  const activeEnd = Math.max(from, Math.min(to, lastActivity + measurementPolicy.idleAfterMs));
  timing.idleMs += to - activeEnd;
  const active = activeEnd - from;
  if (state.transition) timing.transitionMs += active;
  else {
    timing[state.mode === 'operation' ? 'operationMs' : 'observationMs'] += active;
    if (state.rolling) timing.rollingDuringEffectiveMs += active;
  }
}

function analyzeTrial(events: RecordEvent[], level: WholeLevel, asOfMs: number) {
  type StageRecord = {stageId: string; firstTouch: RecordEvent | null; firstThreeInputs: RecordEvent[]; misrolls: {covered: number; exit: number; both: number}; failures: RecordEvent[]; continueSources: RecordEvent[]; choices: RecordEvent[]; timing: Timing};
  function challenge(event: RecordEvent) {
    return {challengeId: event.challengeId, startedAtMs: event.atMs, resumed: 0, hintUsed: false, hostInterventions: 0, completedAtMs: null as number | null, continued: false, closed: false,
      stages: new Map<string, StageRecord>(), completedStages: new Set<string>(), removed: new Set<string>(), stageIndex: 0,
      timingState: defaultTimingState(), lastMs: event.atMs, lastActivity: event.atMs, sessionId: event.sessionId};
  }
  const challenges: ReturnType<typeof challenge>[] = []; let current: ReturnType<typeof challenge> | undefined;
  const stageRecord = (c: ReturnType<typeof challenge>, stageId: string) => {
    let stage = c.stages.get(stageId);
    if (!stage) {stage = {stageId, firstTouch: null, firstThreeInputs: [], misrolls: {covered: 0, exit: 0, both: 0}, failures: [], continueSources: [], choices: [], timing: emptyTiming()}; c.stages.set(stageId, stage);}
    return stage;
  };
  for (const event of events) {
    if (event.atMs > asOfMs) throw Error('asOfMs早于记录事件');
    if (current && !current.closed) {
      const unknown = event.type === 'resumed' && event.sessionId !== current.sessionId && current.timingState.foreground;
      addTime(stageRecord(current, level.stages[current.stageIndex].stageId).timing, current.timingState, current.lastMs, event.atMs, current.lastActivity, unknown);
      current.lastMs = event.atMs;
    }
    if (event.type === 'first_start' || event.type === 'restart') {
      if (event.stageId !== level.stages[0].stageId) throw Error('开局/重开必须从第一幕开始');
      if (event.type === 'first_start' && challenges.length || event.type === 'restart' && (!current || event.data.previousChallengeId !== current.challengeId)) throw Error('first_start只能一次，重开须引用原challengeId');
      if (challenges.some(c => c.challengeId === event.challengeId)) throw Error('重开必须创建新challengeId');
      if (current) current.closed = true;
      current = challenge(event); challenges.push(current); stageRecord(current, event.stageId); continue;
    }
    if (!current || event.challengeId !== current.challengeId || current.closed && event.type !== 'choice') throw Error('事件必须属于当前未关闭challenge；迟到事件不能串到新局');
    if (event.sessionId !== current.sessionId && event.type !== 'resumed') throw Error('新session必须先resumed原挑战，不能直接追加输入');
    if (event.type === 'stage_started') {
      if (!current.completedStages.has(level.stages[current.stageIndex].stageId) || level.stages[current.stageIndex + 1]?.stageId !== event.stageId) throw Error('stage_started必须接续已完成的上一幕');
      current.stageIndex++; current.removed = new Set(); current.timingState.transition = false;
    }
    if (level.stages[current.stageIndex].stageId !== event.stageId) throw Error('事件不能串到其他幕');
    const stage = stageRecord(current, event.stageId);
    switch (event.type) {
      case 'resumed': current.resumed++; current.sessionId = event.sessionId; current.timingState = defaultTimingState(); current.lastActivity = event.atMs; break;
      case 'saved_exit': current.timingState.foreground = false; break;
      case 'abandoned': current.closed = true; break;
      case 'stage_completed':
        if (current.completedStages.has(event.stageId) || current.removed.size !== level.stages[current.stageIndex].level.ribbons.length) throw Error('stage_completed须真实清空且不能重放');
        current.completedStages.add(event.stageId); break;
      case 'level_completed':
        if (current.completedStages.size !== level.stages.length) throw Error('全部幕完成后才能level_completed');
        current.completedAtMs = event.atMs; current.closed = true; break;
      case 'input':
        if (event.data.outcome === 'removed' || event.data.outcome === 'blocked') {
          const board = level.stages[current.stageIndex].level, result = tryRemove(board, event.data.ribbonId!, current.removed);
          const reason = obstruction(board, event.data.ribbonId!, current.removed);
          const kind = reason.covered.length ? reason.path.length ? 'both' : 'covered' : reason.path.length ? 'exit' : null;
          if (event.data.outcome === 'removed' ? !result.ok : result.ok || kind !== event.data.reason) throw Error('输入结果/原因须与真实available及obstruction一致');
          if (result.ok) current.removed = result.removed;
        }
        stage.firstTouch ??= event;
        if (stage.firstThreeInputs.length < 3) stage.firstThreeInputs.push(event);
        if (event.data.reason) stage.misrolls[event.data.reason]++;
        if (usable(current.timingState)) current.lastActivity = event.atMs;
        break;
      case 'failed': stage.failures.push(event); break;
      case 'continue_granted':
        if (!stage.failures.length || current.continued) throw Error('续玩必须来自本挑战失败且只能兑现一次；恢复不重放grant');
        current.continued = true; stage.continueSources.push(event); break;
      case 'hint_used': current.hintUsed = true; current.lastActivity = event.atMs; break;
      case 'host_intervention': current.hostInterventions++; break;
      case 'choice': stage.choices.push(event); if (usable(current.timingState)) current.lastActivity = event.atMs; break;
      case 'activity': if (usable(current.timingState)) current.lastActivity = event.atMs; break;
      case 'timing_state': {
        if (!usable(current.timingState) && usable(event.data)) current.lastActivity = event.atMs;
        current.timingState = {...event.data}; break;
      }
    }
  }
  const first = challenges[0];
  const challengeRows = challenges.map(c => {
    const stages = [...c.stages.values()].map(s => ({...s, timing: {...s.timing, effectiveMs: effective(s.timing), foregroundIncludingTransitionMs: effective(s.timing) + s.timing.transitionMs}}));
    return {challengeId: c.challengeId, startedAtMs: c.startedAtMs, resumed: c.resumed, hintUsed: c.hintUsed, hostInterventions: c.hostInterventions, continued: c.continued, completedAtMs: c.completedAtMs, stages, effectiveMs: stages.reduce((n, s) => n + s.timing.effectiveMs, 0)};
  });
  const deadlineMs = first.startedAtMs + measurementPolicy.observationWindowMs, mature = asOfMs >= deadlineMs;
  const passed = first.completedAtMs !== null && first.completedAtMs <= deadlineMs && !first.continued;
  return {levelId: level.id, denominator: 1, firstStartChallengeId: first.challengeId, firstStartAtMs: first.startedAtMs, deadlineMs, mature,
    naturalFirst: passed ? 'passed' : mature || first.closed || first.continued ? 'failed' : 'pending',
    matureNaturalFirst: mature ? passed : null, firstHintUsed: first.hintUsed, firstHostInterventions: first.hostInterventions,
    restarts: challenges.length - 1, challenges: challengeRows,
    successfulEffectiveMs: challengeRows.filter(c => c.completedAtMs !== null).map(c => ({challengeId: c.challengeId, effectiveMs: c.effectiveMs})),
    cumulativeEffectiveMs: challengeRows.reduce((sum, c) => sum + c.effectiveMs, 0),
  };
}

/** 传入parsePrototypeRecords返回值；asOfMs只决定观察窗成熟，不补造未观察时长。 */
export function summarizeRecords(records: PrototypeRecords, levels: readonly WholeLevel[], asOfMs: number) {
  if (!Number.isSafeInteger(asOfMs) || asOfMs < 0) throw Error('asOfMs须为UTC非负整数毫秒');
  return {participantId: records.participantId, dataKind: records.dataKind, asOfMs, policy: measurementPolicy,
    trials: levels.flatMap(level => {const events = records.events.filter(e => e.levelId === level.id); return events.length ? [analyzeTrial(events, level, asOfMs)] : [];}),
  };
}
