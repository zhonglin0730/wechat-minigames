import test from 'node:test';
import assert from 'node:assert/strict';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { ISLANDS } from '../src/core/islands.ts';
import { ITEMS_CATALOG, SIDE_QUESTS_CATALOG } from '../src/content/open-world.ts';
import { listMuseumDisplays } from '../src/core/fieldwork.ts';
import { buildWeatherOverrideSnapshot, type WeatherKind } from '../src/core/weather.ts';
import { loadSaveState, saveStateToStore } from '../src/platform/storage.ts';

function game(hour = 8, weather: WeatherKind = 'clear', temp = 18) {
  let now = Date.UTC(2026, 10, 28, hour - 8);
  const clock = {nowMs: () => now};
  let raw = '';
  const store = {getItem: () => raw, setItem: (_k: string, val: string) => {raw = val;}};
  const engine = new MeowVillageEngine(clock);
  engine.setWeatherSnapshot({...buildWeatherOverrideSnapshot(weather, now), tempC: temp});
  return {engine, clock, store, set: (h: number, min = 0, date = 28) => { now = Date.UTC(2026, 10, date, h - 8, min); },
    restore() {
      assert.equal(saveStateToStore(store, engine.state), true);
      return new MeowVillageEngine(clock, loadSaveState(store, now).state);
    }};
}

test('暖橘见闻的湿爪印首次登记一次，重开或再次漂橘保留同一章', () => {
  const g = game(20,'snow');
  assert.equal(g.engine.stampOnsenStory(),false);
  g.engine.buyIslandTicket();
  g.engine.boardIsland();
  const tickets = g.engine.getIslandForecast().tickets;
  assert.equal(g.engine.stampOnsenStory(),true);
  const resumed = g.restore();
  assert.equal(resumed.state.world.islands?.onsenPawStamp,true);
  assert.equal(resumed.stampOnsenStory(),false);
  assert.deepEqual(resumed.state.world.islands?.stories,['island_onsen']);
  assert.equal(resumed.getIslandForecast().tickets,tickets);
});

test('荷叶合唱印只在荷塘登记，先读见闻也能盖章，重开重唱沿用原船票', () => {
  const g = game(14,'rain');
  assert.equal(g.engine.stampLotusStory(),false);
  g.engine.buyIslandTicket();
  g.engine.boardIsland();
  assert.equal(g.engine.stampOnsenStory(),false);
  assert.equal(g.engine.collectIslandFind('story').ok,true);
  assert.equal(g.engine.stampLotusStory(),true);
  const resumed = g.restore();
  assert.equal(resumed.state.world.islands?.lotusChorusStamp,true);
  assert.equal(resumed.stampLotusStory(),false);
  assert.deepEqual(resumed.state.world.islands?.stories,['island_lotus']);
  assert.equal(resumed.getIslandForecast().tickets,0);
  assert.equal(resumed.getIslandForecast().visitsLeft,1);
});

test('蟹钳瓜印只记一枚，取瓜、再玩或读档不重复发岛屿物产与船票', () => {
  const g = game(8,'clear');
  const e = g.engine;
  assert.equal(e.stampCoralStory(),false);
  e.buyIslandTicket();
  e.boardIsland();
  assert.equal(e.stampLotusStory(),false);
  assert.equal(e.stampCoralStory(),true);
  const restored = g.restore();
  assert.equal(restored.state.world.islands?.coralClawStamp,true);
  assert.equal(restored.stampCoralStory(),false);
  assert.deepEqual(restored.state.world.islands?.stories,['island_coral']);
  assert.equal(restored.state.world.islands?.active?.specialty,false);
  assert.equal(restored.collectIslandFind('specialty').ok,true);
  assert.equal(restored.collectIslandFind('specialty').ok,false);
  assert.equal(restored.getIslandForecast().visitsLeft,1);
  assert.equal(restored.getIslandForecast().tickets,0);
});

test('三班窗口使用北京时间分钟边界，凌晨午夜与明日下一班均正确', () => {
  const g = game();
  const cases = [
    [0,0,false,'今日 07:00'], [6,59,false,'今日 07:00'], [7,0,true,'今日 12:00'], [10,59,true,'今日 12:00'],
    [11,0,false,'今日 12:00'], [11,59,false,'今日 12:00'], [12,0,true,'今日 19:00'], [16,59,true,'今日 19:00'],
    [17,0,false,'今日 19:00'], [18,59,false,'今日 19:00'], [19,0,true,'明日 07:00'], [23,59,true,'明日 07:00'],
  ] as const;
  for (const [h, m, open, next] of cases) {
    g.set(h,m);
    const port = g.engine.getIslandForecast();
    assert.equal(port.dayKey, '2026-11-28');
    assert.equal(port.open, open);
    assert.equal(port.nextDeparture, next);
  }
  g.set(0,0,29);
  assert.equal(g.engine.getIslandForecast().dayKey, '2026-11-29');
});

