// 开放世界微缩箱庭沙盒核心玩法（含外镇探险寻物带故事、不知名料理盲盒与全屏自然抚摸叠化）自动化测试
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BAG_UPGRADE_TIERS,
  CAT_PASSIVE_SKILLS,
  EXPEDITION_STORIES_CATALOG,
  ITEMS_CATALOG,
  MAIN_QUEST_STAGES,
  OPEN_TOWNS_CONFIG,
  RECIPES_CATALOG,
  SIDE_QUESTS_CATALOG,
  TOOLS_CATALOG,
  matchCookingRecipe,
} from '../src/content/open-world.ts';
import { FULL_CAT_ROSTER } from '../src/content/catalog.ts';
import { ALL_NPC_IDS, NPC_RESIDENTS_CATALOG, TOWN_NPCS_BY_ID } from '../src/content/npcs.ts';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';

function makeMockCtx(): CanvasRenderingContext2D {
  return {
    save() {},
    restore() {},
    clearRect() {},
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    arc() {},
    fill() {},
    stroke() {},
    translate() {},
    rotate() {},
    scale() {},
    clip() {},
    ellipse() {},
    setLineDash() {},
    fillText() {},
    drawImage() {},
    measureText: (txt: string) => ({ width: txt.length * 12 } as TextMetrics),
    createLinearGradient: () => ({ addColorStop() {} } as unknown as CanvasGradient),
    createRadialGradient: () => ({ addColorStop() {} } as unknown as CanvasGradient),
  } as unknown as CanvasRenderingContext2D;
}

test('开放世界内容目录与数据完整性（5探险工具、48物产料理、19菜谱、24探险故事、8主线、18支线、8猫被动）', () => {
  assert.equal(Object.keys(TOOLS_CATALOG).length, 5);
  assert.equal(Object.keys(ITEMS_CATALOG).length, 48);
  assert.equal(RECIPES_CATALOG.length, 19);
  assert.equal(EXPEDITION_STORIES_CATALOG.length, 24);
  assert.equal(MAIN_QUEST_STAGES.length, 8);
  assert.equal(SIDE_QUESTS_CATALOG.length, 18);
  assert.equal(Object.keys(CAT_PASSIVE_SKILLS).length, 8);

  // 每位八猫均绑定独一无二的天赋被动
  for (const cat of FULL_CAT_ROSTER) {
    assert.ok(CAT_PASSIVE_SKILLS[cat.id], `${cat.id} 缺少开放世界被动技能`);
  }

  // 每个外镇均恰好配齐 3 条支线、4 篇探险见闻与可解锁秘境工具
  const towns = Object.keys(OPEN_TOWNS_CONFIG) as Array<keyof typeof OPEN_TOWNS_CONFIG>;
  assert.equal(towns.length, 6);
  for (const tid of towns) {
    const townSideCount = SIDE_QUESTS_CATALOG.filter((q) => q.townId === tid).length;
    assert.equal(townSideCount, 3, `${tid} 支线数量应为 3，实际为 ${townSideCount}`);
    const townStoryCount = EXPEDITION_STORIES_CATALOG.filter((s) => s.townId === tid).length;
    assert.equal(townStoryCount, 4, `${tid} 探险故事数量应为 4，实际为 ${townStoryCount}`);
    assert.ok(TOOLS_CATALOG[OPEN_TOWNS_CONFIG[tid].secretSpot.requiredTool], `${tid} 秘境工具无效`);
  }

  // 全部正式食谱皆可通过乱序 2~3 食材准确匹配
  for (const rec of RECIPES_CATALOG) {
    const reversed = [...rec.ingredients].reverse();
    const hit = matchCookingRecipe(reversed);
    assert.equal(hit.recipeId, rec.id, `配方 ${rec.name} 乱序匹配失败`);
  }
});

