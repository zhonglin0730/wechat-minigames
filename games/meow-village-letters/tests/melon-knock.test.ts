import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceMelonKnock, createMelonKnock, hearMelonGuide, knockMelon, nextMelonBasket, pickMelon }
  from '../src/core/melon-knock.ts';

test('六种摆盘均有唯一熟瓜，初始画面一致，最少三次操作可取瓜', () => {
  const arrangements = new Set();
  const hidden = JSON.stringify(createMelonKnock(0));
  for (let seed = 0; seed < 6; seed++) {
    const s = createMelonKnock(seed);
    assert.equal(JSON.stringify(s),hidden);
    assert.equal(knockMelon(s,0),null);
    assert.equal(pickMelon(s),null);
    assert.equal(hearMelonGuide(s),'ripe');
    assert.equal(pickMelon(s),null);
    const tones = [0,1,2].map(i => knockMelon(s,i));
    assert.deepEqual([...tones].sort(),['green','ripe','soft']);
    arrangements.add(tones.join(','));
    const shortest = createMelonKnock(seed);
    hearMelonGuide(shortest);
    knockMelon(shortest,tones.indexOf('ripe'));
    assert.equal(pickMelon(shortest),'won');
  }
  assert.equal(arrangements.size,6);
});

test('错瓜后可随时重听、重敲；连敲即时回声，选择只认最近敲的候选', () => {
  const s = createMelonKnock(0);
  hearMelonGuide(s);
  assert.deepEqual(s.heard,[null,null,null]);
  for (const invalid of [-1,3,0.5,NaN]) assert.equal(knockMelon(s,invalid),null);
  assert.equal(knockMelon(s,0),'ripe');
  assert.equal(knockMelon(s,1),'green');
  assert.deepEqual(s.heard,['ripe','green',null]);
  assert.equal(hearMelonGuide(s),'ripe');
  assert.equal(s.lastIndex,1);
  assert.equal(pickMelon(s),'wrong');
  assert.equal(s.hint,'wrong');
  assert.equal(nextMelonBasket(s),false);
  advanceMelonKnock(s,600);
  assert.equal(s.phase,'listening');
  assert.equal(s.knockAge,600);
  assert.equal(knockMelon(s,2),'soft');
  assert.deepEqual([s.hint,s.lastSource,s.lastTone,s.knockAge],[null,2,'soft',0]);
  assert.equal(pickMelon(s),'wrong');
  assert.equal(hearMelonGuide(s),'ripe');
  assert.equal(knockMelon(s,0),'ripe');
  assert.equal(pickMelon(s),'won');
  assert.equal(s.wonIndex,0);
});

test('同一篮只报一次成功，连换六篮熟瓜挪位，换篮清空未知瓜与回声', () => {
  const s = createMelonKnock(-1);
  const wins = [];
  const arrangements = new Set();
  for (let basket = 1; basket <= 7; basket++) {
    assert.equal(s.basket,basket);
    assert.deepEqual([s.phase,s.lastSource,s.wonIndex,s.heard],['ready',null,null,[null,null,null]]);
    hearMelonGuide(s);
    const tones = [0,1,2].map(i => knockMelon(s,i));
    arrangements.add(tones.join(','));
    const ripe = tones.indexOf('ripe');
    assert.notEqual(ripe,wins.at(-1));
    wins.push(ripe);
    knockMelon(s,ripe);
    assert.equal(pickMelon(s),'won');
    assert.equal(pickMelon(s),null);
    assert.equal(hearMelonGuide(s),null);
    assert.equal(knockMelon(s,ripe),null);
    assert.ok(nextMelonBasket(s));
    assert.equal(nextMelonBasket(s),false);
  }
  assert.equal(arrangements.size,6);
  assert.equal(wins[0],wins[6]);
});
