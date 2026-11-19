import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

export const SAMPLE_PARAMETERS = {
  authority: 'revision.json；Mika建议默认，待钟麟确认',
  permanentThroughLevel: 100, firstTicket: 1, chapterLevels: [20, 40, 60, 80, 100],
  qualifiedDays: 4, ticketsPerQualifiedDay: 1, permanentTickets: 6, sourceCeiling: 10,
  boundary: '来源上限计算，不是十券保证历时，也不是玩家必得天数；不含120关章券或视频机会。',
  seedValues: [1, 2, 43, 20261106],
};

export async function runtime() {
  const result = await build({stdin: {contents: [
    'progress', 'cat-collection', 'permanent-rewards', 'recruitment', 'recruitment-video', 'daily', 'content', 'levels', 'scene-display',
  ].map(name => `export * from './src/core/${name}';`).join('') +
    "export * from './src/render/product';export * from './src/analysis/recruitment-proof';", resolveDir: process.cwd()},
  bundle: true, write: false, format: 'esm'});
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
}

export function ledger(m, initial, random = () => 0) {
  let durable = structuredClone(initial), writes = 0, randomCalls = 0;
  const app = m.createRecruitmentLedger(initial, {random() {randomCalls++; return random();}, save(next) {durable = next; writes++; return true;}});
  return {app, durable: () => structuredClone(durable), calls: () => ({writes, randomCalls})};
}

export function sourceFixture(m) {
  let recruitment = m.emptyRecruitmentData(), daily = m.emptyDailyData();
  let permanent = m.preparePermanentData(m.parseProgress(undefined, {}, 'off', 20), recruitment, []);
  const clear = n => {
    permanent = m.queueMainClear(permanent, {permanentId: m.legacyMainId(n), mainLevel: n, recordKey: `offline-contract:${n}`}, 'whole-completion');
    ({permanent, recruitment} = m.settlePermanentRewards(permanent, recruitment));
  };
  let challenge = 0;
  const qualify = day => {
    for (const n of [0, 1]) {
      const challengeId = `challenge-${++challenge}`;
      const event = {type: 'level_completed', eventId: `${challengeId}:level_completed`, challengeId,
        canonicalIdentity: m.canonicalContentIdentity([{level: m.levels[n]}]), entryMode: 'replay', questionDate: null};
      daily = m.queueCompletion(daily, event);
      daily = m.acceptCompletion(daily, event.eventId, {accepted: true, serverDay: day}, recruitment.firstRecruitmentTicketGranted);
    }
    ({daily, recruitment} = m.settleDailyTickets(daily, recruitment));
  };
  return {clear, qualify, state: () => structuredClone({permanent, recruitment, daily}),
    replaceRecruitment: next => {recruitment = next;}};
}

export function sourceCalculation(m) {
  const f = sourceFixture(m), milestones = [];
  for (let n = 1; n <= 100; n++) {
    f.clear(n);
    if ([3, ...SAMPLE_PARAMETERS.chapterLevels].includes(n)) milestones.push({mainLevel: n, cumulativeTickets: f.state().recruitment.collection.freeTickets});
  }
  const beforeDaily = f.state();
  const days = ['2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09'];
  for (const day of days) f.qualify(day);
  const first = f.state();
  for (let i = 0; i < 100; i++) {
    for (let n = 1; n <= 100; n++) f.clear(n);
    for (const day of days) f.qualify(day);
  }
  assert.deepEqual(f.state().permanent, first.permanent);
  assert.deepEqual(f.state().daily.ticketGrants, first.daily.ticketGrants);
  assert.deepEqual(f.state().recruitment, first.recruitment);
  return {parameters: SAMPLE_PARAMETERS, boundary: '1–100整关事实和四个接纳日均为离线合同输入，不是100关可玩内容、服务器凭证或四天实玩。',
    milestones, beforeDaily, afterDaily: first, after100Replays: f.state().recruitment.collection,
    replayCount: 100, sourceRows: [
      {resource: '券', source: '关3永久首通', amount: 1, key: first.permanent.grants.find(g => g.kind === 'first-ticket').key, status: '本地合同已接'},
      ...SAMPLE_PARAMETERS.chapterLevels.map(n => ({resource: '券', source: `关${n}章完首通`, amount: 1, key: m.chapterTicketKey(n / 20), status: n <= 20 ? '当前正式内容可达' : '离线合同；正式内容未扩量'})),
      ...days.map(day => ({resource: '券', source: `${day} 两不同集合达标样测`, amount: 1, key: m.dailyTicketKey(m.LOCAL_ACCOUNT_ID, day), status: '接纳日注入；不是真实服务器'})),
    ]};
}

