import test from 'node:test';
import assert from 'node:assert/strict';
import {missesYou,canWarmUp} from '../src/core/suggestions.ts';
import {rememberTouch} from '../src/core/yard.ts';
import {reunionPose} from '../src/render/reunion.ts';
import {createProduct,type Host} from '../src/render/product.ts';
import {freshProgress,loadProgress} from '../src/platform/store.ts';
import type {CatId} from '../src/core/types.ts';

function prior(){
  const p=freshProgress();p.sequence=5;
  p.growth.cleared=5;p.growth.day='2027-02-26';
  for(let n=1;n<=5;n++)p.records[n]={stars:2,score:100,clears:1,lastRunId:'ltc-'+n};
  return p;
}

test('重逢按北京时间跨三天计算，摸过任意一只都算回来过，热身推荐独立',()=>{
  const p=prior();
  assert.equal(missesYou(freshProgress(),'2027-03-01'),false);
  assert.equal(missesYou(p,'2027-02-28'),false);
  assert.equal(missesYou(p,'2027-03-01'),true);
  p.yard=rememberTouch({},3,6,'2027-03-01');
  assert.equal(canWarmUp(p,'2027-03-02'),true);
  assert.equal(missesYou(p,'2027-03-02'),false);
  assert.equal(missesYou(p,'2027-02-22'),false);
  assert.equal(missesYou(p,'2027-03-04'),true);
});

test('保存失败先保留原存档，重试只记一次摸头，直接开局不会等待动画',()=>{
  let deny=true,raw=JSON.stringify(prior());
  const storage={read:()=>raw,write:(s:string)=>{if(deny)throw Error();raw=s;}};
  const boot=()=>createProduct({} as CanvasRenderingContext2D,
    {storage,sound(){},wallTime:()=>Date.parse('2027-03-01T00:01:00+08:00')} as unknown as Host);
  const app=boot();
  app.activate('pet');
  assert.equal(app.state().screen,'save-error');
  assert.equal(raw,JSON.stringify(prior()));
  deny=false;
  app.activate('retry-save');app.activate('pet');
  assert.deepEqual(app.state().progress.yard?.touches?.[0]?.recent,[6]);
  assert.equal(loadProgress(storage).ok,true);
  assert.equal(missesYou(boot().state().progress,'2027-03-01'),false);
  app.activate('start');assert.equal(app.state().run?.levelId,'6');
  raw=JSON.stringify(prior());
  const direct=boot();direct.activate('start');
  assert.deepEqual(direct.state().run,app.state().run);
  assert.equal(direct.state().progress.yard,undefined);
  assert.equal(direct.state().progress.lastBoardDay,'2027-03-01');
  assert.equal(missesYou(boot().state().progress,'2027-03-02'),false);
  assert.equal(missesYou(boot().state().progress,'2027-03-04'),true);
  const p=JSON.parse(raw);
  p.lastBoardDay='2027-02-31';raw=JSON.stringify(p);
  assert.equal(loadProgress(storage).ok,false);
});

test('八只猫动作各不同，减弱动效时醒来直接睁眼，没有位移',()=>{
  const sequences=new Set();
  for(let i=0;i<8;i++){
    const id=i as CatId;
    assert.equal(reunionPose(id,Infinity,0,false).lid,1);
    const still=reunionPose(id,0,2000,true);
    assert.deepEqual([still.dx,still.dy,still.zoom,still.lid],[0,0,0,0]);
    const seq=[180,600,840,1330,1750].map(t=>reunionPose(id,t,0,false));
    sequences.add(JSON.stringify(seq));
    for(const v of seq)assert.ok(v.lid>=0&&v.lid<=1&&Math.abs(v.dx)<=.06&&Math.abs(v.dy)<.09);
  }
  assert.equal(sequences.size,8);
});
