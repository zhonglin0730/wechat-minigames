import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProduct, type Host} from '../src/render/product.ts';
import {campaignLevels, getLevel} from '../src/content/levels.ts';
import {freshProgress,loadProgress, type Progress} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import {threadColor} from '../src/render/game-table.ts';

function fixture(progress=freshProgress(),video?:Host['rewardedVideo'],wallTime=1770000000000){
  let raw=JSON.stringify(progress),deny=false;
  const port={read:()=>raw,write:(value:string)=>{if(deny)throw Error('fixture');raw=value;}};
  const host={storage:port,wallTime:()=>wallTime,sound(){},rewardedVideo:video} as Host;
  return {app:createProduct({} as CanvasRenderingContext2D,host),port,setDenied:(value:boolean)=>{deny=value;}};
}
test('campaign advances via the start and next buttons, saves all 72 clears and opens the final room',()=>{
  const {app,port}=fixture();
  let clock=0;
  app.activate('start');app.advance(clock);
  for(const level of campaignLevels){
    assert.equal(app.state().run!.levelId,level.id);
    for(const stage of level.stages){
      for(const [a,b] of stage.witness){
        app.activate('tile-'+a);app.activate('tile-'+b);
      }
      clock+=800;app.advance(clock);
    }
    assert.equal(app.state().screen,'result');
    assert.equal(app.state().progress!.growth.cleared,level.number);
    app.activate('next');
  }
  assert.equal(app.state().screen,'room');
  const loaded=loadProgress(port);assert.ok(loaded.ok);assert.equal(Object.keys(loaded.progress.records).length,72);
  assert.equal(loaded.progress.growth.tickets,7);
});