export function probabilityTables(m) {
  const rules = m.CAT_COLLECTION_PLAYTEST_V1_1, poolCats = rules.cats.filter(c => c.poolWeight > 0);
  const stages = [0, ...poolCats.map(c => c.unlockMainLevel)];
  const normal = [], conditional = [];
  for (let i = 0; i < stages.length; i++) {
    const mainLevel = stages[i], c = {...m.initialCatCollection(), highestMainLevelCleared: mainLevel};
    const p = m.recruitmentPool(c), percents = m.disclosedPercentages(p.normalProbabilities);
    normal.push({stage: i === stages.length - 1 ? '100及以后' : `${mainLevel}–${stages[i + 1] - 1}`, mainLevel,
      rulesVersion: rules.version, poolVersion: p.poolVersion, totalWeight: p.unlocked.reduce((n, cat) => n + cat.poolWeight, 0),
      cats: p.normalProbabilities.map((row, j) => ({...row, name: rules.cats[j].name, disclosedPercent: percents[j]}))});
    for (let mask = 0; mask < 2 ** p.unlocked.length; mask++) {
      const owned = p.unlocked.filter((_, j) => mask & 2 ** j).map(cat => cat.id);
      const current = m.recruitmentPool({...c, ownedCats: [...c.ownedCats, ...owned], consecutiveDuplicates: 2});
      const percents = m.disclosedPercentages(current.pityProbabilities);
      conditional.push({mainLevel, ownedPoolCats: owned, canDraw: current.canDraw,
        cats: current.pityProbabilities.map((row, j) => ({...row, disclosedPercent: percents[j]})),
        actualDrawProbabilities: current.drawProbabilities});
    }
  }
  return {rulesVersion: rules.version, normal, conditional,
    disclosure: '普通：开放猫权重/开放总权重，含已有猫。保底：开放且未拥有猫权重/该集合总权重；连续两次实际重复后触发。已有或未开放猫为0。当前池全拥有时实际抽取概率全部为0，普通模型表不代表仍可抽。',
    rounding: '底层保留权重比；两位小数用现有最大余数法使非空表合计100.00%。127组条件表是所有权组合的规则枚举，不是玩家到达频率。'};
}

export function lastCatGate(m) {
  const checks = [];
  for (let highest = 0; highest <= 100; highest++) for (const pity of [0, 2]) {
    const data = m.emptyRecruitmentData();
    Object.assign(data.collection, {highestMainLevelCleared: highest, freeTickets: 20, consecutiveDuplicates: pity});
    const pool = m.recruitmentPool(data.collection), candidates = pool.drawProbabilities.filter(c => c.weight > 0);
    const sum = candidates.reduce((n, c) => n + c.weight, 0), samples = candidates.length ? [0, 1 - Number.EPSILON] : [];
    let offset = 0;
    for (const cat of candidates) {samples.push((offset + cat.weight / 2) / sum); offset += cat.weight;}
    const actual = samples.map((sample, j) => {
      const t = ledger(m, data, () => sample), id = `gate-${highest}-${pity}-${j}`;
      assert.equal(t.app.beginDraw(id, 'ticket').status, 'ok');
      return t.app.resolveDraw(id).request.catId;
    });
    const ragdoll = Object.fromEntries(['normalProbabilities', 'pityProbabilities', 'drawProbabilities'].map(key => [key, pool[key].find(c => c.catId === 'ragdoll')]));
    if (highest < 100) {assert(Object.values(ragdoll).every(r => r.weight === 0 && r.probability === 0)); assert(!actual.includes('ragdoll'));}
    else assert(actual.includes('ragdoll'));
    checks.push({highest, pity, ragdoll, samples, actual});
  }
  return {boundary: '每个整数进度0–100、普通/保底、各正权重区间中点与两端注入值；未开放猫不在正权重集合中。不是正式平台随机抽取。', checks};
}

