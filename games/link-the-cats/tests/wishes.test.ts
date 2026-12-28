import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getLevel,rescues} from '../src/content/levels.ts';
import {createGame,hasBoardTools} from '../src/core/game.ts';
import {legalPairs,randomFrom,tileCount,verifyWitness} from '../src/core/board.ts';
import {costs,earnWish,newWishes} from '../src/core/wishes.ts';
import {freshProgress,loadProgress,validateRun} from '../src/platform/store.ts';
import {createProduct,type Host} from '../src/render/product.ts';

test('长直连、外圈双拐和揭四张均能点亮，配对后至多帮消一次，组合加分可续存',()=>{
  for(const [id,route,kind,combo,extra] of [
    ['8',[44,46,2,41],'lift',undefined,1],
    ['9',[36,40,1,21],'lift','arc',1],
    ['10',[8,15,50,52,40,53,20,54,12,44],'beam','arc',1],
    ['17',[11,20,7,50],'arc',undefined,0],
    ['22',[3,13,10,17],'arc','arc',1],
  ] as const){
    const l=getLevel(id)!,g=createGame(l,'ltc-6');
    const link=(game:typeof g,a:number,b:number,lines=true)=>{
      game.select(a,true);
      return game.select(b,true,0,false,lines);
    };
    for(let i=0;i<route.length-2;i+=2)link(g,route[i],route[i+1]);
    const snapshot=validateRun(g.snapshot());
    assert.equal(snapshot.spark?.kind,kind);
    const plain=createGame(l,'ltc-6',{...snapshot,spark:undefined});
    const live=createGame(l,'ltc-6',snapshot);
    const a=route.at(-2)!,b=route.at(-1)!;
    const hand=link(plain,a,b,false),r=link(live,a,b);
    assert.equal(r.burst?.kind,kind);
    assert.equal(r.burst?.combo,combo);
    assert.equal(Number(!!r.burst?.hit),extra);
    assert.equal(live.state.score-plain.state.score,combo?400:200);
    assert.equal(live.state.matchCount,plain.state.matchCount+extra);
    assert.equal(live.state.combo,plain.state.combo);
    assert.equal(live.rush!.total,extra);
    for(const i of hand.revealed??[])assert.notEqual(live.state.board.cells[i],null);
    assert.equal(live.state.spark,undefined);
    assert.equal(validateRun(live.snapshot()).ignited,true);
    const next=legalPairs(live.state.board)[0];
    assert.equal(link(live,next.a,next.b).kind,'matched');
    assert.equal(live.state.spark,undefined);
  }
});

test('手动点燃时如已进入暴走，只得火花分，不能占用终结技的波次',()=>{
  const g=createGame(getLevel('9')!,'ltc-2');
  for(const i of [36,40])g.select(i,true,0,false,true);
  assert.ok(g.state.spark);
  Object.assign(g.rush!,{rounds:1,skill:undefined,charge:0,cap:8000,until:8000,need:5,steps:0});
  g.select(1,true);
  const lit=g.select(21,true,0,false,true);
  assert.equal(lit.burst?.combo,'arc');
  assert.equal(lit.burst.hit,undefined);
  assert.equal(g.state.matchCount,2);
  assert.equal(g.rush!.total,0);
  assert.equal(g.rush!.steps,1);
  validateRun(g.snapshot());
});

test('三盘营救可提前回家，刷新、再救都不改主线或心愿计数',()=>{
  for(const [i,l] of rescues.entries()){
    const p=freshProgress();p.growth.cleared=l.number;p.wishes={...newWishes(),target:0};
    let raw=JSON.stringify(p);
    const storage={read:()=>raw,write:(data:string)=>{raw=data;}};
    const play=()=>createProduct({} as CanvasRenderingContext2D,{storage,wallTime:()=>1770000000000,sound(){}} as Host);
    const {goal,board,witness}=l.stages[0];
    assert.equal(hasBoardTools(l),false);
    assert.equal(goal?.tiles.length,i+3);
    assert.ok(verifyWitness(board,witness));
    let app=play();
    for(let round=0;round<2;round++){
      app.activate('wishes');app.activate(l.id);
      assert.equal(app.state().run!.levelId,l.id);
      // Seek the ribbons instead of following a full-clear witness to the last tile.
      for(let j=0;j<witness.length;j++){
        const pairs=legalPairs(app.state().run!.board);
        const {a,b}=pairs.find(p=>goal!.tiles.includes(p.a)||goal!.tiles.includes(p.b))??pairs[0];
        app.activate('tile-'+a);app.activate('tile-'+b);
        const run=app.state().run!;
        assert.equal(run.spark,undefined);
        assert.ok(loadProgress(storage).ok);
        if(run.phase==='won')break;
        if(run.phase==='reshuffling'){app.advance(0);app.advance(700);}
        if(run.matchCount===2){
          assert.throws(()=>validateRun({...run,phase:'won'}));
          app=play();app.activate('start');
          assert.equal(app.state().run!.matchCount,2);
        }
      }
      const s=app.state(),run=s.run!;
      assert.equal(s.screen,'result');
      assert.equal(run.goalMask,(1<<(i+3))-1);
      assert.ok(tileCount(run.board)>0);
      assert.deepEqual(s.progress!.growth,p.growth);
      assert.deepEqual(s.progress!.records,{});
      assert.deepEqual(s.progress!.wishes,{...p.wishes,rescued:1<<i});
      app=play();
    }
    app.activate('start');
    assert.equal(app.state().run!.levelId,String(l.number+1));
  }
});

