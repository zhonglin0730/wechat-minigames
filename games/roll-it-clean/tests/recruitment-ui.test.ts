import {describe, it, expect, vi} from 'vitest';
import {CAT_COLLECTION_V2 as rules, disclosedPercentages, initialCatCollection, recruitmentPool, parseCompanionCat, type CatId} from '../src/core/cat-collection';
import {emptyRecruitmentData, parseRecruitmentData} from '../src/core/recruitment';
import {parseProgress, type Progress} from '../src/core/progress';
import {createProduct} from '../src/render/product';
import {visibleEndPoint} from '../src/render/hit';
import {boardPoint} from '../src/render/layout';
import {collectionCopy as copy,catPersonalityCopy,longlineCopy} from '../src/copy';
import type {CanvasContext, ArtAssets} from '../src/render/types';

function fixture(level = 10, cats: CatId[] = ['orange', 'calico', 'black']) {
  const data = emptyRecruitmentData(rules);
  Object.assign(data.collection, {highestMainLevelCleared: level, ownedCats: cats, freeTickets: 5, duplicateMarks: 3, consecutiveDuplicates: 1});
  return data;
}
function boot(data = emptyRecruitmentData(rules), companionCat?: unknown, raw?: Progress) {
  let durable = structuredClone(raw ?? {...parseProgress(undefined, {}, 'off', 20), recruitmentData: data, ...(companionCat === undefined ? {} : {companionCat})});
  let now = 0, allow = (_next: Progress) => true;
  const noop = () => {}, texts: string[] = [], images: unknown[] = [];
  const ctx = {createLinearGradient: () => ({addColorStop: noop})} as unknown as CanvasContext;
  for (const key of ['save', 'restore', 'translate', 'rotate', 'scale', 'fillRect', 'strokeRect', 'clearRect', 'clip', 'beginPath', 'closePath', 'fill', 'stroke', 'ellipse', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'setLineDash'] as const) (ctx[key] as unknown) = noop;
  ctx.fillText = text => texts.push(text); ctx.drawImage = image => images.push(image);
  const art: ArtAssets = {status: 'ready', failed: [], images: {cats:{width:1774,height:887}}};
  const save = vi.fn((next: Progress) => {if (!allow(next)) return false; durable = structuredClone(next); return true;});
  const random = vi.fn(() => 0);
  const app = createProduct(ctx, {art, progress: parseProgress(durable, {}, 'off', 20), save, now: () => now, random,
    serverDay: () => '2026-11-06', sound: {enabled: false, unlock: noop, play: noop}});
  app.resize(390, 844, 8, 8);
  function tick(dt = 400) {now += dt; texts.length = 0; images.length = 0; app.draw(now);}
  function finish() {
    while (app.state().removed.length < app.state().ribbons.length) {
      const s = app.state(), point = visibleEndPoint(s.ribbons, new Set(s.removed), s.available[0]), q = boardPoint(point.x, point.y, s.layout);
      app.pointerDown(1, q.x, q.y); app.pointerUp(1, q.x, q.y);
    }
    tick(); expect(app.state().screen).toBe('win');
  }
  return {app, save, random, tick, finish, texts, images, art, durable: () => structuredClone(durable), policy: (fn: typeof allow) => {allow = fn;}};
}
const hidden = (request: unknown) => {expect(request).not.toHaveProperty('catId'); expect(request).not.toHaveProperty('reward');};