test('零等待探险、消耗体力寻物带回故事、钓鱼分级与工具秘境解锁完整闭环', () => {
  const now = Date.UTC(2026, 5, 1, 10, 0, 0);
  const engine = new MeowVillageEngine({ nowMs: () => now });
  const app = new PilotAppRenderer(engine, () => ({
    image: {} as HTMLCanvasElement,
    ctx: makeMockCtx(),
  }));

  // 从地图直接点击进入任意外镇，无需等待计时
  app.screen = 'world_map';
  app.render(makeMockCtx(), 390, 844, 0.5, now);
  const goBtn = app.getButtons().find((b) => b.id === 'map_go_town');
  assert.ok(goBtn, '世界地图应提供零等待直接探险按钮');
  goBtn.run();
  assert.equal(app.screen, 'town_scenic');

  // 探险机制：消耗 4 体力，随机寻回特产、钱币彩纸，并带回新故事收录进手账
  const staBefore = engine.state.world.stamina;
  const coinsBefore = engine.state.world.coins;
  const expRes = engine.goTownExpedition('riverbend');
  assert.equal(expRes.ok, true, `探险失败: ${expRes.message}`);
  assert.ok(expRes.report, '探险应生成结构化见闻报告');
  assert.equal(engine.state.world.stamina, staBefore - 4, '单次探险应扣除 4 点体力');
  assert.ok(expRes.report.loot.length >= 1, '探险应随机找回至少 1 样风物/鱼产');
  assert.ok(expRes.report.storyText.includes('小橘') && expRes.report.title.length >= 4);
  assert.equal(engine.state.world.discoveredStories.length, 1);
  assert.equal(engine.state.world.lastExpedition?.id, expRes.report.id);
  assert.ok(engine.state.world.coins > coinsBefore);

  // 体力不足时温柔阻止探险并给出补给提示
  engine.state.world.stamina = 2;
  const expLowSta = engine.goTownExpedition('wheatfield');
  assert.equal(expLowSta.ok, false);
  assert.equal(expLowSta.reason, 'no_stamina');

  engine.restInCourtyard();

  // 初始拥有青竹钓竿与油布小伞；河湾秘境需要竹哨纸风筝，购入风筝后方可解锁
  assert.equal(engine.hasTool('fishing_rod'), true);
  assert.equal(engine.hasTool('umbrella'), true);
  const secretLocked = engine.exploreTownSecret('riverbend');
  assert.equal(secretLocked.ok, false);
  assert.ok(secretLocked.message?.includes('竹哨纸风筝'));

  engine.state.world.coins = 500;
  engine.upgradeBagTier();
  const buyKite = engine.buyTool('kite');
  assert.equal(buyKite.ok, true);
  assert.equal(engine.hasTool('kite'), true);

  const secretUnlocked = engine.exploreTownSecret('riverbend');
  assert.equal(secretUnlocked.ok, true);
  assert.equal(engine.state.world.exploredSecrets.includes('rb_pilings'), true);

  // 临水垂钓良好 / 完美两种力度分级
  const rPerfect = engine.castFishing('riverbend', 'perfect');
  assert.equal(rPerfect.ok, true, `完美垂钓失败: ${rPerfect.message}`);
  assert.ok(rPerfect.itemId && ITEMS_CATALOG[rPerfect.itemId]);
  const rGood = engine.castFishing('riverbend', 'good');
  assert.equal(rGood.ok, true, `良好垂钓失败: ${rGood.message}`);

  // 再采集特产确认消耗体力且在小院饮茶回满
  engine.restInCourtyard();
  const gatherRes = engine.gatherInTown('wheatfield');
  assert.equal(gatherRes.ok, true, `采集失败: ${gatherRes.message}`);
  assert.ok(engine.state.world.stamina < engine.getMaxStamina());
  const restRes = engine.restInCourtyard();
  assert.equal(restRes.ok, true);
  assert.equal(engine.state.world.stamina, engine.getMaxStamina());
});

