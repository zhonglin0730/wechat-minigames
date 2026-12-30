import test from 'node:test';
import assert from 'node:assert/strict';
import {freshProgress,loadProgress,localDay,type Progress} from '../src/platform/store.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {travelId} from '../src/core/itinerary.ts';
import {chapter} from '../src/core/chapters.ts';
import {costs,earnWish,newWishes} from '../src/core/wishes.ts';
import {isExposed,isUncovered,legalPairs,randomFrom,verifyWitness} from '../src/core/board.ts';
import {createGame} from '../src/core/game.ts';
import {rescues} from '../src/content/levels.ts';

const start=1770000000000;
function fixture(p:Progress){
  let now=start,raw=JSON.stringify(p),deny=false;
  const storage={read:()=>raw,write:(s:string)=>{if(deny)throw Error('full');raw=s;}};
  const noop=()=>{},gradient=()=>({addColorStop:noop});
  const ctx=new Proxy({measureText:(s:string)=>({width:s.length*12}),
    createRadialGradient:gradient,createLinearGradient:gradient},
    {get:(v,k)=>Reflect.get(v,k)??noop}) as unknown as CanvasRenderingContext2D;
  const host={storage,wallTime:()=>now,sound(){},makeSurface:()=>({image:{},ctx}),
    art:{materials:{width:512,height:256},heads:{width:512,height:256}}} as unknown as Host;
  const boot=()=>createProduct(ctx,host);
  return {boot,storage,deny:(v:boolean)=>deny=v,tomorrow:()=>now+=86400000};
}
test('两道不同关卡换来一次邀请，跨日换场景，重复玩和写入失败重试都不增发奖励',()=>{
  const f=fixture(freshProgress()),app=f.boot();
  app.resize(390,844);
  app.activate('wishes');app.activate('wish-day');app.draw(0);
  assert.ok(!app.ui().controls.some(c=>c.id==='day-play'));
  app.activate('wish-back');
  for(let n=1;n<=2;n++){
    app.activate('start');
    for(let i=0;i<16&&app.state().screen==='game';i++){
      const p=legalPairs(app.state().run!.board)[0];
      app.activate('tile-'+p.a);app.activate('tile-'+p.b);
    }
    assert.equal(app.state().screen,'result');
    app.activate('home');
  }
  app.draw(80);
  const invite=app.ui().controls.find(c=>c.id==='wish-day')!;
  assert.ok(invite);
  app.pointerDown(1,invite.x+30,invite.y+20);
  app.pointerUp(1,invite.x+30,invite.y+20,90);
  app.draw(100);
  assert.equal(app.state().screen,'wishes');
  assert.ok(app.ui().controls.some(c=>c.id==='day-play'));
  const before=app.state().progress!.growth;
  f.deny(true);app.activate('day-play');
  assert.equal(app.state().screen,'save-error');
  f.deny(false);app.activate('retry-save');app.activate('day-toy');
  assert.equal(app.state().progress!.wishes?.played,localDay(start));
  assert.ok(loadProgress(f.storage).ok);
  assert.deepEqual(app.state().progress!.growth,before);
  const a=f.boot();a.resize(390,844);a.draw(120);
  assert.ok(!a.ui().controls.some(c=>c.id==='wish-day'));
  f.tomorrow();a.draw(140);
  assert.ok(a.ui().controls.some(c=>c.id==='wish-day'));
  a.activate('wish-day');a.draw(160);
  assert.match(a.ui().feedback!,/0\/2/);
  assert.ok(!a.ui().controls.some(c=>c.id==='day-play'));
  assert.equal(new Set(Array.from({length:7},(_,d)=>chapter(d,false).line)).size,7);
});