describe('P2-B 两套概率与图鉴视图', () => {
  it.each([0, 2, 7, 8, 10, 19, 20, 79, 80, 99, 100])('主线%d：分别按规则归一，未开放/非池猫为0，显示合计准确', level => {
    const collection = initialCatCollection(rules); collection.highestMainLevelCleared = level;
    if (level >= 10) collection.ownedCats.push('black');
    const pool = recruitmentPool(collection,rules);
    for (const [cats, probabilities] of [[pool.unlocked, pool.normalProbabilities], [pool.unowned, pool.pityProbabilities]] as const) {
      const total = cats.reduce((sum, cat) => sum + cat.poolWeight, 0);
      expect(probabilities.reduce((sum, cat) => sum + cat.probability, 0)).toBeCloseTo(cats.length ? 1 : 0, 12);
      expect(disclosedPercentages(probabilities).reduce((sum, percent) => sum + Math.round(percent * 100), 0)).toBe(cats.length ? 10000 : 0);
      probabilities.forEach(row => expect(row.probability).toBe(cats.some(cat => cat.id === row.catId) ? row.weight / total : 0));
    }
    pool.normalProbabilities.forEach(row => {if (!pool.unlocked.some(cat => cat.id === row.catId)) expect(row.probability).toBe(0);});
  });
  it('权重改变后公示随规则变化；UI版本与实际抽取同源', () => {
    const adjusted = {...rules, version: 'test-weights', cats: rules.cats.map(cat => ({...cat, poolWeight: cat.id === 'british' ? 75 : cat.poolWeight}))};
    const pool = recruitmentPool(fixture().collection, adjusted);
    expect(disclosedPercentages(pool.normalProbabilities).filter(n=>n>0)).toEqual([25, 75]);
    expect(disclosedPercentages(pool.pityProbabilities).filter(n=>n>0)).toEqual([100]);
    const t = boot(fixture()); t.app.activate('recruitment'); const v = t.app.state().collection!; t.app.activate('ticket-draw');
    expect(t.app.state().recruitmentResult!.request!.poolVersion).toBe(v.poolVersion); expect(v.rulesVersion).toBe(rules.version);
    expect(v.cats.find(cat => cat.id === 'black')).toMatchObject({normalPercent: 62.5, pityPercent: 0});
    expect(v.cats.find(cat => cat.id === 'british')).toMatchObject({normalPercent: 37.5, pityPercent: 100});
  });
  it('第8关前图鉴含8猫、获得方式与开放条件；未拥有无陪伴按钮，无概率数字', () => {
    const t = boot(); t.app.activate('cats'); t.tick(); expect(t.app.state().collection!.cats).toHaveLength(8);
    expect(t.app.state().collection!.cats.filter(cat => cat.status === 'locked')).toHaveLength(7);
    expect(t.texts).toContain(copy.unlock(20)); expect(t.texts).toContain('小橘');
    expect(t.texts.some(text => text.includes('%'))).toBe(false);
    expect(t.app.state().controls.filter(c => c.id.startsWith('companion-')).map(c => c.id)).toEqual(['companion-orange']); expect(t.images).toHaveLength(4);expect(t.texts).not.toContain('开发占位');
    t.app.activate('cats-next');t.tick();expect(t.images).toHaveLength(3);expect(t.texts).toContain('后续章节 · 第 100 关');expect(t.texts).toContain(longlineCopy.hidden);expect(t.app.state().controls.some(c=>c.id.startsWith('companion-'))).toBe(false);
    t.app.activate('cats-prev');t.tick();expect(t.app.state().controls.some(c=>c.id==='companion-orange')).toBe(true);
  });
  it('达到招募门槛后，图鉴展示可以招募，不再提示解锁关卡',()=>{
    const t=boot(fixture());t.app.activate('cats');t.app.activate('cats-next');t.tick();
    expect(t.texts).toContain(copy.unowned);
    expect(t.texts).not.toContain(copy.recruitmentUnlock(8));
  });
  it('两套概率分别展示，无券禁用并说明来源，视频禁用且标明本地开发边界', () => {
    const data = fixture(); data.collection.freeTickets = 0; const t = boot(data); t.app.activate('recruitment'); t.tick();
    expect(t.texts).toContain(copy.noTicket); expect(t.texts).toContain(copy.videoPending);
    expect(t.app.state().controls.find(c => c.id === 'ticket-draw')!.disabled).toBe(true);
    expect(t.app.state().controls.find(c => c.id === 'recruitment-video')!.disabled).toBe(true);
    t.app.activate('ticket-draw'); t.app.activate('recruitment-video'); expect(t.save).not.toHaveBeenCalled(); expect(t.random).not.toHaveBeenCalled();
    t.app.activate('recruitment-probability'); t.tick(); expect(t.texts).toContain(copy.normalDetail); t.app.activate('probability-pity'); t.tick(); expect(t.texts).toContain(copy.pityDetail); expect(t.texts).toContain('100.00%');
    expect(t.texts).toContain(copy.localRandom); expect(t.texts).not.toContainEqual(expect.stringMatching(/D06|P3-D/));
  });
});

