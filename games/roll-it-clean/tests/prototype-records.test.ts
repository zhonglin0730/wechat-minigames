import {expect, it} from 'vitest';
import {playableSamples} from '../src/content/playable-samples';
import {solve} from '../src/core/game';
import {measurementPolicy, recordsTemplate, recordsSchema, eventPayloadFields, parsePrototypeRecords, summarizeRecords, type RecordEvent, type TimingState} from '../src/analysis/prototype-records';

function fixture(levelId = 'T1') {
  const record = recordsTemplate(playableSamples); record.dataKind = 'synthetic-contract-example';
  const level = playableSamples.find(l => l.id === levelId)!;
  let id = 'challenge-1', stageId = level.stages[0].stageId, sessionId = 'session-1';
  function add(type: RecordEvent['type'], atMs: number, data: object = {}) {
    record.events.push({type, eventId: `e-${record.events.length}`, sessionId, levelId, stageId, challengeId: id, atMs, data} as RecordEvent);
  }
  function clear(atMs: number) {
    const board = level.stages.find(s => s.stageId === stageId)!.level;
    for (const ribbonId of solve(board)!) add('input', atMs++, {outcome: 'removed', ribbonId, reason: null});
    add('stage_completed', atMs);
    return atMs;
  }
  const summarize = (asOfMs = record.events.at(-1)?.atMs ?? 0) => summarizeRecords(parsePrototypeRecords(record, playableSamples), playableSamples, asOfMs).trials[0];
  return {record, level, add, clear, summarize, setChallenge: (next: string) => id = next, setStage: (next: string) => stageId = next, setSession: (next: string) => sessionId = next};
}
const timing = (overrides: Partial<TimingState> = {}): TimingState => ({mode: 'observation', foreground: true, advertising: false, loading: false, transition: false, rolling: false, ...overrides});

it('模板/Schema覆盖全部23幕，未观察留null；不伪造12关分母', () => {
  const template = recordsTemplate(playableSamples);
  expect(parsePrototypeRecords(template, playableSamples)).toBe(template);
  expect(template.observations).toHaveLength(23);
  expect(template.observations.every(o => o.transfer === null && o.diagnosticOnly === null)).toBe(true);
  expect(summarizeRecords(template, playableSamples, 0).trials).toEqual([]);
  const schema = recordsSchema();
  expect(schema.required).toEqual(expect.arrayContaining(['participantId', 'contentVersion', 'rulesVersion', 'dataKind', 'events', 'observations']));
  expect(schema.properties.events.items.oneOf).toHaveLength(Object.keys(eventPayloadFields).length);
  for (const event of schema.properties.events.items.oneOf) expect(event.properties.data.required).toEqual(Object.keys(eventPayloadFields[event.properties.type.const as keyof typeof eventPayloadFields]));
});

it.each([
  ['未知版本', (r: ReturnType<typeof recordsTemplate>) => (r.schemaVersion as number) = 99],
  ['错误归属', (r: ReturnType<typeof recordsTemplate>) => r.events[0].stageId = 'T2-s1'],
  ['重复eventId', (r: ReturnType<typeof recordsTemplate>) => r.events.push({...r.events[0]})],
  ['倒序', (r: ReturnType<typeof recordsTemplate>) => r.events.push({...r.events[0], eventId: 'other', atMs: 0})],
  ['未知载荷', (r: ReturnType<typeof recordsTemplate>) => r.events[0].data = {extra: true} as never],
])('%s在外部边界拒绝', (_, mutate) => {
  const t = fixture(); t.add('first_start', 10); mutate(t.record);
  expect(() => parsePrototypeRecords(t.record, playableSamples)).toThrow();
});

it('观察/操作/广告/后台/闲置/加载/暂停/切幕互斥，动画只作并集附加', () => {
  const t = fixture(); t.add('first_start', 0);
  t.add('timing_state', 1000, timing({mode: 'operation', rolling: true}));
  t.add('timing_state', 2000, timing({advertising: true, rolling: true}));
  t.add('timing_state', 3000, timing({foreground: false, advertising: true}));
  t.add('timing_state', 5000, timing({loading: true}));
  t.add('timing_state', 6000, timing({mode: 'paused'}));
  t.add('timing_state', 7000, timing({transition: true}));
  t.add('timing_state', 7240, timing());
  t.add('checkpoint', 47_000);
  const value = t.summarize().challenges[0].stages[0].timing;
  expect(value).toEqual({observationMs: 30_760, operationMs: 1000, advertisingMs: 1000, backgroundMs: 2000, loadingMs: 1000, pausedMs: 1000, transitionMs: 240, idleMs: 10_000, unobservedMs: 0, rollingDuringEffectiveMs: 1000, effectiveMs: 31_760, foregroundIncludingTransitionMs: 32_000});
  const {effectiveMs, foregroundIncludingTransitionMs, rollingDuringEffectiveMs, ...exclusive} = value;
  expect(Object.values(exclusive).reduce((a, b) => a + b, 0)).toBe(47_000);
});

