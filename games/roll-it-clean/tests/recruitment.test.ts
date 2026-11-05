import {readFileSync} from 'node:fs';
import {describe, it, expect, vi} from 'vitest';
import {CAT_COLLECTION_PLAYTEST_V1_1 as rules, initialCatCollection, recruitmentPool, selectRecruitmentCat, type CatId} from '../src/core/cat-collection';
import {createRecruitmentLedger, emptyRecruitmentData, parseRecruitmentData, type DrawSource, type RecruitmentData} from '../src/core/recruitment';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const poolIds = ['black', 'tabby', 'british', 'siamese', 'american', 'ragdoll'] as CatId[];
function fixture(level = 100, owned: CatId[] = [], marks = 0, pity = 0, tickets = 20) {
  const data = emptyRecruitmentData();
  Object.assign(data.collection, {highestMainLevelCleared: level, ownedCats: ['orange', ...owned], duplicateMarks: marks, consecutiveDuplicates: pity, freeTickets: tickets});
  return data;
}
function setup(initial = fixture(), samples = [0]) {
  let durable = clone(initial), policy = (_next: RecruitmentData) => true, index = 0;
  const random = vi.fn(() => samples[index++ % samples.length]);
  const save = vi.fn((next: RecruitmentData) => {if (!policy(next)) return false; durable = clone(next); return true;});
  const local = createRecruitmentLedger(initial, {random, save});
  function draw(id: string, source: DrawSource = 'ticket') {
    const prepared = local.beginDraw(id, source);
    expect(prepared.status).toBe('ok');
    const result = local.resolveDraw(id, source === 'video' ? 'rewarded' : undefined);
    expect(result.status).toBe('ok');
    return result.request!;
  }
  return {local, random, save, draw, durable: () => clone(durable), policy: (value: typeof policy) => {policy = value;}};
}