test('大铁锅烹饪（正式食谱 + 不知名奇味料理随机增/减体力）、食摊叫卖与热卖行商差价', () => {
  const now = Date.UTC(2026, 5, 1, 10, 0, 0);
  const engine = new MeowVillageEngine({ nowMs: () => now });

  // 1. 正统食谱：银鳞小鲫鱼 + 嫩香绿水葱 => 葱花鲫鱼热汤
  engine.state.world.inventory['crucian_carp'] = 2;
  engine.state.world.inventory['river_scallion'] = 2;
  const cookRes = engine.cookIngredients(['crucian_carp', 'river_scallion']);
  assert.equal(cookRes.ok, true);
  assert.equal(cookRes.dishId, 'dish_scallion_fish_soup');
  assert.equal(cookRes.newlyDiscovered, true);
  assert.ok(engine.getItemQty('dish_scallion_fish_soup') >= 1);

  // 2. 任意未命中食谱组合一律产出【不知名奇味料理】（吃下可能加体力也可能减体力）
  engine.state.world.inventory['wheat_flour'] = 3;
  engine.state.world.inventory['sea_salt'] = 2;
  const mystery1 = engine.cookIngredients(['crucian_carp', 'wheat_flour']);
  assert.equal(mystery1.ok, true);
  assert.equal(mystery1.dishId, 'dish_mystery_ball');
  const mystery2 = engine.cookIngredients(['wheat_flour', 'sea_salt']);
  assert.equal(mystery2.ok, true);
  assert.equal(mystery2.dishId, 'dish_mystery_ball');
  assert.equal(ITEMS_CATALOG['dish_mystery_ball'].name, '不知名奇味料理');

  // 试吃不知名料理：既有暴增体力分支，也有倒扣体力分支（下限安全保护 >= 0）
  engine.state.world.stamina = 4;
  const gainEat = engine.eatFood('dish_mystery_ball', 'gain');
  assert.equal(gainEat.ok, true);
  assert.ok((gainEat.deltaStamina ?? 0) >= 4, '不知名料理增益分支应显著增加体力');
  assert.ok(engine.state.world.stamina >= 8);

  const beforeLose = engine.state.world.stamina;
  const loseEat = engine.eatFood('dish_mystery_ball', 'lose');
  assert.equal(loseEat.ok, true);
  assert.ok((loseEat.deltaStamina ?? 0) <= -2, '不知名料理减益分支应确实扣除体力');
  assert.ok(engine.state.world.stamina < beforeLose && engine.state.world.stamina >= 0);

  // 小院食摊上架正统料理并摇铃揽客赚钱
  const coinsBefore = engine.state.world.coins;
  const placeRes = engine.placeOnStall(0, 'dish_scallion_fish_soup');
  assert.equal(placeRes.ok, true, `摆摊失败: ${placeRes.message}`);
  const sellRes = engine.callStallBuyersNow(1.0);
  assert.equal(sellRes.ok, true);
  assert.ok((sellRes.coinsEarned ?? 0) > 0);
  assert.ok(engine.state.world.coins > coinsBefore);

  // 六镇跨镇倒货差价：今日热卖镇价格显著高于非热卖且无对应需求标签的外镇
  const hotTown = engine.state.world.marketHotTownId;
  const normalTown = (['riverbend', 'wheatfield', 'bambooshade', 'mistsong', 'breezeport', 'starhill'] as const).find(
    (t) =>
      t !== hotTown &&
      !OPEN_TOWNS_CONFIG[t].highDemandCategories.includes('rare') &&
      !OPEN_TOWNS_CONFIG[t].highDemandItemIds.includes('golden_koi')
  )!;
  const hotQuote = engine.getMarketSellPrice(hotTown, 'golden_koi');
  const normalQuote = engine.getMarketSellPrice(normalTown, 'golden_koi');
  assert.ok(hotQuote.price > normalQuote.price, `热卖镇(${hotQuote.price})应显著高于普通外镇(${normalQuote.price})`);

  // 帆布包扩容验证（8 -> 12 格）
  engine.state.world.coins = 2000;
  assert.equal(engine.getMaxBagSlots(), 8);
  const upRes = engine.upgradeBagTier();
  assert.equal(upRes.ok, true);
  assert.equal(engine.getMaxBagSlots(), BAG_UPGRADE_TIERS[0].capacity);
});

