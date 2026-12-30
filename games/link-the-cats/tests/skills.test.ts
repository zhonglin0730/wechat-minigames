import test from 'node:test';
import assert from 'node:assert/strict';
import {COMBO_WINDOW_MS,createGame,lastChance} from '../src/core/game.ts';
import {assistCheck,finishPairs} from '../src/core/finisher.ts';
import {campaignLevels,getLevel,journeyLevels} from '../src/content/levels.ts';
import {canUnstack,findPath,legalPairs,isExposed,quickRoute,removePair,solve,tileCount} from '../src/core/board.ts';
import type {CatId} from '../src/core/types.ts';

test('第7关小橘第二扑避开眼前可连、随后必须重排的组合',()=>{
  const g=createGame(getLevel('7')!,'ltc-7');
  for(const [a,b] of [[36,37],[9,38],[0,43],[18,39],[13,34],[20,42],[35,41],[15,28],[12,40],[26,31],[4,30],[14,24]]){
    g.advance(4700);g.select(a,true,0);g.advance(100);
    assert.equal(g.select(b,true,0).kind,'matched');
  }
  let hits=0;
  for(let i=0;i<32;i++){
    g.advance(140);
    const hit=g.assist(0);
    if(!hit)continue;
    if(++hits===1){
      const bad=g.snapshot().board;
      assert.ok(findPath(bad,3,6));removePair(bad,3,6);
      assert.ok(legalPairs(bad).length>0);
      assert.equal(solve(bad).status,'unsolvable');
      assert.equal(canUnstack(bad),false);
    }
  }
  assert.equal(hits,2);
  assert.equal(solve(g.state.board).status,'solved');
});

test('第17关同一种猫可以换个抓法，第一对会死局，第二对能继续清盘',()=>{
  const board=createGame(getLevel('17')!,'ltc-1').state.board;
  const remaining=[6,7,8,15,17,18,21,24,27,31,32,33,34,35,37,38,39,40,41,42,43,46,47,52,53,55,56,57,62,63,65,67];
  board.cells=board.cells.map((v,i)=>remaining.includes(i)?v:null);
  const safe=assistCheck(board,false);
  for(const other of [24,63]){
    const next={...board,cells:board.cells.slice()};
    assert.ok(findPath(next,7,other));
    removePair(next,7,other);
    const before=next.cells.slice();
    assert.equal(safe(next,7),other===63);
    assert.deepEqual(next.cells,before);
    assert.equal(solve(next).status,other===63?'solved':'unsolvable');
  }
});

test('第19、23关中盘的帮消即使能留下多对可连，也要排除叠压死局',()=>{
  for(const [id,remaining,a,b] of [
    ['19',[5,6,8,9,10,13,14,16,18,24,25,26,27,28,29,30,32,33,34,35,45,47,49,50,51,52],5,10],
    ['23',[4,11,12,13,15,16,17,19,20,22,24,25,26,27,28,29,30,31,32,33,39,42,44,45,48,49,52,53],25,49],
  ] as [string,number[],number,number][]){
    const board=createGame(getLevel(id)!,'ltc-1').state.board;
    board.cells=board.cells.map((v,i)=>remaining.includes(i)?v:null);
    assert.ok(canUnstack(board));
    assert.ok(findPath(board,a,b));
    removePair(board,a,b);
    assert.ok(legalPairs(board).length>=2);
    assert.equal(solve(board).status,'unsolvable');
    assert.equal(canUnstack(board),false);
  }
});

test('全部 140 关有通关路线的每一步都不能被误判成死局',()=>{
  for(const level of [...campaignLevels,...journeyLevels]){
    const board=createGame(level,'ltc-1').state.board;
    for(const [a,b] of level.stages[0].witness){
      assert.ok(canUnstack(board),level.id+' '+a+' '+b);
      assert.ok(findPath(board,a,b));
      removePair(board,a,b);
    }
  }
});