describe('P2-A1 猫咪模型与样测参数权威', () => {
  it('8猫、6池猫及保底/兑换参数逐项对照revision.json，不将规格整份导入运行时', () => {
    const spec = JSON.parse(readFileSync(new URL('../docs/commercial-v1/revision.json', import.meta.url), 'utf8')).cat_collection;
    expect(rules.cats.map(cat => ({id: cat.id, name: cat.name, acquisition: cat.acquisition, unlock_main_level: cat.unlockMainLevel, pool_weight: cat.poolWeight}))).toEqual(spec.cats);
    expect(rules.cats).toHaveLength(spec.cat_count);
    expect(poolIds).toHaveLength(spec.pool_cat_count);
    expect(rules.duplicateThreshold).toBe(spec.pity.consecutive_duplicate_threshold);
    expect(rules.marksPerDuplicate).toBe(spec.duplicate_exchange.duplicate_marks_per_duplicate);
    expect(rules.exchangeCost).toBe(spec.duplicate_exchange.marks_per_selected_cat);
    expect(rules.version).toContain('playtest');
  });
  it('小橘初始拥有，花花只在关1完整主线完成事实时直赠；重放不发印、不清零保底', () => {
    expect(initialCatCollection().ownedCats).toEqual(['orange']);
    const t = setup(fixture(10, ['black'], 2, 2));
    for (let i = 0; i < 100; i++) expect(t.local.completeMainLevel(1)).toBe('ok');
    expect(t.local.state().data.collection).toMatchObject({highestMainLevelCleared: 10, ownedCats: ['orange', 'black', 'calico'], duplicateMarks: 2, consecutiveDuplicates: 2});
    expect(t.save).toHaveBeenCalledTimes(1);
    expect(t.local.pool().normalProbabilities.filter(cat => ['orange', 'calico'].includes(cat.catId)).map(cat => cat.probability)).toEqual([0, 0]);
  });
  it.each([0, 1, 2, 3, 9, 10, 19, 20, 39, 40, 69, 70, 99, 100])('主线%s：仅已过门槛池猫入池，未解锁恒0，两赠猫恒0', level => {
    const pool = recruitmentPool(fixture(level).collection);
    const eligible = rules.cats.filter(cat => cat.acquisition === 'achievement_unlocked_recruitment_pool' && cat.unlockMainLevel <= level);
    const total = eligible.reduce((sum, cat) => sum + cat.poolWeight, 0);
    for (const cat of pool.normalProbabilities) expect(cat.probability).toBe(eligible.some(row => row.id === cat.catId) ? cat.weight / total : 0);
    expect(pool.normalProbabilities.reduce((sum, cat) => sum + cat.probability, 0)).toBeCloseTo(eligible.length ? 1 : 0);
    expect(pool.unlocked.map(cat => cat.id)).toEqual(eligible.map(cat => cat.id));
  });
  it('普通池含已有猫；部分开放按50/65等当前权重和归一，满开放为25/25/15/15/15/5', () => {
    const partial = recruitmentPool(fixture(20, ['black']).collection);
    expect(partial.normalProbabilities.filter(cat => cat.weight).map(cat => cat.probability)).toEqual([25 / 65, 25 / 65, 15 / 65]);
    expect(recruitmentPool(fixture(100).collection).normalProbabilities.slice(2).map(cat => cat.probability)).toEqual([.25, .25, .15, .15, .15, .05]);
  });
  it('保底池仅未拥有已开放猫，按剩余权重重新归一；普通概率另保留', () => {
    const pool = recruitmentPool(fixture(100, ['black', 'ragdoll'], 0, 2).collection);
    expect(pool.pity).toBe(true);
    expect(pool.drawProbabilities.map(cat => cat.probability)).toEqual([0, 0, 0, 25 / 70, 15 / 70, 15 / 70, 15 / 70, 0]);
    expect(pool.drawProbabilities.reduce((sum, cat) => sum + cat.probability, 0)).toBeCloseTo(1);
    expect(pool.normalProbabilities.find(cat => cat.catId === 'black')!.probability).toBe(.25);
  });
  it('权重区间为左闭右开，0与接近1覆盖首尾；不落到权重0项', () => {
    const probabilities = recruitmentPool(fixture().collection).drawProbabilities;
    expect([0, .25, .5, .65, .8, .95, 1 - Number.EPSILON].map(sample => selectRecruitmentCat(probabilities, sample))).toEqual(['black', 'tabby', 'british', 'siamese', 'american', 'ragdoll', 'ragdoll']);
  });
  it.each([-1, 1, NaN, Infinity])('拒绝不在[0,1)内的随机值%s，不扣资源或留下请求', sample => {
    const t = setup(fixture(), [sample]), before = t.local.state();
    expect(() => t.local.beginDraw('invalid-random', 'ticket')).toThrow('invalid-recruitment-random-sample');
    expect(t.local.state()).toEqual(before); expect(t.save).not.toHaveBeenCalled();
  });
  it('同种子注入随机源重放结果一致，核心不读取Math.random', () => {
    const ambient = vi.spyOn(Math, 'random').mockImplementation(() => {throw Error('核心不得自行随机');});
    function run() {
      let seed = 20261105;
      const local = createRecruitmentLedger(fixture(), {random: () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      }, save: () => true});
      for (let i = 0; i < 16 && local.pool().canDraw; i++) {
        local.beginDraw(`seed-${i}`, 'ticket'); local.resolveDraw(`seed-${i}`);
      }
      return local.state().data;
    }
    try {expect(run()).toEqual(run()); expect(ambient).not.toHaveBeenCalled();} finally {ambient.mockRestore();}
  });
  it('样测参数可随版本调整；调整版不复用旧版合同', () => {
    const adjusted = {...rules, version: 'cat-playtest-adjusted', duplicateThreshold: 1, exchangeCost: 2};
    const data = fixture(10, ['black']); data.rulesVersion = adjusted.version;
    const local = createRecruitmentLedger(data, {random: () => 0, save: () => true}, adjusted);
    local.beginDraw('duplicate', 'ticket'); local.resolveDraw('duplicate');
    expect(local.beginDraw('adjusted-pity', 'ticket').request).toMatchObject({pity: true});
    expect(local.resolveDraw('adjusted-pity').request).toMatchObject({pity: true, catId: 'tabby'});
    expect(() => parseRecruitmentData(local.state().data)).toThrow('unsupported-recruitment-version');
  });
});

