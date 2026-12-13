import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyLevels } from '../src/content/levels.ts';
import { createGame,hasBoardTools,RESHUFFLE_MS } from '../src/core/game.ts';
import { isExposed,legalPairs } from '../src/core/board.ts';
import type { LinkGame } from '../src/core/types.ts';

function match(game:LinkGame){
  if(game.state.phase==='reshuffling')game.advance(RESHUFFLE_MS);
  const pair=legalPairs(game.state.board)[0];assert.ok(pair);
  game.select(pair.a);assert.equal(game.select(pair.b).kind,'matched');
}
test('each of the 23 journey tool boards still clears after either tool at the opening or mid-board',()=>{
  const levels=journeyLevels.filter(hasBoardTools);assert.equal(levels.length,23);
  for(const level of levels)for(const kind of ['bomb','cat-clear'] as const)for(const warmup of [0,10]){
    const game=createGame(level,'ltc-1');
    for(let i=0;i<warmup;i++)match(game);
    if(game.state.phase==='reshuffling')game.advance(RESHUFFLE_MS);
    const pivot=game.state.board.cells.findIndex((cat,id)=>cat!==null&&isExposed(game.state.board,id)&&game.toolTargets(kind,id).length>0);
    assert.ok(pivot>=0,level.id+' offers a useful '+kind);
    const targets=game.toolTargets(kind,pivot);
    assert.ok(targets.length>=2);if(kind==='bomb')assert.ok(targets.length<=8);
    assert.equal(game.useTool(kind,pivot).kind,'tool');assert.equal(game.state.toolUsed,true);
    for(let i=0;i<level.stages[0].witness.length&&game.state.phase!=='won';i++)match(game);
    assert.equal(game.state.phase,'won',level.id+' clears after '+kind);
    const goal=level.stages[0].goal;
    if(goal)assert.equal(game.state.goalMask,(1<<goal.tiles.length)-1);
  }
});