describe('P2-B 券招募与兑换界面合同', () => {
  it('招募开放前只显示一次第八关实际可得的一张券', () => {
    const t=boot();t.app.activate('recruitment');t.tick();
    expect(t.texts.filter(line=>line.includes('首通'))).toEqual(['第 8 关首通，领 1 张招募券邀请猫咪']);
  });
  it('公开结果是独立只读视图，修改调试快照不能改变私有结果或所有权', () => {
    const t=boot(fixture());t.app.activate('recruitment');t.app.activate('ticket-draw');
    const view=t.app.state();if(view.recruitmentResult?.request?.phase==='granted')view.recruitmentResult.request.catId='ragdoll';
    view.collection!.cats[0].status='locked';view.collection!.exchangeCandidates.length=0;
    expect(t.app.state().recruitmentResult!.request).toMatchObject({catId:'black',reward:'duplicate-mark'});
    expect(t.app.state().collection!.cats[0].status).toBe('owned');expect(t.app.state().collection!.exchangeCandidates).toEqual(['british']);
  });
  it('券经begin/resolve，结果区分新猫/重复；保底后按保底表抽新猫', () => {
    const t = boot(fixture()); t.app.activate('recruitment');
    t.app.activate('ticket-draw'); t.tick(); expect(t.texts).toContain(copy.duplicate); expect(t.texts).toContain(copy.duplicateReward(1));
    t.app.activate('recruitment'); t.tick(); expect(t.texts).toContain(copy.pity(0)); t.app.activate('recruitment-probability'); t.tick(); expect(t.texts).toContain(copy.pityDetail); t.app.activate('recruitment');
    t.app.activate('ticket-draw'); t.tick(); expect(t.texts).toContain(copy.newCat);
    expect(t.app.state().recruitmentResult!.request).toMatchObject({catId: 'british', pity: true});
    expect(t.app.state().collection).toMatchObject({draw_tickets: 3, duplicateMarks: 4, consecutiveDuplicates: 0}); expect(t.random).toHaveBeenCalledTimes(2);
  });
  it.each(['prepare', 'grant'] as const)('%s拒写的prepared视图和结果页无catId/reward，冷载重试不重抽', failure => {
    const t = boot(fixture()); t.policy(p => failure === 'prepare' ? false : Object.values(parseRecruitmentData(p.recruitmentData).draws).every(draw => draw.phase !== 'granted'));
    t.app.activate('recruitment'); t.app.activate('ticket-draw'); t.tick();
    expect(t.app.state().screen).toBe('recruitment-pending'); hidden(t.app.state().recruitmentResult!.request); hidden(t.app.state().collection!.pending);
    expect(t.app.state().progress).not.toHaveProperty('recruitmentData'); expect(t.texts).not.toContain(copy.duplicate);
    if (failure === 'grant') {
      const cold = boot(undefined, undefined, t.durable()); cold.random.mockImplementation(() => {throw Error('不得重抽');});
      cold.app.activate('recruitment'); hidden(cold.app.state().collection!.pending); cold.app.activate('ticket-draw');
      expect(cold.app.state().collection!.draw_tickets).toBe(4); expect(cold.random).not.toHaveBeenCalled();
    } else {t.policy(() => true); t.app.activate('draw-retry'); expect(t.app.state().collection!.draw_tickets).toBe(4); expect(t.random).toHaveBeenCalledTimes(1);}
  });
  it('3印玩家选择、确认前不写；失败不提交半档，成功原子扣印授猫且保底不清零', () => {
    const data = fixture(); data.collection.consecutiveDuplicates = 2; const t = boot(data, 'black'); t.app.activate('recruitment'); t.app.activate('exchange');
    expect(t.app.state().controls.filter(c => c.id.startsWith('exchange-cat-')).map(c => c.id)).toEqual(['exchange-cat-british']);
    for (const id of ['orange', 'calico', 'black', 'ragdoll']) t.app.activate(`exchange-cat-${id}`);
    expect(t.app.state().screen).toBe('exchange'); t.app.activate('exchange-cat-british'); expect(t.save).not.toHaveBeenCalled();
    t.policy(() => false); const before = t.durable(); t.app.activate('exchange-confirm'); expect(t.durable()).toEqual(before);
    expect(t.app.state().collection).toMatchObject({duplicateMarks: 3, consecutiveDuplicates: 2});
    t.policy(() => true); t.app.activate('exchange-confirm'); expect(t.app.state().screen).toBe('exchange-result');
    expect(t.durable()).toMatchObject({companionCat: 'black', recruitmentData: {collection: {ownedCats: ['orange', 'calico', 'black', 'british'], duplicateMarks: 0, consecutiveDuplicates: 2}}});
    const after = t.durable(); for (let i = 0; i < 100; i++) t.app.activate('exchange-confirm'); expect(t.durable()).toEqual(after);
  });
  it.each([8, 100])('第%d关当前池全拥有：两入口关闭，券/印/保底保留', level => {
    const cats = rules.cats.filter(cat => cat.acquisition !== 'achievement_unlocked_recruitment_pool' || cat.unlockMainLevel <= level).map(cat => cat.id);
    const data = fixture(level, cats); data.collection.consecutiveDuplicates = 2; const t = boot(data); t.app.activate('recruitment'); t.tick(); const before = t.durable(), view = t.app.state().collection!;
    for (const id of ['ticket-draw', 'recruitment-video', 'exchange']) {expect(t.app.state().controls.find(c => c.id === id)!.disabled).toBe(true); t.app.activate(id);}
    expect(t.durable()).toEqual(before); expect(t.save).not.toHaveBeenCalled(); expect(t.random).not.toHaveBeenCalled();
    expect(view).toMatchObject({draw_tickets: 5, duplicateMarks: 3, consecutiveDuplicates: 2}); expect(t.texts).toContain(copy.pityRetained(2,rules.duplicateThreshold));
    expect(t.texts).toContain(view.nextAchievement ? copy.nextGoal(view.nextAchievement.name, view.nextAchievement.unlockMainLevel) : copy.allCollected);
  });
});