describe('P2-A1 实际抽取、保底与取消边界', () => {
  it('免费和视频共用：两次重复各1印，第三次必新清零，再次重复从1开始', () => {
    const t = setup(fixture(100, ['black']));
    expect(t.draw('one').reward).toBe('duplicate-mark');
    expect(t.local.state().data.collection).toMatchObject({consecutiveDuplicates: 1, duplicateMarks: 1, freeTickets: 19});
    expect(t.draw('two', 'video').reward).toBe('duplicate-mark');
    expect(t.local.state().data.collection).toMatchObject({consecutiveDuplicates: 2, duplicateMarks: 2, freeTickets: 19});
    expect(t.draw('three')).toMatchObject({catId: 'tabby', pity: true, reward: 'new-cat'});
    expect(t.local.state().data.collection).toMatchObject({consecutiveDuplicates: 0, duplicateMarks: 2, freeTickets: 18});
    t.draw('four', 'video');
    expect(t.local.state().data.collection).toMatchObject({consecutiveDuplicates: 1, duplicateMarks: 3, freeTickets: 18});
  });
  it.each([0, 1, 2])('保底计数%s时抽到新猫均归零；已有爪印保留', pity => {
    const t = setup(fixture(100, ['black'], 2, pity), [.99]);
    expect(t.draw('new').reward).toBe('new-cat');
    expect(t.local.state().data.collection).toMatchObject({consecutiveDuplicates: 0, duplicateMarks: 2});
  });
  it.each(['dismissed', 'unavailable'] as const)('%s不计实际抽取、不给印、不扣券，保底保持2；迟到rewarded不能反转终态', result => {
    const t = setup(fixture(10, ['black'], 2, 2)), before = clone(t.local.state().data.collection);
    t.local.beginDraw('video-cancel', 'video');
    const cancelled = t.local.resolveDraw('video-cancel', result);
    for (let i = 0; i < 100; i++) expect(t.local.resolveDraw('video-cancel')).toEqual(cancelled);
    expect(t.local.state().data.collection).toEqual(before);
    expect(t.draw('retry-video', 'video')).toMatchObject({pity: true, reward: 'new-cat', catId: 'tabby'});
  });
  it('准备请求不计实际抽取且不扣券；只有成功兑付才一起提交', () => {
    const t = setup(fixture(10, ['black'])), before = clone(t.local.state().data.collection);
    t.local.beginDraw('prepared', 'ticket');
    expect(t.local.state().data.collection).toEqual(before);
    expect(t.durable().draws.prepared.phase).toBe('prepared');
    t.local.resolveDraw('prepared');
    const grantedWrite = t.save.mock.calls.find(([next]) => next.draws.prepared.phase === 'granted')![0];
    expect(grantedWrite.collection).toMatchObject({freeTickets: 19, duplicateMarks: 1, consecutiveDuplicates: 1});
  });
  it('无免费券拒绝抽取；视频合同不消耗免费券', () => {
    const t = setup(fixture(10, [], 0, 0, 0));
    expect(t.local.beginDraw('no-ticket', 'ticket')).toEqual({status: 'no-ticket'});
    expect(t.random).not.toHaveBeenCalled();
    expect(t.draw('video', 'video').reward).toBe('new-cat');
    expect(t.local.state().data.collection.freeTickets).toBe(0);
  });
  it('赠送或解锁不清保底，新进池未拥有猫继承既有保底', () => {
    const t = setup(fixture(3, ['black'], 2, 2));
    expect(t.local.beginDraw('stopped', 'ticket').status).toBe('stopped');
    expect(t.local.completeMainLevel(10)).toBe('ok');
    expect(t.draw('new-pool')).toMatchObject({pity: true, catId: 'tabby'});
  });
});