export function stoppedPool(m, highest) {
  const data = m.emptyRecruitmentData();
  Object.assign(data.collection, {highestMainLevelCleared: highest, freeTickets: 7, duplicateMarks: 5, consecutiveDuplicates: 2});
  data.collection.ownedCats.push(...m.recruitmentPool(data.collection).unlocked.map(c => c.id));
  const t = ledger(m, data), host = {availabilityCalls: 0, requests: 0};
  const video = m.createRecruitmentVideo(t.app, {availability() {host.availabilityCalls++; return 'available';}, request() {host.requests++;}});
  for (let i = 0; i < 100; i++) {
    assert.equal(t.app.beginDraw(`stopped-ticket-${i}`, 'ticket').status, 'stopped');
    assert.equal(t.app.beginDraw(`stopped-video-${i}`, 'video').status, 'stopped');
    assert.equal(video.begin(`stopped-host-${i}`, () => {}).status, 'stopped');
  }
  assert.deepEqual(t.durable(), data); assert.deepEqual(t.calls(), {writes: 0, randomCalls: 0});
  assert.deepEqual(host, {availabilityCalls: 0, requests: 0});
  return {highest, attemptsPerEntry: 100, collection: data.collection, calls: t.calls(), host,
    actualDrawProbabilities: t.app.pool().drawProbabilities, nextAchievement: t.app.pool().nextAchievement};
}

export function exchangeAndReplay(m) {
  const data = m.emptyRecruitmentData();
  Object.assign(data.collection, {highestMainLevelCleared: 100, freeTickets: 10, consecutiveDuplicates: 1});
  data.collection.ownedCats.push('black');
  const t = ledger(m, data, () => 0);
  for (let i = 0; i < 100; i++) {t.app.beginDraw('duplicate-1', 'ticket'); t.app.resolveDraw('duplicate-1');}
  const afterOneDuplicate = t.durable();
  const insufficient = t.app.exchange('too-few', 'ragdoll').status;
  const rich = t.durable(); rich.collection.duplicateMarks = 3;
  const e = ledger(m, rich);
  for (let i = 0; i < 100; i++) assert.equal(e.app.exchange('choose-last-cat', 'ragdoll').status, 'ok');
  return {repeatCount: 100, afterOneDuplicate, insufficient, beforeExchange: rich, afterExchange: e.durable(), calls: e.calls(),
    boundary: '兑换边界单独构造3印前置状态；这3印不是免费来源。实际重复样测只产生1印。'};
}

export function boot(m, raw) {
  let durable = structuredClone(raw), writes = 0;
  const noop = () => {}, ctx = {createLinearGradient: () => ({addColorStop: noop})};
  for (const key of ['save', 'restore', 'translate', 'rotate', 'scale', 'fillRect', 'strokeRect', 'clearRect', 'clip', 'beginPath', 'closePath', 'fill', 'stroke', 'ellipse', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'setLineDash', 'fillText', 'drawImage']) ctx[key] = noop;
  const app = m.createProduct(ctx, {art: {status: 'failed', images: {}, failed: []}, progress: m.parseProgress(raw, {}, 'off', 20),
    now: () => 0, serverDay: () => '2026-11-06', random: () => 0, sound: {enabled: false, unlock: noop, play: noop},
    save(p) {writes++; durable = structuredClone(p); return true;}});
  return {app, durable: () => structuredClone(durable), writes: () => writes, persist() {app.activate('settings'); app.activate('sound');}};
}