test('第130关终结技逐对复查，绕开陷阱后仍能消两对',()=>{
  const level=getLevel('journey-58')!;
  const board=createGame(level,'ltc-1').state.board;
  const remaining=[0,1,3,6,7,20,24,26,27,29,30,31,34,35,36,37,40,41,42,66,67,71,72,90];
  board.cells=board.cells.map((v,i)=>remaining.includes(i)?v:null);
  const trap={...board,cells:board.cells.slice()};
  removePair(trap,26,27);
  assert.ok(legalPairs(trap).length);
  assert.equal(solve(trap).status,'unsolvable');
  assert.equal(finishPairs(board,level,5,2,true).length,2);
  assert.equal(solve(board).status,'solved');
});

test('第105、131、136关还剩25至27对时，普通扑抓和终结技都不能留下同款互压的死局',()=>{
  // Replay only player input. All intervening strikes must come from the cat.
  for(const [n,cat,pace,taps] of [
    [105,7,4800,[[79,85],[46,80],[78,89],[75,84],[53,74],[15,48],[49,83],[16,60],[8,77],[21,55],[76,88],[72,73],[2,58],[20,45],[13,51],[12,19],[43,86]]],
    [131,5,1350,[[62,80],[72,81],[58,86],[0,87],[77,90],[71,82],[53,78],[73,88],[48,54],[1,11],[63,91],[49,76],[68,74],[52,85],[35,84],[17,28]]],
    [136,1,1350,[[45,84],[89,90],[81,87],[77,83],[80,85],[57,79],[59,72],[16,78],[39,86],[58,62],[63,82],[53,67],[19,91],[50,55],[60,64],[22,76]]],
  ] as const){
    const g=createGame(getLevel('journey-'+(n-72))!,'ltc-'+n);
    let attacks=0,final=0;
    function think(){
      let ms=pace-100;
      while(ms>0&&g.rush!.until>g.state.elapsedMs){
        const dt=Math.min(140,ms);
        g.advance(dt);ms-=dt;
        // Keep this exact deadlock fixture: during the final second of 105
        // the player holds a finger down, blocking an autonomous finish.
        if((n!==105||g.rush!.until-g.state.elapsedMs>1000)&&g.assist(cat))attacks++;
      }
      if(ms)g.advance(ms);
    }
    for(const [a,b] of taps){
      think();
      g.select(a,true,cat);g.advance(100);
      const result=g.select(b,true,cat);
      assert.equal(result.kind,'matched');
      final+=result.finishes?.length??0;
    }
    if(n===105)think();
    assert.equal(attacks,n===105?4:3);
    assert.equal(final,n===105?0:3);
    assert.equal(tileCount(g.state.board),48);
    const cells=g.state.board.cells.slice();
    assert.ok(quickRoute(g.state.board),'第 '+n+' 关需要保留一条能连到底的路径');
    assert.deepEqual(g.state.board.cells,cells);
  }
});

test('第44关的提示避开一手之后的死局',()=>{
  const g=createGame(getLevel('44')!,'ltc-2');
  const board=g.state.board;
  const remaining=[12,15,17,20,21,24,26,27,29,31,33,34,36,40,41,44,46,51,56,57,63,65,70,73];
  board.cells=board.cells.map((v,i)=>remaining.includes(i)?v:null);
  const trap=g.snapshot().board;
  removePair(trap,21,51);
  assert.equal(solve(trap).status,'unsolvable');
  const hint=g.hint();
  assert.equal(hint.kind,'hint');
  g.select(hint.a!);g.select(hint.b!);
  assert.equal(solve(board).status,'solved');
});

test('第20关终结技合并揭牌计入结算，金爪章保持原口径',()=>{
  const level=getLevel('20')!;
  const g=createGame(level,'ltc-1');
  for(let i=1;i<=18;i++){
    const p=legalPairs(g.state.board)[0];
    g.select(p.a,true);
    const r=g.select(p.b,true);
    if(i===18)assert.equal(r.revealed?.length,6);
  }
  const saved=g.snapshot();
  assert.equal(saved.bestReveal,3);
  assert.equal(createGame(level,'ltc-1',saved).state.peakReveal,6);
  delete saved.peakReveal;
  assert.equal(createGame(level,'ltc-1',saved).state.peakReveal,3);
});