test('8段主线阶段与18条支线委托交付全通关，以及4个开放世界激励广告位频控生效', () => {
  let now = Date.UTC(2026, 5, 1, 10, 0, 0);
  const engine = new MeowVillageEngine({ nowMs: () => now });
  engine.state.world.coins = 5000;

  // 逐条验证全部 18 条支线交付
  for (const sq of SIDE_QUESTS_CATALOG) {
    if (sq.requireBridgeRepaired) {
      engine.state.world.bridgeRepaired = true;
    }
    for (const req of sq.requires) {
      engine.state.world.inventory[req.itemId] = (engine.state.world.inventory[req.itemId] ?? 0) + req.qty;
    }
    const deliv = engine.deliverSideQuest(sq.id);
    assert.equal(deliv.ok, true, `支线 ${sq.id} 交付失败: ${deliv.message}`);
  }
  assert.equal(engine.state.world.completedSideQuests.length, 18);

  // 补齐 8 段主线阶段所需条件并逐一领取
  engine.state.world.discoveredRecipes = ['rec_01', 'rec_02', 'rec_03', 'rec_04', 'rec_05', 'rec_06', 'rec_07', 'rec_08', 'rec_18'];
  engine.state.world.totalStallSoldCount = 1;
  engine.state.world.ownedTools = ['fishing_rod', 'umbrella', 'lantern', 'kite', 'notebook'];
  engine.state.world.exploredSecrets = ['rb_pilings'];
  engine.state.recruitedCatIds = ['xiaoju', 'huahua', 'momo', 'ali', 'tuantuan', 'diandian', 'yindou', 'nuonuo'];

  for (const stg of MAIN_QUEST_STAGES) {
    const claim = engine.claimMainQuest(stg.id);
    assert.equal(claim.ok, true, `主线 ${stg.id} 领取失败: ${claim.message}`);
  }
  assert.equal(engine.state.world.claimedMainQuests.length, 8);

  // 4 个开放世界激励广告位：完成新手门槛且跨过 15 分钟安静保护期 + 90 秒冷却可逐一领取
  engine.state.tutorialDone = true;
  now += 20 * 60 * 1000;
  engine.state.world.inventory['dish_scallion_fish_soup'] = 2;
  engine.placeOnStall(0, 'dish_scallion_fish_soup');
  assert.equal(engine.canOfferAd('stall_bell').available, true);
  assert.equal(engine.performSimulatedAd('stall_bell', 'completed').ok, true);

  now += 100 * 1000;
  assert.equal(engine.canOfferAd('fishing_bait').available, true);
  assert.equal(engine.performSimulatedAd('fishing_bait', 'completed').ok, true);

  now += 100 * 1000;
  assert.equal(engine.canOfferAd('pot_double').available, true);
  assert.equal(engine.performSimulatedAd('pot_double', 'completed').ok, true);

  now += 100 * 1000;
  engine.state.world.stamina = engine.getMaxStamina();
  assert.equal(engine.canOfferAd('stamina_tea').available, false);
  engine.state.world.stamina = 4;
  assert.equal(engine.canOfferAd('stamina_tea').available, true);
  assert.equal(engine.performSimulatedAd('stamina_tea', 'completed').ok, true);
  assert.equal(engine.state.world.stamina, Math.min(engine.getMaxStamina(), 12));
});

test('全场景（封面/小院/夜间）贴地顺毛与第4次/静置14秒双离屏渐隐叠化真正生效', () => {
  const now = Date.UTC(2026, 5, 1, 10, 0, 0);
  const engine = new MeowVillageEngine({ nowMs: () => now });
  engine.state.tutorialDone = true;
  const app = new PilotAppRenderer(engine, () => ({
    image: {} as HTMLCanvasElement,
    ctx: makeMockCtx(),
  }));

  const appAny = app as unknown as {
    catPoseIndex: number;
    prevCatPoseIndex: number;
    catPoseBlend: number;
    catBounce: number;
    catIdlePoseTimer: number;
  };

  // 1. 封面页（title_home）：第 1/2/3 次轻抚绝不切换姿势，第 4 次轻抚开启双离屏叠化过渡
  app.screen = 'title_home';
  app.render(makeMockCtx(), 390, 844, 0.5, now);
  const titlePet = app.getButtons().find((b) => b.id === 'title_pet_cat');
  assert.ok(titlePet, '封面页应存在猫咪轻抚热区');
  assert.equal(appAny.catPoseIndex, 0);

  titlePet.run();
  assert.equal(appAny.catBounce, 1);
  assert.equal(appAny.catPoseIndex, 0, '封面第 1 次轻抚不应瞬切姿势');
  titlePet.run();
  assert.equal(appAny.catPoseIndex, 0, '封面第 2 次轻抚不应瞬切姿势');
  titlePet.run();
  assert.equal(appAny.catPoseIndex, 0, '封面第 3 次轻抚不应瞬切姿势');

  titlePet.run();
  assert.equal(appAny.catPoseIndex, 1, '封面第 4 次轻抚应切换到新姿势');
  assert.equal(appAny.catPoseBlend, 0, '封面第 4 次轻抚应从 blend=0 开启渐隐叠化');
  for (let i = 0; i < 20; i++) app.step(0.05);
  assert.equal(appAny.catPoseBlend, 1);

  // 2. 封面页静置发呆满 14 秒也自动触发叠化切姿
  const poseBeforeIdle = appAny.catPoseIndex;
  let elapsed = 0;
  while (appAny.catPoseIndex === poseBeforeIdle && elapsed < 16) {
    app.step(0.1);
    elapsed += 0.1;
  }
  assert.notEqual(appAny.catPoseIndex, poseBeforeIdle, '封面页静置 14 秒应自动切换姿势');
  assert.equal(appAny.catPoseBlend, 0, '静置 14 秒刚触发时应从 blend=0 开启平滑叠化');
  for (let i = 0; i < 20; i++) app.step(0.05);
  assert.equal(appAny.catPoseBlend, 1);

  // 3. 推开院门进小院（夜间模式同样支持）：前 3 次点击不换姿势，第 4 次 + 静置 14 秒均触发
  engine.setMood('night');
  app.render(makeMockCtx(), 390, 844, 0.5, now);
  const enterBtn = app.getButtons().find((b) => b.id === 'title_enter_game');
  assert.ok(enterBtn, '封面页应有进入小院按钮');
  enterBtn.run();
  assert.equal(app.screen, 'courtyard');

  app.render(makeMockCtx(), 390, 844, 0.5, now);
  const petBtn = app.getButtons().find((b) => b.id === 'pet_home_cat');
  assert.ok(petBtn, '小院应存在猫咪轻抚热区');
  const startPose = appAny.catPoseIndex;
  petBtn.run();
  petBtn.run();
  petBtn.run();
  assert.equal(appAny.catPoseIndex, startPose, '进小院后前 3 次轻抚也不应切换姿势');
  petBtn.run();
  assert.notEqual(appAny.catPoseIndex, startPose, '小院第 4 次轻抚应开启叠化切姿');
  assert.equal(appAny.catPoseBlend, 0);
  for (let i = 0; i < 20; i++) app.step(0.05);
  assert.equal(appAny.catPoseBlend, 1);

  const cyPoseBeforeIdle = appAny.catPoseIndex;
  let elapsed2 = 0;
  while (appAny.catPoseIndex === cyPoseBeforeIdle && elapsed2 < 16) {
    app.step(0.1);
    elapsed2 += 0.1;
  }
  assert.notEqual(appAny.catPoseIndex, cyPoseBeforeIdle, '小院静置 14 秒应自动切换姿势');
});

