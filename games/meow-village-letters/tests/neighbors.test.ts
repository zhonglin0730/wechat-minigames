import assert from 'node:assert/strict';
import test from 'node:test';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { ALL_NPC_IDS } from '../src/content/npcs.ts';
import { collectStardust, meteorVisible, neighbors, passNeighborMessage, teaQuote, tradeTea, visitorReview, wishOnMeteor } from '../src/core/neighbors.ts';
import { getBeijingClockParts } from '../src/core/weather.ts';
import { arrangeDisplay, courtyardCollection } from '../src/core/courtyard-collection.ts';
import { loadSaveState, saveStateToStore } from '../src/platform/storage.ts';

const start = Date.UTC(2026, 10, 28, 0);
const day = 86400000;
const fresh = () => new MeowVillageEngine({ nowMs: () => start }).state;

test('十二街坊都有不同收信人，口信可跨存档送达一次', () => {
  const recipients = new Set();
  for (const npc of ALL_NPC_IDS) {
    const s = fresh();
    assert.ok(passNeighborMessage(s,npc,true));
    const to = ALL_NPC_IDS.find(id => neighbors(s).pendingMessages[id] === npc)!;
    assert.ok(to && to !== npc);
    recipients.add(to);
    const data = new Map<string,string>();
    const store = {getItem: (key:string) => data.get(key) ?? null, setItem: (key:string,value:string) => {data.set(key,value);}};
    saveStateToStore(store,s);
    const restored = loadSaveState(store,start+day).state;
    assert.ok(passNeighborMessage(restored,to,false));
    assert.equal(passNeighborMessage(restored,to,false),null);
    assert.equal(neighbors(restored).delivered,1);
  }
  assert.equal(recipients.size,12);
});

test('早晚茶市换价，七天后原饼仍可卖出，资金和茶饼不能透支', () => {
  const s = fresh(), clock = getBeijingClockParts(start);
  const opening = teaQuote(clock).price;
  const balance = s.world.coins;
  tradeTea(s,clock,true);
  assert.equal(neighbors(s).teaCakes,1);
  assert.equal(s.world.coins,balance-opening);
  const next = getBeijingClockParts(start+8*day);
  tradeTea(s,next,false);
  assert.equal(s.world.coins,balance-opening+teaQuote(next).price);
  tradeTea(s,next,false);
  assert.equal(neighbors(s).teaCakes,0);
  s.world.coins=0;tradeTea(s,clock,true);
  assert.equal(neighbors(s).teaCakes,0);
  const seen = new Set();
  for(let d=0;d<366;d++){
    const am=teaQuote(getBeijingClockParts(start+d*day));
    const pm=teaQuote(getBeijingClockParts(start+d*day+12*3600000));
    assert.notEqual(am.price,pm.price);
    seen.add(am.price);seen.add(pm.price);
  }
  assert.equal(Math.max(...Array.from(seen) as number[]),25);
});

test('流星只在晴夜出现，预览可独立打开；星尘在次日或以后领取一次',()=>{
  const s=fresh();
  let found=false;
  for(let n=0;n<20;n++){
    const c=getBeijingClockParts(start+n*day+13*3600000);
    assert.equal(meteorVisible(c,'rain',false),false);
    assert.equal(meteorVisible({...c,hour:12},'clear',false),false);
    if(!meteorVisible(c,'clear',false))continue;
    found=true;
    assert.equal(wishOnMeteor(s,c,'clear',false),true);
    assert.equal(wishOnMeteor(s,c,'clear',false),false);
    assert.equal(collectStardust(s,c.dayKey),0);
    break;
  }
  assert.ok(found);
  assert.ok(meteorVisible(getBeijingClockParts(start),'clear',true));
  const later=getBeijingClockParts(start+30*day).dayKey;
  assert.equal(collectStardust(s,later),1);
  assert.equal(collectStardust(s,later),0);
});

test('陈列只使用已获藏品，换位置和街坊专属点评随摆件生效',()=>{
  const s=fresh();
  assert.equal(arrangeDisplay(s,'wall','missing'),false);
  neighbors(s).dishes.push('dish_scallion_fish_soup');
  const piece=courtyardCollection(s).find(p=>p.kind==='dish')!;
  assert.ok(arrangeDisplay(s,'table',piece.id));
  assert.ok(arrangeDisplay(s,'wall',piece.id));
  assert.equal(neighbors(s).table,null);
  const remarks=ALL_NPC_IDS.map(id=>visitorReview(id,piece));
  assert.equal(new Set(remarks).size,12);
  assert.ok(remarks.every(line=>line.includes(piece.name)));
  assert.ok(arrangeDisplay(s,'wall',null));
});
