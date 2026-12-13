import {beforeAll, describe, it, expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {runtime, ledger, sourceCalculation, probabilityTables, lastCatGate, stoppedPool, exchangeAndReplay, migrationCoexistence, freeFlow, SAMPLE_PARAMETERS} from '../scripts/p2-f-contract.mjs';
import {legacyScan, scanText, resourceWriters} from '../scripts/p2-f-source-audit.mjs';

let m;
beforeAll(async () => {m = await runtime();});
const revision = JSON.parse(readFileSync('docs/commercial-v1/revision.json', 'utf8'));

describe('P2-F来源、概率与进池边界', () => {
  it('样测永久6券+最多4达标日为来源10，不包含120章券；100次仍不重发', () => {
    const s = sourceCalculation(m);
    expect(s.beforeDaily.recruitment.collection.freeTickets).toBe(6);
    expect(s.beforeDaily.permanent.grants.filter(g => g.kind === 'chapter-ticket')).toHaveLength(5);
    expect(s.beforeDaily.permanent.grants.some(g => g.key === m.chapterTicketKey(6))).toBe(false);
    expect(s.afterDaily.daily.ticketGrants).toHaveLength(4); expect(s.afterDaily.recruitment.collection.freeTickets).toBe(10);
    expect(s.sourceRows.reduce((n, row) => n + row.amount, 0)).toBe(10);
    expect(s.after100Replays).toEqual(s.afterDaily.recruitment.collection);
    expect(s.parameters.boundary).toContain('不是十券保证历时');
  });
  it('参数逐项以revision为准，3/10/20/40/70/100进池、重复1印/兑换3印', () => {
    const r = revision.cat_collection;
    expect(m.CAT_COLLECTION_PLAYTEST_V1_1.cats.map(c => [c.id, c.unlockMainLevel, c.poolWeight])).toEqual(r.cats.map(c => [c.id, c.unlock_main_level, c.pool_weight]));
    expect(m.CAT_COLLECTION_PLAYTEST_V1_1.exchangeCost).toBe(r.duplicate_exchange.marks_per_selected_cat);
    expect(m.CAT_COLLECTION_PLAYTEST_V1_1.marksPerDuplicate).toBe(r.duplicate_exchange.duplicate_marks_per_duplicate);
    expect(m.CHAPTER_TICKET_LEVELS).toEqual(revision.free_recruitment_tickets.chapter_first_clear_tickets.map(r => r.main_level));
  });
  it('每个0–99整数关号下普通/保底权重和概率均0，全部区间实际抽取不出糯糯；100才可出', () => {
    const {checks} = lastCatGate(m); expect(checks).toHaveLength(202);
    for (const row of checks.filter(r => r.highest < 100)) {
      expect(Object.values(row.ragdoll).every(c => c.weight === 0 && c.probability === 0)).toBe(true);
      expect(row.actual).not.toContain('ragdoll');
    }
    for (const row of checks.filter(r => r.highest === 100)) expect(row.actual).toContain('ragdoll');
  });
  it('七阶段普通公示按实际权重重归一；小橘/花花不入池，未开放为0', () => {
    const {normal} = probabilityTables(m); expect(normal).toHaveLength(7);
    expect(normal.map(row => row.totalWeight)).toEqual([0, 25, 50, 65, 80, 95, 100]);
    for (const row of normal) {
      const total = row.cats.reduce((n, c) => n + c.disclosedPercent, 0);
      expect(total).toBeCloseTo(row.mainLevel ? 100 : 0, 10);
      for (const c of row.cats) {
        const spec = revision.cat_collection.cats.find(x => x.id === c.catId);
        expect(c.weight).toBe(spec.unlock_main_level <= row.mainLevel ? spec.pool_weight : 0);
        expect(c.probability).toBe(row.totalWeight ? c.weight / row.totalWeight : 0);
      }
    }
  });
  it('127组所有权条件穷举：保底排除已拥有/未开放；全拥有实际概率为0', () => {
    const {conditional} = probabilityTables(m); expect(conditional).toHaveLength(127);
    for (const row of conditional) {
      const sum = row.cats.reduce((n, c) => n + c.disclosedPercent, 0);
      expect(sum).toBeCloseTo(row.canDraw ? 100 : 0, 10);
      for (const c of row.cats) if (row.ownedPoolCats.includes(c.catId)) expect(c.weight).toBe(0);
      if (!row.canDraw) expect(row.actualDrawProbabilities.every(c => c.weight === 0)).toBe(true);
    }
  });
  it.each([0, 3, 10, 20, 40, 70, 100])('进度%s的当前池全拥有，100次券/视频尝试无写入、无随机、无host请求', highest => {
    const r = stoppedPool(m, highest);
    expect(r.calls).toEqual({writes: 0, randomCalls: 0}); expect(r.collection).toMatchObject({freeTickets: 7, duplicateMarks: 5, consecutiveDuplicates: 2});
  });
  it('全池暂停后下个成就开放继承原有券、印与保底，保底首抽仅新开放猫', () => {
    const r = stoppedPool(m, 70), data = m.emptyRecruitmentData(); data.collection = r.collection;
    const t = ledger(m, data); t.app.completeMainLevel(100);
    expect(t.app.pool().pity).toBe(true); t.app.beginDraw('reopen', 'ticket');
    expect(t.app.resolveDraw('reopen').request.catId).toBe('ragdoll');
    expect(t.durable().collection).toMatchObject({freeTickets: 6, duplicateMarks: 5, consecutiveDuplicates: 0});
  });
});

describe('P2-F资源消耗与回执', () => {
  it('实际重复仅+1印、扣1券；100次不重发；3印兑换同档扣印授猫并保留保底', () => {
    const r = exchangeAndReplay(m);
    expect(r.afterOneDuplicate.collection).toMatchObject({freeTickets: 9, duplicateMarks: 1, consecutiveDuplicates: 2});
    expect(r.insufficient).toBe('insufficient-marks');
    expect(r.afterExchange.collection).toMatchObject({freeTickets: 9, duplicateMarks: 0, consecutiveDuplicates: 2});
    expect(r.afterExchange.collection.ownedCats).toContain('ragdoll'); expect(r.calls.writes).toBe(1);
  });
  it.each([3, 10, 20, 40, 70, 99])('进度%s即使3印也不能兑换未开放糯糯', highest => {
    const data = m.emptyRecruitmentData(); Object.assign(data.collection, {highestMainLevelCleared: highest, duplicateMarks: 3});
    const t = ledger(m, data); expect(t.app.exchange('locked-last', 'ragdoll').status).toBe('ineligible-cat'); expect(t.calls().writes).toBe(0);
  });
  it.each(['dismissed', 'unavailable'])('视频%s不扣券、不改印或保底，迟到rewarded不能翻转', result => {
    const data = m.emptyRecruitmentData(); Object.assign(data.collection, {highestMainLevelCleared: 100, freeTickets: 6, duplicateMarks: 2, consecutiveDuplicates: 2});
    const t = ledger(m, data); t.app.beginDraw('video', 'video'); t.app.resolveDraw('video', result);
    for (let i = 0; i < 100; i++) t.app.resolveDraw('video', 'rewarded');
    expect(t.durable().collection).toEqual(data.collection);
  });
  it('默认视频入口not-integrated；显式rewarded合同才给一次机会，不赠券，且共享保底', () => {
    const data = m.emptyRecruitmentData(); Object.assign(data.collection, {highestMainLevelCleared: 100, freeTickets: 6, consecutiveDuplicates: 2});
    const t = ledger(m, data); const disabled = m.createRecruitmentVideo(t.app, m.disabledRecruitmentVideo);
    expect(disabled.availability()).toBe('not-integrated'); expect(disabled.begin('disabled', () => {}).status).toBe('stopped');
    t.app.beginDraw('contract-only', 'video'); for (let i = 0; i < 100; i++) t.app.resolveDraw('contract-only', 'rewarded');
    expect(t.durable().collection.freeTickets).toBe(6); expect(t.durable().collection.consecutiveDuplicates).toBe(0);
    expect(t.durable().collection.ownedCats).toHaveLength(2);
  });
  it.each([false, true])('真实旧fixture迁移：未知旧币不换印、已知资源保留、P2-D/日券/槽回执100次并存（已有账本=%s）', known => {
    const r = migrationCoexistence(m, known), p = r.afterMigration;
    expect(p.recruitmentData.collection).toMatchObject({freeTickets: known ? 8 : 2, duplicateMarks: known ? 4 : 0, consecutiveDuplicates: known ? 2 : 0});
    expect(p.legacyUnmappedFields).toMatchObject(r.oldFields); expect(p.permanentData.migration.unmappedFields).toMatchObject(r.oldFields);
    expect(r.after.recruitmentData.collection.freeTickets).toBe((known ? 8 : 2) + 1);
    expect(r.after.dailyData.ticketGrants).toHaveLength(1); expect(r.after.sceneDisplayData.enabledDecorIds).toEqual(['decor_c1_1']);
  });
});

describe('P2-F废除扫描与条件上界', () => {
  it('AST资源写入点只在既有来源/消费层；迁移不生成未知旧币转换', () => {
    const r = resourceWriters(); expect(r.writes.filter(w => !w.offline && w.resource === 'duplicateMarks' && w.kind !== 'object-field')).toHaveLength(2);
    expect(r.writes.some(w => w.path === 'src/core/daily.ts' && w.resource === 'freeTickets')).toBe(true);
  });
  it('源码/文档全扫描：运行路径无旧经济依赖；旧spec三格式残留明确登记', () => {
    const r = legacyScan(); expect(r.runtimeHits).toEqual([]); expect(r.sourceReferences).toEqual([]);
    expect(r.uncleared.map(r => r.path)).toEqual(expect.arrayContaining(['docs/commercial-v1/spec.json', 'docs/commercial-v1/spec.txt', 'docs/commercial-v1/卷个干净-商业完整版设计-v1.0.docx', 'docs/commercial-v1/gap-analysis.md']));
  }, 15000);
  it('扫描器能检出旧固定购猫成本与旧日收入/天数，不把新兑换3印漏当旧价', () => {
    const hits = scanText('fixture', '"price_paw_marks":80\n"cat_total_cost":850\n"daily_repeatable_free_income":70\n无广告16天\n3印兑换已开放未拥有');
    expect(new Set(hits.map(h => h.rule)).size).toBeGreaterThanOrEqual(4); expect(hits.some(h => h.line === 5)).toBe(false);
    expect(scanText('src/fixture.ts', 'if(gameTime-feedback.time<850)drawFeedback();')).toEqual([]);
  });
  it.each([false, true])('沿用P2-A全部正权重分支枚举与持续账本回放，兑换=%s上界≤16/≤10', prompt => {
    const proof = m.proveRecruitmentBound(prompt), result = m.replayRecruitmentWitness(proof);
    expect(proof.maxDraws).toBe(prompt ? 10 : 16); expect(m.recruitmentPool(result.collection).canDraw).toBe(false);
  });
  it.each(SAMPLE_PARAMETERS.seedValues)('注入种子%s三种流程可复现，10券来源不混同全池开放的条件上界', seed => {
    for (const [progressive, prompt] of [[false, true], [true, true], [false, false]]) {
      const r = freeFlow(m, seed, progressive, prompt); expect(freeFlow(m, seed, progressive, prompt)).toEqual(r);
      expect(r.sourceTickets).toBe(10); expect(r.actualDraws).toBeLessThanOrEqual(10);
      expect(r.after.recruitment.collection.freeTickets).toBe(10 - r.actualDraws);
      if (!progressive && prompt) expect(r.allPoolOwned).toBe(true);
      expect(r.steps.some(s => s.mainLevel < 100 && s.result.catId === 'ragdoll')).toBe(false);
    }
  });
});
