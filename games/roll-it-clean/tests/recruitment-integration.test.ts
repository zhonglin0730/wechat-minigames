import {readFileSync} from 'node:fs';
import {describe, it, expect, vi} from 'vitest';
import {CAT_COLLECTION_V2,LEGACY_PERMANENT_FIRST_RECRUITMENT_GRANT as grant,type CatCollectionRules} from '../src/core/cat-collection';
import {createRecruitmentLedger, emptyRecruitmentData, parseRecruitmentData, type RecruitmentData, type DrawSource} from '../src/core/recruitment';
import {parseProgress, type Progress} from '../src/core/progress';
import {mainIdentity, sampleIdentity, type WholeLevel} from '../src/core/content';
import {emptyWholeProgress} from '../src/core/whole-run';
import {levels} from '../src/core/levels';
import {createProduct} from '../src/render/product';
import {visibleEndPoint} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import type {CanvasContext} from '../src/render/types';
import {twoStageFixture} from './fixtures/whole-levels';
import {loadProgress, saveProgress} from '../src/platform/progress';
import {createRecordStorage as webStorage} from '../src/platform/web/records';
import {createRecordStorage as wechatStorage} from '../src/platform/wechat/records';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
function ledger(initial = emptyRecruitmentData(),rules?:CatCollectionRules) {
  let durable = clone(initial), allow = true;
  const random = vi.fn(() => .75), save = vi.fn((next: RecruitmentData) => {
    if (!allow) return false;
    durable = clone(next); return true;
  });
  const local = createRecruitmentLedger(initial, {random, save},rules);
  return {local, random, save, durable: () => clone(durable), allow: (value: boolean) => {allow = value;}};
}
const opened = (rules?:CatCollectionRules) => {const data = emptyRecruitmentData(rules); data.collection.highestMainLevelCleared = 10; data.collection.freeTickets = 2; return data;};
const main = (n: number): WholeLevel => ({...twoStageFixture, ...mainIdentity, id: `main-${n}`});
function boot(raw?: unknown, definition?: WholeLevel, index = 0) {
  let durable = raw === undefined ? undefined : clone(raw), now = 0, policy = (_next: Progress) => true;
  const noop = () => {}, ctx = {createLinearGradient: () => ({addColorStop: noop})} as unknown as CanvasContext;
  for (const key of ['save', 'restore', 'translate', 'rotate', 'scale', 'fillRect', 'strokeRect', 'clearRect', 'clip', 'beginPath', 'closePath', 'fill', 'stroke', 'ellipse', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'setLineDash', 'fillText', 'drawImage'] as const) (ctx[key] as unknown) = noop;
  const save = vi.fn((next: Progress) => {if (!policy(next)) return false; durable = clone(next); return true;});
  const random = vi.fn(() => .75), sourceLevels = definition ? definition.stages.map(stage => stage.level) : levels;
  const app = createProduct(ctx, {art: {status: 'failed', images: {}, failed: []}, progress: parseProgress(raw, {}, 'off', sourceLevels.length),
    save, now: () => now, serverDay: () => '2026-11-06', random, sound: {enabled: false, unlock: noop, play: noop}}, sourceLevels,
  definition ? {definition, index, count: 120, progress: emptyWholeProgress()} : undefined);
  app.resize(390, 844, 8, 8);
  function tick(dt = 400) {now += dt; app.draw(now);}
  function clear() {
    const count = app.state().ribbons.length;
    for (let i = 0; i < count && app.state().removed.length < count; i++) {
      const s = app.state(), p = visibleEndPoint(s.ribbons, new Set(s.removed), s.available[0]), q = boardPoint(p.x, p.y, s.layout);
      app.pointerDown(1, q.x, q.y); app.pointerUp(1, q.x, q.y);
    }
    expect(app.state().removed).toHaveLength(count);
  }
  function finish() {for (let i = 0; i < (definition?.stages.length ?? 1); i++) {clear(); tick();} expect(app.state().screen).toBe('win');}
  return {app, save, random, clear, tick, finish, durable: () => clone(durable) as Progress,
    policy: (value: typeof policy) => {policy = value;}, start: () => app.activate('start')};
}
const recruit = (p: Progress) => parseRecruitmentData(p.recruitmentData);
const hidden = (value: unknown) => {expect(value).not.toHaveProperty('catId'); expect(value).not.toHaveProperty('reward');};