test('十二位动物街坊NPC体系：闲聊拿彩纸学秘方、最爱赠礼、奇味盲盒反应、知己集市加价与串门伴手礼', () => {
  const now = Date.UTC(2026, 5, 1, 10, 0, 0);
  const engine = new MeowVillageEngine({ nowMs: () => now });

  assert.equal(ALL_NPC_IDS.length, 12);
  for (const tid of ['riverbend', 'wheatfield', 'bambooshade', 'mistsong', 'breezeport', 'starhill'] as const) {
    assert.equal(TOWN_NPCS_BY_ID[tid].length, 2, `${tid} 应有 2 位常驻动物街坊`);
  }

  // 1. 首聊拿 +6 好感 +4 彩纸，连续聊天循环吐出秘方/猫猫彩蛋，同日不重复刷彩纸
  const paperBefore = engine.state.paperBalance;
  const t1 = engine.talkToNpc('npc_otter');
  assert.equal(t1.ok, true);
  assert.equal(t1.bonusPaper, 4);
  assert.equal(engine.getNpcBond('npc_otter').affinity, 6);
  assert.equal(engine.state.paperBalance, paperBefore + 4);
  const t2 = engine.talkToNpc('npc_otter');
  assert.equal(t2.ok, true);
  assert.equal(t2.bonusPaper, 0);
  assert.notEqual(t2.line, t1.line);

  // 2. 投喂最爱料理（+20好感）、奇味盲盒正负反应、达成 25 熟络与 60 知己里程碑＋本镇卖货 +12% 熟客溢价
  const normalSaleBefore = engine.getMarketSellPrice('riverbend', 'crucian_carp').price;
  engine.state.world.inventory = {dish_scallion_fish_soup:2,dish_mystery_ball:2};
  const favGift = engine.giftToNpc('npc_otter', 'dish_scallion_fish_soup');
  assert.equal(favGift.ok, true);
  assert.equal(favGift.affinityGain, 20);
  assert.ok(engine.getNpcBond('npc_otter').affinity >= 26);

  // 领取 25 好感「熟络」回礼
  const lv2Claim = engine.claimNpcMilestone('npc_otter');
  assert.equal(lv2Claim.ok, true);
  assert.equal(engine.getNpcBond('npc_otter').claimedLv2, true);

  // 再送一次奇味盲盒看正/负搞笑反应
  const mysGift = engine.giftToNpc('npc_otter', 'dish_mystery_ball', 'lose');
  assert.equal(mysGift.ok, true);
  assert.equal(mysGift.reaction, NPC_RESIDENTS_CATALOG.npc_otter.mysteryLoseReply);

  // 凑够 60 好感成为知己并检查河湾镇卖货溢价
  engine.getNpcBond('npc_otter').affinity = 60;
  const lv3Claim = engine.claimNpcMilestone('npc_otter');
  assert.equal(lv3Claim.ok, true);
  const vipSaleAfter = engine.getMarketSellPrice('riverbend', 'crucian_carp').price;
  assert.ok(vipSaleAfter > normalSaleBefore, `知己熟客价(${vipSaleAfter})应高于初识价(${normalSaleBefore})`);

  // 3. 小院每日串门街坊伴手礼（单日限领 1 次）
  const visitGift1 = engine.claimCourtyardVisitorGift();
  assert.equal(visitGift1.ok, true);
  const visitGift2 = engine.claimCourtyardVisitorGift();
  assert.equal(visitGift2.ok, false);

  // 4. 封面画卷确实使用了独立的 titleCoverDiorama 而非 courtyardDiorama
  const seenAssets: string[] = [];
  const app = new PilotAppRenderer(engine, () => ({
    image: {} as HTMLCanvasElement,
    ctx: makeMockCtx(),
  }));
  const fakeCover = { width: 720, height: 1080 } as HTMLImageElement;
  const fakeYard = { width: 720, height: 1080 } as HTMLImageElement;
  app.setAssets({
    titleCoverDiorama: fakeCover,
    courtyardDiorama: fakeYard,
  });
  (app as unknown as { drawDioramaCover: (...args: unknown[]) => { drawX: number; drawY: number; drawW: number; drawH: number } }).drawDioramaCover = (
    _c,
    _w,
    _h,
    img
  ) => {
    seenAssets.push(img === fakeCover ? 'cover' : img === fakeYard ? 'yard' : 'other');
    return { drawX: 0, drawY: 0, drawW: 390, drawH: 844 };
  };
  app.screen = 'title_home';
  app.render(makeMockCtx(), 390, 844, 0.5, now);
  app.screen = 'courtyard';
  app.render(makeMockCtx(), 390, 844, 0.5, now);
  assert.deepEqual(seenAssets, ['cover', 'yard']);
});

