import test from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {legalPairs} from '../src/core/board.ts';
import {createGame} from '../src/core/game.ts';
import {travelId} from '../src/core/itinerary.ts';
import {nextWaypoint,waypointAt,waypointStep} from '../src/core/waypoint.ts';
import type {CatId} from '../src/core/types.ts';
import {freshProgress,loadProgress,validateRun} from '../src/platform/store.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {waypointHint} from '../src/render/waypoint.ts';

function start(n:number,id:CatId=0){
  const g=createGame(getLevel(travelId(n))!,'ltc-'+n);
  g.state.companionAtStart=id;
  return g;
}
function pair(g:ReturnType<typeof start>,a:number,b:number){
  g.select(a);assert.equal(g.select(b).kind,'matched');
  return g.state.waypoint;
}

test('同盘先开右扣，下一手可扣紧也可放弃，提示和暂停续局不代替第二手',()=>{
  assert.deepEqual([140,141,145,150,155,160,1000,1005].map(waypointAt),[0,0,1,2,3,4,4,0]);
  const g=start(145),s=g.state;
  assert.equal(waypointHint(145,s,legalPairs(s.board)),undefined);
  assert.equal(pair(g,74,81),2);
  assert.match(waypointHint(145,s,legalPairs(s.board))!,/接一张左牌，横距更长/);
  g.hint();g.pause();
  validateRun(g.snapshot());
  const other=createGame(getLevel('trip-145')!,s.runId,g.snapshot());
  other.resume();g.resume();
  assert.equal(pair(g,79,80),4);
  assert.equal(pair(other,80,85),undefined);
  assert.equal(s.matchCount,other.state.matchCount);
  assert.equal(waypointHint(145,s,[]),undefined);
  assert.equal(pair(g,40,43),4);
  for(const n of [145,146,160]){
    const bad=start(n).snapshot();
    bad.waypoint=7;
    assert.throws(()=>validateRun(bad));
  }
});

test('两种道具都不会代替接扣，也不会弄丢已经打开的扣',()=>{
  for(const tool of ['bomb','cat-clear'] as const){
    const g=start(155);
    assert.equal(pair(g,78,85),2);
    assert.equal(g.useTool(tool,43).kind,'tool');
    assert.equal(g.state.waypoint,2);
  }
});

test('第十关先看同伴，组合关先看机关、再看同伴，选错仍消牌',()=>{
  assert.equal(pair(start(150,0),74,84),1);
  assert.equal(pair(start(150,3),74,84),undefined);
  const orange=start(155),ink=start(155,2);
  for(const g of [orange,ink])assert.equal(pair(g,78,85),2);
  assert.equal(pair(orange,77,80),4);
  assert.equal(pair(ink,77,80),undefined);
  assert.deepEqual(orange.state.board.cells,ink.state.board.cells);
});

test('旧档回访补扣，清盘存档失败不记奖，重试只记一次，站尾只用纪念物',()=>{
  const p=freshProgress();
  p.growth.cleared=72;p.growth.journeyCleared=68;p.growth.voyage=20;p.sequence=160;
  p.owned=[0,1,2,3,4,5,6,7];
  for(let i=1;i<=160;i++)p.records[travelId(i)]={score:5300,stars:3,clears:1,lastRunId:'ltc-'+i};
  let raw=JSON.stringify(p),denied=false;
  const storage={read:()=>raw,write:(s:string)=>{if(denied)throw Error();raw=s;}};
  const host={storage,wallTime:()=>1770000000000,sound(){}} as unknown as Host;
  const app=createProduct({} as CanvasRenderingContext2D,host);
  app.activate('level:trip-145');
  let clock=0;
  for(let i=0;i<50&&app.state().screen==='game';i++){
    if(app.state().run!.phase==='reshuffling')app.advance(clock+=650);
    for(let t=0;t<20;t++)app.advance(clock+=160);
    const s=app.state().run!;
    const pairs=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    const q=pairs.find(t=>waypointStep({waypoint:nextWaypoint(145,s,t)})>waypointStep(s))??pairs[0];
    app.activate('tile-'+q.a);
    if(s.board.cells.filter(v=>v!==null).length===2)denied=true;
    app.activate('tile-'+q.b);
  }
  assert.equal(app.state().screen,'save-error');
  assert.equal(loadProgress(storage).progress.records['trip-145'].waypoint,undefined);
  denied=false;app.activate('retry-save');
  assert.equal(app.state().screen,'result');
  const loaded=loadProgress(storage),record=loaded.progress.records['trip-145'];
  assert.ok(loaded.ok);assert.equal(loaded.progress.growth.voyage,20);
  assert.equal(record.clears,2);assert.equal(record.waypoint,true);
  p.records['trip-160'].waypoint=true;
  assert.equal(loadProgress({read:()=>JSON.stringify(p),write(){}}).ok,false);
});
