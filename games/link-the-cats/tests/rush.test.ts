import test from 'node:test';
import assert from 'node:assert/strict';
import {getLevel,campaignLevels,journeyLevels} from '../src/content/levels.ts';
import {legalPairs,randomFrom,tileCount,isExposed} from '../src/core/board.ts';
import {createGame,GUARD_SCORE,visibleGoalMask,rushRules,RUSH_START_MS,SOLO_AT_MS} from '../src/core/game.ts';
import {freshProgress,loadProgress} from '../src/platform/store.ts';

test('八猫满蓄力自主必杀只结算一次，暂停不出手，选中或提示的同款整组保留',()=>{
  const level=journeyLevels.find(l=>l.number===105)!;
  for(const id of [0,1,2,3,4,5,6,7] as const){
    const g=createGame(level,'ltc-1'),rush=g.rush!;
    g.state.companionAtStart=id;
    g.state.rush=rush;
    Object.assign(rush,{until:RUSH_START_MS,cap:RUSH_START_MS,primed:true,rounds:2,guard:'waiting'});
    g.advance(700);g.assist(id);g.advance(340);
    assert.ok(g.assist(id)?.assist);
    g.advance(3000);g.assist(id);g.advance(600);
    assert.equal(g.assist(id),undefined);
    assert.equal(rush.total,1);
    g.pause();g.advance(30000);assert.equal(g.assist(id),undefined);
    const game=createGame(level,'ltc-1',g.snapshot());
    game.resume();
    const s=game.state,pair=legalPairs(s.board)[0],cat=s.board.cells[pair.a];
    if(id%2)game.select(pair.a,true,id);
    const before=game.snapshot();
    game.advance(SOLO_AT_MS-1-s.elapsedMs);
    assert.equal(game.assist(id,pair.a),undefined);
    game.advance(1);
    const hit=game.assist(id,id%2?undefined:pair.a);
    assert.ok(hit?.full&&hit.finishes?.length);
    assert.ok(hit.finishes.length<=2);
    assert.ok(s.fullHit);
    assert.equal(s.score-before.score,300+100*hit.finishes.length);
    assert.equal(s.matchCount-before.matchCount,hit.finishes.length);
    assert.equal(s.selected,before.selected);
    before.board.cells.forEach((kind,i)=>{if(kind===cat)assert.equal(s.board.cells[i],kind)});
    assert.ok(legalPairs(s.board).some(p=>p.a===pair.a&&p.b===pair.b));
    const again=createGame(level,'ltc-1',game.snapshot());
    again.advance(300);
    assert.equal(again.assist(id),undefined);
    assert.equal(again.state.score,s.score);
  }
});

test('首关只抓一次，预警时让出玩家点中的同款，快手先消则保留最后两对',()=>{
  for(const quick of [false,true]){
    const game=createGame(getLevel('1')!,'ltc-1');
    game.select(6,true);
    assert.equal(game.select(7,true).frenzy,true);
    game.advance(180);game.assist();
    const {a,b}=game.aim!;
    game.select(a,true);
    if(quick)game.select(b,true);
    game.advance(320);assert.equal(game.assist(),undefined);
    game.advance(400);
    const hit=game.assist();
    assert.equal(!!hit,!quick);
    if(!quick){
      assert.equal(game.state.selected,a);
      assert.notEqual(game.state.board.cells[b],null);
    }
    assert.equal(tileCount(game.state.board),4);
    game.advance(1200);assert.equal(game.assist(),undefined);
  }
});

test('第 2 关揭牌后先扑一次，再亲手连两对可发动一次有余量的小招',()=>{
  const level=getLevel('2')!,g=createGame(level,'ltc-1');
  const pair=(a:number,b:number)=>{g.select(a,true);return g.select(b,true)};
  assert.ok(!pair(5,18).frenzy);
  assert.equal(g.rush!.charge,3);
  assert.ok(pair(1,6).frenzy);
  g.advance(180);g.assist();
  g.advance(320);assert.ok(g.assist()?.assist);
  g.advance(3000);g.assist();
  g.advance(400);assert.equal(g.assist(),undefined);
  assert.equal(g.rush!.assists,1);
  assert.ok(!pair(16,19).blast);
  const r=pair(8,13);
  assert.ok(r.blast);
  assert.equal(r.finishes?.length,1);
  assert.equal(g.rush!.total,2);
  assert.equal(tileCount(g.state.board),8);
});