describe('P2-A1 本地请求冻结、幂等和拒写恢复', () => {
  it.each([{owned: [] as CatId[]}, {owned: ['black'] as CatId[]}])('新猫/重复结果同请求100次及重载只授予一次（%j）', ({owned}) => {
    const t = setup(fixture(100, owned));
    const one = t.draw('same'), after = clone(t.local.state().data.collection), randomCalls = t.random.mock.calls.length;
    for (let i = 0; i < 100; i++) {
      expect(t.local.beginDraw('same', 'ticket').request).toEqual(one);
      expect(t.local.resolveDraw('same').request).toEqual(one);
    }
    const restored = setup(parseRecruitmentData(t.durable()), [.99]);
    expect(restored.local.resolveDraw('same').request).toEqual(one);
    expect(restored.local.state().data.collection).toEqual(after);
    expect(t.random).toHaveBeenCalledTimes(randomCalls); expect(restored.random).not.toHaveBeenCalled();
  });
  it('请求冻结poolVersion：新进度不改旧结果，新请求用新奖池；同ID不能换来源', () => {
    const t = setup(fixture(10), [0, .99]), old = t.draw('old');
    t.local.completeMainLevel(100);
    expect(t.local.beginDraw('old', 'ticket').request).toEqual(old);
    const latest = t.draw('latest');
    expect(latest.poolVersion).not.toBe(old.poolVersion); expect(latest.catId).toBe('ragdoll');
    expect(() => t.local.beginDraw('old', 'video')).toThrow('draw-request-conflict');
    expect(t.local.resolveDraw('old').request).toEqual(old);
  });
  it('未决请求冻结拥有/奖池/兑换，主线完成排队；不同请求不能抢同一券或保底', () => {
    const t = setup(fixture(10, ['black'], 3, 2)), first = t.local.beginDraw('pending', 'video').request!;
    expect(t.local.beginDraw('other', 'ticket').status).toBe('busy');
    expect(t.local.exchange('exchange', 'tabby').status).toBe('busy');
    expect(t.local.completeMainLevel(100)).toBe('ok');
    expect(t.durable().pendingMainLevels).toEqual([100]);
    expect(t.local.state().data.collection.highestMainLevelCleared).toBe(10);
    const cold = setup(t.durable(), [.99]);
    expect(cold.local.beginDraw('pending', 'video').request).toEqual(first);
    expect(cold.local.resolveDraw('pending', 'rewarded').request).toMatchObject({catId: 'tabby', pity: true, phase: 'granted'});
    expect(cold.local.state().data.collection.highestMainLevelCleared).toBe(100);
    expect(cold.random).not.toHaveBeenCalled();
  });
  it('准备写失败保留同ID/结果、不能发奖，写成功后只用原随机一次', () => {
    const t = setup(fixture(10), [0, .99]), before = t.durable();
    t.policy(() => false);
    const first = t.local.beginDraw('save-failed', 'ticket');
    expect(first.status).toBe('write-failed');
    expect(t.local.resolveDraw('save-failed').status).toBe('write-failed');
    expect(t.durable()).toEqual(before); expect(t.local.state().data.collection).toEqual(before.collection);
    t.policy(() => true);
    expect(t.local.beginDraw('save-failed', 'ticket').request).toEqual(first.request);
    expect(t.local.resolveDraw('save-failed').request!.catId).toBe('black');
    expect(t.random).toHaveBeenCalledTimes(1);
  });
  it.each([false, true])('授予写失败/抛错（throw=%s）不扣资源；重载prepared补原结果，不重新随机', throws => {
    const t = setup(fixture(10), [.75]); t.local.beginDraw('grant-failed', 'ticket');
    const first = t.durable().draws['grant-failed'];
    t.policy(next => {if (next.draws['grant-failed'].phase !== 'granted') return true; if (throws) throw Error('拒写'); return false;});
    expect(t.local.resolveDraw('grant-failed').status).toBe('write-failed');
    expect(t.local.state()).toMatchObject({saved: false, data: {collection: fixture(10).collection}});
    expect(t.durable().draws['grant-failed'].phase).toBe('prepared');
    const cold = setup(t.durable(), [0]);
    expect(cold.local.resolveDraw('grant-failed').request).toEqual({...first, phase: 'granted'});
    expect(cold.local.state().data.collection).toMatchObject({freeTickets: 19, ownedCats: ['orange', 'tabby']});
    expect(cold.random).not.toHaveBeenCalled();
  });
  it('未知请求无副作用，票请求不能伪装广告取消；空ID不接受', () => {
    const t = setup();
    expect(t.local.resolveDraw('unknown')).toEqual({status: 'unknown-request'});
    expect(() => t.local.beginDraw('', 'ticket')).toThrow('invalid-draw-request');
    t.local.beginDraw('ticket', 'ticket');
    const before = t.local.state();
    expect(() => t.local.resolveDraw('ticket', 'dismissed')).toThrow('invalid-draw-resolution');
    expect(t.local.state()).toEqual(before);
  });
  it('视频请求缺完成信号时不默认完成，不改资源或保底', () => {
    const t = setup(); t.local.beginDraw('video-no-signal', 'video');
    const before = t.local.state();
    expect(() => t.local.resolveDraw('video-no-signal')).toThrow('invalid-draw-resolution');
    expect(t.local.state()).toEqual(before);
    expect(t.local.resolveDraw('video-no-signal', 'rewarded').request!.phase).toBe('granted');
  });
  it('公开快照/请求/奖池与保存参数不能反向修改账本', () => {
    const t = setup(), request = t.local.beginDraw('immutable', 'ticket').request!;
    request.catId = 'ragdoll';
    t.local.state().data.collection.freeTickets = 0;
    t.local.pool().unlocked[0] = rules.cats[0];
    t.save.mock.calls[0][0].collection.ownedCats.push('tabby');
    expect(t.local.resolveDraw('immutable').request!.catId).toBe('black');
    expect(t.local.state().data.collection).toMatchObject({freeTickets: 19, ownedCats: ['orange', 'black']});
  });
});