describe('P2-A2 关3永久券与完成队列', () => {
  it('券规则逐字段对照revision.json，账号上限1只表达本地合同', () => {
    const expected = JSON.parse(readFileSync(new URL('../docs/commercial-v1/revision.json', import.meta.url), 'utf8')).free_recruitment_tickets.permanent_first_recruitment_grant;
    expect({on_main_first_clear: grant.onMainFirstClear, tickets: grant.tickets, max_per_account: grant.maxPerAccount}).toEqual(expected);
  });
  it('关1花花、关3券各100次及冷恢复幂等；券花掉后不重发，不发章券', () => {
    const t = ledger();
    for (let i = 0; i < 100; i++) {expect(t.local.completeMainLevel(1)).toBe('ok'); expect(t.local.completeMainLevel(3)).toBe('ok');}
    expect(t.save).toHaveBeenCalledTimes(2);
    expect(t.durable()).toMatchObject({firstRecruitmentTicketGranted: true, collection: {highestMainLevelCleared: 3, ownedCats: ['orange', 'calico'], freeTickets: 1}});
    t.local.beginDraw('use-ticket', 'ticket'); t.local.resolveDraw('use-ticket');
    const cold = ledger(t.durable());
    for (const n of [3, 20, 40, 60, 80, 100, 120, 3]) expect(cold.local.completeMainLevel(n)).toBe('ok');
    expect(cold.durable().collection.freeTickets).toBe(0);
    expect(cold.durable().firstRecruitmentTicketGranted).toBe(true);
  });
  it('较高关完成不推断关1/关3首通；低关实际完成仍可补各自赠品', () => {
    const t = ledger(); t.local.completeMainLevel(100);
    expect(t.durable().collection).toMatchObject({highestMainLevelCleared: 100, ownedCats: ['orange'], freeTickets: 0});
    t.local.completeMainLevel(1); t.local.completeMainLevel(3);
    expect(t.durable().collection).toMatchObject({highestMainLevelCleared: 100, ownedCats: ['orange', 'calico'], freeTickets: 1});
  });
  it.each(['rewarded', 'dismissed', 'unavailable'] as const)('prepared期间完成关1/3/100，冷恢复%s后补最高关和赠品', result => {
    const t = ledger(opened()); t.local.beginDraw('frozen', 'video'); const original = t.durable().draws.frozen;
    for (const n of [1, 3, 100, 1, 3, 100]) expect(t.local.completeMainLevel(n)).toBe('ok');
    expect(t.durable().pendingMainLevels).toEqual([1, 3, 100]);
    expect(t.durable().collection).toEqual(opened().collection);
    expect(t.local.pool().unlocked.map(cat => cat.id)).toEqual(['black', 'tabby']);
    expect(t.local.beginDraw('other', 'video').status).toBe('busy');
    const cold = ledger(t.durable()); const reply = cold.local.resolveDraw('frozen', result);
    expect(reply.status).toBe('ok');
    if (result === 'rewarded') expect(reply.request).toMatchObject({catId: original.catId, reward: original.reward, poolVersion: original.poolVersion});
    else hidden(reply.request);
    expect(cold.durable()).toMatchObject({pendingMainLevels: [], firstRecruitmentTicketGranted: true, collection: {highestMainLevelCleared: 100, freeTickets: 3}});
    expect(cold.durable().collection.ownedCats).toContain('calico');
    const after = cold.durable();
    for (let i = 0; i < 100; i++) {expect(cold.local.resolveDraw('frozen', 'rewarded')).toEqual(reply); cold.local.completeMainLevel(3);}
    expect(cold.durable()).toEqual(after); expect(cold.random).not.toHaveBeenCalled();
  });
  it.each([false, true])('直接完成/排队拒写（prepared=%s）保留内存事实，flush后可冷恢复', prepared => {
    const t = ledger(opened()); if (prepared) t.local.beginDraw('busy', 'video'); const before = t.durable();
    t.allow(false);
    for (const n of [1, 3, 100]) expect(t.local.completeMainLevel(n)).toBe('write-failed');
    expect(t.durable()).toEqual(before); expect(t.local.state().pendingMainLevels).toEqual([1, 3, 100]);
    t.allow(true); expect(t.local.flush()).toBe(true);
    const cold = ledger(t.durable()); if (prepared) cold.local.resolveDraw('busy', 'dismissed');
    expect(cold.durable().collection).toMatchObject({highestMainLevelCleared: 100, ownedCats: ['orange', 'calico'], freeTickets: 3});
  });
  it('已存队列的抽卡授予拒写不提前授猫/券/最高关，重载补原候选与原赠品', () => {
    const t = ledger(opened()); t.local.beginDraw('grant-fail', 'ticket'); t.local.completeMainLevel(1); t.local.completeMainLevel(3); t.local.completeMainLevel(100);
    const before = t.durable(); t.allow(false);
    expect(t.local.resolveDraw('grant-fail').status).toBe('write-failed'); hidden(t.local.state().data.draws['grant-fail']);
    expect(t.durable()).toEqual(before);
    const cold = ledger(before); expect(cold.local.resolveDraw('grant-fail').request).toMatchObject({catId: before.draws['grant-fail'].catId, phase: 'granted'});
    expect(cold.durable().collection).toMatchObject({highestMainLevelCleared: 100, freeTickets: 2, ownedCats: ['orange', 'tabby', 'calico']});
    expect(cold.random).not.toHaveBeenCalled();
  });
  it.each(['ticket', 'video'] as DrawSource[])('%s所有公开请求在granted前隐藏catId/reward；存储内部保留固定结果', source => {
    const t = ledger(opened()), first = t.local.beginDraw('private', source); hidden(first.request);
    for (let i = 0; i < 100; i++) {hidden(t.local.beginDraw('private', source).request); hidden(t.local.state().data.draws.private);}
    expect(t.durable().draws.private).toMatchObject({catId: 'tabby', reward: 'new-cat', phase: 'prepared'});
    t.allow(false); hidden(t.local.resolveDraw('private', 'rewarded').request);
    t.allow(true); const granted = t.local.resolveDraw('private', 'rewarded');
    expect(granted.request).toMatchObject({catId: 'tabby', reward: 'new-cat', phase: 'granted'}); expect(t.random).toHaveBeenCalledTimes(1);
  });
  it.each(['dismissed', 'unavailable'] as const)('%s终态及迟到rewarded始终隐藏取消请求的候选', result => {
    const t = ledger(opened()); t.local.beginDraw('cancel', 'video');
    hidden(t.local.resolveDraw('cancel', result).request); hidden(t.local.beginDraw('cancel', 'video').request);
    hidden(t.local.resolveDraw('cancel', 'rewarded').request); hidden(t.local.state().data.draws.cancel);
    expect(t.durable().collection).toEqual(opened().collection);
  });
  it.each([
    {version: 1}, {version: 99}, {rulesVersion: 'future'}, {pendingMainLevels: [1, 1]}, {pendingMainLevels: [0]},
    {pendingMainLevels: [.5]}, {pendingMainLevels: [3]}, {pendingMainLevels: '3'}, {firstRecruitmentTicketGranted: 'yes'}, {firstRecruitmentTicketGranted: true},
  ])('未知/坏招募档拒绝且不写回：%j', patch => {
    const save = vi.fn(); expect(() => createRecruitmentLedger({...emptyRecruitmentData(), ...patch}, {save, random: () => 0})).toThrow(); expect(save).not.toHaveBeenCalled();
  });
});