test('心愿随时换，不回收旧进度，一关只能送一次，旧版存档不用补字段',()=>{
  const w=newWishes();
  assert.equal(earnWish(w,1),undefined);
  let n=0;
  for(const i of [1,0,2]){w.target=i;earnWish(w,++n);}
  for(const i of [0,2,1]){
    w.target=i;
    assert.equal(earnWish(w,1),undefined);
    for(let j=1;j<costs[i];j++)assert.equal(earnWish(w,++n),i);
    assert.equal(w.target,undefined);
  }
  assert.equal(n,35);assert.equal(w.worn,true);
  const p=freshProgress();
  const storage={read:()=>JSON.stringify(p),write(){}};
  assert.ok(loadProgress(storage).ok);
  p.wishes=w;
  assert.ok(!loadProgress(storage).ok);
  for(let i=1;i<=35;i++)p.records[i]={score:1000,clears:1,stars:1,lastRunId:'ltc-'+i};
  assert.ok(loadProgress(storage).ok);
  w.tracks[1][0]=w.tracks[0][0];
  assert.ok(!loadProgress(storage).ok);
});

test('三盘营救的实际帮消不超过四分之一，红结留给玩家，按普通速度都能完成',()=>{
  const averages:number[]=[];
  for(const l of rescues){
    const goal=l.stages[0].goal!;
    let hands=0;
    for(let seed=1;seed<=20;seed++){
      const g=createGame(l,'ltc-'+seed),s=g.state,random=randomFrom(seed);
      let manual=0;
      const check=()=>{
        const helped=s.rush?.total??0;
        assert.equal(s.matchCount,manual+helped);
        assert.ok(helped<=goal.tiles.length&&3*helped<=manual);
      };
      while(s.phase!=='won'&&manual<40){
        const held=goal.tiles.map(i=>s.board.cells[i]);
        for(let i=0;i<9+manual%5;i++){
          g.advance(200);g.assist(0);check();
        }
        assert.equal(s.phase,'playing');
        assert.deepEqual(goal.tiles.map(i=>s.board.cells[i]),held);
        const pairs=legalPairs(s.board);
        const {a,b}=pairs[Math.floor(random()*pairs.length)];
        g.select(a,true);const r=g.select(b,true,0,false,true);
        assert.equal(r.kind,'matched');
        assert.equal(s.spark,undefined);
        manual++;check();
        if(r.shuffled)validateRun(g.snapshot());
      }
      assert.equal(s.phase,'won');
      validateRun(g.snapshot());hands+=manual;
    }
    averages.push(hands/20);
  }
  assert.ok(averages[0]<averages[1]&&averages[1]<averages[2],averages.join(','));
});

test('同一局重复打开结算不会多记心愿，未到第六关不能接营救',()=>{
  let raw=JSON.stringify(freshProgress());
  const storage={read:()=>raw,write:(data:string)=>{raw=data;}};
  const app=createProduct({} as CanvasRenderingContext2D,{storage,wallTime:()=>1770000000000,sound(){}} as Host);
  app.activate('wishes');app.activate('rescue-1');
  assert.equal(app.state().screen,'wishes');
  app.activate('wish-0');app.activate('wish-back');
  for(let round=0;round<2;round++){
    app.activate(round?'level:1':'start');
    for(const [a,b] of getLevel('1')!.stages[0].witness){
      app.activate('tile-'+a);app.activate('tile-'+b);
    }
    assert.equal(app.state().screen,'result');
    app.activate('wishes');app.activate('wish-back');
    assert.equal(app.state().screen,'result');
    assert.deepEqual(app.state().progress?.wishes?.tracks[0],[1]);
    assert.ok(loadProgress(storage).ok);
    app.activate('home');
  }
});