describe('P2-A1 爪印兑换与全拥有停抽', () => {
  it('3印任选包括5权重糯糯，扣印/授猫/回执同写；保底保持2且同请求重放不扣第二次', () => {
    const t = setup(fixture(100, ['black'], 4, 2)), exchanged = t.local.exchange('choose', 'ragdoll');
    expect(exchanged.status).toBe('ok');
    expect(t.durable().collection).toMatchObject({duplicateMarks: 1, consecutiveDuplicates: 2, ownedCats: ['orange', 'black', 'ragdoll']});
    expect(t.save.mock.calls[0][0]).toMatchObject({collection: {duplicateMarks: 1, ownedCats: ['orange', 'black', 'ragdoll']}, exchanges: {choose: {catId: 'ragdoll', marksSpent: 3}}});
    for (let i = 0; i < 100; i++) expect(t.local.exchange('choose', 'ragdoll')).toEqual(exchanged);
    const cold = setup(t.durable());
    expect(cold.local.exchange('choose', 'ragdoll')).toEqual(exchanged);
    expect(cold.save).not.toHaveBeenCalled();
    expect(() => cold.local.exchange('choose', 'tabby')).toThrow('exchange-request-conflict');
    expect(t.draw('after-exchange')).toMatchObject({pity: true, reward: 'new-cat', catId: 'tabby'});
  });
  it.each(['orange', 'calico', 'black', 'ragdoll'] as CatId[])('非池/已有/未解锁猫%s拒绝兑换且不扣印', catId => {
    const t = setup(fixture(10, ['black'], 3, 2)), before = t.local.state();
    expect(t.local.exchange('invalid', catId).status).toBe('ineligible-cat');
    expect(t.local.state()).toEqual(before); expect(t.save).not.toHaveBeenCalled();
  });
  it('2印不足不授猫；兑换拒写保留所有字段和回执，成功重试只扣3印', () => {
    const short = setup(fixture(100, [], 2));
    expect(short.local.exchange('short', 'ragdoll').status).toBe('insufficient-marks'); expect(short.save).not.toHaveBeenCalled();
    const t = setup(fixture(100, ['black'], 3, 2)), before = t.durable();
    t.policy(() => false);
    expect(t.local.exchange('atomic', 'ragdoll').status).toBe('write-failed');
    expect(t.local.state().data).toEqual(before); expect(t.durable()).toEqual(before);
    t.policy(() => true);
    expect(t.local.exchange('atomic', 'ragdoll').status).toBe('ok');
    expect(t.local.state().data.collection).toMatchObject({duplicateMarks: 0, consecutiveDuplicates: 2, ownedCats: ['orange', 'black', 'ragdoll']});
  });
  it.each([3, 100])('当前池全拥有（主线%s）两来源都停抽，券/印/保底不变、不用随机；只读下一目标', level => {
    const owned = rules.cats.filter(cat => cat.acquisition === 'achievement_unlocked_recruitment_pool' && cat.unlockMainLevel <= level).map(cat => cat.id);
    const t = setup(fixture(level, owned, 4, 2)), before = t.local.state();
    expect(t.local.beginDraw('stop-ticket', 'ticket')).toEqual({status: 'stopped'});
    expect(t.local.beginDraw('stop-video', 'video')).toEqual({status: 'stopped'});
    expect(t.local.pool().drawProbabilities.every(cat => cat.probability === 0)).toBe(true);
    expect(t.local.state()).toEqual(before); expect(t.random).not.toHaveBeenCalled(); expect(t.save).not.toHaveBeenCalled();
    expect(t.local.pool().nextAchievement?.id ?? null).toBe(level === 3 ? 'tabby' : null);
  });
  it('保底兑换最后一只后停抽仍保留计数；解锁新池猫后下一抽继续保底', () => {
    const t = setup(fixture(10, ['black'], 3, 2));
    t.local.exchange('last', 'tabby');
    expect(t.local.beginDraw('stop', 'ticket').status).toBe('stopped');
    expect(t.local.state().data.collection.consecutiveDuplicates).toBe(2);
    t.local.completeMainLevel(20);
    expect(t.draw('unlock')).toMatchObject({catId: 'british', pity: true, reward: 'new-cat'});
  });
  it('尚无任何池猫开放时停抽，下一目标关3墨墨；进度只增不降', () => {
    const t = setup(emptyRecruitmentData());
    expect(t.local.beginDraw('none', 'video').status).toBe('stopped');
    expect(t.local.pool().nextAchievement).toMatchObject({id: 'black', unlockMainLevel: 3});
    t.local.completeMainLevel(10); t.local.completeMainLevel(3);
    expect(t.local.pool().unlocked.map(cat => cat.id)).toEqual(['black', 'tabby']);
  });
});

