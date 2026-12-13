import test from 'node:test';
import assert from 'node:assert/strict';
import {createProduct,type Host} from '../src/render/product.ts';
import {campaignLevels,journeyLevels,getLevel} from '../src/content/levels.ts';
import {frameGoals,goldCount,photoLevels,photoPair,switchCat} from '../src/core/collection.ts';
import {pawTask} from '../src/core/paw.ts';
import {freshProgress,loadProgress,type Progress} from '../src/platform/store.ts';
import type {CatId} from '../src/core/types.ts';

const challenges=[...campaignLevels,...journeyLevels].filter(l=>pawTask(l));
function save(count=0){
  const p=freshProgress();
  p.growth.cleared=72;p.growth.journeyCleared=68;p.owned=[0,1,2,3,4,5,6,7];p.sequence=1;
  for(const l of challenges.slice(0,count))p.records[l.id]={paw:true,score:2000,stars:2,clears:1,lastRunId:'ltc-1'};
  return p;
}
function valid(p:unknown){return loadProgress({read:()=>JSON.stringify(p),write(){}}).ok;}
function fixture(p:Progress){
  let raw=JSON.stringify(p),denied=false;
  const port={read:()=>raw,write:(value:string)=>{if(denied)throw Error('denied');raw=value;}};
  const host={storage:port,wallTime:()=>1770000000000,sound(){}} as Host;
  const app=createProduct({} as CanvasRenderingContext2D,host);
  const tap=(...ids:string[])=>{for(const id of ids)app.activate(id);};
  return {tap,app,port,deny:(v:boolean)=>{denied=v;}};
}

test('frame unlocks count distinct feats, independent of duplicate-cat paw currency',()=>{
  assert.equal(challenges.length,53);assert.deepEqual(frameGoals,[0,3,18,53]);
  assert.ok(valid(save()));assert.ok(valid({...save(),skin:0}));
  for(const [skin,count] of frameGoals.entries()){
    if(!skin)continue;
    const p=save(count-1);p.growth.paws=500;
    assert.ok(!valid({...p,skin}));
    const f=fixture(p);f.tap('cats','album','style:'+skin);
    assert.equal(f.app.state().progress!.skin,undefined);
    const q=save(count);
    assert.ok(valid({...q,skin}));
    const {tap,app,port}=fixture(q);
    tap('cats','album','style:'+skin);
    assert.equal(app.state().progress!.skin,skin);
    assert.equal(goldCount(app.state().progress!.records),count);
    assert.deepEqual(app.state().progress!.growth,q.growth);
    assert.ok(loadProgress(port).ok);
  }
  assert.ok(!valid({...save(53),skin:4}));
});

test('all six spreads respect milestones, owned cats and two different faces',()=>{
  assert.deepEqual(photoLevels,[84,96,108,120,132,140]);
  for(const [i,n] of photoLevels.entries()){
    const p=save();p.owned=[0,1];p.photos={[i]:[1,0]};
    p.growth.journeyCleared=n-73;assert.ok(!valid(p));
    p.growth.journeyCleared++;assert.ok(valid(p));
    assert.deepEqual(switchCat(p.owned,photoPair(p.owned,p.photos,i),1),[0,1]);
    for(const pair of [[2,1],[1,1],[0],[0,1,0],['0',1]])assert.ok(!valid({...p,photos:{[i]:pair}}));
  }
  for(const k of ['-1','01','6'])assert.ok(!valid({...save(),photos:{[k]:[0,1]}}));
  for(const owned of [[0],[0,4],[0,2,5],[0,1,4,7]] as CatId[][]){
    for(let i=0;i<6;i++){
      const pair=photoPair(owned,undefined,i);
      assert.equal(pair.length,Math.min(owned.length,2));
      assert.ok(pair.every(id=>owned.includes(id)));assert.equal(new Set(pair).size,pair.length);
      if(owned.length<3)continue;
      for(const side of [0,1]){
        let current=pair;
        const seen=new Set();
        for(let j=0;j<owned.length-1;j++){
          current=switchCat(owned,current,side);seen.add(current[side]);
          assert.equal(current[1-side],pair[1-side]);assert.notEqual(current[0],current[1]);
        }
        assert.equal(seen.size,owned.length-1);assert.deepEqual(current,pair);
      }
    }
  }
});

test('changing one print is atomic and replay does not change progress or other spreads',()=>{
  const p=save(18);p.companion=5;p.photos={0:[1,0]};
  const {tap,app,port,deny}=fixture(p);
  tap('cats','album','page:5');const before=port.read();
  deny(true);tap('swap:0');assert.equal(app.state().screen,'save-error');
  assert.equal(port.read(),before);assert.deepEqual(app.state().progress!.photos,p.photos);
  deny(false);tap('retry-save','retry-save');
  assert.equal(app.state().screen,'album');
  assert.deepEqual(app.state().progress!.photos,{0:[1,0],5:[1,0]});
  const saved=port.read();
  tap('album-finale');assert.equal(app.state().screen,'finale');
  tap('finale-back','album-back');assert.equal(app.state().screen,'cats');
  assert.equal(port.read(),saved);assert.equal(app.state().progress!.companion,5);
  const read=loadProgress(port);assert.ok(read.ok);
  assert.deepEqual(read.progress.photos,{0:[1,0],5:[1,0]});
  assert.deepEqual(read.progress.records,p.records);
});

test('missing medal shortcut protects a live board and picks the first unearned feat',()=>{
  const f=fixture(save(2)),{tap,app,port}=f;
  tap('level:25');
  for(const n of getLevel('25')!.stages[0].witness[0])tap('tile-'+n);
  tap('pause','cats','album');const before=port.read();
  tap('album-goal');assert.equal(app.state().screen,'confirm');
  tap('cancel');assert.equal(app.state().screen,'album');
  assert.equal(port.read(),before);
  tap('album-goal','confirm-restart');assert.equal(app.state().run!.levelId,challenges[2].id);
  const full=fixture(save(53));full.tap('cats','album','album-goal');
  assert.equal(full.app.state().screen,'album');
  const newGame=fixture(freshProgress());newGame.tap('cats','album','page:5','swap:0','album-goal','album-finale');
  assert.equal(newGame.app.state().screen,'album');assert.equal(newGame.app.state().progress!.photos,undefined);
});

test('the last pair and retry settle once even when the finale is opened again immediately',()=>{
  const p=save();p.growth.journeyCleared=67;p.owned.pop();
  const {app,tap,port,deny}=fixture(p);
  tap('start');
  const pairs=getLevel('journey-68')!.stages[0].witness;
  for(const [a,b] of pairs.slice(0,-1))tap('tile-'+a,'tile-'+b);
  const [a,b]=pairs.at(-1)!;
  tap('tile-'+a);deny(true);tap('tile-'+b);
  assert.equal(app.state().screen,'save-error');
  assert.equal(app.state().progress!.growth.journeyCleared,67);
  deny(false);tap('retry-save','retry-save');
  assert.equal(app.state().screen,'result');
  const raw=port.read();tap('album','album-finale','finale-back','album-back','next');
  assert.equal(app.state().screen,'room');assert.equal(port.read(),raw);
  const end=loadProgress(port);assert.ok(end.ok);
  assert.equal(end.progress.growth.journeyCleared,68);
  assert.equal(end.progress.records['journey-68'].clears,1);
  assert.equal(end.progress.growth.tickets,1);
  assert.ok(!end.progress.owned.includes(7));
});
