import assert from 'node:assert/strict';
import test from 'node:test';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { newRoamingState, packRoamDish, readRoamPostcard, ROAM_TOWNS, updateRoaming } from '../src/core/roaming.ts';
import { loadSaveState, saveStateToStore } from '../src/platform/storage.ts';
import type { DestinationTownId } from '../src/core/types.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';

const minute = 60_000;
const morning = Date.UTC(2026, 10, 28, 2, 45);
function memoryStore() {
  const data = new Map<string, string>();
  return {getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => {data.set(k, v);}};
}

test('小橘四幕：清晨出门留条、中午可遇见并收信、晚间回家、隔天领箱', () => {
  let now = morning;
  const clock = {nowMs: () => now};
  let engine = new MeowVillageEngine(clock);
  updateRoaming(engine.state, now, 'rain');
  now += 16 * minute;
  updateRoaming(engine.state, now, 'rain', true);
  const walk = engine.state.roaming!.active!;
  assert.equal(walk.card.townId, 'riverbend');
  assert.equal(walk.card.food, null);
  assert.ok(!engine.startTrip({solo: true}).ok);
  assert.equal(engine.state.activeTrip, null);
  assert.equal(engine.state.roaming!.cards.length, 0);
  now += 18 * minute;
  updateRoaming(engine.state, now, 'rain');
  const card = engine.state.roaming!.cards[0];
  assert.match(readRoamPostcard(card), /阿噗.*木箱/);
  const store = memoryStore();
  saveStateToStore(store, engine.state);
  now += 9 * 60 * minute;
  engine = new MeowVillageEngine(clock, loadSaveState(store, now).state);
  updateRoaming(engine.state, now, 'clear', true);
  assert.equal(engine.state.roaming!.active, null);
  now += 24 * 60 * minute;
  updateRoaming(engine.state, now, 'clear', true);
  const before = engine.state.paperBalance;
  engine.collectRoamGift(card.id, 'npc_otter');
  assert.equal(engine.state.paperBalance, before + 10);
  const count = engine.getItemQty('river_shrimp');
  engine.collectRoamGift(card.id, 'npc_otter');
  assert.equal(engine.state.paperBalance, before + 10);
  assert.equal(engine.getItemQty('river_shrimp'), count);
});

for (const [index, townId] of (Object.keys(ROAM_TOWNS) as DestinationTownId[]).entries()) {
  test(townId + ' 赴约：重开、满包寄存、未玩小游戏可领信物和好感', t => {
    const clock = {nowMs: () => morning};
    const engine = new MeowVillageEngine(clock);
    const s = engine.state;
    const roam = s.roaming = newRoamingState(morning);
    roam.serial = 1;
    // 无干粮的等概率候选为六镇，另加两个天气偏好席位。
    t.mock.method(Math, 'random', () => (index + 0.25) / 8);
    updateRoaming(s, morning + 16 * minute, 'fog');
    assert.equal(roam.active?.card.townId, townId);
    updateRoaming(s, morning + 19 * minute, 'fog', true);
    updateRoaming(s, morning + 165 * minute, 'clear');
    assert.equal(roam.active, null);
    const card = roam.cards[0];
    assert.equal(card.townId, townId);
    s.world.inventory = {wheat_flour: engine.getMaxBagSlots()};
    const spec = ROAM_TOWNS[townId];
    const money = townId === 'breezeport' ? s.world.coins : s.paperBalance;
    assert.equal(engine.collectRoamGift(card.id, 'npc_egret'), '');
    engine.collectRoamGift(card.id, spec.host);
    assert.equal(card.parcelQty, 1);
    assert.equal(card.claimed, true);
    assert.equal(engine.getNpcBond(spec.host).affinity, 4);
    assert.equal(townId === 'breezeport' ? s.world.coins : s.paperBalance, money + 10);
    const store = memoryStore();
    saveStateToStore(store, s);
    const back = new MeowVillageEngine(clock, loadSaveState(store, morning).state);
    back.state.world.inventory = {};
    back.collectRoamGift(card.id, spec.host);
    back.collectRoamGift(card.id, spec.host);
    assert.equal(back.getItemQty(spec.item), 1);
    assert.equal(back.getNpcBond(spec.host).affinity, 4);
    assert.equal(back.state.roaming!.cards[0].parcelQty, 0);
  });
}

test('干粮从背包移入，换菜退旧菜，出门只消费一次并增益手信', t => {
  const engine = new MeowVillageEngine({nowMs: () => morning});
  const state = engine.state;
  state.roaming = newRoamingState(morning);
  state.roaming.serial = 1;
  state.world.inventory = {dish_chestnut_cake: 1, dish_scallion_fish_soup: 1};
  assert.equal(packRoamDish(state, 'dish_chestnut_cake'), true);
  assert.equal(packRoamDish(state, 'dish_scallion_fish_soup'), true);
  assert.equal(engine.getItemQty('dish_chestnut_cake'), 1);
  assert.equal(engine.getItemQty('dish_scallion_fish_soup'), 0);
  t.mock.method(Math, 'random', () => 0.99);
  updateRoaming(state, morning + 16 * minute, 'snow');
  assert.equal(state.roaming.active!.card.townId, 'riverbend');
  assert.equal(state.roaming.food, null);
  updateRoaming(state, morning + 50 * minute, 'clear');
  const card = state.roaming.cards[0];
  assert.match(readRoamPostcard(card), /你做的葱花鲫鱼热汤/);
  const balance = state.paperBalance;
  engine.collectRoamGift(card.id, 'npc_otter');
  assert.equal(state.paperBalance, balance + 15);
  assert.equal(engine.getItemQty('golden_koi'), 2);
});

