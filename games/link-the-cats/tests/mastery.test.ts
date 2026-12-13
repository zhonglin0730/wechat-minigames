import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterMastery, personalBest, starTarget } from '../src/core/mastery.ts';
import { getLevel,campaignLevels } from '../src/content/levels.ts';
import { createGame } from '../src/core/game.ts';

test('personal records compare with the old best and never promote continued scores',()=>{
  const level=getLevel('4')!,game=createGame(level,'ltc-1');
  assert.equal(personalBest(level,game.state,{score:100,stars:1}).improved,false);
  for(const [a,b] of level.stages[0].witness){game.select(a);game.select(b);}
  const previous={score:100,stars:1};
  assert.match(personalBest(level,game.state,previous).message,/从 1 星升到 3 星.*纪录提高/);
  assert.deepEqual(previous,{score:100,stars:1});
  assert.equal(personalBest(level,game.state).message,'');
  game.state.continued=true;
  assert.equal(personalBest(level,game.state,previous).message,'');
});

test('star targets use the actual twenty-percent boundary and chapter goals skip uncleared levels',()=>{
  const level=getLevel('4')!;
  assert.match(starTarget(level,1),/不加时/);
  assert.match(starTarget(level,2),new RegExp(String(Math.ceil(level.timeLimitMs!*.2/1000))));
  assert.equal(starTarget(level,3),'');
  const records={'1':{stars:3,score:100},'2':{stars:2,score:200}};
  const result=chapterMastery(campaignLevels.slice(0,12),records);
  assert.equal(result.earned,5);assert.equal(result.total,36);assert.equal(result.next?.id,'2');
  assert.equal(chapterMastery(campaignLevels.slice(12,24),records).next,undefined);
});