test('旧心愿原样保留，远行能攒新玩具，换页、摸玩具不会消耗或重复计算',()=>{
  const p=freshProgress();p.growth.cleared=72;p.growth.journeyCleared=68;p.growth.voyage=24;
  for(let i=1;i<=164;i++)p.records[travelId(i)]={score:2000,stars:3,clears:1,lastRunId:'ltc-'+i};
  p.wishes={tracks:[[1],[],[]],target:0,rescued:7};
  const migrated=loadProgress(fixture(p).storage);
  assert.ok(migrated.ok);
  const w=migrated.progress.wishes!;
  assert.deepEqual(w.tracks,[[1],[],[],[],[],[]]);
  assert.equal(w.target,0);
  let n=104;
  for(let i=3;i<6;i++){
    w.target=i;
    assert.equal(earnWish(w,1),undefined);
    for(let j=0;j<costs[i];j++)assert.equal(earnWish(w,++n),i);
    assert.equal(w.target,undefined);
  }
  assert.equal(n,164);
  const f=fixture(migrated.progress),a=f.boot(),raw=f.storage.read();
  a.activate('wishes');a.activate('wish-more');
  for(const [width,height,top,bottom] of [[320,480,12,12],[320,568,56,34],[390,844,66,34],[1280,800,0,0]]){
    a.resize(width,height,top,bottom);a.draw(1);
    for(const id of ['wish-3','wish-4','wish-5']){
      const b=a.ui().controls.find(c=>c.id===id)!;
      assert.ok(b&&b.h>=44&&b.y>=top&&b.y+b.h<=height-bottom);
      a.activate(id);a.draw(220);
      assert.ok(a.ui().controls.some(c=>c.id==='wish-toy'));
      a.activate('wish-toy');
      assert.equal(a.state().screen,'wishes');
    }
    const controls=a.ui().controls;
    for(const [i,b] of controls.entries())for(const other of controls.slice(i+1)){
      assert.ok(b.y+b.h<=other.y+.01||other.y+other.h<=b.y+.01||b.x+b.w<=other.x+.01||other.x+other.w<=b.x+.01,b.id+' '+other.id);
    }
  }
  assert.equal(f.storage.read(),raw);
  w.tracks[5][0]=1;
  assert.equal(loadProgress(fixture(migrated.progress).storage).ok,false);
});

test('后三处营救的红结被机关锁住，先解机关，完成前不能直接点走',()=>{
  for(const [i,level] of rescues.slice(3).entries()){
    const {board,witness,goal}=level.stages[0],ribbon=goal!.tiles[0];
    assert.equal(board.puzzle!.kind,['sleep','yarn','relay'][i]);
    assert.equal(goal!.tiles.length,6+i);
    assert.ok(isUncovered(board,ribbon));
    assert.ok(!isExposed(board,ribbon));
    assert.ok(verifyWitness(board,witness));
    const p=freshProgress();p.growth.cleared=level.number-1;p.wishes=newWishes();
    const a=fixture(p).boot();
    a.activate('wishes');a.activate('wish-more');a.activate(level.id);
    assert.equal(a.state().screen,'wishes');
    p.growth.cleared++;
    const b=fixture(p).boot();b.resize(320,568);b.activate('wishes');b.activate('wish-more');b.activate(level.id);
    b.draw(0);
    assert.match(b.ui().feedback!,/红结 0 \/ [678]/);
    assert.match(b.ui().feedback!,/配完红结救出小猫/);
  }
});

test('营救慢慢找牌也可解，快手仍要自己解结，随机路线始终遵守四分之一上限',()=>{
  for(const l of rescues.slice(3))for(const ms of [3200,4800,6000,7500]){
    let wins=0;
    for(let seed=1;seed<=10;seed++){
      const g=createGame(l,'ltc-'+seed),s=g.state,r=randomFrom(seed),tiles=l.stages[0].goal!.tiles;
      let hands=0;
      while(s.phase!=='won'&&s.phase!=='timeout'&&hands<48){
        if(s.phase==='reshuffling')g.advance(800);
        let left=Math.round(ms*(.65+r()*.7));
        const held=tiles.map(i=>s.board.cells[i]);
        while(left>0&&s.phase==='playing'){
          const dt=Math.min(left,160);g.advance(dt);g.assist(0);left-=dt;
        }
        assert.deepEqual(tiles.map(i=>s.board.cells[i]),held);
        if(!s.remainingMs)break;
        const pairs=legalPairs(s.board),pair=pairs[Math.floor(r()*pairs.length)];
        g.select(pair.a,true);
        assert.equal(g.select(pair.b,true,0,false,true).kind,'matched');
        hands++;
        assert.ok((s.rush?.total??0)*3<=hands);
      }
      if(s.phase==='won')wins++;
    }
    assert.ok(wins>=(ms===7500?5:9),l.id+' '+ms+' '+wins);
  }
});