test('十八张委托各有一位本镇街坊收件，交付后只给对应街坊记一次好感',()=>{
  const linked=Object.values(NPC_RESIDENTS_CATALOG).flatMap(n=>n.linkedSideQuestIds);
  assert.deepEqual(linked.sort(),SIDE_QUESTS_CATALOG.map(q=>q.id).sort());
  for(const q of SIDE_QUESTS_CATALOG){
    const npc=Object.values(NPC_RESIDENTS_CATALOG).find(n=>n.linkedSideQuestIds.includes(q.id))!;
    assert.equal(npc.townId,q.townId);
    assert.ok(npc.title.includes(q.npcName)||npc.title.replace('夜','').includes(q.npcName),q.id);
    const engine=new MeowVillageEngine({nowMs:()=>0});
    for(const r of q.requires)engine.state.world.inventory[r.itemId]=r.qty;
    const affinity=engine.getNpcBond(npc.id).affinity;
    engine.deliverSideQuest(q.id);engine.deliverSideQuest(q.id);
    assert.equal(engine.getNpcBond(npc.id).affinity,affinity+22);
    assert.equal(engine.getNpcBond(npc.id).lastReaction,q.completeReply);
  }
});

test('回礼必须装得下整份，袋满或只剩一格时保留回礼和钱纸',()=>{
  const engine=new MeowVillageEngine({nowMs:()=>0}), bond=engine.getNpcBond('npc_mole');
  bond.affinity=60;
  const world=engine.state.world, coins=world.coins, paper=engine.state.paperBalance;
  world.inventory={wheat_flour:engine.getMaxBagSlots()-1};
  assert.equal(engine.claimNpcMilestone('npc_mole').reason,'bag_full');
  assert.ok(!bond.claimedLv2);
  assert.deepEqual([world.coins,engine.state.paperBalance,engine.getItemQty('farm_egg')],[coins,paper,0]);
  world.inventory.wheat_flour--;
  assert.ok(engine.claimNpcMilestone('npc_mole').ok);
  assert.equal(engine.getItemQty('farm_egg'),2);
  assert.equal(engine.claimNpcMilestone('npc_mole').reason,'bag_full');
  assert.ok(!bond.claimedLv3);
  world.inventory.wheat_flour--;
  assert.ok(engine.claimNpcMilestone('npc_mole').ok);
  assert.equal(engine.claimNpcMilestone('npc_mole').reason,'not_ready');
});
