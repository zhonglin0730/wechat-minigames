import test from 'node:test';
import assert from 'node:assert/strict';
import { countMemories, earnMemory, memoryRoutes, classicRoutes, routesFor, readyBits, roomPropActions, saveMemory, type Memories } from '../src/core/memories.ts';
import { freshProgress, loadProgress, saveProgress, type Progress } from '../src/platform/store.ts';
import { createGame } from '../src/core/game.ts';
import { getLevel } from '../src/content/levels.ts';
import type { CatId } from '../src/core/types.ts';

function reload(progress: Progress) {
  let raw: string | null = null;
  const storage = { read: () => raw, write: (value: string) => { raw = value; } };
  assert.ok(saveProgress(storage, progress));
  return loadProgress(storage);
}
function memoryProgress(): Progress {
  const progress = freshProgress();
  progress.memories = { 0: { readyMask: 1, savedMask: 1 } };
  progress.records['4'] = { score: 1000, stars: 1, clears: 1, lastRunId: 'ltc-1' };
  return progress;
}

test('all eight companions have three distinct playable routes and room actions', () => {
  assert.equal(memoryRoutes.length, 8);
  for (const routes of memoryRoutes) {
    assert.equal(routes.length, 3);
    assert.equal(new Set(routes.filter(r=>!r.home).map(r=>r.levelId)).size,routes.filter(r=>!r.home).length);
    assert.equal(new Set(routes.map(route => route.action)).size, 3);
    for (const route of routes) {
      assert.ok(getLevel(route.levelId));
      assert.ok(route.title && route.caption);
      const slots=roomPropActions[route.chapter];
      assert.ok(slots.some(id=>id===route.action));
      assert.ok((route.chapter*4+1+slots.findIndex(id=>id===route.action))*3<=route.level);
    }
  }
});

test('clearing only readies the matching companion route; matching room action saves once', () => {
  const empty: Memories = {};
  assert.equal(earnMemory(empty, 1, '4'), empty);
  assert.equal(saveMemory(empty, 0, 'room-curtain'), empty);
  const ready = earnMemory(empty, 0, '4');
  assert.deepEqual(empty, {});
  assert.deepEqual(ready, { 0: { readyMask: 1, savedMask: 0 } });
  assert.equal(countMemories(ready), 0);
  assert.equal(earnMemory(ready, 0, '4'), ready);
  assert.equal(saveMemory(ready, 1, 'room-curtain'), ready);
  assert.equal(saveMemory(ready, 0, 'room-basket'), ready);
  const saved = saveMemory(ready, 0, 'room-curtain');
  assert.deepEqual(ready[0], { readyMask: 1, savedMask: 0 });
  assert.equal(countMemories(saved), 1);
  assert.equal(countMemories(saved, 1), 0);
  assert.equal(saveMemory(saved, 0, 'room-curtain'), saved);
  assert.equal(earnMemory(saved, 0, '4'), saved);
});

test('all 24 memories remain separate and survive saving/reloading', () => {
  const progress = freshProgress();
  progress.owned = [0,1,2,3,4,5,6,7];progress.growth.cleared=72;progress.growth.journeyCleared=68;
  for (let cat = 0; cat < 8; cat++) {
    for (const route of memoryRoutes[cat]) {
      progress.memories = saveMemory(earnMemory(progress.memories, cat as CatId, route.levelId), cat as CatId, route.action,140);
      progress.records[route.levelId] = { score: 1000, stars: 1, clears: 1, lastRunId: 'ltc-1' };
    }
    assert.equal(countMemories(progress.memories, cat as CatId), 3);
  }
  assert.equal(countMemories(progress.memories), 24);
  const loaded = reload(progress);
  assert.ok(loaded.ok);
  assert.deepEqual(loaded.progress.memories, progress.memories);
});

test('legacy saves infer no memories or starting companion; paused new run retains original cat', () => {
  const old = memoryProgress(); delete old.memories;
  old.sequence = 1;
  old.active = createGame(getLevel('4')!, 'ltc-1').snapshot();
  const loadedOld = reload(old);
  assert.ok(loadedOld.ok);
  assert.equal(loadedOld.progress.memories, undefined);
  assert.equal(loadedOld.progress.active?.companionAtStart, undefined);
  assert.equal(countMemories(loadedOld.progress.memories), 0);
  old.owned = [0, 1]; old.companion = 1;
  old.active.companionAtStart = 0;
  const game = createGame(getLevel('4')!, 'ltc-1', old.active);
  game.pause(); old.active = game.snapshot();
  const loaded = reload(old);
  assert.ok(loaded.ok);
  assert.equal(loaded.progress.active?.companionAtStart, 0);
  assert.equal(loaded.progress.active?.phase, 'paused');
  const restored = createGame(getLevel('4')!, 'ltc-1', loaded.progress.active);
  restored.resume();
  assert.equal(restored.snapshot().companionAtStart, 0);
  assert.equal(restored.snapshot().phase, 'playing');
});

