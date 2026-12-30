import test from 'node:test';
import assert from 'node:assert/strict';
import {createProduct,type Host} from '../src/render/product.ts';
import {getLevel} from '../src/content/levels.ts';
import {memoryRoutes,countMemories} from '../src/core/memories.ts';
import {freshProgress,loadProgress,type Progress} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import type {CatId} from '../src/core/types.ts';

function fixture(p:Progress){
  let raw=JSON.stringify(p),denied=false;
  const port={read:()=>raw,write:(value:string)=>{if(denied)throw Error('denied');raw=value;}};
  const host={storage:port,wallTime:()=>1770000000000,sound(){}} as Host;
  return {app:createProduct({} as CanvasRenderingContext2D,host),port,deny:(v:boolean)=>{denied=v;}};
}
function allCats(){const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=68;p.owned=[0,1,2,3,4,5,6,7];return p;}
function clear(app:ReturnType<typeof createProduct>,id:string){
  for(const [a,b] of getLevel(id)!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
  assert.equal(app.state().screen,'result');
}
test('declining a memory trip leaves saved companion and active game untouched',()=>{
  const f=fixture(allCats()),a=f.app;
  a.activate('level:25');
  for(const id of getLevel('25')!.stages[0].witness[0])a.activate('tile-'+id);
  a.activate('pause');a.activate('cats');a.activate('memories');a.activate('memory-next');
  const before=f.port.read();
  a.activate('memory:1');assert.equal(a.state().screen,'confirm');
  a.activate('cancel');assert.equal(f.port.read(),before);assert.equal(a.state().progress!.companion,0);
  a.activate('memory:1');a.activate('confirm-restart');
  assert.equal(a.state().progress!.companion,1);assert.equal(a.state().run!.companionAtStart,1);
});

test('resuming a memory keeps the matching run and its cat, even through a reward shortcut',()=>{
  const f=fixture(allCats()),a=f.app;
  a.activate('level:15');
  const run=a.state().run!.runId;
  for(const id of ['cats','cat:1','memories','memory-prev','memory:2'])a.activate(id);
  assert.equal(a.state().run!.runId,run);
  assert.equal(a.state().progress!.companion,0);
  for(const id of ['cats','cat:1','back','resume'])a.activate(id);
  clear(a,'15');a.activate('pencil-room');a.activate('room-pencil');
  const loaded=loadProgress(f.port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.memories?.[0]?.savedMask,4);
  assert.equal(loaded.progress.memories?.[1],undefined);
});

test('completed journeys recommend an unearned memory then a missing star, retaining existing gold',()=>{
  const p=allCats();p.sequence=2;p.companion=6;
  p.records['journey-56']={stars:3,score:4200,clears:1,lastRunId:'ltc-1',paw:true};
  p.records['journey-55']={stars:1,score:700,clears:1,lastRunId:'ltc-2'};
  const f=fixture(p),a=f.app;
  a.activate('levels');a.activate('trip-review');assert.equal(a.state().run!.levelId,'journey-56');
  clear(a,'journey-56');a.activate('next');
  assert.equal(a.state().run!.levelId,'journey-55');
  const loaded=loadProgress(f.port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.records['journey-56'].paw,true);
});

test('all 24 memories require their own companion route and a real room action, then survive reload',()=>{
  for(let c=0;c<8;c++)for(let i=0;i<3;i++){
    const cat=c as CatId,p=allCats();p.companion=cat;
    const f=fixture(p),route=memoryRoutes[cat][i];
    f.app.activate('cats');f.app.activate('memories');f.app.activate('memory:'+i);
    if(!route.home){
      assert.equal(f.app.state().run!.companionAtStart,cat);
      clear(f.app,route.levelId);
      assert.equal(f.app.state().progress!.memories?.[cat]?.readyMask,1<<i);
      assert.equal(countMemories(f.app.state().progress!.memories),0);
      f.app.activate('cats');f.app.activate('memories');f.app.activate('memory:'+i);
    }else assert.equal(f.app.state().run,undefined);
    assert.equal(f.app.state().screen,'room');
    assert.equal(countMemories(f.app.state().progress!.memories),0,'entering room does not save memory');
    f.app.activate(route.action);
    assert.equal(countMemories(f.app.state().progress!.memories),1);
    f.app.activate('room-back');assert.equal(f.app.state().screen,'memories');
    f.app.activate('memory:'+i);assert.equal(countMemories(f.app.state().progress!.memories),1,'replay is idempotent');
    const loaded=loadProgress(f.port);assert.ok(loaded.ok);assert.equal(countMemories(loaded.progress.memories),1);
  }
});
test('switching cat during play cannot give the same win to another cat, and old active runs are not inferred',()=>{
  const f=fixture(allCats());f.app.activate('level:4');
  f.app.activate('cats');f.app.activate('cat:1');f.app.activate('back');f.app.activate('resume');clear(f.app,'4');
  assert.equal(f.app.state().progress!.memories?.[0]?.readyMask,1);
  assert.equal(f.app.state().progress!.memories?.[1],undefined);
  const p=allCats();p.sequence=1;p.active=createGame(getLevel('4')!,'ltc-1').snapshot();
  const old=fixture(p).app;old.activate('start');clear(old,'4');assert.equal(old.state().progress!.memories,undefined);
});
test('暂停页推荐的首手伙伴保存成功后才接手本局，消牌后不能再改归属',()=>{
  const f=fixture(allCats()),a=f.app;
  for(const id of ['level:35','pause','cats'])a.activate(id);
  f.deny(true);a.activate('cat:1');
  assert.equal(a.state().screen,'save-error');
  assert.equal(a.state().run!.companionAtStart,0);
  f.deny(false);a.activate('retry-save');
  assert.equal(a.state().run!.companionAtStart,1);
  const saved=loadProgress(f.port);assert.ok(saved.ok);assert.equal(saved.progress.active?.companionAtStart,1);
  a.activate('back');a.activate('resume');
  for(const id of getLevel('35')!.stages[0].witness[0])a.activate('tile-'+id);
  assert.equal(a.state().run!.matchCount,1);
  for(const id of ['pause','cats','cat:6'])a.activate(id);
  assert.equal(a.state().progress!.companion,6);
  assert.equal(a.state().run!.companionAtStart,1);
});
test('中途换猫，结算回猫屋只请开局的猫来留回忆，读档和下一关仍按玩家选择',()=>{
  const p=allCats();p.companion=1;
  const f=fixture(p),a=f.app;
  a.activate('level:46');
  for(const id of ['cats','cat:6','back','resume'])a.activate(id);
  clear(a,'46');
  assert.equal(a.state().progress!.memories?.[1]?.readyMask,2);
  assert.equal(a.state().progress!.companion,6);
  a.activate('result-memory');
  assert.equal(a.state().screen,'room');
  assert.equal(a.state().progress!.companion,6);
  a.activate('room-prev');a.activate('room-next');
  f.deny(true);a.activate('room-pad');
  assert.equal(a.state().screen,'save-error');
  f.deny(false);a.activate('retry-save');
  assert.equal(a.state().screen,'room');
  const loaded=loadProgress(f.port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.companion,6);
  assert.equal(loaded.progress.memories?.[1]?.savedMask,2);
  assert.equal(loaded.progress.memories?.[6],undefined);
  a.activate('room-back');a.activate('next');
  assert.equal(a.state().run!.levelId,'47');
  assert.equal(a.state().run!.companionAtStart,6);
});

test('回忆册回看其他猫的摆件，不改变陪伴猫或当前牌局',()=>{
  const p=allCats();p.companion=1;
  const f=fixture(p),a=f.app;
  a.activate('level:28');clear(a,'28');
  for(const id of ['result-memory','room-pad','room-back','home','cats','cat:0','back'])a.activate(id);
  assert.equal(a.state().progress!.memories?.[1]?.savedMask,2);
  a.activate('level:39');a.activate('cats');
  const before=f.port.read();
  a.activate('memories');a.activate('memory-next');a.activate('memory:1');
  assert.equal(a.state().screen,'room');
  a.activate('room-back');a.activate('memories-back');a.activate('back');
  assert.equal(a.state().progress!.companion,0);
  assert.equal(f.port.read(),before);
});
test('memory room writes are atomic, retryable and do not reward unrelated interactions',()=>{
  const f=fixture(allCats());f.app.activate('level:4');clear(f.app,'4');f.app.activate('result-memory');
  assert.equal(f.app.state().screen,'room');f.app.activate('room-plant');assert.equal(countMemories(f.app.state().progress!.memories),0);
  f.deny(true);f.app.activate('room-curtain');assert.equal(f.app.state().screen,'save-error');
  assert.equal(countMemories(f.app.state().progress!.memories),0);
  f.deny(false);f.app.activate('retry-save');assert.equal(f.app.state().screen,'room');
  assert.equal(countMemories(f.app.state().progress!.memories),1);
  f.app.activate('room-curtain');f.app.activate('room-curtain');assert.equal(countMemories(f.app.state().progress!.memories),1);
});
test('memory route refuses locked boards and confirms restarting a same-level run started with another cat',()=>{
  const locked=fixture(freshProgress()).app;locked.activate('cats');locked.activate('memories');locked.activate('memory:0');
  assert.equal(locked.state().run,undefined);
  const p=allCats();p.companion=1;const f=fixture(p);f.app.activate('level:3');
  f.app.activate('cats');f.app.activate('cat:0');f.app.activate('memories');f.app.activate('memory:0');
  assert.equal(f.app.state().screen,'confirm');f.app.activate('cancel');assert.equal(f.app.state().screen,'memories');
  assert.equal(f.app.state().run!.companionAtStart,1);
  f.app.activate('memory:0');f.app.activate('confirm-restart');assert.equal(f.app.state().run!.companionAtStart,0);
});

test('explicit flower chime and the room lighting choice each retry as a single write',()=>{
  const p=freshProgress();p.growth.cleared=19;
  const f=fixture(p),a=f.app;
  a.activate('level:20');clear(a,'20');
  assert.equal(countMemories(a.state().progress!.memories),0);
  f.deny(true);a.activate('meet-flower');assert.equal(a.state().screen,'save-error');
  assert.equal(a.state().progress!.companion,0);assert.equal(countMemories(a.state().progress!.memories),0);
  f.deny(false);a.activate('retry-save');assert.equal(a.state().screen,'room');
  const first=loadProgress(f.port);assert.ok(first.ok);assert.equal(first.progress.companion,1);
  assert.equal(countMemories(first.progress.memories,1),1);
  const g=fixture(allCats());g.app.activate('room');g.deny(true);g.app.activate('room-light');
  assert.equal(g.app.state().screen,'save-error');assert.equal(g.app.state().progress!.roomLight,undefined);
  g.deny(false);g.app.activate('retry-save');g.app.activate('room-prev');g.app.activate('room-light');
  const second=loadProgress(g.port);assert.ok(second.ok);assert.equal(second.progress.roomLight,48);
});

test('an old unclaimed lamp route remains a lamp route when the cat visits the desk',()=>{
  const p=allCats();p.records['24']={stars:2,clears:1,score:3000,lastRunId:'ltc-1'};
  p.memories={0:{readyMask:4,savedMask:0}};
  const f=fixture(p);
  for(const id of ['cats','memories','memory:2','room-pencil'])f.app.activate(id);
  assert.equal(f.app.state().screen,'room');assert.equal(countMemories(f.app.state().progress!.memories),0);
  f.app.activate('room-lamp');
  const saved=loadProgress(f.port);assert.ok(saved.ok);assert.deepEqual(saved.progress.memories,{0:{readyMask:4,savedMask:4}});
  assert.deepEqual(saved.progress.records,p.records);
});