describe('P2-A1 载入边界与规则版本', () => {
  it('合法合同JSON往返，不依赖键顺序；未知版本/规则版本拒绝且不调用save', () => {
    const t = setup(), request = t.draw('roundtrip');
    const data = t.durable();
    expect(parseRecruitmentData(clone(data))).toEqual(data);
    expect(parseRecruitmentData({...data, draws: {roundtrip: Object.fromEntries(Object.entries(request).reverse())}})).toEqual(data);
    t.save.mockClear();
    for (const bad of [{...data, version: 99}, {...data, rulesVersion: 'unknown'}]) expect(() => createRecruitmentLedger(bad, {random: () => 0, save: t.save})).toThrow('unsupported-recruitment-version');
    expect(t.save).not.toHaveBeenCalled();
  });
  it.each([
    {freeTickets: -1}, {duplicateMarks: .5}, {consecutiveDuplicates: 3}, {ownedCats: ['orange', 'orange']},
    {ownedCats: ['orange', 'unknown']}, {ownedCats: []}, {highestMainLevelCleared: NaN}, {highestMainLevelCleared: 3, ownedCats: ['orange', 'ragdoll']},
  ])('坏资源或拥有列表拒绝：%j', patch => {
    const data = fixture(); Object.assign(data.collection, patch);
    expect(() => parseRecruitmentData(data)).toThrow('invalid-recruitment-collection');
  });
  it('冻结请求版本/重复属性/双未决请求被篡改时拒绝，不假装有效存档', () => {
    const t = setup(); t.local.beginDraw('one', 'ticket');
    const badVersion = t.durable(); badVersion.draws.one.poolVersion = 'unknown';
    expect(() => parseRecruitmentData(badVersion)).toThrow('invalid-recruitment-pool-version');
    const badReward = t.durable(); badReward.draws.one.reward = 'duplicate-mark';
    expect(() => parseRecruitmentData(badReward)).toThrow('invalid-prepared-recruitment-request');
    const two = t.durable(); two.draws.two = {...two.draws.one, draw_request_id: 'two'};
    expect(() => parseRecruitmentData(two)).toThrow('multiple-prepared-recruitment-requests');
  });
});