test('第67关团团遇到仅有星牌或死局的残局时保留玩家路线',()=>{
  const level=getLevel('67')!;
  const board=createGame(level,'ltc-1').state.board;
  board.cells.fill(null);
  for(const [i,cat] of [[1,2],[5,7],[13,4],[14,1],[15,2],[17,3],[21,7],[22,7],
    [24,0],[30,3],[42,1],[45,6],[51,4],[59,0],[64,6],[75,7]] as const)board.cells[i]=cat;
  const before=board.cells.slice();
  assert.ok(level.stages[0].goal!.tiles.includes(75));
  assert.deepEqual(legalPairs(board).map(({a,b})=>[a,b]),[[5,21],[5,75],[21,75]]);
  assert.deepEqual(finishPairs(board,level,4,3),[]);
  assert.deepEqual(board.cells,before);
  board.cells[5]=board.cells[21]=null;
  assert.equal(legalPairs(board).length,0);
});

function active(cat:CatId,breakCombo=false){
  const level=getLevel('67')!,stars=level.stages[0].goal!.tiles;
  const g=createGame(level,'ltc-1');
  g.state.companionAtStart=cat;
  for(let i=0;i<14&&!g.rush!.until;i++){
    if(breakCombo&&i>0&&i%2===0)g.advance(COMBO_WINDOW_MS+1);
    const choices=legalPairs(g.state.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    // Pick ordinary short links for the small-finisher branch. Stars also charge a skill.
    const p=breakCombo?choices.find(p=>!stars.includes(p.a)&&!stars.includes(p.b))??choices[0]:choices[0];
    g.select(p.a,true);g.select(p.b,true);
  }
  return g;
}
function nextHand(g:ReturnType<typeof active>,ms:number){
  g.advance(ms);
  const p=legalPairs(g.state.board)[0];
  g.select(p.a,true);
  return g.select(p.b,true);
}
test('慢速第二手可在读档后补一扑，只消一对，8 秒后不再停表或双倍',()=>{
  const first=active(0),time=first.state.remainingMs;
  assert.ok(!nextHand(first,4200).blast);
  const g=createGame(getLevel('67')!,'ltc-1',first.snapshot());
  g.advance(3800);
  assert.equal(lastChance(g.state),true);
  const before=g.state.score;
  const r=nextHand(g,400);
  assert.ok(r.blast);
  assert.equal(r.finishes?.length,1);
  assert.equal(g.state.remainingMs,time-400);
  assert.equal(g.state.score-before,g.state.combo*100+600);
  assert.ok(!nextHand(g,200).blast);
  assert.equal(g.state.finalPairs,1);
});
test('超过补扑窗口和完全没有手消都不发终结技',()=>{
  const g=active(0);
  nextHand(g,4200);
  assert.ok(!nextHand(g,5300).blast);
  const late=active(0);
  assert.ok(!nextHand(late,8050).blast);
  assert.equal(lastChance(late.state),false);
});
test('临近收尾只降低未完成的目标，不重复出招',()=>{
  for(const [count,ms] of [[2,2800],[3,1700],[4,1500]])for(const steady of [false,true]){
    const g=active(0,!steady);
    assert.equal(!!g.rush!.primed,steady);
    for(let i=1;i<count;i++)assert.ok(!nextHand(g,ms).blast);
    const r=nextHand(g,count===4?2100:ms);
    assert.equal(!!r.full,steady);
    assert.equal(r.finishes?.length,steady?3:count===2?1:2);
    assert.ok(!nextHand(g,1000).blast);
  }
});
test('第 67 关第一轮必杀后保留连击，第二轮的直连不再靠三连攒格',()=>{
  const g=active(0);
  for(const [a,b] of [[27,37],[2,47],[8,80]]){
    g.advance(3000);g.select(a,true);
    const hit=g.select(b,true);
    assert.equal(hit.kind,'matched');
    if(a===2)assert.ok(hit.full);
  }
  assert.equal(g.state.combo,15);
  assert.equal(g.rush!.charge,1);
  assert.equal(g.rush!.skill,undefined);
});
test('同局同手消触发八组不同终结落点，逻辑牌即时消失且重进不重复奖励',()=>{
  const sets=new Set<string>();
  for(const cat of [0,1,2,3,4,5,6,7] as const){
    const g=active(cat);
    for(let step=1;step<=5;step++){
      const board=g.snapshot().board;
      const p=legalPairs(board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
      const count=g.state.matchCount;
      g.select(p.a,true);
      const r=g.select(p.b,true);
      if(step<5){assert.equal(r.finishes,undefined);continue}
      const batch=r.finishes!;
      assert.ok(batch.length>=2);
      assert.equal(g.state.matchCount-count,batch.length+1);
      assert.equal(g.rush!.total,batch.length);
      if(cat===7)assert.equal(new Set(batch.map(p=>p.cat)).size,1);
      board.cells[p.a]=board.cells[p.b]=null;
      for(const {a,b,cat:kind} of batch){
        assert.ok(isExposed(board,a)&&isExposed(board,b));
        assert.equal(board.cells[a],kind);assert.equal(board.cells[b],kind);
        board.cells[a]=board.cells[b]=null;
      }
      assert.deepEqual(board.cells,g.state.board.cells);
      sets.add(batch.flatMap(x=>[x.a,x.b]).sort().join(','));
      const restore=createGame(getLevel('67')!,'ltc-1',g.snapshot());
      assert.equal(restore.state.finalPairs,batch.length);
      assert.equal(restore.state.peakCombo,g.state.combo);
      restore.advance(1200);assert.equal(restore.assist(),undefined);
      assert.equal(restore.state.score,g.state.score);
    }
  }
  assert.equal(sets.size,8);
});
test('慢速第三对触发小招，之后不叠加第五对奖励',()=>{
  const g=active(5,true);
  assert.ok(!g.rush!.primed);
  for(let i=1;i<=5;i++){
    g.advance(i<=3?1750:450);
    const p=legalPairs(g.state.board)[0];
    g.select(p.a,true);
    const r=g.select(p.b,true);
    assert.equal(!!r.blast,i===3);
    if(i===3)assert.equal(r.finishes!.length,2);
  }
  assert.equal(g.rush!.steps,3);
});
test('八猫在同一盘自主出手，普通攻击只有墨墨能穿越障碍',()=>{
  const paths=[];
  for(const cat of [0,1,2,3,4,5,6,7] as const){
    const g=active(cat),snapshot=g.snapshot(),ids=[];
    g.advance(179);assert.equal(g.assist(),undefined);
    for(const delay of [1,1640,1570]){
      g.advance(delay);assert.equal(g.assist(),undefined);assert.ok(g.aim);
      g.advance(320);
      const board=g.snapshot().board;
      const {a,b}=g.assist()!.assist!;
      ids.push([a,b]);
      assert.ok(isExposed(board,a)&&isExposed(board,b));
      assert.equal(board.cells[a],board.cells[b]);
      if(cat!==2)assert.ok(findPath(board,a,b));
      assert.equal(g.assist(),undefined);
    }
    paths.push(ids);
    assert.equal(g.state.matchCount,snapshot.matchCount+3);
    assert.equal(g.state.score,snapshot.score+300);
    assert.equal(g.state.combo,snapshot.combo);
    assert.equal(g.state.remainingMs,snapshot.remainingMs);
    assert.equal(g.rush!.steps,0);
    const resumed=createGame(getLevel('67')!,'ltc-1',g.snapshot());
    resumed.advance(1000);assert.equal(resumed.assist(),undefined);
  }
  assert.notDeepEqual(paths[0],paths[1]);
  assert.equal(new Set(paths.slice(3).map(path=>JSON.stringify(path))).size,5);
  const b=active(2).state.board;
  assert.equal(findPath(b,paths[2][0][0],paths[2][0][1]),null);
  const [a,z]=paths[3][0];
  assert.ok(Math.abs(b.layout![a].x-b.layout![z].x)>=4);
  assert.equal(findPath(b,paths[4][0][0],paths[4][0][1])!.turns,0);
  assert.ok(Math.max(...paths[5][0].map(i=>b.layout![i].y))>=b.rows-1.5);
  const silver=active(6);silver.advance(180);silver.assist();silver.advance(320);
  assert.ok(silver.assist()!.revealed!.length>0);
  assert.equal(new Set(paths[7].slice(0,3).map(([i])=>b.cells[i])).size,1);
});
test('选中首张后等待落爪，玩家配对仍可立即完成，暂停不出手',()=>{
  for(const cat of [0,1,2,3,4,5,6,7] as const){
    const g=active(cat);
    g.pause();g.advance(30000);assert.equal(g.assist(),undefined);g.resume();
    const {a,b}=legalPairs(g.state.board)[0];
    g.select(a,true);
    g.advance(380);g.assist();
    assert.equal(g.state.selected,a);
    assert.equal(g.select(b,true).kind,'matched');
    assert.equal(g.rush!.steps,1);
  }
});

test('银豆在两次连消之间不会抢先移走整对牌，选定首张后可另找目标',()=>{
  const g=active(6);
  g.advance(180);g.assist();g.advance(320);assert.ok(g.assist());
  g.advance(650);
  const first=legalPairs(g.state.board)[0];
  g.select(first.a,true);g.select(first.b,true);
  g.advance(990);
  const next=legalPairs(g.state.board)[0];
  assert.equal(g.assist(),undefined);
  g.select(next.a,true);
  g.assist();g.advance(320);
  assert.ok(g.assist());
  assert.equal(g.select(next.b,true).kind,'matched');
});
test('预警中玩家优先，撤回瞄准后须重新预警',()=>{
  for(const cat of [0,1,2,3,4,5,6,7] as const){
    const g=active(cat);
    g.advance(180);g.assist();
    const {a,b}=g.aim!;
    g.advance(319);g.select(a,true);
    assert.equal(g.aim,undefined);
    g.advance(1);assert.equal(g.assist(),undefined);
    g.advance(320);g.assist();
    assert.equal(g.state.selected,a);
    assert.notEqual(g.state.board.cells[b],null);
  }
});

test('第67关团团第二轮遇到玩家先点中预警牌，留住下一手和终结技，不能代拆星牌',()=>{
  for(const gap of [200,340,520]){
    const g=active(4);
    const stars=getLevel('67')!.stages[0].goal!.tiles;
    const first=()=>legalPairs(g.state.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    function wait(until:number){
      while(g.state.elapsedMs<until){
        g.advance(Math.min(20,until-g.state.elapsedMs));
        const hit=g.assist()?.assist;
        if(hit)assert.ok(!stars.includes(hit.a)&&!stars.includes(hit.b));
      }
    }
    for(const round of [1,2]){
      for(let i=0;i<10&&g.rush!.rounds!==round;i++){
        const {a,b}=first();g.select(a,true);g.select(b,true);
      }
      assert.equal(g.rush!.rounds,round);
      const start=g.rush!.until-8000;
      for(const t of [800,2160,3500,4850,6290]){
        wait(start+t);
        const {a,b}=first(),race=round===2&&t===3500;
        if(race)assert.deepEqual([g.aim?.a,g.aim?.b],[a,b]);
        g.select(a,true);
        wait(start+t+(race?gap:300));
        if(race)assert.equal(g.rush!.assists,1);
        const r=g.select(b,true);
        assert.equal(r.kind,'matched');
        if(t===6290){
          assert.equal(r.finishes?.length,3);
          assert.ok(r.finishes!.every(({a,b})=>!stars.includes(a)&&!stars.includes(b)));
        }
      }
      wait(start+8200);
    }
    assert.equal(g.rush!.total,11);
    assert.equal(solve(g.state.board).status,'solved');
  }
});

test('糯糯在上一对刚消失时让出连点间隙，第二轮只出手一次再蓄力',()=>{
  const g=active(7);
  const play=()=>{
    const p=legalPairs(g.state.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length)[0];
    g.select(p.a,true);return g.select(p.b,true);
  };
  g.advance(180);g.assist();
  g.advance(300);play();
  g.advance(100);assert.equal(g.assist(),undefined);
  for(let i=0;i<73;i++){
    g.advance(100);g.assist();
    if(i===9||i===21||i===34||i===47)play();
  }
  assert.equal(g.rush!.steps,5);
  assert.ok(g.rush!.total!>3&&g.rush!.total!<=6);
  const first=g.rush!.total!;
  g.advance(200);
  for(let i=0;i<10&&g.rush!.rounds===1;i++)play();
  assert.equal(g.rush!.rounds,2);
  for(let i=0;i<79;i++){
    g.advance(100);g.assist();
    if([10,23,37,50,64].includes(i))play();
  }
  assert.equal(g.rush!.steps,5);
  assert.equal(g.rush!.assists,1);
  assert.ok(g.rush!.total!>first+2&&g.rush!.total!<=11);
});