it('闲置恰好30秒后停累计，checkpoint不续时，真实活动重新开始', () => {
  const t = fixture(); t.add('first_start', 0); t.add('checkpoint', 30_000); t.add('checkpoint', 31_000); t.add('activity', 40_000); t.add('checkpoint', 41_000);
  expect(t.summarize().challenges[0].stages[0].timing).toMatchObject({observationMs: 31_000, idleMs: 10_000, effectiveMs: 31_000});
});

it('保存恢复同challenge、同首尝窗口，不回放输入或重开；后台间隔单列', () => {
  const t = fixture(); t.add('first_start', 0); t.add('saved_exit', 1000); t.setSession('session-2'); t.add('resumed', 5000, {from: 'snapshot'});
  const end = t.clear(6000); t.add('level_completed', end);
  const result = t.summarize(measurementPolicy.observationWindowMs);
  expect(result).toMatchObject({denominator: 1, firstStartChallengeId: 'challenge-1', deadlineMs: measurementPolicy.observationWindowMs, restarts: 0, mature: true, naturalFirst: 'passed', matureNaturalFirst: true});
  expect(result.challenges[0]).toMatchObject({resumed: 1, challengeId: 'challenge-1'});
  expect(result.challenges[0].stages[0].timing.backgroundMs).toBe(4000);
  expect(result.challenges[0].stages[0].firstThreeInputs).toHaveLength(3);
});

it('缺离开标记的跨session冷恢复只记未观察，不冒充有效时长', () => {
  const t = fixture(); t.add('first_start', 0); t.add('checkpoint', 1000); t.setSession('cold'); t.add('resumed', 50_000, {from: 'snapshot'}); t.add('checkpoint', 51_000);
  expect(t.summarize().challenges[0].stages[0].timing).toMatchObject({observationMs: 2000, unobservedMs: 49_000, idleMs: 0});
});

it('新会话不能跳过resumed直接追加输入', () => {
  const t = fixture(); t.add('first_start', 0); t.setSession('new-session'); t.add('checkpoint', 1000);
  expect(t.summarize).toThrow('新session必须先resumed');
});

it('汇总不修改已验证原事件；相同记录重复分析结果一致', () => {
  const t = fixture(); t.add('first_start', 0); t.add('timing_state', 100, timing()); t.add('saved_exit', 1000); t.add('resumed', 2000, {from: 'snapshot'}); t.add('checkpoint', 3000);
  const before = JSON.stringify(t.record), first = t.summarize();
  expect(JSON.stringify(t.record)).toBe(before); expect(t.summarize()).toEqual(first);
});

it('窗口到期后完成不能算首尝通过，成熟不由完成事件决定', () => {
  const t = fixture(); t.add('first_start', 0); const end = t.clear(measurementPolicy.observationWindowMs + 1); t.add('level_completed', end);
  expect(t.summarize(end)).toMatchObject({mature: true, naturalFirst: 'failed', matureNaturalFirst: false});
});

it('重开新ID，首尝仍留原分母；新局通关不能冒充自然首尝', () => {
  const t = fixture(); t.add('first_start', 0); t.add('checkpoint', 1000); t.setChallenge('challenge-2'); t.add('restart', 2000, {previousChallengeId: 'challenge-1'});
  const end = t.clear(3000); t.add('level_completed', end);
  const result = t.summarize(measurementPolicy.observationWindowMs);
  expect(result).toMatchObject({denominator: 1, firstStartChallengeId: 'challenge-1', restarts: 1, naturalFirst: 'failed', matureNaturalFirst: false});
  expect(result.challenges).toHaveLength(2);
  expect(result.successfulEffectiveMs[0].challengeId).toBe('challenge-2');
  expect(result.cumulativeEffectiveMs).toBe(result.successfulEffectiveMs[0].effectiveMs + 2000);
});

it.each(['resumed', 'first_start', 'restart'] as const)('%s不能错误复用/创建challenge', type => {
  const t = fixture(); t.add('first_start', 0);
  if (type === 'resumed') t.setChallenge('new-id');
  t.add(type, 1000, type === 'resumed' ? {from: 'snapshot'} : type === 'restart' ? {previousChallengeId: 'challenge-1'} : {});
  expect(t.summarize).toThrow();
});

