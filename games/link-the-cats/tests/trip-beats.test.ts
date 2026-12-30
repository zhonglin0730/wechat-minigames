import assert from 'node:assert/strict';
import test from 'node:test';
import {getLevel} from '../src/content/levels.ts';
import {travelId,tripBeat,voyageLevel} from '../src/content/voyage.ts';
import {createGame} from '../src/core/game.ts';
import {firstStop,stationCount} from '../src/core/itinerary.ts';
import {freshProgress,levelForRun,loadProgress,validateRun} from '../src/platform/store.ts';
import {createProduct,type Host} from '../src/render/product.ts';

test('每站只有六个普通格换盘，三段对数分明，特殊关沿用原盘原时限',()=>{
  const roofs=new Set<string>();
  for(let page=0;page<stationCount;page++){
    const start=firstStop(page);
    for(let slot=1;slot<=20;slot++){
      const n=start+slot-1,id=travelId(n);
      const beat=[1,11].includes(slot)?1:[3,13].includes(slot)?2:[9,19].includes(slot)?3:0;
      assert.equal(tripBeat(n),beat);
      const old=voyageLevel(id,true)!,level=getLevel(id)!;
      assert.equal(old.tripPace,undefined);
      if(!beat){assert.deepEqual(old,level);continue;}
      assert.equal(level.tripPace,1);
      assert.ok(level.timeLimitMs!<=old.timeLimitMs!);
      const pairs=level.stages[0].witness.length;
      assert.ok(pairs>=[0,30,36,42][beat]&&pairs<=[0,33,38,44][beat]);
      assert.equal(Math.max(...level.stages[0].board.layout!.map(tile=>tile.z)),beat===3?3:2);
      if(beat===3){
        const {board,witness}=level.stages[0],top=board.layout!.filter(tile=>tile.z===3);
        const [a,b]=witness[0];
        roofs.add(top.map(p=>p.x+','+(p.y-top[0].y)).join('/')+'@'+(b-a));
      }
    }
  }
  assert.equal(roofs.size,12);
});

test('第 143 关同盘两种首手，揭出三张或暂时不揭，原有计时和步数完全相同',()=>{
  const level=getLevel('trip-143')!;
  const run=(a:number,b:number)=>{
    const game=createGame(level,'ltc-143');
    game.advance(4800);game.select(a);
    const r=game.select(b);
    assert.equal(r.kind,'matched');
    assert.equal(game.state.matchCount,1);
    assert.equal(game.state.remainingMs,level.timeLimitMs!-4800);
    return r.revealed??[];
  };
  assert.deepEqual(run(72,82),[44,48,63]);
  assert.deepEqual(run(75,86),[]);
});

test('旧存盘按原解读回并走完，新旧盘切换不串版也不接受伪造标记',()=>{
  for(const [n,count,clock,first,second] of [[141,39,280,72,77],[143,40,280,72,82],[149,44,280,76,89],[999,41,255,72,82]]){
    const id=travelId(n),original=voyageLevel(id,true)!,witness=original.stages[0].witness;
    assert.equal(witness.length,count);assert.equal(original.timeLimitMs,clock*1000);
    assert.deepEqual(witness[0],[first,second]);
    const g=createGame(original,'ltc-'+n);
    g.advance(1220);g.select(first);g.select(second);g.pause();
    const saved=g.snapshot();
    const current=createGame(getLevel(id)!,'ltc-'+n).snapshot();
    assert.equal(validateRun(current).tripPace,1);
    assert.throws(()=>validateRun({...saved,tripPace:1}));
    assert.throws(()=>validateRun({...current,tripPace:undefined}));
    assert.throws(()=>validateRun({...current,tripPace:2}));
    const loaded=validateRun(saved);
    const game=createGame(levelForRun(loaded)!,loaded.runId,loaded);
    game.resume();
    assert.equal(game.state.remainingMs,clock*1000-1220);
    for(const [a,b] of witness.slice(1)){
      game.select(a);assert.equal(game.select(b).kind,'matched');
    }
    assert.equal(game.state.phase,'won');validateRun(game.snapshot());
    assert.equal(getLevel(id)!.tripPace,1);
  }
});

test('远行旧档继续只恢复原牌局，主动重开后才采用新节奏',()=>{
  const p=freshProgress();
  p.growth.cleared=72;p.growth.journeyCleared=68;p.sequence=141;
  p.owned=[0,1,2,3,4,5,6,7];
  for(let n=1;n<=140;n++)p.records[travelId(n)]={score:5300,stars:3,clears:1,lastRunId:'ltc-'+n};
  const before=createGame(voyageLevel('trip-141',true)!,'ltc-141');
  before.advance(3200);before.select(72);before.select(77);
  p.active=before.snapshot();
  let raw=JSON.stringify(p);
  const storage={read:()=>raw,write:(value:string)=>{raw=value;}};
  const app=createProduct({} as CanvasRenderingContext2D,{storage,sound(){},wallTime:()=>1770000000000} as unknown as Host);
  app.activate('start');
  assert.deepEqual(app.state().run?.board,p.active.board);
  assert.equal(app.state().run?.remainingMs,276800);
  app.activate('pause');app.activate('restart');app.activate('confirm-restart');
  const after=loadProgress(storage);
  assert.ok(after.ok);
  assert.equal(after.progress.active?.tripPace,1);
  assert.equal(after.progress.active?.remainingMs,getLevel('trip-141')!.timeLimitMs);
  assert.equal(after.progress.active?.matchCount,0);
});