test('visiting a room from a replay result returns to that result and its next level',()=>{
  const saved=freshProgress();saved.growth.cleared=28;
  const {app}=fixture(saved);
  app.activate('level:3');
  for(const [a,b] of getLevel('3')!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
  app.activate('curtain-room');app.activate('room-curtain');app.activate('room-back');
  assert.equal(app.state().screen,'result');
  assert.equal(app.state().run!.levelId,'3');
  app.activate('next');assert.equal(app.state().run!.levelId,'4');
});

test('a daily review starting at level 72 goes to its second recommendation and awards one ticket',()=>{
  const saved=freshProgress();saved.growth.cleared=72;
  const {app,port}=fixture(saved,undefined,Date.parse('2026-12-20T12:00:00+08:00'));
  app.activate('start');
  for(const id of ['72','35']){
    assert.equal(app.state().run!.levelId,id);
    assert.equal(app.state().run!.dailyReview,true);
    for(const [a,b] of getLevel(id)!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
    assert.equal(app.state().screen,'result');
    app.activate('next');
  }
  assert.equal(app.state().screen,'home');
  const loaded=loadProgress(port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.growth.tickets,1);
  assert.deepEqual(loaded.progress.growth.dailyLevels,[72,35]);
});
function expired():Progress{
  const p=freshProgress();p.growth.cleared=3;p.sequence=1;p.firstContinueUsed=true;
  p.active=createGame(getLevel('4')!,'ltc-1').snapshot();p.active.phase='timeout';p.active.remainingMs=0;
  return p;
}
const settled=()=>new Promise<void>(resolve=>setImmediate(resolve));
function drawnFixture(progress:Progress){
  let paintedThreads=0;
  const noop=()=>{};
  const ctx=new Proxy({stroke(this:CanvasRenderingContext2D){if(this.strokeStyle===threadColor)paintedThreads++;},
    createLinearGradient:()=>({addColorStop:noop})}, {
    get:(target,key)=>Reflect.get(target,key)??noop,
  }) as unknown as CanvasRenderingContext2D;
  const host={storage:{read:()=>JSON.stringify(progress),write:noop},wallTime:()=>0,sound:noop,
    art:{roomProps:{width:512,height:512},laterRoomProps:{width:800,height:640},heads:{width:512,height:256},materials:{width:1024,height:512},
      courtyard:{width:768,height:1152},windowRoom:{width:768,height:1152},courtyardOrange:{width:646,height:646},
      windowOrange:{width:490,height:490},courtyardCats:{width:1680,height:840},courtyardWordmark:{width:750,height:235},
      courtyardStart:{width:460,height:110}},
    makeSurface:()=>({image:{},ctx})} as unknown as Host;
  const app=createProduct(ctx,host);
  return {app,paintedThreads:()=>paintedThreads};
}

test('quick tile selections keep both completed match threads visible on the next frame',()=>{
  const progress=freshProgress();progress.growth.cleared=3;
  const {app,paintedThreads}=drawnFixture(progress);
  app.activate('level:4');app.draw(0);
  const {witness}=getLevel('4')!.stages[0];
  const center=(id:number)=>{
    const control=app.ui().controls.find(c=>c.id==='tile-'+id)!;
    return [control.x+control.w/2,control.y+control.h/2] as const;
  };
  for(const [move,[a,b]] of witness.slice(0,2).entries()){
    const left=center(a),right=center(b);
    app.pointerDown(1,...left);app.pointerUp(1,...left,move*40+10);
    app.pointerDown(1,...right);app.pointerUp(1,...right,move*40+20);
  }
  app.pointerDown(1,...center(witness[2][0]));app.pointerUp(1,...center(witness[2][0]),62);
  assert.equal(app.state().run?.matchCount,2);
  app.draw(65);
  assert.equal(paintedThreads(),2);
});

test('overlapping tile touches clear the top pair and can immediately target a newly exposed card',()=>{
  const progress=freshProgress();progress.growth.cleared=3;
  const {app}=drawnFixture(progress);
  app.activate('level:4');app.draw(0);
  const [a,b]=getLevel('4')!.stages[0].witness[0];
  const tile=(id:number)=>app.ui().controls.find(c=>c.id==='tile-'+id)!;
  const center=(id:number)=>[tile(id).x+tile(id).w/2,tile(id).y+tile(id).h/2] as const;
  app.pointerDown(1,...center(a));app.pointerDown(2,...center(b));
  app.pointerUp(1,...center(a),10);app.pointerUp(2,...center(b),11);
  assert.equal(app.state().run?.matchCount,1);
  const lower=tile(9),cover=tile(b);
  const x=Math.max(lower.x,cover.x)+4,y=Math.max(lower.y,cover.y)+4;
  app.pointerDown(3,x,y);app.pointerUp(3,x,y,12);
  assert.equal(app.state().run?.selected,9);
});
test('reopening a hinted challenge keeps the board and a cancelled level switch keeps its hint use',()=>{
  const p=freshProgress();p.growth.cleared=4;
  const {app}=fixture(p);
  app.activate('level:4');app.activate('hint');app.activate('pause');app.activate('home');app.activate('levels');
  const original=app.state().run!;
  app.activate('level:3');assert.equal(app.state().screen,'confirm');
  app.activate('cancel');assert.equal(app.state().screen,'levels');
  app.activate('level:4');assert.equal(app.state().screen,'game');
  assert.equal(app.state().run!.runId,original.runId);assert.deepEqual(app.state().run!.hintsUsed,original.hintsUsed);
  app.activate('home');app.activate('levels');app.activate('level:3');app.activate('confirm-restart');
  assert.equal(app.state().run!.levelId,'3');assert.notEqual(app.state().run!.runId,original.runId);
});
test('input crossing the timeout cannot open the old pause control',()=>{
  for(const input of ['touch','keyboard']){
    const p=expired();p.active!.phase='playing';p.active!.remainingMs=40;
    const {app}=drawnFixture(p);
    app.activate('start');app.draw(0);
    const pause=app.ui().controls.find(c=>c.id==='pause')!;
    if(input==='keyboard')app.activateControl('pause',41);
    else{
      app.pointerDown(1,pause.x+10,pause.y+10);
      app.pointerUp(1,pause.x+10,pause.y+10,41);
    }
    assert.equal(app.state().screen,'game');assert.equal(app.state().run!.phase,'timeout');
    app.draw(42);
    assert.ok(app.ui().controls.some(c=>c.id==='continue'));
  }
});
test('closed video prevents same-attempt emergency, unavailable video offers it, completed video grants once',async()=>{
  for(const outcome of ['cancelled','unavailable','completed'] as const){
    let shows=0;
    const {app}=fixture(expired(),async(_placement,shown)=>{
      shows++;if(outcome!=='unavailable')shown();
      return outcome;
    });
    app.activate('start');app.activate('continue');app.activate('continue');await settled();
    app.activate('continue');await settled();
    const p=app.state().progress!;
    assert.equal(shows,1);
    assert.equal(p.active!.continued,outcome!=='cancelled');
    assert.equal(p.growth.continueViews,Number(outcome!=='unavailable'));
    assert.equal(!!p.emergencyDay,outcome==='unavailable');
  }
});
test('rewarded recruitment survives write retry without a second video or consuming a ticket',async()=>{
  const p=freshProgress();p.growth.cleared=3;p.growth.tickets=2;
  let shows=0;
  const f=fixture(p,async(_placement,shown)=>{shows++;shown();f.setDenied(true);return 'completed';});
  f.app.activate('cats');f.app.activate('recruit');f.app.activate('recruit-video');
  await settled();assert.equal(f.app.state().screen,'save-error');
  f.setDenied(false);f.app.activate('retry-save');
  const loaded=loadProgress(f.port);assert.ok(loaded.ok);assert.deepEqual(loaded.progress.owned,[0,2]);
  assert.equal(loaded.progress.growth.tickets,2);assert.equal(loaded.progress.growth.recruitViews,1);assert.equal(shows,1);
});
