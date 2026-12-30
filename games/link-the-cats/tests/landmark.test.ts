import test from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {legalPairs} from '../src/core/board.ts';
import {createGame} from '../src/core/game.ts';
import {fitsMove,landmarkAt,landmarkStep,keepsakeLevel,keepsakes,latestKeepsake} from '../src/core/landmark.ts';
import {firstStop,lastStop,stationCount,travelId} from '../src/core/itinerary.ts';
import type {RunState} from '../src/core/types.ts';
import {freshProgress,loadProgress,validateRun} from '../src/platform/store.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {landmarkHint} from '../src/render/landmark.ts';

function next(s:RunState,n:number,target:boolean){
  const t=landmarkAt(n)!;
  const rule=landmarkStep(t,s.landmark??0);
  const pairs=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
  return target?pairs.find(p=>fitsMove(s.board,rule,p.a,p.b,p.path.turns))??pairs[0]:pairs[0];
}
function play(n:number,target:boolean){
  const l=getLevel(travelId(n))!,g=createGame(l,'ltc-'+n),s=g.state;
  for(let i=0;i<50&&s.phase!=='won';i++){
    if(s.phase==='reshuffling')g.advance(600);
    const p=next(s,n,target);
    assert.ok(p);
    g.select(p.a);g.select(p.b);
    if(i===4)validateRun(g.snapshot());
  }
  assert.equal(s.phase,'won');
  assert.equal(s.matchCount,l.stages[0].witness.length);
  return s;
}
test('43 站的练习和代表关都能以手消走完，短线可正常清盘但会漏掉部分纪念物',()=>{
  const codes=new Set<number>();
  assert.equal(new Set(keepsakes).size,stationCount);
  let incidental=0,count=0;
  for(let n=1;n<=lastStop;n++){
    const t=landmarkAt(n);
    if(!t)continue;
    count++;
    assert.ok(n>=firstStop(0)&&[0,8,16].includes(t.slot));
    const s=play(n,true);
    assert.equal(s.landmark,t.steps,'第 '+n+' 关');
    if(!t.slot){
      assert.equal(n,keepsakeLevel(t.page));
      codes.add(t.first*10+t.second);
      const ordinary=play(n,false);
      assert.equal(ordinary.matchCount,s.matchCount);
      if(ordinary.landmark===t.steps)incidental++;
      if(n===160)assert.notEqual(ordinary.landmark,t.steps);
    }
  }
  assert.equal(codes.size,stationCount);
  assert.equal(count,stationCount*3);
  assert.ok(incidental>0&&incidental<stationCount);
});

test('选牌、提示、暂停和读档不代替手消，剩余路线和已完成步骤一致',()=>{
  const l=getLevel('trip-160')!,t=landmarkAt(160)!;
  const g=createGame(l,'ltc-160'),s=g.state;
  assert.match(landmarkHint(t,s,legalPairs(s.board)),/撒网›收网›收网›撒网/);
  const p=next(s,160,true);
  g.select(p.a);assert.equal(s.landmark,undefined);
  g.select(p.b);assert.equal(s.landmark,1);
  g.hint();g.pause();
  const back=createGame(l,s.runId,g.snapshot());
  back.resume();assert.equal(back.state.landmark,1);
  const invalid=g.snapshot();invalid.landmark=4;
  assert.throws(()=>validateRun(invalid));
  const wrong=createGame(getLevel('trip-159')!,'ltc-159').snapshot();wrong.landmark=1;
  assert.throws(()=>validateRun(wrong));
});

test('已过站的旧档可重打收集。写入失败不提前发放，重开手账后能看和重温',()=>{
  const p=freshProgress();
  p.growth.cleared=72;p.growth.journeyCleared=68;p.growth.voyage=20;p.sequence=160;
  p.owned=[0,1,2,3,4,5,6,7];
  for(let i=1;i<=160;i++)p.records[travelId(i)]={score:5300,stars:3,clears:1,lastRunId:'ltc-'+i};
  let raw=JSON.stringify(p),denied=false;
  const storage={read:()=>raw,write:(s:string)=>{if(denied)throw Error();raw=s;}};
  const noop=()=>{};
  const ctx=new Proxy({measureText:(s:string)=>({width:s.length*12}),createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},
    {get:(v,k)=>Reflect.get(v,k)??noop}) as unknown as CanvasRenderingContext2D;
  const host={storage,wallTime:()=>1770000000000,sound(){},art:{materials:{width:512,height:256},heads:{width:512,height:256}}} as unknown as Host;
  host.makeSurface=()=>({image:{} as CanvasImageSource,ctx});
  function open(width:number,height:number){
    const a=createProduct(ctx,host);
    a.resize(width,height);a.activate('levels');a.activate('trip-prev');a.draw(0);
    assert.equal(a.ui().controls.filter(c=>c.id.startsWith('level:')).length,20);
    a.activate('trip-pin');a.draw(1);
    assert.ok(a.ui().controls.some(c=>c.id==='level:trip-160'&&!c.disabled));
    return a;
  }
  const app=open(320,480);
  app.activate('level:trip-160');
  let clock=0;
  for(let i=0;i<50&&app.state().screen==='game';i++){
    if(app.state().run!.phase==='reshuffling')app.advance(clock+=650);
    const run=app.state().run!,pair=next(run,160,true);
    app.activate('tile-'+pair.a);
    if(run.board.cells.filter(v=>v!==null).length===2)denied=true;
    app.activate('tile-'+pair.b);
  }
  assert.equal(app.state().screen,'save-error');
  assert.equal(latestKeepsake(loadProgress(storage).progress.records),undefined);
  denied=false;app.activate('retry-save');
  assert.equal(app.state().screen,'result');
  const loaded=loadProgress(storage);
  assert.ok(loaded.ok);assert.equal(latestKeepsake(loaded.progress.records),0);
  assert.equal(loaded.progress.growth.voyage,20);
  for(const size of [[320,568],[390,844],[1280,800]]){
    const book=open(size[0],size[1]);
    assert.match(book.ui().controls.find(c=>c.id==='level:trip-160')!.label,/重温/);
  }
  p.records['trip-148'].keepsake=true;
  assert.equal(loadProgress({read:()=>JSON.stringify(p),write(){}}).ok,false);
});