it('重开后旧挑战迟到事件拒绝，不改新局', () => {
  const t = fixture(); t.add('first_start', 0); t.setChallenge('challenge-2'); t.add('restart', 1, {previousChallengeId: 'challenge-1'}); t.setChallenge('challenge-1'); t.add('resumed', 2, {from: 'pending-original'});
  expect(t.summarize).toThrow('迟到事件');
});

it('退出/未完成者按24小时成熟，时间不从最后事件外推到观察截止', () => {
  const t = fixture(); t.add('first_start', 100); t.add('saved_exit', 1100);
  expect(t.summarize(measurementPolicy.observationWindowMs)).toMatchObject({mature: false, naturalFirst: 'pending', matureNaturalFirst: null});
  const mature = t.summarize(measurementPolicy.observationWindowMs + 100);
  expect(mature).toMatchObject({mature: true, naturalFirst: 'failed', matureNaturalFirst: false, cumulativeEffectiveMs: 1000});
});

it('免费提示与主持人介入单列，不从首次开始分母扣除', () => {
  const t = fixture(); t.add('first_start', 0); t.add('hint_used', 10); t.add('host_intervention', 20, {note: '主持人解释了交界'}); const end = t.clear(30); t.add('level_completed', end);
  expect(t.summarize(measurementPolicy.observationWindowMs)).toMatchObject({denominator: 1, firstHintUsed: true, firstHostInterventions: 1, naturalFirst: 'passed'});
});

it('取消/空白与误卷分开，误卷原因须与真实几何一致，失败幕位和续玩来源保留', () => {
  const t = fixture('O1'); t.add('first_start', 0);
  t.add('input', 100, {outcome: 'cancelled', ribbonId: null, reason: null}); t.add('input', 200, {outcome: 'blank', ribbonId: null, reason: null});
  t.add('input', 300, {outcome: 'blocked', ribbonId: 'left-spine', reason: 'covered'});
  t.add('failed', 400); t.add('continue_granted', 500, {source: 'video', requestId: 'request-1', delivery: 'pending-original'});
  t.add('resumed', 600, {from: 'pending-original'});
  const trial = t.summarize(), stage = trial.challenges[0].stages[0];
  expect(stage.firstTouch?.type).toBe('input'); expect(stage.firstThreeInputs).toHaveLength(3);
  expect(stage.misrolls).toEqual({covered: 1, exit: 0, both: 0});
  expect(stage.failures[0].stageId).toBe('O1-s1'); expect(stage.continueSources[0]).toMatchObject({challengeId: 'challenge-1', data: {source: 'video', delivery: 'pending-original'}});
  expect(trial).toMatchObject({naturalFirst: 'failed', restarts: 0});
  expect(stage.timing.advertisingMs).toBe(0);
  t.add('continue_granted', 700, {source: 'emergency', requestId: 'request-2', delivery: 'initial'});
  expect(t.summarize).toThrow('只能兑现一次');
});

it('伪blocked原因、伪合法移除和未清空的幕完成都拒绝', () => {
  for (const [type, data] of [
    ['input', {outcome: 'removed', ribbonId: 'lower', reason: null}],
    ['input', {outcome: 'blocked', ribbonId: 'lower', reason: 'exit'}],
    ['stage_completed', {}],
  ] as const) {
    const t = fixture(); t.add('first_start', 0); t.add(type, 1, data); expect(t.summarize).toThrow();
  }
  const t = fixture(); t.add('first_start', 0); t.add('input', 1, {outcome: 'cancelled', ribbonId: 'lower', reason: 'covered'});
  expect(() => parsePrototypeRecords(t.record, playableSamples)).toThrow('取消/空白');
});

it('跨幕首触、错误与时间按当前幕分组，流程先后不变成深度', () => {
  const t = fixture('O2'); t.add('first_start', 0); const end = t.clear(10);
  t.add('timing_state', end, timing({transition: true})); t.setStage('O2-s2'); t.add('stage_started', end + 240);
  t.add('input', end + 300, {outcome: 'cancelled', ribbonId: null, reason: null});
  const rows = t.summarize().challenges[0].stages;
  expect(rows.map(s => s.stageId)).toEqual(['O2-s1', 'O2-s2']);
  expect(rows[0].timing.transitionMs).toBe(240); expect(rows[1].firstTouch?.stageId).toBe('O2-s2');
});
