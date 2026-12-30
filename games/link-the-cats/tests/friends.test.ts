import assert from 'node:assert/strict';
import test from 'node:test';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {randomFrom,legalPairs} from '../src/core/board.ts';
import {travelId} from '../src/core/itinerary.ts';
import {trials} from '../src/core/orange.ts';
import type {CatId} from '../src/core/types.ts';
import type {Style} from '../src/core/friends.ts';
import {validateRun} from '../src/platform/store.ts';

const cats=[1,2,3,4,5,6,7] as const;
test('七猫同盘换习惯改变首扑，玩家先点目标时猫让牌',()=>{
  for(const cat of cats){
    const n=[0,35,35,67,35,35,70,67][cat],level=getLevel(String(n))!;
    const g=createGame(level,'ltc-1');g.state.companionAtStart=cat;
    for(const [a,b] of level.stages[0].witness){
      if(g.rush?.until)break;
      g.select(a,true,cat);g.select(b,true,cat);
    }
    const initial=g.snapshot();
    function pounce(way:Style,protect=false){
      const m=createGame(level,'ltc-1',initial);
      m.advance(950);m.assist(cat,undefined,way);
      const aim=m.aim!;
      assert.ok(aim,'未瞄准 '+cat);
      if(protect)m.select(aim.a,true,cat);
      m.advance(360);
      const hit=m.assist(cat,undefined,way);
      if(protect){
        assert.equal(m.state.selected,aim.a);
        assert.equal(m.state.board.cells[aim.a],initial.board.cells[aim.a]);
        assert.equal(hit,undefined);return;
      }
      assert.ok(hit?.assist);
      assert.equal(m.rush!.total,1);
      assert.ok(legalPairs(m.state.board).length);
      return [hit.assist.a,hit.assist.b].sort((x,y)=>x-y);
    }
    assert.notDeepEqual(pounce(1),pounce(2));
    pounce(1,true);pounce(2,true);
  }
});

function play(n:number,cat:CatId,way?:Style,mastered=true,evolved=true){
  const level=getLevel(travelId(n))!;
  const g=createGame(level,'ltc-188'),s=g.state,r=randomFrom(n*71);
  s.companionAtStart=cat;
  const volleys:number[][]=[];
  let hand=0;
  while(s.phase!=='won'&&hand<55){
    if(s.phase==='reshuffling')g.advance(800);
    let ms=Math.round(1700+r()*3100);
    while(ms>0){
      const dt=Math.min(ms,s.rush&&s.rush.until>s.elapsedMs?175:ms);
      g.advance(dt);ms-=dt;
      const hit=g.assist(cat,undefined,way,mastered,evolved);
      if(hit?.full&&hit.finishes?.length)volleys.push(hit.finishes.flatMap(p=>[p.a,p.b]));
    }
    const choices=legalPairs(s.board).sort((x,y)=>x.path.turns-y.path.turns||x.path.length-y.path.length);
    const pick=choices[Math.floor(r()**2*Math.min(5,choices.length))];
    assert.ok(pick,'无可用配对 '+n);
    g.select(pick.a,true,cat);
    const f=g.select(pick.b,true,cat,mastered,true,evolved,way);
    assert.equal(f.kind,'matched');
    if(f.full&&f.finishes?.length)volleys.push(f.finishes.flatMap(p=>[p.a,p.b]));
    hand++;
  }
  assert.equal(s.phase,'won');
  validateRun(g.snapshot());
  assert.equal(hand+s.rush!.total!,s.matchCount);
  assert.ok(hand>=s.matchCount*.75);
  return {talent:s.talent,volleys,hand,auto:s.rush!.total!};
}

test('七猫各自的推荐试炼在默认和两种习惯下都能同盘完成专长和完整必杀',()=>{
  for(const id of cats)for(const style of [undefined,1,2] as const){
    const p=play(trials[id],id,style);
    assert.ok(p.talent&&p.volleys.length,'猫 '+id+' 习惯 '+style);
  }
});

test('五级追击会改变后续实际落点，首对不变',()=>{
  for(const id of cats){
    const n=id===7?71:id===5?78:122;
    const low=play(n,id,undefined,false,false).volleys,high=play(n,id,undefined,true,false).volleys;
    assert.deepEqual(low[0].slice(0,2),high[0].slice(0,2));
    assert.notDeepEqual(low,high);
  }
});

test('两种习惯清盘不突破帮消上限，前中后期及远行篇都可用',()=>{
  for(const n of [35,50,67,78,101,122,140,147,260,501,823,1000]){
    for(const id of cats)for(const way of [1,2] as const)play(n,id,way);
  }
});
