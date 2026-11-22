import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaignLevels} from '../src/content/levels.ts';
import {legalPairs,tileCount} from '../src/core/board.ts';
import {createGame,hasBoardTools,RESHUFFLE_MS} from '../src/core/game.ts';
import type {LinkGame,ToolKind} from '../src/core/types.ts';

function matchNext(game:LinkGame){
  if(game.state.phase==='reshuffling')game.advance(RESHUFFLE_MS);
  const pair=legalPairs(game.state.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
  assert.ok(pair);
  assert.equal(game.select(pair.a).kind,'selected');
  assert.equal(game.select(pair.b).kind,'matched');
}

test('all stocked stages can clear after either tool is used early or partway through',()=>{
  const stocked=campaignLevels.filter(hasBoardTools);
  assert.deepEqual(stocked.map(l=>l.number),Array.from({length:16},(_,i)=>25+i*3));
  for(const level of stocked)for(const tool of ['bomb','cat-clear'] as const)for(const fraction of [0,.4]){
    const game=createGame(level,'ltc-1');
    const initialCount=tileCount(game.state.board);
    const label=level.id+' / '+tool+' / '+fraction;
    for(let move=0;move<Math.floor(initialCount*fraction/2);move++)matchNext(game);
    if(game.state.phase==='reshuffling')game.advance(RESHUFFLE_MS);
    const choose=(kind:ToolKind)=>game.state.board.cells.reduce((best,_,i)=>
      game.toolTargets(kind,i).length>game.toolTargets(kind,best).length?i:best,0);
    const target=choose(tool);
    const preview=game.toolTargets(tool,target);
    assert.ok(preview.length>=2,label);
    const countBeforeUse=tileCount(game.state.board);
    const result=game.useTool(tool,target);
    assert.equal(result.kind,'tool',label);
    assert.deepEqual(result.removed,preview,label);
    assert.equal(tileCount(game.state.board),countBeforeUse-preview.length,label);
    assert.equal(game.state.toolUsed,true,label);
    for(let move=game.state.matchCount;move<initialCount/2;move++)matchNext(game);
    assert.equal(game.state.phase,'won',label);
    assert.equal(game.state.matchCount,initialCount/2,label);
  }
});