export function migrationCoexistence(m, knownLedger = false) {
  const fixture = JSON.parse(readFileSync('tests/fixtures/legacy-p2-d.json', 'utf8'));
  const raw = {...fixture.completed20, coins: 123456, pawMarks: 850, oldWallet: {balance: 2530}};
  if (knownLedger) {
    const r = m.emptyRecruitmentData(m.CAT_COLLECTION_V2); r.firstRecruitmentTicketGranted = true;
    Object.assign(r.collection, {highestMainLevelCleared: 20, freeTickets: 7, duplicateMarks: 4, consecutiveDuplicates: 2});
    r.collection.ownedCats.push('calico', 'black'); raw.recruitmentData = r;
  }
  let t = boot(m, raw); assert.equal(t.writes(), 0); t.persist();
  const first = t.durable(), afterMigration = structuredClone(first);
  first.sceneDisplayData = {version: 1, selectedSceneId: 1, enabledDecorIds: ['decor_c1_1']};
  const f = sourceFixture(m); f.clear(3); f.qualify('2026-11-06');
  const settled = m.settleDailyTickets({...f.state().daily, ticketGrants: []}, first.recruitmentData);
  first.dailyData = settled.daily; first.recruitmentData = settled.recruitment;
  const before = structuredClone(first);
  for (let i = 0; i < 100; i++) {
    t = boot(m, first); assert.equal(t.writes(), 0); t.persist(); Object.assign(first, t.durable());
  }
  assert.deepEqual(first.recruitmentData, before.recruitmentData);
  assert.deepEqual(first.permanentData, before.permanentData);
  assert.deepEqual(first.dailyData, before.dailyData);
  assert.deepEqual(first.sceneDisplayData, before.sceneDisplayData);
  return {knownLedger, oldFields: {coins: raw.coins, pawMarks: raw.pawMarks, oldWallet: raw.oldWallet},
    loadWrites: 0, replayCount: 100, afterMigration, after: first,
    boundary: '真实P2-D旧20关fixture加明确标记的未知货币字段；不是仓库外账号审计。日券/槽状态是本地合同并存fixture。'};
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296;};
}

export function freeFlow(m, seed, spendAsUnlocked, promptExchange = true) {
  const f = sourceFixture(m), random = seededRandom(seed), steps = [];
  let request = 0, sourceTickets = 0;
  function spend() {
    const t = ledger(m, f.state().recruitment, random);
    while (t.app.pool().canDraw && t.durable().collection.freeTickets > 0) {
      const id = `sample-${++request}`; t.app.beginDraw(id, 'ticket'); const reply = t.app.resolveDraw(id);
      const exchanges = [];
      while (promptExchange && t.app.pool().canDraw && t.durable().collection.duplicateMarks >= 3) {
        const cat = t.app.pool().unowned[0]; t.app.exchange(`exchange-${request}-${cat.id}`, cat.id); exchanges.push(cat.id);
      }
      steps.push({mainLevel: t.durable().collection.highestMainLevelCleared, sampleNumber: request,
        result: reply.request, exchanges, resourcesAfter: t.durable().collection});
    }
    f.replaceRecruitment(t.durable());
  }
  let dayIndex = 0;
  for (let n = 1; n <= 100; n++) {
    const before = f.state().recruitment.collection.freeTickets; f.clear(n);
    sourceTickets += f.state().recruitment.collection.freeTickets - before;
    if (spendAsUnlocked && [3, 10, 40, 70].includes(n)) {
      f.qualify(`2026-11-${String(6 + dayIndex++).padStart(2, '0')}`); sourceTickets++;
    }
    if (spendAsUnlocked) spend();
  }
  if (!spendAsUnlocked) {for (let i = 0; i < 4; i++) f.qualify(`2026-11-${String(6 + i).padStart(2, '0')}`); sourceTickets += 4; spend();}
  const after = f.state(), owned = after.recruitment.collection.ownedCats;
  return {seed, generator: 'LCG32: state=(1664525*state+1013904223) mod 2^32；sample=state/2^32',
    schedule: spendAsUnlocked ? '随开放用券；四个达标日事实分别放在关3/10/40/70后' : '券保留至关100及四个达标日事实全部输入后再抽',
    promptExchange, sourceTickets, actualDraws: request, lastCatOwned: owned.includes('ragdoll'),
    allPoolOwned: m.CAT_COLLECTION_PLAYTEST_V1_1.cats.filter(c => c.poolWeight > 0).every(c => owned.includes(c.id)),
    steps, after, boundary: '纯本地注入随机与离线进度样测；日标签不是玩家天数，没有供应分布、真实观看或生产抽取含义。'};
}
