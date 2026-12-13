import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { journeyLevels, JOURNEY_COUNT } from '../src/content/journey-levels.ts';
import { campaignLevels } from '../src/content/levels.ts';
import { boardSilhouette } from '../src/content/single-board-shapes.ts';
import { isExposed, legalPairs, randomFrom, tileCount, verifyWitness } from '../src/core/board.ts';
import { createGame, RESHUFFLE_MS } from '../src/core/game.ts';
import type { LevelDefinition } from '../src/core/types.ts';

export function checkJourneyLevel(level:LevelDefinition,samples=50){
  const stage=level.stages[0],board=stage.board,layout=board.layout!;
  assert.equal(level.stages.length,1);assert.equal(board.cols,6);assert.ok(board.rows<=8);
  assert.ok(verifyWitness(board,stage.witness),level.id+' clear witness');
  assert.ok(layout.every(p=>p.x>=0&&p.x<=5&&p.y>=0&&p.y<=7&&p.z>=0&&p.z<=2));
  assert.ok(layout.filter(p=>p.z>0).every(p=>layout.filter(q=>q.z===p.z-1&&Math.abs(p.x-q.x)<1&&Math.abs(p.y-q.y)<1).length>=2));
  assert.equal(new Set(layout.map(p=>[p.x,p.y,p.z].join(':'))).size,layout.length);
  const positions=new Map(layout.map((p,id)=>[[p.x,p.y,p.z].join(':'),board.cells[id]]));
  let longestSameRun=1;
  for(const [id,p] of layout.entries())for(const [dx,dy] of [[1,0],[0,1]]){
    let length=1;
    while(positions.get([p.x+dx*length,p.y+dy*length,p.z].join(':'))===board.cells[id])length++;
    longestSameRun=Math.max(longestSameRun,length);
  }
  assert.ok(longestSameRun<=2,level.id+' no covered same-cat rows');
  const opening=legalPairs(board);
  assert.ok(opening.length>=4&&opening.length<=16,level.id+' opening choices');
  assert.equal(opening.filter(p=>p.path.length===1&&p.path.turns===0).length,0,level.id+' adjacent opening');
  const witnessGame=createGame(level,'ltc-1');
  const goalMoments:number[]=[];
  for(const [index,[a,b]] of stage.witness.entries()){
    witnessGame.select(a);const action=witnessGame.select(b);
    assert.equal(action.kind,'matched');
    if(action.goalAdvanced)goalMoments.push(index+1);
  }
  assert.equal(witnessGame.state.phase,'won');
  if(stage.goal){
    assert.ok(stage.goal.tiles.every(id=>!isExposed(board,id)),level.id+' buried goals');
    assert.equal(witnessGame.state.goalMask,(1<<stage.goal.tiles.length)-1);
    assert.ok(goalMoments.at(-1)!<stage.witness.length,level.id+' goal precedes clear');
    if(stage.goal.kind==='dismantle'){
      for(const p of layout)assert.ok(stage.goal.tiles.filter(id=>Math.abs(layout[id].x-p.x)<=1&&Math.abs(layout[id].y-p.y)<=1).length<=2,
        level.id+' bomb footprint contains at most two stars');
    }
  }
  let runsNeedingReshuffle=0,deadlocks=0,completed=0;
  const strategies:string[]=[];
  for(let trial=0;trial<samples+2;trial++){
    const game=createGame(level,'ltc-'+(trial+2));
    const rng=randomFrom(4281123+level.number*997+trial*31);
    const strategy=trial<samples?'random':trial===samples?'shortest':'reading';
    strategies.push(strategy);
    let goalMask=0;
    for(let step=0;step<stage.witness.length;step++){
      if(game.state.phase==='reshuffling')game.advance(RESHUFFLE_MS);
      const candidates=legalPairs(game.state.board);
      assert.ok(candidates.length,level.id+' recovery options');
      if(strategy==='shortest')candidates.sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
      if(strategy==='reading')candidates.sort((a,b)=>Math.min(layout[a.a].y*6+layout[a.a].x,layout[a.b].y*6+layout[a.b].x)-
        Math.min(layout[b.a].y*6+layout[b.a].x,layout[b.b].y*6+layout[b.b].x));
      const pair=candidates[strategy==='random'?Math.floor(rng()*candidates.length):0];
      game.select(pair.a);const action=game.select(pair.b);assert.equal(action.kind,'matched');
      assert.equal((game.state.goalMask??0)&goalMask,goalMask,level.id+' monotonic goal');
      goalMask=game.state.goalMask??0;
    }
    assert.equal(game.state.phase,'won',level.id+' random route finishes');
    if(stage.goal)assert.equal(goalMask,(1<<stage.goal.tiles.length)-1);
    completed++;
    deadlocks+=game.state.shuffleCount;runsNeedingReshuffle+=Number(game.state.shuffleCount>0);
  }
  return {id:level.id,number:level.number,cards:tileCount(board),minimumMatches:stage.witness.length,
    layers:[0,1,2].map(z=>layout.filter(p=>p.z===z).length),timeLimitMs:level.timeLimitMs,
    secondsPerPair:level.timeLimitMs!/1000/stage.witness.length,openingPairs:opening.length,longestSameRun,
    covered:layout.filter((_,id)=>!isExposed(board,id)).length,goal:stage.goal??null,goalMoments,
    geometryHash:createHash('sha256').update(boardSilhouette(board)).digest('hex'),
    contentHash:createHash('sha256').update(JSON.stringify({board,timeLimitMs:level.timeLimitMs,goal:stage.goal??null})).digest('hex'),
    strategies: {random:samples,shortest:1,reading:1},completed,runsNeedingReshuffle,deadlocks,
    sampledDeadlockRate:runsNeedingReshuffle/(samples+2)};
}

