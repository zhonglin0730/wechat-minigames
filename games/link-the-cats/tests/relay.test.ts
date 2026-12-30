import assert from 'node:assert/strict';
import test from 'node:test';
import {getLevel} from '../src/content/levels.ts';
import {legalPairs} from '../src/core/board.ts';
import {COMBO_WINDOW_MS,RELAY_GRACE_MS,relayHeld,createGame,stars} from '../src/core/game.ts';
import {finishName} from '../src/core/tempo.ts';
import type {LinkGame} from '../src/core/types.ts';
import {validateRun} from '../src/platform/store.ts';
import {createWechatSound} from '../src/platform/wechat-audio.ts';

function hand(g:LinkGame,a:number,b:number){
  assert.equal(g.select(a,true).kind,'selected');
  const hit=g.select(b,true);
  assert.equal(hit.kind,'matched');
  return hit;
}

test('微信接力音效复用一个短样本，三档后音高不再爬升',()=>{
  const rates:number[]=[],buffers:Float32Array[]=[];
  const audio={
    createBuffer(_channels:number,length:number){
      const data=new Float32Array(length);
      buffers.push(data);return {getChannelData:()=>data};
    },
    createBufferSource(){
      return {playbackRate:{value:1},connect(){},start(){rates.push(this.playbackRate.value);}};
    },
  };
  const sound=createWechatSound(()=>audio as unknown as AudioContext);
  for(const n of [1,2,3,9])sound.play('relay',n);
  assert.deepEqual(rates.map(n=>Number(n.toFixed(2))),[1,1.14,1.28,1.28]);
  assert.equal(buffers.length,1);
  assert.ok(buffers[0].every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  assert.ok(buffers[0].some(v=>Math.abs(v)>.02));
});

const tea=getLevel('journey-51')!;

function windowRush(gap:number){
  const g=createGame(getLevel('4')!,'ltc-1');
  hand(g,28,29);
  assert.equal(g.rush!.skill,1);
  g.advance(gap);
  hand(g,15,14);
  for(const [a,b] of [[9,21],[3,26],[2,4],[8,20],[5,10]]){
    g.advance(2950);hand(g,a,b);
  }
  assert.equal(g.rush!.skill,undefined);
  assert.equal(g.rush!.until-g.state.elapsedMs,8000);
  return g;
}

test('第 4 关同一副牌，接住绿角再暴走，三秒一对出完整必杀，过期只出小招',()=>{
  const ready=windowRush(3000),plain=windowRush(5087);
  assert.deepEqual(ready.state.board,plain.state.board);
  for(const g of [ready,plain]){
    const full=g===ready;
    assert.equal(!!g.rush!.primed,full);
    const before=g.state.remainingMs;
    g.advance(3000);
    assert.ok(!hand(g,30,31).blast);
    g.pause();
    const saved=validateRun(g.snapshot());
    const restored=createGame(getLevel('4')!,saved.runId,saved);
    restored.resume();restored.advance(3000);
    const hit=hand(restored,1,11);
    assert.ok(hit.blast);
    assert.equal(!!hit.full,full);
    assert.equal(hit.finishes?.length,full?2:1);
    assert.equal(restored.state.remainingMs,before);
    assert.equal(restored.state.matchCount-restored.rush!.total!,9);
    const p=legalPairs(restored.state.board)[0];
    assert.ok(!hand(restored,p.a,p.b).blast);
    restored.advance(2000);
    assert.equal(restored.rush!.primed,undefined);
    validateRun(restored.snapshot());
  }
});

test('第 67 关不追绿角，首轮每三连也攒一格，断连不攒，不多加暴走进度',()=>{
  const start=()=>createGame(getLevel('67')!,'ltc-1');
  const steady=start(),slow=start();
  for(const g of [steady,slow]){
    hand(g,46,86);
    assert.equal(g.rush!.skill,1,'亲手拆星蓄一格');
    g.advance(3000);hand(g,3,49);
    assert.equal(g.rush!.skill,1);
    g.advance(g===steady?3000:COMBO_WINDOW_MS+1);
    const hit=hand(g,4,83);
    assert.ok(!hit.relay&&hit.path!.turns<2&&(hit.revealed?.length??0)<3);
    assert.equal(g.rush!.skill,g===steady?2:1);
    assert.equal(g.state.relayPoints,undefined);
    validateRun(g.snapshot());
  }
  assert.equal(steady.rush!.charge,slow.rush!.charge);
  assert.deepEqual(steady.state.board,slow.state.board);
});

test('必杀蓄力每手最多一格，不跨轮，不升级补扑，也不接受越界存档',()=>{
  const g=createGame(getLevel('4')!,'ltc-1');
  for(const [a,b] of getLevel('4')!.stages[0].witness.slice(0,3))hand(g,a,b);
  assert.equal(g.rush!.skill,2);
  const invalid=g.snapshot();
  invalid.rush!.skill=3;
  assert.throws(()=>validateRun(invalid));
  delete invalid.rush!.skill;
  invalid.rush!.primed=true;
  assert.throws(()=>validateRun(invalid));
  const ready=windowRush(3000);
  ready.advance(4200);hand(ready,30,31);
  ready.advance(4200);
  const hit=hand(ready,1,11);
  assert.ok(hit.blast&&!hit.full);
  assert.equal(hit.finishes?.length,1);
  assert.equal(ready.rush!.primed,undefined);
  assert.equal(ready.rush!.skill,undefined);
});

function teaOpening(){
  const game=createGame(tea,'ltc-1');
  const hit=hand(game,50,62);
  assert.deepEqual(hit.revealed,[4,10]);
  assert.deepEqual(game.state.relay,{tiles:[4,10],chain:0});
  return game;
}

test('第 123 关同一步揭出的两张新牌只奖一棒，接力封顶 300，普通连法不多拿分',()=>{
  const chase=teaOpening(),normal=teaOpening();
  hand(normal,76,86);
  assert.equal(normal.state.score,300);
  assert.equal(normal.state.relayPoints,undefined);
  const route=[[77,4],[49,76],[46,3],[5,83],[58,63]];
  for(const [i,[a,b]] of route.entries()){
    const prior=chase.rush!.skill??0;
    const hit=hand(chase,a,b);
    assert.equal(hit.relay,i+1);
    assert.equal(chase.rush!.skill,prior+1,'接力和三连重合只攒一格');
    assert.equal(chase.state.score,[400,900,1600,2400,3300][i]);
    assert.equal(chase.state.relayPoints,[100,300,600,900,1200][i]);
    validateRun(chase.snapshot());
    if(!i){
      assert.equal(chase.state.remainingMs,normal.state.remainingMs);
      assert.equal(chase.state.combo,normal.state.combo);
      assert.equal(chase.rush?.total,normal.rush?.total);
    }
  }
  assert.equal(chase.state.combo,6);
  assert.equal(chase.rush?.charge,7);
  assert.equal(chase.rush?.total,0);
});

test('只标上一手真能接的整批新牌，暴走、道具、重排和见证回放不留下旧标记',()=>{
  const none=createGame(getLevel('7')!,'ltc-1');
  assert.deepEqual(hand(none,9,41).revealed,[28]);
  assert.ok(!legalPairs(none.state.board).some(p=>p.a===28||p.b===28));
  assert.equal(none.state.relay,undefined);
  const old=teaOpening();
  hand(old,4,77);
  assert.equal(hand(old,10,85).relay,undefined,'隔手再接第 10 张没有加分');
  assert.equal(old.state.relayPoints,100);
  for(const tool of ['cat-clear','bomb'] as const){
    const g=createGame(getLevel('25')!,'ltc-1');
    hand(g,49,63);assert.deepEqual(g.state.relay?.tiles,[5]);
    assert.equal(g.useTool(tool,5).kind,'tool');
    assert.equal(g.state.relay,undefined);
    assert.equal(g.state.relayPoints,undefined);
  }
  const intro=createGame(getLevel('2')!,'ltc-1');
  const level=getLevel('4')!,replay=createGame(level,'ltc-1');
  for(const [a,b] of getLevel('2')!.stages[0].witness.slice(0,2)){
    hand(intro,a,b);assert.equal(intro.state.relay,undefined);
  }
  for(const [a,b] of level.stages[0].witness){
    replay.select(a);replay.select(b);
    assert.equal(replay.state.relay,undefined);
  }
  assert.equal(replay.state.relayPoints,undefined);
  assert.equal(finishName(replay.state),'');
});

test('提示、取消、误选和五秒边界不提前消耗接力，暂停、超时与续玩清空机会',()=>{
  for(const delta of [COMBO_WINDOW_MS,COMBO_WINDOW_MS+1]){
    const g=teaOpening();
    g.select(10,true);g.select(10,true);
    g.select(76,true);g.select(4,true);g.select(4,true);
    assert.equal(g.hint().kind,'hint');
    g.advance(delta);
    const hit=hand(g,4,77);
    assert.equal(hit.relay,delta===COMBO_WINDOW_MS?1:undefined);
    assert.equal(g.state.score,delta===COMBO_WINDOW_MS?400:200);
  }
  const g=teaOpening();
  g.pause();g.resume();
  assert.equal(hand(g,4,77).relay,undefined);
  hand(g,49,76);
  g.advance(g.state.remainingMs!);
  assert.equal(g.state.relay,undefined);
  assert.ok(g.continueOnce());
  assert.equal(hand(g,46,3).relay,undefined);
  assert.equal(g.state.relayPoints,100);
});

test('限时内先选绿角，宽限只保这张的接力分和蓄力，不续连、不续妙手、不停表',()=>{
  for(const mode of ['held','late','expired','other','change','pause','blank','cancel']){
    const g=teaOpening(),s=g.state,left=s.remainingMs!;
    g.advance(COMBO_WINDOW_MS+Number(mode==='late'));
    g.select(mode==='other'?77:4,true);
    g.advance(RELAY_GRACE_MS+Number(mode==='expired'));
    assert.equal(relayHeld(s),!['late','expired','other'].includes(mode));
    validateRun(g.snapshot());
    if(mode==='pause'){g.pause();g.resume();}
    if(mode==='cancel')g.select(4,true);
    if(mode==='blank')g.select(-1,true);
    if(mode==='change'){g.select(10,true);g.select(10,true);}
    if(s.selected===null)g.select(4,true);
    const hit=g.select(mode==='other'?4:77,true);
    assert.equal(hit.kind,'matched');
    assert.equal(hit.relay,mode==='held'?1:undefined);
    assert.equal(s.combo,1);
    assert.equal(s.flair,0);
    assert.equal(s.remainingMs,left-s.elapsedMs);
    assert.equal(s.relayPoints,mode==='held'?100:undefined);
    assert.equal(s.rush?.skill,mode==='held'?2:1);
    validateRun(g.snapshot());
  }
});

test('接力快照互不引用，坏牌位、伪造次数和错误分数不进入续局',()=>{
  const g=teaOpening();
  hand(g,4,77);
  const saved=validateRun(g.snapshot());
  const restored=createGame(tea,saved.runId,saved);
  saved.relay!.tiles[0]=50;
  assert.throws(()=>validateRun(saved));
  assert.deepEqual(restored.state.relay,g.state.relay);
  assert.equal(hand(restored,49,76).relay,2);
  for(const relay of [{tiles:[48,48],chain:1},{tiles:[49],chain:2},{tiles:[],chain:0}]){
    assert.throws(()=>validateRun({...g.snapshot(),relay}));
  }
  assert.throws(()=>validateRun({...g.snapshot(),relayPoints:90}));
  const before=g.snapshot();
  delete before.relay;delete before.relayPoints;
  assert.equal(hand(createGame(tea,before.runId,validateRun(before)),49,76).relay,undefined);
});

test('最后三张小像按手消顺序进结算，一连到底、三连收尾和中途断开分开判定',()=>{
  const level=getLevel('4')!,moves=level.stages[0].witness;
  for(const [gap,label] of [[0,'一连到底'],[4,'三连收尾'],[2,'']] as const){
    const g=createGame(level,'ltc-1');
    const last=[];
    for(const [i,[a,b]] of moves.entries()){
      if(moves.length-i===gap)g.advance(COMBO_WINDOW_MS+1);
      const hit=hand(g,a,b);
      if(hit.frenzy)g.advance(8001);
      if(moves.length-i<=3)last.push(hit.cat);
      validateRun(g.snapshot());
    }
    assert.equal(g.state.phase,'won');
    assert.equal(stars(level,g.state),3);
    assert.equal(finishName(g.state),label);
    if(label){
      const copy=g.snapshot();
      assert.deepEqual(copy.tail,last);
      copy.tail!.pop();
      assert.deepEqual(g.state.tail,last);
    }
    assert.throws(()=>validateRun({...g.snapshot(),tail:[0,1,2,3]}));
  }
});
