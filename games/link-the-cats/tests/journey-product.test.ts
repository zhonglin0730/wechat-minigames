import test from 'node:test';
import assert from 'node:assert/strict';
import {createProduct,type Host} from '../src/render/product.ts';
import {campaignLevels,journeyLevels,getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {freshProgress,loadProgress,type Progress} from '../src/platform/store.ts';
import {availableCats,totalCleared} from '../src/core/growth.ts';

function fixture(progress:Progress,deny=false){
  let raw=JSON.stringify(progress);
  const port={read:()=>raw,write:(value:string)=>{if(deny)throw Error('write denied');raw=value;}};
  const host={storage:port,wallTime:()=>1770000000000,sound(){}} as Host;
  return {app:createProduct({} as CanvasRenderingContext2D,host),port,allow:()=>{deny=false;},deny:()=>{deny=true;}};
}
function clear(app:ReturnType<typeof createProduct>,id:string){
  for(const [a,b] of getLevel(id)!.stages[0].witness){app.activate('tile-'+a);app.activate('tile-'+b);}
  assert.equal(app.state().screen,'result');
}

test('the original ending leads to 68 permanent new boards and all four later cat milestones',()=>{
  const saved=freshProgress();saved.growth.cleared=71;
  const {app,port}=fixture(saved);
  app.activate('start');clear(app,'72');
  app.activate('next');assert.equal(app.state().screen,'room');
  app.activate('room-back');app.activate('next');
  for(const level of journeyLevels){
    assert.equal(app.state().run?.levelId,level.id);
    assert.equal(app.state().run?.dailyReview,undefined);
    clear(app,level.id);
    assert.equal(app.state().progress!.growth.cleared,72);
    assert.equal(app.state().progress!.growth.journeyCleared,level.number-72);
    if([80,100,120,140].includes(level.number)){
      assert.equal(availableCats(app.state().progress!.growth).length,(level.number-20)/20);
      assert.match(app.ui().feedback!,/可以寻访/);
    }
    app.activate('next');
  }
  assert.equal(app.state().screen,'room');
  const loaded=loadProgress(port);assert.ok(loaded.ok);
  assert.equal(totalCleared(loaded.progress.growth),140);
  assert.equal(Object.keys(loaded.progress.records).length,69);
  assert.equal(campaignLevels.length,72);
});

test('an old ending save starts journey one, while locked or skipped journey entries cannot start',()=>{
  const p=freshProgress();p.growth.cleared=71;
  const locked=fixture(p).app;locked.activate('level:journey-1');assert.equal(locked.state().run,undefined);
  p.growth.cleared=72;
  const open=fixture(p).app;open.activate('level:journey-2');assert.equal(open.state().run,undefined);
  open.activate('start');assert.equal(open.state().run!.levelId,'journey-1');
  open.activate('tile-'+getLevel('journey-1')!.stages[0].witness[0][0]);
  open.activate('tile-'+getLevel('journey-1')!.stages[0].witness[0][1]);
  open.activate('level:4');assert.equal(open.state().screen,'confirm');
  open.activate('cancel');assert.equal(open.state().run!.levelId,'journey-1');
});

test('replaying a journey ticket milestone grants its tickets only once',()=>{
  const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=11;p.sequence=1;
  p.active=createGame(getLevel('journey-12')!,'ltc-1').snapshot();
  const f=fixture(p);f.app.activate('start');
  clear(f.app,'journey-12');
  const earned=f.app.state().progress!.growth.tickets;
  f.app.activate('home');f.app.activate('level:journey-12');clear(f.app,'journey-12');
  assert.equal(f.app.state().progress!.growth.tickets,earned);
});

test('a rejected final save can retry the journey reward without awarding twice',()=>{
  const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=11;p.sequence=1;
  const level=getLevel('journey-12')!;
  p.active=createGame(level,'ltc-1').snapshot();
  const f=fixture(p);f.app.activate('start');
  for(const [a,b] of level.stages[0].witness.slice(0,-1)){f.app.activate('tile-'+a);f.app.activate('tile-'+b);}
  const [a,b]=level.stages[0].witness.at(-1)!;
  f.app.activate('tile-'+a);f.deny();f.app.activate('tile-'+b);
  assert.equal(f.app.state().screen,'save-error');
  assert.equal(f.app.state().progress!.growth.journeyCleared,11);
  f.allow();f.app.activate('retry-save');
  assert.equal(f.app.state().screen,'result');
  assert.equal(f.app.state().progress!.growth.journeyCleared,12);
  assert.equal(f.app.state().progress!.growth.tickets,2);
  f.app.activate('retry-save');
  const loaded=loadProgress(f.port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.growth.tickets,2);
});
