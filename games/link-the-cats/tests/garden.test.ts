import assert from 'node:assert/strict';
import test from 'node:test';
import {getLevel} from '../src/content/levels.ts';
import {travelId} from '../src/core/itinerary.ts';
import {legalPairs} from '../src/core/board.ts';
import {createGame,lastChargeClue,rushRules} from '../src/core/game.ts';
import {validateRun,freshProgress} from '../src/platform/store.ts';
import {createProduct} from '../src/render/product.ts';
import {sighting} from '../src/render/encounters.ts';
import {doorAt,gardenNote} from '../src/render/garden.ts';

test('拆层半格跨断连、暂停和读档保留，不增加分数、猫爪或单手上限',()=>{
  const l=getLevel('35')!;
  let g=createGame(l,'ltc-1');
  const hands=[[62,72],[4,57],[19,73],[18,74],[68,70],[60,71],[43,52]];
  for(const [i,[a,b]] of hands.entries()){
    g.advance(6100);g.select(a,true);const hit=g.select(b,true);
    assert.equal(hit.kind,'matched');
    assert.equal(g.state.combo,1);
    assert.equal(g.rush?.petals,[1,2,3,3,3,4,4][i]);
    assert.equal(g.rush?.skill??0,[0,1,1,1,2,3,3][i]);
    assert.equal(g.rush?.charge,i+1+Number(i>=4));
    assert.equal(g.rush?.total,0);
    if(!i){
      assert.equal(g.state.score,100);
      g.pause();const saved=validateRun(g.snapshot());
      const bad=g.snapshot();bad.rush!.petals=3;
      assert.throws(()=>validateRun(bad));
      g=createGame(l,saved.runId,saved);g.resume();
    }
  }
  for(const [a,b] of [[11,69],[51,75],[17,47],[9,49],[45,46]]){
    g.advance(6100);g.select(a,true);g.select(b,true);
  }
  assert.equal(g.rush!.rounds,1);assert.equal(g.rush!.petals,undefined);
  assert.equal(rushRules(l,1).peels,2);
  assert.equal(rushRules(l,2).peels,0);
  // After the first cast the charge from the previous round is gone.
  g.advance(12000);
  g.select(3,true);g.select(42,true);
  assert.equal(g.rush!.petals,1);
  const run=validateRun(g.snapshot());
  const bad=g.snapshot();bad.rush!.petals=3;assert.throws(()=>validateRun(bad));
  g=createGame(l,run.runId,run);
  g.advance(6100);g.select(10,true);g.select(55,true);
  assert.equal(g.rush!.petals,2);
  assert.equal(g.rush!.skill,1);
  assert.equal(g.rush!.charge,2);
  assert.equal(g.rush!.total,0);
  validateRun(g.snapshot());
  for(const [n,max] of [[4,0],[5,4],[67,0],[73,2],[146,2],[986,2]]){
    const board=getLevel(travelId(n))!;
    assert.equal(rushRules(board).peels,max);
    assert.ok(rushRules(board).limit<=board.stages[0].witness.length/4);
  }
});

test('只差一格时根据真实可连路线提醒，提示不改牌局、不点出搭档',()=>{
  const l=getLevel('4')!,g=createGame(l,'ltc-1');
  g.select(28,true);g.select(29,true);g.advance(3000);g.select(15,true);
  const before=g.snapshot();
  assert.equal(lastChargeClue(g.state,legalPairs(g.state.board),rushRules(l)),'接上绿角');
  assert.deepEqual(g.snapshot(),before);
  g.advance(2100);
  assert.equal(lastChargeClue(g.state,legalPairs(g.state.board),rushRules(l)),'接上绿角');
  g.advance(651);
  assert.notEqual(lastChargeClue(g.state,legalPairs(g.state.board),rushRules(l)),'接上绿角');
});

test('花花只以线索登场，已领花花、重玩和非节点不提前入队',()=>{
  const keys=[5,9,12,16];
  for(let n=1;n<=20;n++){
    assert.equal(sighting(n,[0]),keys.indexOf(n));
    assert.equal(sighting(n,[0,1],true),-1);
    assert.equal(sighting(n,[0],true),n===20?-1:keys.filter(i=>i<=n).length-1);
  }
});

test('庭院不写档，未开的窗不能进入，换屋后可正常返回首页',()=>{
  const fresh=freshProgress();let raw=JSON.stringify(fresh);
  const app=createProduct({} as CanvasRenderingContext2D,{storage:{read:()=>raw,write:v=>{raw=v}},sound(){},wallTime:()=>1700000000000} as Parameters<typeof createProduct>[1]);
  app.advance(0);app.activate('room');app.activate('garden');app.activate('yard-door:5');
  assert.equal(app.state().screen,'garden');app.activate('yard-light');app.activate('yard-pose');
  app.activate('yard-door:0');assert.equal(app.state().screen,'room');
  app.activate('room-back');assert.equal(app.state().screen,'home');
  assert.equal(raw,JSON.stringify(fresh));
  assert.deepEqual(Array.from({length:6},(_,i)=>doorAt(i)),[0,12,24,36,48,60]);
  assert.match(gardenNote(139),/140/);assert.match(gardenNote(300),/500/);
  for(let i=500;i<1000;i+=100)assert.ok(gardenNote(i).includes(String(i+100)));
  assert.match(gardenNote(1000),/千关/);
})
