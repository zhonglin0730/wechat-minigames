import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignLevels,journeyLevels,getLevel} from '../src/content/levels.ts';
import {createGame,hasBoardTools,toolsInRun,RESHUFFLE_MS} from '../src/core/game.ts';
import {legalPairs,tileCount} from '../src/core/board.ts';
import {pawTask} from '../src/core/paw.ts';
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