export function checkJourney(samples=50){
  assert.equal(journeyLevels.length,JOURNEY_COUNT);
  const shapes=new Set(campaignLevels.map(level=>boardSilhouette(level.stages[0].board)));
  const rows=journeyLevels.map((level,index)=>{
    assert.equal(level.id,'journey-'+(index+1));assert.equal(level.number,73+index);
    assert.ok(level.chapter>=1&&level.chapter<=6);
    const silhouette=boardSilhouette(level.stages[0].board);
    assert.equal(shapes.has(silhouette),false,level.id+' distinct from all existing layouts');shapes.add(silhouette);
    return checkJourneyLevel(level,samples);
  });
  for(let i=1;i<rows.length;i++)assert.ok(rows[i].secondsPerPair<rows[i-1].secondsPerPair,'gradually tighter timer per pair');
  assert.ok(rows[0].secondsPerPair>=campaignLevels[71].timeLimitMs!/1000/campaignLevels[71].stages[0].witness.length,'entry not suddenly tighter');
  assert.deepEqual([...new Set(journeyLevels.flatMap(l=>l.stages[0].goal?[l.stages[0].goal.kind]:[]))].sort(),['collect','dismantle','reveal']);
  assert.ok(journeyLevels.filter(l=>l.stages[0].goal).length<journeyLevels.length/2);
  const maximumSampledDeadlockRate=Math.max(...rows.map(r=>r.sampledDeadlockRate));
  const maximumAdjacentDeadlockRateChange=Math.max(...rows.slice(1).map((r,i)=>Math.abs(r.sampledDeadlockRate-rows[i].sampledDeadlockRate)));
  return {kind:'journey-offline-witness-and-playout',seed:4281123,passed:maximumSampledDeadlockRate<=.30&&maximumAdjacentDeadlockRateChange<=.25,levels:rows.length,
    scope:'完整清盘见证与每关50种独立确定种子随机策略、短路线、读序策略；非所有可达状态穷举，不测量真人时长。',
    completedRuns:rows.reduce((sum,r)=>sum+r.completed,0),uniqueNewShapes:rows.length,mirroredRepeats:0,
    longestRepeatedShapeRun:1,limits:{maximumSampledDeadlockRate:.30,maximumAdjacentDeadlockRateChange:.25},
    maximumSampledDeadlockRate,maximumAdjacentDeadlockRateChange,rows};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const report=checkJourney(),path=new URL('../artifacts/journey/level-metrics.json',import.meta.url);
  if(process.argv.includes('--write')){
    await mkdir(new URL('../artifacts/journey/',import.meta.url),{recursive:true});
    await writeFile(path,JSON.stringify(report,null,2)+'\n');
  }else assert.deepEqual(report,JSON.parse(await readFile(path,'utf8')));
  console.log(JSON.stringify({...report,rows:undefined}));
  assert.equal(report.passed,true,'journey deadlock pacing gate');
}