describe('P2-A2 产品真实完成、存档与隔离', () => {
  it('新档真实清空关1至3，保留小橘，首通写档且重玩不重发', () => {
    const t = boot(); t.start();
    for (const n of [1, 2, 3]) {
      t.finish(); expect(recruit(t.durable()).collection.highestMainLevelCleared).toBe(n);
      expect(recruit(t.durable()).collection.ownedCats).toEqual(['orange']);
      if (n < 3) t.app.activate('next');
    }
    expect(recruit(t.durable()).collection.freeTickets).toBe(0); expect(t.app.recruitment!.pool().unlocked).toEqual([]);
    for (const [p] of t.save.mock.calls) if (p.bests[1] !== undefined) expect(recruit(p).collection.ownedCats).toEqual(['orange']);
    const before = recruit(t.durable()); t.app.activate('replay'); t.finish(); expect(recruit(t.durable())).toEqual(before);
    const cold = boot(t.durable()); expect(cold.app.state().recruitment!.data.collection).toEqual(before.collection);
    expect(t.app.state().controls.map(c => c.id)).toEqual(['next', 'levels', 'replay']);
  });
  it('正式多幕只有level_completed+firstComplete推进，单幕/退出/重玩/已存完成恢复不补发', () => {
    const definition = main(8), t = boot(undefined, definition, 7); t.start(); t.clear();
    expect(t.app.state().whole!.events.map(e => e.type)).toEqual(['stage_completed']); expect(recruit(t.durable()).collection.highestMainLevelCleared).toBe(0);
    t.app.pause(); t.app.activate('home'); expect(recruit(t.durable()).collection.freeTickets).toBe(0); t.start(); t.tick(); t.clear(); t.tick();
    expect(t.app.state().whole!.events[2]).toMatchObject({type: 'level_completed', firstComplete: true});
    expect(recruit(t.durable())).toMatchObject({firstRecruitmentTicketGranted: true, collection: {highestMainLevelCleared: 8, freeTickets: 1}});
    const cold = boot(t.durable(), definition, 7); cold.start(); expect(cold.save).not.toHaveBeenCalled();
    cold.app.activate('replay'); cold.finish();
    expect(cold.app.state().whole!.events[2]).toMatchObject({firstComplete: false}); expect(recruit(cold.durable()).collection.freeTickets).toBe(1);
  });
  it.each([twoStageFixture, {...twoStageFixture, ...sampleIdentity}, {...twoStageFixture, progressSlot: 'diagnostic-private'}])('非主线槽$progressSlot清空不创建正式招募档，也不借用index=100', definition => {
    const t = boot(undefined, definition, 99); t.start(); t.finish();
    expect(t.app.recruitment).toBeUndefined(); for (const [p] of t.save.mock.calls) expect(p).not.toHaveProperty('recruitmentData');
  });
  it.each([8, 20])('prepared期间主线关%s首通排队并与整关同档；重载settle后不丢赠品', n => {
    const raw = parseProgress(undefined, {}, 'off', 2), data=emptyRecruitmentData(CAT_COLLECTION_V2);
    Object.assign(data.collection,{highestMainLevelCleared:10,freeTickets:2});raw.recruitmentData=data;
    const definition = main(n), t = boot(raw, definition, n - 1); t.start(); t.app.recruitment!.beginDraw('during-run', 'video'); t.finish();
    const persisted = recruit(t.durable()); expect(persisted.pendingMainLevels).toEqual([n]); expect(persisted.collection).toEqual(data.collection);
    hidden(t.app.state().recruitment!.data.draws['during-run']); expect(t.app.state().progress).not.toHaveProperty('recruitmentData');
    const cold = boot(t.durable(), definition, n - 1); cold.start(); const reply = cold.app.recruitment!.resolveDraw('during-run', 'dismissed'); hidden(reply.request);
    expect(recruit(cold.durable()).pendingMainLevels).toEqual([]); expect(cold.random).not.toHaveBeenCalled();
    if (n === 20) expect(recruit(cold.durable()).collection.ownedCats).toContain('calico');
    else expect(recruit(cold.durable())).toMatchObject({firstRecruitmentTicketGranted: true, collection: {freeTickets: 3}});
    expect(cold.app.state().whole!.events[2].firstComplete).toBe(true);
  });
  it.each([false, true])('整关完成拒写（prepared=%s）不提交半档；保存重试补原首通和赠品', prepared => {
    const definition = main(8), raw = parseProgress(undefined, {}, 'off', 2); raw.recruitmentData = prepared ? opened(CAT_COLLECTION_V2) : emptyRecruitmentData(CAT_COLLECTION_V2);
    const t = boot(raw, definition, 7); t.start(); if (prepared) t.app.recruitment!.beginDraw('busy-save', 'video');
    t.clear(); t.tick(); const before = t.durable();
    t.policy(p => !(p.wholeProgress as {completed: string[]}).completed.length); t.clear(); t.tick();
    expect(t.app.state().storageSaved).toBe(false); expect(t.durable().wholeProgress).toEqual(before.wholeProgress);
    expect(recruit(t.durable())).toEqual(recruit(before));
    expect((t.durable().challengeState as {current: {remaining: string[]}}).current.remaining).toHaveLength(1);
    expect(t.app.state().recruitment!.pendingMainLevels).toEqual([8]);
    const events = t.app.state().whole!.events; t.policy(() => true); t.app.pause();
    expect(t.app.state().storageSaved).toBe(true); expect(t.app.state().whole!.events).toEqual(events);
    const cold = boot(t.durable(), definition, 7); cold.start();
    if (prepared) cold.app.recruitment!.resolveDraw('busy-save', 'rewarded');
    expect(recruit(cold.durable()).firstRecruitmentTicketGranted).toBe(true); expect(recruit(cold.durable()).collection.freeTickets).toBe(prepared ? 3 : 1);
  });
  it('默认单幕首通拒写后，bests已在内存仍能在重试时补记第1关', () => {
    const t = boot(); t.start(); t.policy(p => p.bests[1] === undefined); t.finish();
    expect(t.app.state().storageSaved).toBe(false); expect(t.app.state().recruitment!.pendingMainLevels).toEqual([1]); expect(t.durable().bests).toEqual({});
    t.policy(() => true); t.app.pause(); expect(t.app.state().storageSaved).toBe(true); expect(recruit(t.durable()).collection.ownedCats).toEqual(['orange']);
  });
  it.each([null, {}, {...emptyRecruitmentData(), version: 99}, {...emptyRecruitmentData(), collection: {}}, {...emptyRecruitmentData(), pendingMainLevels: [0]}])('产品坏招募档%j阻止设置和开局覆盖，不暴露原始内容', bad => {
    const raw = {...parseProgress(undefined, {}, 'off', 20), recruitmentData: bad}, t = boot(raw);
    t.app.activate('settings'); t.app.activate('sound'); t.app.activate('close'); t.start();
    expect(t.save).not.toHaveBeenCalled(); expect(t.durable()).toEqual(raw); expect(t.app.state().screen).toBe('storage-notice');
    expect(t.app.state().progress).not.toHaveProperty('recruitmentData');
  });
});

