import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignLevels,journeyLevels,getLevel} from '../src/content/levels.ts';
import {createGame,hasBoardTools,toolsInRun,RESHUFFLE_MS} from '../src/core/game.ts';
import {legalPairs,tileCount} from '../src/core/board.ts';
import {pawHint,pawTask,trackPaw} from '../src/core/paw.ts';
import {validateRun} from '../src/platform/store.ts';
import type {LevelDefinition} from '../src/core/types.ts';

function play(level:LevelDefinition,route:'witness'|'short'|'target'){
  const game=createGame(level,'ltc-1004'),s=game.state;
  const {witness,goal}=level.stages[0];
  for(const [a,b] of witness){
    if(s.phase==='reshuffling')game.advance(RESHUFFLE_MS);
    if(route==='witness'){game.select(a);game.select(b);continue;}
    const pos=s.board.layout!;
    const targets=goal!.tiles.filter((_,bit)=>!((s.goalMask??0)&(1<<bit)));
    const priority=(i:number)=>route==='short'?0:targets.reduce((n,t)=>n+(i===t?100:
      Number(pos[i].z>pos[t].z&&Math.abs(pos[i].x-pos[t].x)<1&&Math.abs(pos[i].y-pos[t].y)<1)),0);
    const [pair]=legalPairs(s.board).map(p=>({...p,weight:priority(p.a)+priority(p.b)}))
      .sort((a,b)=>b.weight-a.weight||a.path.turns-b.path.turns||a.path.length-b.path.length);
    game.select(pair.a);game.select(pair.b);
  }
  assert.equal(s.phase,'won',level.id);
  assert.equal(tileCount(s.board),0);
  validateRun(game.snapshot());
  return !!s.paw;
}
test('every optional paw is obtainable without tools and survives a valid snapshot',()=>{
  const levels=[...campaignLevels,...journeyLevels].filter(pawTask);
  assert.equal(levels.length,53);
  for(const l of levels){
    assert.ok(play(l,'witness')||l.stages[0].goal&&play(l,'target'),l.number+' needs an attainable paw');
  }
});
test('金爪章按消牌后的余量判断，刚好赶上的一手仍提示，已经太迟时收起',()=>{
  for(const [id,limit] of [['67',24],['journey-60',20]] as const){
    const level=getLevel(id)!,s=createGame(level,'ltc-1').state;
    const goal=level.stages[0].goal!;
    const ids=s.board.cells.map((_,i)=>i).filter(i=>!goal.tiles.includes(i));
    const full=(1<<goal.tiles.length)-1;
    const keep=ids.slice(0,limit);
    s.board.cells=s.board.cells.map((cat,i)=>keep.includes(i)||goal.tiles.includes(i)?cat:null);
    assert.ok(pawHint(level,s)?.includes(limit+'张'));
    for(const slot of goal.tiles.slice(2))s.board.cells[slot]=null;
    s.goalMask=full^3;
    assert.equal(tileCount(s.board),limit+2);
    assert.ok(pawHint(level,s)?.includes(limit+'张'));
    const onTime=createGame(level,'ltc-2',s).state;
    for(const slot of goal.tiles.slice(0,2))onTime.board.cells[slot]=null;
    onTime.goalMask=full;trackPaw(level,onTime);
    assert.equal(pawHint(level,onTime),'已收下金爪章');
    for(const i of keep.slice(0,2))s.board.cells[i]=null;
    assert.equal(tileCount(s.board),limit);
    assert.ok(!pawHint(level,s));
    assert.equal(s.paw,undefined);
  }
});
test('绕行、揭牌和连击只在剩余张数还够时提示，已获得的爪章保留',()=>{
  for(const [id,required] of [['journey-3',8],['journey-5',8],['journey-7',10]] as const){
    const level=getLevel(id)!,s=createGame(level,'ltc-1').state;
    s.combo=1;s.edges=1;
    s.board.cells.fill(null,required);
    assert.equal(tileCount(s.board),required);
    assert.ok(pawHint(level,s));
    s.board.cells.fill(null,required-2);
    assert.ok(!pawHint(level,s));
    s.paw=true;assert.equal(pawHint(level,s),'已收下金爪章');
  }
});
test('第 117 关还剩五对，提示指向能拿金爪章的路线，两种消法都能通关',()=>{
  const level=getLevel('journey-45')!;
  // 同一残局先消 34、36 就会打开内侧通道，31、41 不再需要绕到框外。
  for(const outside of [false,true]){
    const game=createGame(level,'ltc-1'),s=game.state;
    const left=[12,13,31,34,35,36,37,41,42,43];
    s.board.cells=s.board.cells.map((cat,i)=>left.includes(i)?cat:null);
    s.edges=3;
    const hint=game.hint();
    assert.equal(hint.kind,'hint');
    assert.deepEqual([hint.a,hint.b],[31,41]);
    assert.ok(hint.path.points.some(p=>p.col<0));
    const order=outside?[31,41,35,37,12,43,13,42,34,36]:[34,36,35,37,41,31,13,42,12,43];
    for(const id of order)game.select(id);
    assert.equal(s.phase,'won');
    assert.equal(s.shuffleCount,0);
    assert.equal(s.score,1500);
    assert.equal(s.edges,outside?4:3);
    assert.equal(!!s.paw,outside);
  }
});

test('第 117 关最后一对无法再绕外圈，收起追章提示但保留 3 次记录',()=>{
  const level=getLevel('journey-45')!,s=createGame(level,'ltc-1').state;
  s.edges=3;
  assert.ok(pawHint(level,s,4));
  s.board.cells=s.board.cells.map((cat,i)=>i===12||i===43?cat:null);
  const [pair]=legalPairs(s.board);
  assert.equal(pair.path.turns,1);
  assert.equal(pawHint(level,s),'');
  trackPaw(level,s,pair.path);
  assert.equal(s.edges,3);assert.equal(s.paw,undefined);
});
test('84 rewards target-first play but ignoring stars still clears the board',()=>{
  const level=getLevel('journey-12')!;
  assert.ok(!play(level,'short'));assert.ok(play(level,'target'));
});
test('23 charges rotate among all journey objectives while ongoing legacy saves keep their original charge',()=>{
  const offered=journeyLevels.filter(hasBoardTools);
  assert.equal(offered.length,23);
  for(let i=1;i<offered.length;i++){
    const gap=offered[i].number-offered[i-1].number;
    assert.ok(gap>=2&&gap<=4);
  }
  assert.equal(new Set(offered.map(l=>l.stages[0].goal?.kind).filter(Boolean)).size,3);
  for(const l of journeyLevels){
    const old=createGame(l,'ltc-1').snapshot();delete old.toolSchedule;
    assert.equal(toolsInRun(l,validateRun(old)),(l.number-73)%3===0);
    if((l.number-73)%3!==0)continue;
    const g=createGame(l,old.runId,old);
    const pivot=g.state.board.cells.findIndex((_,i)=>g.toolTargets('cat-clear',i).length>0);
    assert.equal(g.useTool('cat-clear',pivot).kind,'tool');
    const saved=validateRun(g.snapshot());
    assert.equal(createGame(l,old.runId,saved).useTool('cat-clear',pivot).kind,'ignored');
  }
});
