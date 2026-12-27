import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {campaignLevels,journeyLevels} from '../src/content/levels.ts';
import {craftFor,completed,CRAFT_SCORE} from '../src/core/craft.ts';
import {legalPairs,randomFrom,tileCount} from '../src/core/board.ts';
import {createGame} from '../src/core/game.ts';
import {validateRun} from '../src/platform/store.ts';
import {pawTask} from '../src/core/paw.ts';

const levels=[...campaignLevels,...journeyLevels].filter(craftFor),rows=[];
assert.equal(levels.length,18);
function run(level,seed,seek){
  const k=craftFor(level),rng=randomFrom(seed*241),moves=[];
  let g=createGame(level,'ltc-1'),bonus=0,at=0;
  while(g.state.phase!=='won'){
    if(g.state.phase==='reshuffling')g.advance(550);
    assert.equal(g.state.phase,'playing');
    const s=g.state,opts=legalPairs(s.board);
    const options=opts.map(({a,b})=>{
      if(!seek||bonus)return {a,b,rank:0};
      const hand=createGame(level,s.runId,s);
      hand.select(a);
      const step=hand.select(b);
      const rank=step.crafted?20:step.craftStep?10:k===4?Math.min(6,step.revealed?.length??0):0;
      return {a,b,rank};
    });
    const high=Math.max(...options.map(x=>x.rank));
    const choose=seek?options.filter(o=>o.rank===high):options;
    const {a,b}=choose[Math.floor(rng()*choose.length)];
    g.advance(1900);g.select(a);g.advance(200);const step=g.select(b);
    assert.equal(step.kind,'matched');moves.push([a,b]);
    if(step.crafted){bonus++;at=moves.length;}
    if(moves.length===3||step.craftStep||step.shuffled){
      const snapshot=g.snapshot();
      g=createGame(level,s.runId,validateRun(snapshot));
      assert.deepEqual(g.state.craft,s.craft);
    }
    assert.ok(bonus<=1&&moves.length<=level.stages[0].witness.length);
  }
  assert.equal(g.state.matchCount,level.stages[0].witness.length);
  assert.equal(tileCount(g.state.board),0);
  assert.equal(g.state.score,50*moves.length*(moves.length+1)+bonus*CRAFT_SCORE);
  assert.equal(g.state.paw,undefined);
  assert.equal(completed(k,g.state.craft.marks),!!bonus);
  return {bonus,at,moves,shuffles:g.state.shuffleCount};
}
for(const l of levels){
  assert.ok(!pawTask(l));
  let normal=0,seek=0,route;
  for(let i=1;i<=12;i++){
    const a=run(l,i,false),b=run(l,i,true);
    normal+=a.bonus;seek+=b.bonus;
    if(b.at&&(!route||b.at<route.length))route=b.moves.slice(0,b.at);
  }
  console.log(l.number,normal,seek,route?.length);
  assert.ok(route,'no proof '+l.number);
  rows.push({n:l.number,chapter:l.chapter,normal,seek,route});
}
const dir='artifacts/chapters';
await mkdir(dir,{recursive:true});
await writeFile(dir+'/routes.json',JSON.stringify(rows,null,2)+'\n');
