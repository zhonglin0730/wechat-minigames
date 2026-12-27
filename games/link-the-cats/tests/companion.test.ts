import test from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';
import {legalPairs} from '../src/core/board.ts';
import {actionCat,companionCues,reactionTrigger} from '../src/render/cat-acting.ts';
import {stageFrame,sceneArt} from '../src/render/courtyard.ts';
import {roomKeys} from '../src/platform/assets.ts';
import type {Art} from '../src/render/types.ts';

function fixture(n=4){
  const level=getLevel(String(n))!,game=createGame(level,'ltc-1');
  const pair=(i:number)=>{
    const [a,b]=level.stages[0].witness[i];
    game.select(a);return game.select(b);
  };
  return {game,pair,state:game.state};
}
test('companion reacts to a real chain and a lift, without extending the combo or persisting the pose',()=>{
  const {game,state,pair}=fixture(),c=companionCues();
  const first=pair(0);
  assert.equal(reactionTrigger(2,first,state,0,Infinity),true);
  assert.equal(reactionTrigger(0,first,state,0,0),false);
  c.signal(0,state,first);c.signal(0,state,pair(1));
  assert.equal(c.pose(0,state),undefined);
  const third=pair(2),before=game.snapshot();
  c.signal(0,state,third);
  assert.equal(c.pose(0,state)?.t,0);
  assert.equal(c.pose(2,state),undefined);
  assert.deepEqual(game.snapshot(),before);
  assert.equal(reactionTrigger(5,third,state,0,1550),true);
  assert.equal(reactionTrigger(5,third,state,0,1551),false);
  game.advance(800);assert.equal(c.pose(0,state),undefined);
});
test('a second failed route gets one reaction and resuming clears the counter',()=>{
  const {state}=fixture(),c=companionCues();
  const miss=()=>c.signal(4,state,{kind:'blocked',a:0,b:26});
  miss();assert.equal(c.pose(4,state),undefined);
  c.reset();miss();assert.equal(c.pose(4,state),undefined);
  miss();assert.equal(c.pose(4,state)?.t,0);
  c.reset();assert.equal(c.pose(4,state),undefined);
});
test('第 4 关同款连挡两次，团团翻肚皮，改选的牌仍可立即连通',()=>{
  const {game,state}=fixture(),c=companionCues();
  function tap(i:number){
    const result=game.select(i,true,4);
    c.signal(4,state,result);
    game.advance(91);
    return result.kind;
  }
  assert.equal(tap(0),'selected');
  assert.equal(tap(26),'blocked');
  assert.equal(c.pose(4,state),undefined);
  assert.equal(tap(26),'selected');
  assert.equal(state.selected,26);
  assert.ok(c.pose(4,state));
  assert.equal(tap(24),'matched');
  assert.equal(state.matchCount,1);
  assert.equal(state.combo,1);
  assert.equal(state.hintsUsed[0],false);
});
test('flower waits for active play, looks towards an exposed pair, spends no hint and does not auto-play',()=>{
  const {state,game,pair}=fixture(8),c=companionCues();
  c.look(state);game.advance(8999);c.look(state);
  assert.equal(c.pose(1,state),undefined);
  game.advance(1);
  const before=game.snapshot(),{a,b}=legalPairs(state.board)[0];
  c.look(state);
  assert.equal(c.pose(1,state)?.aim,(state.board.layout![a].x+state.board.layout![b].x+1)/2/state.board.cols);
  assert.deepEqual(game.snapshot(),before);
  c.signal(1,state,pair(0));assert.equal(c.pose(1,state),undefined);
  game.advance(8999);c.look(state);
  assert.equal(c.pose(1,state),undefined);
  game.advance(1);c.look(state);assert.equal(c.pose(1,state)?.t,0);
});
test('八只陪伴猫在等候时各自回应，不消牌、不扣提示，不把动作写入进度',()=>{
  for(const id of [0,1,2,3,4,5,6,7] as const){
    const {state,game}=fixture(8),c=companionCues();
    c.look(state,id);game.advance(8999);c.look(state,id);
    assert.equal(c.pose(id,state),undefined);
    game.advance(1);
    const before=game.snapshot();
    c.look(state,id);
    assert.equal(c.pose(id,state)?.t,0);
    assert.deepEqual(game.snapshot(),before);
    game.advance(13999);c.look(state,id);
    assert.equal(c.pose(id,state),undefined);
    game.advance(1);c.look(state,id);
    assert.equal(c.pose(id,state)?.t,0);
    c.reset();assert.equal(c.pose(id,state),undefined);
  }
});
test('six stage illustrations crop without uncovered edges and have a stable paw line',()=>{
  const art=Object.fromEntries(roomKeys.map(key=>[key,{key}])) as unknown as Art;
  assert.equal(new Set(roomKeys).size,6);
  for(const [i,k] of roomKeys.entries())assert.equal(sceneArt(art,'room',i+1),art[k]);
  for(const [w,h] of [[320,568],[390,844],[430,932],[440,900]]){
    const f=stageFrame(w,h);
    assert.ok(f.x<=.01&&f.y<=.01&&f.x+f.w>=w-.01&&f.y+f.h>=h-.01);
    assert.ok(Math.abs(f.y+f.h*.69-h*.681)<9);
  }
});
test('missing action art falls back to the standard cat and reduced motion gives a fixed pose',()=>{
  const rect={x:0,y:0,w:80,h:80},draws:string[]=[];
  const c=new Proxy({},{get:(_,key)=>(...args:unknown[])=>draws.push(String(key)+JSON.stringify(args))}) as CanvasRenderingContext2D;
  assert.equal(actionCat(c,{} as Art,4,rect,.1,false),false);assert.equal(draws.length,0);
  const art={actions:{width:768}} as unknown as Art;
  assert.equal(actionCat(c,art,4,rect,.1,true),true);
  const first=draws.splice(0);
  actionCat(c,art,4,rect,.8,true);
  assert.deepEqual(draws,first);
});
