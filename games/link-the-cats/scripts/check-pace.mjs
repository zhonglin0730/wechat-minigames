import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {beforePaceLevels,campaignLevels,journeyLevels} from '../src/content/levels.ts';
import {beforePaceJourney} from '../src/content/journey-levels.ts';
import {randomFrom,legalPairs,removePair,tileCount} from '../src/core/board.ts';
import {createGame,RESHUFFLE_MS} from '../src/core/game.ts';
import {pawTask} from '../src/core/paw.ts';

const output=new URL('../artifacts/feel/',import.meta.url);
await mkdir(output,{recursive:true});
const original=[...beforePaceLevels,...beforePaceJourney],levels=[...campaignLevels,...journeyLevels];
const runs=40,seed=94125617;
const short=(a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length;

// A separate sample, unused by the deal generator. Stop at the first forced reshuffle.
function countStalls(level){
  let count=0;
  const {board:initial,witness}=level.stages[0];
  for(let i=0;i<runs;i++){
    const random=randomFrom(seed+i*109+level.number*5999);
    const board={...initial,cells:initial.cells.slice()};
    for(let step=0;step<witness.length;step++){
      const pairs=legalPairs(board);
      if(!pairs.length){count++;break;}
      const p=pairs[Math.floor(random()*pairs.length)];
      removePair(board,p.a,p.b);
    }
  }
  return count;
}
const rows=original.map((level,i)=>{
  const current=levels[i],changed=level.stages[0].board!==current.stages[0].board;
  assert.equal(level.id,current.id);
  const before=countStalls(level);
  return {n:level.number,before,after:changed?countStalls(current):before,changed};
});
const total=key=>rows.reduce((sum,row)=>sum+row[key],0);
const stats={seed,runs,levels:rows.length,swaps:levels.filter((l,i)=>l.stages[0].board.cells!==original[i].stages[0].board.cells).length,changed:rows.filter(r=>r.changed).length,before:total('before'),after:total('after')};
await writeFile(new URL('holdout.json',output),JSON.stringify({...stats,scope:'每关 40 次随机选对。只统计是否触发重排，未改排法的关沿用同一次抽样。',rows},null,2)+'\n');
assert.ok(stats.after<stats.before);

// Compare an easy-to-spot link with a player deliberately planning for the optional paw.
function attempt(level,task,priority){
  const game=createGame(level,'ltc-'+level.number),s=game.state;
  const {goal,witness}=level.stages[0];
  let left;
  function value(pair){
    if(!priority)return 0;
    const b=s.board;
    if(task==='edge')return Number(pair.path.points.some(q=>q.row<0||q.row>=b.rows||q.col<0||q.col>=b.cols));
    let rank=0;
    for(const tile of [pair.a,pair.b])for(const [j,id] of goal.tiles.entries()){
      if((s.goalMask??0)&(1<<j))continue;
      const m=b.layout[tile],n=b.layout[id];
      rank+=id===tile?100:Number(m.z>n.z&&Math.abs(m.x-n.x)<1&&Math.abs(m.y-n.y)<1);
    }
    return rank;
  }
  for(let i=0;i<witness.length;i++){
    if(s.phase==='reshuffling')game.advance(RESHUFFLE_MS);
    game.advance(3000);
    const [pair]=legalPairs(s.board).sort((a,b)=>value(b)-value(a)||short(a,b));
    assert.ok(pair);game.select(pair.a);game.select(pair.b);
    if(goal&&left===undefined&&s.goalMask===(1<<goal.tiles.length)-1)left=tileCount(s.board);
  }
  assert.equal(s.phase,'won');
  return {n:level.number,task,priority,left,paw:!!s.paw,shuffles:s.shuffleCount};
}
const data=[],results={};
for(const level of levels){
  const task=pawTask(level);
  if(task!=='edge'&&task!=='early')continue;
  for(const priority of [false,true]){
    const route=attempt(level,task,priority);
    data.push(route);
    const key=task+(priority?'Priority':'Short'),result=results[key]??={won:0,paws:0,reshuffles:0};
    result.won++;result.paws+=Number(route.paw);result.reshuffles+=route.shuffles;
  }
}
await writeFile(new URL('verified-routes.json',output),JSON.stringify({
  scope:'每三秒一对，无道具和提示。短线先比转弯再比距离。目标优先时先看外圈或目标牌及盖牌。',data,results},null,2)+'\n');
for(const task of ['early','edge'])assert.ok(results[task+'Priority'].paws>results[task+'Short'].paws);
console.log({stats,results});