describe('P2-B 陪伴校验、兼容与真实绘制', () => {
  it('换猫后继续原关卡，招呼按恢复后的游戏时钟重新开始', () => {
    const t=boot(fixture());t.app.activate('start');t.app.activate('skip');t.tick();t.tick(4000);
    const original=t.app.state();expect(original.catPerformance.line).toBe('');
    t.app.activate('pause');t.app.activate('home');t.app.activate('cats');t.app.activate('companion-calico');t.tick(100);
    t.app.activate('collection-home');t.app.activate('start');t.tick(16);
    expect(t.app.state()).toMatchObject({challengeId:original.challengeId,score:original.score,removed:original.removed,
      catPerformance:{cat:'calico',line:catPersonalityCopy.calico.greeting[0]}});
    t.tick(3200);expect(t.app.state().catPerformance.line).toBe('');expect(t.random).not.toHaveBeenCalled();
  });
  it('未选陪伴时默认小橘，选择花花整条保存，冷载保持', () => {
    const t = boot(fixture()); expect(t.app.state().companionCat).toBe('orange'); expect(t.save).not.toHaveBeenCalled();
    t.app.activate('cats'); t.app.activate('companion-calico');
    expect(t.app.state().companionCat).toBe('calico'); expect(t.durable()).toMatchObject({version: 3, companionCat: 'calico', recruitmentData: {version: 2}});
    expect(t.durable().continueData).toEqual(parseProgress(undefined, {}, 'off', 20).continueData);
    expect(boot(undefined, undefined, t.durable()).app.state().companionCat).toBe('calico');
  });
  it('UI和直接选择拒绝未拥有；拒写保留原选择，prepared不被外观选择破坏', () => {
    const t = boot(fixture()); t.app.recruitment!.beginDraw('frozen-cosmetic', 'ticket'); const before = parseRecruitmentData(t.durable().recruitmentData).draws['frozen-cosmetic'];
    t.app.activate('cats'); t.app.activate('companion-tabby'); expect(t.app.selectCompanion('tabby')).toBe(false);
    expect(t.app.state().companionCat).toBe('orange'); t.policy(() => false); t.app.activate('companion-black');
    expect(t.app.state().companionCat).toBe('orange'); expect(t.durable().companionCat).toBe('orange');
    t.policy(() => true); t.app.activate('companion-black'); expect(t.app.state().companionCat).toBe('black');
    expect(parseRecruitmentData(t.durable().recruitmentData).draws['frozen-cosmetic']).toEqual(before); hidden(t.app.state().collection!.pending);
  });
  it.each([null, 'tabby', 'ragdoll', 'future-cat', 42, {id: 'orange'}])('篡改陪伴字段%j拒写、不降级', bad => {
    const t = boot(fixture(), bad), before = t.durable(); expect(t.app.state().snapshotDiagnostic.writeBlocked).toBe(true);
    expect(() => parseCompanionCat(bad, ['orange', 'black'])).toThrow('invalid-companion-cat');
    t.app.activate('cats'); expect(t.app.state().screen).toBe('storage-notice'); t.app.activate('notice-home');
    t.app.activate('settings'); t.app.activate('sound'); t.app.activate('close'); t.app.activate('start');
    expect(t.app.selectCompanion('orange')).toBe(false); expect(t.save).not.toHaveBeenCalled(); expect(t.durable()).toEqual(before);
  });
  it('未知Progress/招募版本拒写，保留原档', () => {
    for (const patch of [{version: 99}, {recruitmentData: {...fixture(), version: 99}}]) {
      const raw = {...parseProgress(undefined, {}, 'off', 20), recruitmentData: fixture(), companionCat: 'black', ...patch} as Progress;
      const t = boot(undefined, undefined, raw), before = t.durable(); t.app.activate('recruitment'); expect(t.app.state().screen).toBe('storage-notice');
      expect(t.app.selectCompanion('black')).toBe(false); expect(t.save).not.toHaveBeenCalled(); expect(t.durable()).toEqual(before);
    }
  });
  it('关内与结算只画当前陪伴猫、不画未拥有猫', () => {
    const t = boot(fixture(8), 'black'); t.app.activate('start'); t.app.activate('skip'); t.tick();
    expect(t.app.state().displayedCats).toEqual(['black']); expect(t.images).toEqual([t.art.images.cats]);
    t.finish(); t.tick(); expect(t.app.state().displayedCats).toEqual(['black']);
    expect(t.images).toEqual([t.art.images.cats]); expect(t.texts).not.toContain('开发占位');
    for (const cat of rules.cats.filter(cat => !t.app.state().displayedCats.includes(cat.id))) expect(t.texts).not.toContain(cat.name);
  });
  it('打开页面/切换概率不取随机也不写存储，所有控件处于三尺寸画布内', () => {
    const t = boot(fixture());
    for (const [w, h, top, bottom] of [[320, 844, 8, 8], [390, 844, 62, 34], [460, 900, 8, 8]]) {
      t.app.resize(w, h, top, bottom);
      for (const id of ['cats', 'recruitment', 'probability-pity', 'probability-normal', 'exchange']) {
        t.app.activate(id); t.tick(); const s = t.app.state();
        for (const c of s.controls) {expect(c.x).toBeGreaterThanOrEqual(0); expect(c.x + c.w).toBeLessThanOrEqual(360); expect(c.y * s.viewport.unit).toBeGreaterThanOrEqual(top); expect((c.y + c.h) * s.viewport.unit).toBeLessThanOrEqual(h - bottom);}
      }
      t.app.activate('recruitment');
    }
    expect(t.random).not.toHaveBeenCalled(); expect(t.save).not.toHaveBeenCalled();
  });
});