test('预报锁定当天唯一航线，实际天气更新、重新载入与时钟回拨均不产生额外名额', () => {
  const g = game(8,'rain');
  const first = g.engine.getIslandForecast();
  assert.equal(first.islandId,'island_lotus');
  assert.equal(g.engine.takeIslandForecastChange(),true);
  assert.equal(g.engine.takeIslandForecastChange(),false);
  const restored = g.restore();
  restored.setWeatherSnapshot(buildWeatherOverrideSnapshot('snow',g.clock.nowMs()));
  assert.equal(restored.getIslandForecast().islandId,first.islandId);
  g.set(8,0,29);
  assert.equal(restored.getIslandForecast().islandId,'island_onsen');
  g.set(8);
  assert.equal(restored.getIslandForecast().visitsLeft,0);
  assert.equal(game(20,'clear',6).engine.getIslandForecast().islandId,'island_onsen');
  assert.equal(game(8,'clear',6).engine.getIslandForecast().islandId,'island_coral');
});

for (const [kind, id] of [['clear','island_coral'],['rain','island_lotus'],['snow','island_onsen']] as const) {
  test(id + ' 票务与采获：保底三类内容、厘米纪录、可捐可卖、重进不重复', () => {
    const g = game(8,kind);
    const e = g.engine;
    const world = e.state.world;
    world.coins = 120;
    const spec = ISLANDS[id];
    assert.equal(e.boardIsland().ok,false);
    for (let n=0;n<3;n++) assert.ok(e.buyIslandTicket().ok);
    assert.equal(world.coins,0);
    assert.equal(e.buyIslandTicket().ok,false);
    assert.equal(e.getIslandForecast().tickets,3);
    assert.ok(e.boardIsland().ok);
    assert.ok(e.boardIsland().ok);
    assert.equal(e.getIslandForecast().tickets,2);
    const visitId = e.getIslandForecast().active!.id;
    assert.equal(e.getIslandForecast().active!.islandId,id);
    assert.ok(e.collectIslandFind('fish').ok);
    assert.equal(e.collectIslandFind('fish').ok,false);
    const record = world.fieldwork.records[spec.fishId];
    assert.equal(record.count,1);
    assert.ok(record.best>0);
    const r = g.restore();
    assert.equal(r.getIslandForecast().active!.id,visitId);
    assert.ok(r.donateToMuseum(spec.fishId).ok);
    assert.ok(listMuseumDisplays(r.state.world).some(d => d.id === 'specimen_'+spec.fishId));
    assert.ok(r.leaveIsland().ok);
    assert.equal(r.leaveIsland().ok,false);
    assert.ok(r.getItemQty(spec.specialtyId));
    assert.deepEqual(r.state.world.islands!.stories,[id]);
    assert.ok(ITEMS_CATALOG[spec.specialtyId].sellPrice >= 100);
    assert.ok(r.boardIsland().ok);
    assert.ok(r.leaveIsland().ok);
    assert.equal(r.boardIsland().ok,false);
    assert.equal(r.getIslandForecast().tickets,1);
    assert.equal(r.getIslandForecast().visitsLeft,0);
    assert.deepEqual(r.state.world.islands!.stories,[id]);
    g.set(8,0,29);
    assert.ok(r.boardIsland().ok);
    assert.equal(r.getIslandForecast().visitsLeft,1);
  });
}

test('旧档已交支线补票只一次，新支线幂等赠票，背包满仍可带回两件岛产', () => {
  const g = game();
  const [first, second] = SIDE_QUESTS_CATALOG;
  g.engine.state.world.completedSideQuests = [first.id];
  delete g.engine.state.world.islands;
  const e = g.restore();
  assert.equal(e.getIslandForecast().tickets,1);
  assert.equal(e.deliverSideQuest(first.id).ok,true);
  for (const it of second.requires) e.state.world.inventory[it.itemId] = it.qty;
  assert.ok(e.deliverSideQuest(second.id).ok);
  assert.ok(e.deliverSideQuest(second.id).ok);
  assert.equal(e.getIslandForecast().tickets,2);
  e.state.world.inventory = {wheat_flour: e.getMaxBagSlots()};
  assert.ok(e.boardIsland().ok);
  assert.ok(e.leaveIsland().ok);
  assert.equal(e.getIslandForecast().parcelCount,2);
  assert.equal(e.collectIslandParcel().ok,false);
  delete e.state.world.inventory.wheat_flour;
  assert.ok(e.collectIslandParcel().ok);
  assert.equal(e.getIslandForecast().parcelCount,0);
  assert.equal(e.collectIslandParcel().ok,false);
  assert.equal(e.state.world.fieldwork.records[ISLANDS[e.getIslandForecast().islandId].fishId].count,1);
});