test('invalid masks, unowned cats and missing completed records are rejected', () => {
  const invalid: unknown[] = [null, [], { 8: { readyMask: 1, savedMask: 0 } }, { '00': { readyMask: 1, savedMask: 0 } },
    { 1: { readyMask: 0, savedMask: 0 } }, { 0: null }, { 0: { readyMask: 8, savedMask: 0 } },
    { 0: { readyMask: -1, savedMask: 0 } }, { 0: { readyMask: 1.5, savedMask: 0 } },
    { 0: { readyMask: 1, savedMask: 2 } }, { 0: { readyMask: 1, savedMask: 8 } },
    { 0: { readyMask: 3, savedMask: 0 } }];
  for (const memories of invalid) {
    const progress = memoryProgress(); progress.memories = memories as Memories;
    assert.deepEqual(reload(progress), { ok: false, reason: 'invalid' });
  }
  const missing = memoryProgress(); delete missing.records['4'];
  assert.deepEqual(reload(missing), { ok: false, reason: 'invalid' });
  const ready = memoryProgress(); ready.memories![0]!.savedMask = 0;
  assert.ok(reload(ready).ok);
});

test('run starting companion must be legal and owned independently of current companion', () => {
  for (const cat of [1, 8, -1, 0.5, '0', null]) {
    const progress = freshProgress(); progress.sequence = 1;
    progress.active = createGame(getLevel('4')!, 'ltc-1').snapshot();
    progress.active.companionAtStart = cat as CatId;
    assert.deepEqual(reload(progress), { ok: false, reason: 'invalid' });
  }
});

test('a single forward journey can collect every slot, each after the cat arrives and the prop exists',()=>{
  let memories:Memories={};
  for(let n=1;n<=140;n++){
    const companion=Math.floor((n-1)/20) as CatId;
    memories=earnMemory(memories,companion,n<=72?String(n):'journey-'+(n-72));
    const cat=Math.floor(n/20) as CatId;
    const bits=readyBits(memories,cat,n);
    for(const [i,r] of memoryRoutes[cat].entries()){
      assert.ok(r.level>=cat*20);
      if(r.level!==n)continue;
      assert.ok(bits&(1<<i));
      assert.ok(!((memories[cat]?.savedMask??0)&(1<<i)));
      memories=saveMemory(memories,cat,r.action,n);
      assert.equal(saveMemory(memories,cat,r.action,n),memories);
    }
  }
  assert.equal(countMemories(memories),24);
});

test('deferred visits use the actual board as proof and survive mixed old and new memories',()=>{
  const p=memoryProgress();p.growth.cleared=72;p.owned=[0,1];p.companion=1;
  p.records['35']={...p.records['4']};
  p.memories={1:{readyMask:2,savedMask:0}};
  p.memories=saveMemory(p.memories,1,'room-chime',20);
  assert.equal(routesFor(p.memories,1)[1].action,'room-plant');
  p.memories=saveMemory(p.memories,1,'room-plant',35);
  p.memories=earnMemory(p.memories,1,'38');
  assert.equal(p.memories[1]?.at?.[2],38);
  assert.ok(!reload(p).ok);
  p.records['38']={...p.records['4']};
  p.memories=saveMemory(p.memories,1,'room-yarn',38);
  assert.equal(countMemories(p.memories),3);assert.ok(reload(p).ok);
  for(let cat=0;cat<8;cat++)for(let mask=0;mask<8;mask++){
    const routes=routesFor({[cat]:{readyMask:mask,savedMask:0}},cat as CatId);
    assert.equal(new Set(routes.map(r=>r.action)).size,3);
    routes.forEach((r,i)=>assert.equal(r,mask&(1<<i)?classicRoutes[cat][i]:memoryRoutes[cat][i]));
  }
});

test('room-only readiness and second light stay locked before each milestone, invalid provenance is rejected',()=>{
  const p=freshProgress();p.growth.cleared=72;p.owned=[0,1,7];
  assert.equal(readyBits({},7,139),0);
  assert.equal(readyBits({},7,140),7);
  assert.equal(readyBits({},1,19),0);
  assert.deepEqual(saveMemory({},1,'room-chime',19),{});
  p.memories=saveMemory({},7,'room-lights',140);
  assert.ok(!reload(p).ok);
  p.growth.journeyCleared=68;assert.ok(reload(p).ok);
  for(const at of [null,[],{1:0},{2:140},{'02':0},{3:0},{2:0.5}]){
    p.memories![7]!.at=at as Record<number,number>;
    assert.ok(!reload(p).ok);
  }
  delete p.memories;
  for(let room=0;room<6;room++){
    p.roomLight=1<<room;p.growth.journeyCleared=5+room*12;
    assert.ok(!reload(p).ok);p.growth.journeyCleared++;
    assert.ok(reload(p).ok);
  }
  for(const value of [64,-1,1.5,NaN]){p.roomLight=value;assert.ok(!reload(p).ok);}
});