test('第 2 关先连两对平层牌还能续存四格猫爪，下一手正常发动',()=>{
  const level=getLevel('2')!,g=createGame(level,'ltc-1');
  for(const [a,b] of [[0,4],[1,10]]){
    g.select(a,true);
    assert.ok(!g.select(b,true).frenzy);
  }
  assert.equal(g.rush!.charge,4);
  g.pause();
  const saved=freshProgress();
  saved.growth.cleared=1;saved.sequence=1;saved.active=g.snapshot();
  const read=loadProgress({read:()=>JSON.stringify(saved),write(){}});
  assert.ok(read.ok);
  const restored=createGame(level,'ltc-1',read.progress.active);
  restored.resume();
  const {a,b}=legalPairs(restored.state.board)[0];
  restored.select(a,true);
  assert.ok(restored.select(b,true).frenzy);
});

test('140 关均可攒爪，首关示范一次帮消，至少 75% 亲手消，重新进入不重置',()=>{
  const levels=[...campaignLevels,...journeyLevels];
  assert.equal(levels.length,140);
  for(const level of levels){
    const stage=level.stages[0],rules=rushRules(level);
    assert.ok(rules.limit<=stage.witness.length/4);
    assert.ok(rules.limit<=11);
    let g=createGame(level,'ltc-1'),activated=false,helped=0;
    for(const [a,b] of stage.witness){
      g.advance(2030);g.assist();
      g.advance(320);
      if(g.assist()){
        helped++;
        g.pause();
        g=createGame(level,'ltc-1',g.snapshot());g.resume();
        assert.equal(g.rush?.total,helped);
      }
      if(g.state.board.cells[a]===null){
        assert.equal(g.state.board.cells[b],null);continue;
      }
      g.select(a,true);
      const r=g.select(b,true);
      assert.equal(r.kind,'matched');
      if(r.frenzy)activated=true;
      helped+=r.finishes?.length??0;

    }
    assert.ok(activated,level.id);
    assert.ok(g.rush!.rounds!<=2);
    assert.equal(g.state.phase,'won',level.id);
    assert.ok(helped<=rules.limit);
    if(level.number===1)assert.equal(helped,1);
  }
});

for(const id of ['2','3','4','7','11','12','27','33','35','39','46','50','67','journey-1','journey-68']){
  test('暴走仅帮消普通牌，目标、连击、最后三对保留给玩家 '+id,()=>{
    const level=getLevel(id)!,goal=level.stages[0].goal;
    let helps=0;
    for(let seed=1;seed<=24;seed++){
      const g=createGame(level,'rush-'+seed),random=randomFrom(seed*137);
      const state=g.state,initial=tileCount(state.board);
      let manual=0;
      while(state.phase!=='won'){
        if(state.phase==='reshuffling')g.advance(550);
        assert.equal(state.phase,'playing');
        const board=g.snapshot().board;
        const hit=g.assist();
        if(hit?.assist){
          helps++;
          const {a,b}=hit.assist;
          assert.ok(legalPairs(board).some(p=>p.a===a&&p.b===b));
          assert.ok(tileCount(state.board)>=6&&legalPairs(state.board).length);
          if(goal){
            assert.ok(!goal.tiles.includes(a)&&!goal.tiles.includes(b));
            assert.equal(visibleGoalMask(board,goal),visibleGoalMask(state.board,goal));
          }
          assert.ok(g.rush!.assists<=6);
          assert.notEqual(board.cells[a],level.stages[0].bellCat);
          for(const slot of board.puzzle?.groups.flat()??[]){
            assert.ok(slot!==a&&slot!==b);
            assert.equal(isExposed(board,slot),isExposed(state.board,slot));
          }
          assert.ok((g.rush!.total??0)<=rushRules(level).limit);
        }
        const choices=legalPairs(state.board);
        const pair=choices[Math.floor(random()*choices.length)];
        const before=g.snapshot();
        g.select(pair.a,true);const result=g.select(pair.b,true);
        assert.equal(result.kind,'matched');manual++;
        assert.equal(state.combo,manual);
        assert.equal(state.matchCount,before.matchCount+1+(result.finishes?.length??0));
        const hot=(before.rush?.until??0)>before.elapsedMs;
        const guarded=before.rush?.guard==='ready';
        assert.equal(!!result.guarded,guarded);
        if(guarded)assert.notEqual(state.rush?.guard,'ready');
        const link=before.relay?.tiles.some(i=>i===pair.a||i===pair.b)?before.relay.chain+1:0;
        assert.equal(result.relay??0,link);
        assert.equal(state.score-before.score,100*Math.min(link,3)+manual*(hot?200:100)+100*(result.finishes?.length??0)+
          (result.blast?500:0)+(guarded?GUARD_SCORE:0));

        assert.equal(tileCount(state.board)+2*state.matchCount,initial);
        assert.ok(manual<=initial/2);
        g.advance(650);
      }
      if(goal)assert.equal(state.goalMask,(1<<goal.tiles.length)-1);
    }
    assert.ok(helps>0);
  });
}
test('暴走八秒内锁住关卡时钟和连击，跨帧到期只扣超出的时间',()=>{
  const g=createGame(getLevel('35')!,'ltc-1');
  const match=()=>{
    const p=legalPairs(g.state.board)[0];
    g.select(p.a,true);
    return g.select(p.b,true);
  };
  while(!g.rush!.until&&g.state.matchCount<14)match();
  const start=g.state.elapsedMs;
  const {combo,remainingMs,score}=g.state;
  assert.equal(g.rush!.until-start,8000);
  g.advance(5880);g.assist();g.advance(320);
  assert.ok(g.assist());
  assert.ok(!match().assist);
  assert.equal(g.state.score-score,200*(combo+1)+100);
  assert.equal(g.state.combo,combo+1);
  g.advance(1479);
  const finish=g.assist();
  assert.ok(finish?.full&&finish.finishes?.length);
  g.advance(320);
  assert.equal(g.assist(),undefined);
  match();
  assert.equal(g.state.remainingMs,remainingMs);
  g.advance(101);
  assert.equal(g.state.remainingMs,remainingMs!-100);
  assert.ok(!match().assist);
  assert.ok(g.rush!.charge>0);
});