test('退潮快艇仅一次且共用两次总额，看完跨班次仍兑现，取消/失败/重复关闭不发奖', () => {
  const g = game(11);
  const e = g.engine;
  assert.equal(e.prepareIslandAd('island_speedboat'),null);
  e.state.settings.bypassFirstDayAdGuard = true;
  const failed = e.prepareIslandAd('island_speedboat')!;
  assert.equal(e.performSimulatedAd('island_speedboat','load_failed',failed).ok,false);
  assert.equal(e.performSimulatedAd('island_speedboat','completed',failed).ok,false);
  const closed = e.prepareIslandAd('island_speedboat')!;
  assert.equal(e.performSimulatedAd('island_speedboat','cancelled',closed).ok,false);
  assert.equal(e.performSimulatedAd('island_speedboat','completed',closed).ok,false);
  g.set(11,59);
  const approved = e.prepareIslandAd('island_speedboat')!;
  assert.ok(approved);
  assert.equal(e.prepareIslandAd('island_speedboat'),null);
  g.set(12,0);
  assert.ok(e.performSimulatedAd('island_speedboat','completed',approved).ok);
  assert.ok(e.performSimulatedAd('island_speedboat','completed',approved).ok);
  assert.equal(e.getIslandForecast().visitsLeft,1);
  assert.equal(e.getIslandForecast().tickets,0);
  e.leaveIsland();
  g.set(17,0);
  assert.equal(e.prepareIslandAd('island_speedboat'),null);
  assert.ok(e.buyIslandTicket().ok);
  g.set(19,0);
  assert.ok(e.boardIsland().ok);
  assert.equal(e.getIslandForecast().visitsLeft,0);
});

test('广告跨北京午夜、待恢复跨日不重发；昨日船与今日次数分开', () => {
  const g = game(23);
  const e = g.engine;
  e.state.settings.bypassFirstDayAdGuard = true;
  const ticket = e.prepareIslandAd('island_ticket')!;
  g.set(0,1,29);
  assert.ok(e.performSimulatedAd('island_ticket','completed',ticket).ok);
  assert.ok(e.performSimulatedAd('island_ticket','completed',ticket).ok);
  assert.equal(e.getIslandForecast().tickets,1);
  g.set(6,29,29);
  const boat = e.prepareIslandAd('island_speedboat')!;
  assert.equal(e.performSimulatedAd('island_speedboat','completed',{...boat,simulateWriteFailure:true}).ok,false);
  assert.equal(e.getIslandForecast().active,null);
  assert.equal(e.getIslandForecast().visitsLeft,1);
  g.set(8,0,30);
  const back = g.restore();
  assert.equal(back.recoverPendingAdRewards(),1);
  assert.equal(back.recoverPendingAdRewards(),0);
  assert.equal(back.getIslandForecast().active!.dayKey,'2026-11-29');
  assert.equal(back.getIslandForecast().visitsLeft,2);
  assert.equal(back.getIslandForecast().tickets,1);
  back.leaveIsland();
  assert.ok(back.boardIsland().ok);
});

test('退潮看快艇期间跨日，完整视频折为可恢复的顺风票，今日额度仍完整', () => {
  const g = game(18);
  const e = g.engine;
  e.state.settings.bypassFirstDayAdGuard = true;
  const boat = e.prepareIslandAd('island_speedboat')!;
  g.set(0,1,29);
  assert.equal(e.performSimulatedAd('island_speedboat','completed',{...boat,simulateWriteFailure:true}).ok,false);
  const back = g.restore();
  assert.equal(back.recoverPendingAdRewards(),1);
  assert.equal(back.recoverPendingAdRewards(),0);
  assert.ok(back.performSimulatedAd('island_speedboat','completed',boat).ok);
  const forecast = back.getIslandForecast();
  assert.equal(forecast.active,null);
  assert.equal(forecast.tickets,1);
  assert.equal(forecast.visitsLeft,2);
  assert.ok(forecast.speedboatAvailable);
});
