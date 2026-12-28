import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {hasLinkFrom,isExposed,legalPairs} from '../src/core/board.ts';
import {createGame} from '../src/core/game.ts';
import {finishPairs} from '../src/core/finisher.ts';
import {bestBond,bond,orangeBond,type Habit} from '../src/core/orange.ts';
import {freshProgress,loadProgress,type Progress} from '../src/platform/store.ts';

test('小橘十段成长按每关最好成绩补差，旧通关不猜归属，只认小橘已留的回忆',()=>{
  assert.deepEqual([0,19,20,79,80,179,180,349,350,999].map(n=>bond(n).tier),[1,1,2,2,3,3,4,4,5,9]);
  assert.equal(bond(999).xp,999);
  const p=freshProgress();
  p.records['1']={clears:8,score:1200,stars:3,lastRunId:'ltc-1'};
  assert.equal(orangeBond(p).xp,0);
  p.memories={0:{readyMask:7,savedMask:3},1:{readyMask:7,savedMask:7}};
  assert.equal(orangeBond(p).xp,8);
  const s=createGame(getLevel('1')!,'ltc-2').state;
  s.companionAtStart=0;
  assert.equal(bestBond(undefined,s,false),undefined);
  s.phase='won';
  const first=bestBond(undefined,s,false);
  assert.equal(first,10);
  assert.equal(bestBond(first,s,false),10);
  s.peakCombo=8;s.orangeFull=true;s.paw=true;
  p.records['1'].orange=bestBond(first,s,true);
  assert.equal(orangeBond(p).xp,25);
  assert.equal(bestBond(17,s,false),17);
  s.companionAtStart=1;
  assert.equal(bestBond(10,s,true),10);
  delete s.companionAtStart;
  assert.equal(bestBond(undefined,s,true),undefined);
});

test('小橘成长存档拒绝越级装备、冒领爪印和非法亲密度',()=>{
  const p=freshProgress();
  const load=(extra:Partial<Progress>)=>loadProgress({read:()=>JSON.stringify({...p,...extra}),write(){}});
  for(const extra of [{hideBell:true},{orangeWay:'peel' as const},{pawPrint:true as const}])assert.equal(load(extra).ok,false);
  for(const orange of [0,9,10.5,18,999]){
    p.records['1']={clears:1,score:0,stars:1,lastRunId:'ltc-1',orange};
    assert.equal(load({}).ok,false);
  }
});

function firstRush(id:string){
  const level=getLevel(id)!;
  const game=createGame(level,'ltc-1');
  game.state.companionAtStart=0;
  for(const [a,b] of level.stages[0].witness){
    if(game.rush?.until)break;
    game.select(a,true);game.select(b,true);
  }
  assert.ok(game.rush?.until);
  return {level,snapshot:game.snapshot()};
}

test('第 70 关相同起点，两种习惯分别优先拆层、留下可接的牌，玩家锁定优先',()=>{
  const {level,snapshot}=firstRush('70');
  function strike(way?:Habit,hold=false){
    const game=createGame(level,'ltc-1',snapshot);
    game.advance(950);game.assist(0,undefined,way);
    assert.ok(game.aim);
    const {a}=game.aim;
    if(hold)game.select(a,true);
    game.advance(360);
    const hit=game.assist(0,undefined,way);
    if(hold){
      assert.equal(game.state.selected,a);
      assert.equal(game.state.board.cells[a],snapshot.board.cells[a]);
      assert.equal(hit,undefined);
      return;
    }
    assert.ok(hit?.assist);
    assert.equal(game.rush!.total,1);
    assert.ok(legalPairs(game.state.board).length>0);
    const tiles=hit.revealed??[];
    return [tiles.length,tiles.length>0&&hasLinkFrom(game.state.board,tiles)];
  }
  assert.deepEqual(strike(),[0,false]);
  assert.deepEqual(strike('peel'),[2,false]);
  assert.deepEqual(strike('relay'),[2,true]);
  strike('peel',true);strike('relay',true);
});

test('第 15 关千爪乱舞第二扑追击首扑新揭的牌，沿用同一帮消上限',()=>{
  const {level,snapshot}=firstRush('15');
  const jump=(mastered:boolean)=>finishPairs(structuredClone(snapshot.board),level,0,2,false,[],mastered);
  const base=jump(false),dance=jump(true);
  assert.equal(base.length,2);assert.equal(dance.length,2);
  assert.deepEqual(base[0],dance[0]);
  const fresh=({a,b}:{a:number;b:number})=>[a,b].some(i=>!isExposed(snapshot.board,i));
  assert.equal(fresh(base[1]),false);
  assert.equal(fresh(dance[1]),true);
});
