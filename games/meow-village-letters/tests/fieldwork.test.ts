import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS_CATALOG, OPEN_TOWNS_CONFIG } from '../src/content/open-world.ts';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { listMuseumDisplays, MEALS, recordSpecimen, secretTitle, specimenIds, TOWN_SECRETS } from '../src/core/fieldwork.ts';
import type { DestinationTownId } from '../src/core/types.ts';
import { loadSaveState, saveStateToStore } from '../src/platform/storage.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';

const noon = Date.UTC(2026, 10, 28, 4);
const towns = Object.keys(TOWN_SECRETS) as DestinationTownId[];
function fresh() { return new MeowVillageEngine({ nowMs: () => noon }); }

test('六镇三处秘密有独立触发条件和单次奖励，旧档可继续', () => {
  const engine = fresh();
  const balance = engine.state.paperBalance;
  let saved = '';
  const store = { getItem: () => saved, setItem: (_k: string, s: string) => { saved = s; } };
  saveStateToStore(store,engine.state);
  const legacy = JSON.parse(saved);
  delete legacy.world.fieldwork;
  saved = JSON.stringify(legacy);
  assert.equal(loadSaveState(store,noon).state.world.fieldwork.discoveries.length,0);
  for (const town of towns) {
    TOWN_SECRETS[town].forEach(([, condition], index) => {
      engine.setDebugHourOverride(12);
      engine.setWeatherSnapshot({ ...engine.getWeatherSnapshot(), kind:'clear' });
      if (condition !== 'tap') assert.equal(engine.discoverScenicSecret(town,index).ok,false);
      if (condition === 'rain') engine.setWeatherSnapshot({ ...engine.getWeatherSnapshot(), kind:'rain' });
      if (condition === 'night') engine.setDebugHourOverride(22);
      if (condition === 'knock') assert.equal(engine.discoverScenicSecret(town,index).ok,false);
      assert.equal(engine.discoverScenicSecret(town,index).ok,true);
      assert.equal(engine.discoverScenicSecret(town,index).paper,0);
    });
  }
  assert.equal(engine.state.paperBalance-balance,18*3+10+25+60);
  saveStateToStore(store,engine.state);
  assert.equal(secretTitle(loadSaveState(store,noon).state.world.fieldwork),'喵村拾光者');
});

test('每种渔获可测量，纪录只增不减，首捐扣除实物且跨读档不能重复授奖', () => {
  const engine = fresh();
  const world = engine.state.world;
  for (const town of towns) for (const drop of OPEN_TOWNS_CONFIG[town].fishingPool) {
    assert.ok(specimenIds.includes(drop.itemId));
  }
  const caught = engine.castFishing('riverbend','perfect');
  assert.equal(caught.ok,true);
  assert.equal(world.fieldwork.records[caught.itemId!].count,caught.qty);
  assert.match(caught.message!, /新纪录/);
  const balance = engine.state.paperBalance;
  for (const id of specimenIds) {
    world.inventory[id] = 1;
    recordSpecimen(world.fieldwork,id,41);
    const before = world.fieldwork.records[id].best;
    recordSpecimen(world.fieldwork,id,1);
    assert.ok(world.fieldwork.records[id].best >= before);
    assert.equal(engine.donateToMuseum(id).ok,true);
    assert.equal(world.inventory[id],undefined);
    assert.equal(engine.donateToMuseum(id).ok,false);
  }
  let saved = '';
  const store = { getItem: () => saved, setItem: (_k: string, s: string) => { saved = s; } };
  saveStateToStore(store,engine.state);
  const loaded = loadSaveState(store,noon).state;
  assert.equal(loaded.world.inventory.wheat_flour,undefined);
  assert.equal(loaded.paperBalance-balance,12+24+48);
  assert.equal(listMuseumDisplays(loaded.world).filter((d) => d.kind==='keepsake').length,3);
  assert.ok(listMuseumDisplays(loaded.world).some((d) => d.id==='specimen_golden_koi'));
});

test('四道料理吃下后作用于真实竿次、体力、掉落和成交，失败行动不消耗', () => {
  const engine = fresh();
  const world = engine.state.world;
  for (const m of Object.values(MEALS)) { world.inventory[m.item]=1; assert.equal(engine.eatFood(m.item).ok,true); }
  world.inventory = {};
  world.bagCapacity = 0;
  assert.equal(engine.castFishing('riverbend').ok,false);
  assert.equal(world.fieldwork.buffs.fishing,3);
  world.bagCapacity = 8;
  engine.castFishing('riverbend');
  assert.equal(world.fieldwork.buffs.fishing,2);
  world.stamina = 0;
  assert.equal(engine.goTownExpedition('wheatfield').ok,false);
  assert.equal(world.fieldwork.buffs.breeze,3);
  for (let n=0;n<4;n++) {
    world.stamina=10;
    assert.equal(engine.goTownExpedition('wheatfield').report?.staminaSpent,n===3 ? 4:2);
  }
  assert.equal(world.fieldwork.buffs.lantern,0);
  world.stallSlots.forEach((slot) => { slot.itemId=null; });
  engine.callStallBuyersNow();
  assert.equal(world.fieldwork.buffs.fortune,3);
  world.inventory.farm_egg=1;
  engine.placeOnStall(0,'farm_egg');
  const sale = engine.callStallBuyersNow();
  assert.equal(sale.coinsEarned,Math.round(ITEMS_CATALOG.farm_egg.sellPrice*1.25*1.2));
  assert.equal(world.fieldwork.buffs.fortune,2);
});