test('第五次手动配对只爆破一次，手动分翻倍，帮消不自触发',()=>{
  const g=createGame(getLevel('67')!,'ltc-1');
  const match=()=>{
    const p=legalPairs(g.state.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    g.select(p.a,true);
    return g.select(p.b,true);
  };
  while(!g.rush!.until)match();
  for(let i=1;i<=6;i++){
    const previous=g.state.score;
    const r=match();
    assert.equal(!!r.blast,i===5);
    assert.equal(g.state.score-previous,200*g.state.combo+100*(r.finishes?.length??0)+(i===5?500:0));
    assert.equal(g.rush!.steps,Math.min(i,5));
  }
  assert.equal(g.rush!.total,3);
  for(let i=0;i<79;i++){g.advance(100);g.assist()}
  assert.equal(g.rush!.total,3);
});

test('暴走计时只用有效局内时间，暂停存档恢复、到期与旧关隔离',()=>{
  const level=getLevel('4')!,g=createGame(level,'ltc-1');
  assert.equal(createGame(getLevel('5')!,'ltc-2').rush?.charge,0);
  for(const [a,b] of level.stages[0].witness){
    g.select(a,true);g.select(b,true);g.advance(500);
    if(g.rush!.until>0)break;
  }
  const r=g.rush!;
  assert.equal(r.until-g.state.elapsedMs,7500);
  const combo=g.state.combo;
  g.pause();g.advance(30000);
  const saved=freshProgress();saved.growth.cleared=3;saved.sequence=1;saved.active=g.snapshot();
  const read=()=>loadProgress({read:()=>JSON.stringify(saved),write(){}});
  const load=read();assert.ok(load.ok);
  const game=createGame(level,'ltc-1',load.progress.active);
  assert.equal(game.state.combo,combo);
  assert.deepEqual(game.rush,r);
  assert.notEqual(game.rush,r);
  game.resume();game.advance(7501);
  const p=legalPairs(game.state.board)[0];
  game.select(p.a,true);const result=game.select(p.b,true);
  assert.ok(!result.assist&&game.rush!.charge>0);
  saved.active.rush!.charge=100;
  assert.equal(read().ok,false);
});

test('旧版满时长暴走存档保留牌局，恢复时限制剩余停表且不重复迁移',()=>{
  const level=getLevel('67')!,g=createGame(level,'ltc-1');
  const saved=freshProgress();saved.growth.cleared=66;saved.sequence=1;
  g.pause();saved.active=g.snapshot();
  saved.active.rush={until:15000,cap:15000,steps:2,charge:0,assists:0,total:0};
  const read=loadProgress({read:()=>JSON.stringify(saved),write(){}});
  assert.ok(read.ok);
  const game=createGame(level,'ltc-1',read.progress.active);
  assert.equal(game.rush!.until,8000);
  assert.equal(game.rush!.rounds,1);
  assert.equal(game.rush!.steps,0);
  assert.deepEqual(game.state.board,g.state.board);
  game.resume();game.advance(2100);
  const again=createGame(level,'ltc-1',game.snapshot());
  assert.equal(again.rush!.until-again.state.elapsedMs,5900);
});