describe('P2-A2 两平台真实同步存储适配', () => {
  it.each(['web', 'wechat'])('%s整条替换保留prepared内部结果和完成队列，冷载不降级', platform => {
    const values = new Map<string, unknown>();
    vi.stubGlobal('localStorage', {getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value)});
    vi.stubGlobal('wx', {getStorageSync: (key: string) => values.get(key), setStorageSync: (key: string, value: unknown) => values.set(key, clone(value))});
    try {
      const storage = (platform === 'web' ? webStorage : wechatStorage)('formal'), legacy = {read: () => undefined, write() {}};
      const t = ledger(opened(CAT_COLLECTION_V2),CAT_COLLECTION_V2); t.local.beginDraw('roundtrip', 'video'); t.local.completeMainLevel(8);
      const p = {...parseProgress(undefined, {}, 'off', 20), recruitmentData: t.durable()}; expect(saveProgress(storage, p)).toBe(true);
      const restored = loadProgress(storage, legacy, () => 'off', 20); expect(recruit(restored)).toEqual(t.durable());
      const cold = boot(restored); hidden(cold.app.state().recruitment!.data.draws.roundtrip); cold.app.recruitment!.resolveDraw('roundtrip', 'rewarded');
      expect(recruit(cold.durable())).toMatchObject({firstRecruitmentTicketGranted: true, pendingMainLevels: [], collection: {freeTickets: 3}});
    } finally {vi.unstubAllGlobals();}
  });
});