function mockCtx() {
  const ctx = { measureText: (t:string) => ({width:t.length*10}), createLinearGradient: () => ({addColorStop(){}}),
    createRadialGradient: () => ({addColorStop(){}}), createPattern: () => null };
  return new Proxy(ctx,{ get: (o,k) => k in o ? Reflect.get(o,k) : () => {} }) as unknown as CanvasRenderingContext2D;
}

test('麦穗镇风车在街坊牌下留有空隙，中心与贴近兔子的上边沿都命中风车', () => {
  for (const [w,h] of [[390,844],[320,568]]) for (const topInset of [0,44,76,94]) {
    const app = new PilotAppRenderer(fresh(), () => ({image:{} as HTMLCanvasElement,ctx:mockCtx()}), {topInset});
    app.screen = 'world_map';
    const draw = (clock: number) => app.render(mockCtx(),w,h,clock,noon);
    draw(0);
    app.getButtons().find(b => b.id === 'map_town_wheatfield')!.run();
    draw(0);
    app.getButtons().find(b => b.id === 'map_go_town')!.run();
    for (const clock of [0,Math.PI,3*Math.PI]) {
      draw(clock);
      const mill = app.getButtons().find(b => b.id === 'scenic_spot_wf_windmill')!;
      const rabbit = app.getButtons().find(b => b.id === 'town_npc_npc_rabbit')!;
      const {x,y,w:mw,h:mh} = mill.rect;
      const cx = x+mw/2, bottom = rabbit.rect.y+rabbit.rect.h;
      assert.ok(y-bottom >= 4);
      assert.ok(mw >= 44 && mh >= 44 && rabbit.rect.h >= 44 && rabbit.rect.w >= 44);
      assert.equal(app.findButtonAt(cx,bottom-1)?.id,rabbit.id);
      assert.equal(app.findButtonAt(cx,(bottom+y)/2),undefined);
      for (const py of [y+1,y+mh/2,y+mh-1]) {
        assert.equal(app.findButtonAt(cx,py)?.id,mill.id);
      }
    }
  }
});

test('同一提竿时机在钓手汤下落入金区，夜光炖菜实际提高寻宝稀货产量', () => {
  function pull(withSoup: boolean) {
    const engine = fresh();
    if (withSoup) {
      engine.state.world.inventory[MEALS.fishing.item] = 1;
      engine.eatFood(MEALS.fishing.item);
    }
    const app = new PilotAppRenderer(engine, () => ({ image: {} as HTMLCanvasElement, ctx: mockCtx() }));
    app.screen = 'fishing_modal';
    const time = Math.asin(0.15 / 0.45) / 2.9;
    app.render(mockCtx(), 390, 844, time, noon);
    app.getButtons().find((b) => b.id === 'fish_pull_btn')!.run();
    return Object.values(engine.state.world.fieldwork.records).reduce((sum, v) => sum + v.count, 0);
  }
  assert.equal(pull(false), 1);
  assert.equal(pull(true), 2);

  function rareCount(withStew: boolean) {
    const engine = fresh();
    let rare = 0;
    for (let i = 0; i < 100; i++) {
      engine.state.world.inventory = {};
      engine.state.world.stamina = 10;
      if (withStew) {
        engine.state.world.inventory[MEALS.lantern.item] = 1;
        engine.eatFood(MEALS.lantern.item);
      }
      const result = engine.goTownExpedition('riverbend');
      for (const drop of result.report!.loot) {
        if (ITEMS_CATALOG[drop.itemId].category === 'rare') rare += drop.qty;
      }
    }
    return rare;
  }
  assert.ok(rareCount(true) > rareCount(false));
});
test('六镇秘密实景热区均可点击并避让街坊、地标和菜单，背包翻到博物手账可捐献', () => {
  for (const [w,h] of [[390,844],[320,568]]) {
    const engine = fresh();
    const app = new PilotAppRenderer(engine,() => ({ image:{} as HTMLCanvasElement,ctx:mockCtx() }));
    for (const town of towns) {
      app.screen='world_map';
      const draw = () => app.render(mockCtx(),w,h,.5,noon);
      draw();
      const select=app.getButtons().find((b)=>b.id.includes(town));
      assert.ok(select, town);
      select.run(); draw();
      app.getButtons().find((b)=>b.label.includes('立即动身'))!.run(); draw();
      const buttons=app.getButtons();
      const secrets=buttons.filter((b)=>b.id.startsWith('field_secret_'));
      assert.equal(secrets.length,3,town+' '+w);
      for (const secret of secrets) {
        const r=secret.rect;
        assert.ok(r.w>=44 && r.h>=44 && r.x>=0 && r.y>=0 && r.x+r.w<=w && r.y+r.h<=h);
        for(const b of buttons.filter((b)=>b.id!==secret.id)) {
          const s=b.rect;
          assert.ok(r.x+r.w<=s.x || s.x+s.w<=r.x || r.y+r.h<=s.y || s.y+s.h<=r.y,secret.id+' / '+b.id);
        }
      }
    }
    recordSpecimen(engine.state.world.fieldwork,'crucian_carp',35);
    engine.state.world.inventory.crucian_carp=1;
    app.screen='backpack_modal'; app.render(mockCtx(),w,h,.5,noon);
    app.getButtons().find((b)=>b.id==='bag_museum_tab')!.run();
    app.render(mockCtx(),w,h,.5,noon);
    app.getButtons().find((b)=>b.id==='museum_donate_crucian_carp')!.run();
    assert.equal(engine.state.world.fieldwork.records.crucian_carp.donated,true);
  }
});