function makeUi(engine: MeowVillageEngine, getNow: () => number, w: number, h: number) {
  const ctx = new Proxy({
    measureText: (s: string) => ({width: s.length * 11}),
    createLinearGradient: () => ({addColorStop() {}}),
    createRadialGradient: () => ({addColorStop() {}}),
    createPattern: () => null,
  }, {get(target, key) {return Reflect.get(target, key) ?? (() => {});}}) as unknown as CanvasRenderingContext2D;
  const app = new PilotAppRenderer(engine, () => ({ctx, image: {} as HTMLCanvasElement}), {startScreen: 'courtyard'});
  const render = () => app.render(ctx, w, h, 0, getNow());
  const click = (id: string) => {
    const btn = app.getButtons().find(b => b.id === id);
    assert.ok(btn, `${app.screen} 缺少 ${id}`);
    assert.ok(btn.rect.w >= 44 && btn.rect.h >= 44 && btn.rect.x >= 0 && btn.rect.y >= 0 &&
      btn.rect.x + btn.rect.w <= w && btn.rect.y + btn.rect.h <= h, id + ' 触区越界');
    if (id.startsWith('roam_') || id === 'cook_tab_ration') {
      for (const other of app.getButtons()) {
        if (other === btn) continue;
        const a = btn.rect, b = other.rect;
        assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
          `${id} 与 ${other.id} 的触区重叠`);
      }
    }
    btn.run();
    render();
  };
  return {app, click, render};
}

for (const [w, h] of [[320, 568], [390, 844]]) {
  for (const [townId, answer] of [['wheatfield', 1], ['bambooshade', 2], ['breezeport', 0]] as const) {
    test(`${townId} 自愿本地帮忙：领礼退出、稍后再来、选错重试与道别 ${w}×${h}`, () => {
      const engine = new MeowVillageEngine({nowMs: () => morning});
      engine.state.roaming = newRoamingState(morning);
      const spec = ROAM_TOWNS[townId];
      engine.state.roaming.cards.push({id: 'walk-1', townId, food: null, receivedAtMs: morning,
        read: true, claimed: false, weather: 'cloudy', parcelQty: 0});
      const {app, click, render} = makeUi(engine, () => morning, w, h);
      app.screen = 'world_map'; render();
      click('map_town_' + townId);
      click('map_go_town');
      click('town_npc_' + spec.host);
      assert.ok(!app.getButtons().some(b => b.id === 'roam_optional_help'));
      click('roam_claim_gift');
      const coins = engine.state.world.coins;
      const paper = engine.state.paperBalance;
      click('roam_close_promise');
      click('town_npc_' + spec.host);
      click('npc_roam_memory');
      click('roam_optional_help');
      click('roam_help_choice_' + (answer + 1) % 3);
      assert.ok(app.getButtons().some(b => b.id === 'roam_help_choice_' + answer));
      click('roam_help_choice_' + answer);
      click('roam_finish_help');
      assert.equal(app.screen, 'town_scenic');
      assert.equal(engine.state.world.coins, coins);
      assert.equal(engine.state.paperBalance, paper);
      assert.equal(engine.getItemQty(spec.item), 1);
      assert.equal(engine.getNpcBond(spec.host).affinity, 4);
    });
  }
  test(`界面实走自动四幕、灶台与赴约退路 ${w}×${h}`, () => {
    let now = morning;
    const engine = new MeowVillageEngine({nowMs: () => now});
    const {app, click, render} = makeUi(engine, () => now, w, h);
    render();
    now += 16 * minute;
    render();
    click('roam_paper_note');
    click('roam_note_stone');
    click('roam_unfold_note');
    click('roam_close_note');
    assert.equal(app.getButtons().some(b => b.id === 'pet_home_cat'), false);
    click('nav_cooking');
    click('cook_tab_ration');
    click('close_cook_modal');
    click('nav_stall');
    assert.equal(app.screen, 'stall_modal');
    app.screen = 'town_scenic';
    render();
    click('roam_meet_xiaoju');
    assert.equal(engine.state.roaming?.active?.met, true);
    now += 20 * minute;
    app.screen = 'courtyard';
    render();
    click('courtyard_open_notes');
    assert.equal(engine.state.roaming!.cards[0].read, false);
    click('roam_turn_card');
    assert.equal(engine.state.roaming!.cards[0].read, true);
    click('roam_close_note');
    now += 180 * minute;
    render();
    assert.ok(app.getButtons().some(b => b.id === 'pet_home_cat'));
    app.screen = 'town_scenic';
    render();
    click('town_npc_npc_otter');
    assert.equal(app.screen, 'roam_promise');
    click('roam_claim_gift');
    assert.ok(engine.state.roaming!.cards[0].claimed);
    click('roam_optional_game');
    assert.equal(app.screen, 'boat_game');
  });
}
