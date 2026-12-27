import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campaignLevels,getLevel,journeyLevels} from '../src/content/levels.ts';
import {createGame,GUARD_SCORE} from '../src/core/game.ts';
import {craftFor,completed,protectedCraftTiles,CRAFT_SCORE} from '../src/core/craft.ts';
import {isExposed,legalPairs,randomFrom,tileCount} from '../src/core/board.ts';
import {pawTask} from '../src/core/paw.ts';
import {validateRun} from '../src/platform/store.ts';
import {craftHint} from '../src/render/craft.ts';

function blindAlley(){
  const g=createGame(getLevel('4')!,'ltc-1');
  for(const [a,b] of [[30,31],[18,26],[2,4],[12,23],[0,3],[5,6],[1,11]]){
    g.advance(500);g.select(a,true);assert.equal(g.select(b,true).kind,'matched');
  }
  assert.deepEqual(legalPairs(g.state.board).map(p=>[p.a,p.b]),[[28,29]]);
  return g;
}

test('唯一一对留给玩家，护连爪跨暂停、重进和长帧，下一次成功配对只结算一次',()=>{
  const first=blindAlley(),before=first.snapshot();
  first.select(28,true);
  for(let i=0;i<80;i++){first.advance(100);assert.equal(first.assist(),undefined);}
  assert.equal(first.state.selected,28);
  assert.equal(first.rush!.guard,'ready');
  assert.deepEqual(first.state.board,before.board);
  assert.equal(first.state.remainingMs,before.remainingMs);
  first.pause();const saved=first.snapshot();
  const g=createGame(getLevel('4')!,'ltc-1',validateRun(saved));
  g.resume();g.advance(6800);
  assert.equal(g.state.remainingMs,before.remainingMs!-6800);
  assert.equal(g.state.combo,before.combo);
  assert.equal(g.state.score,before.score);
  g.select(28,true);g.select(28,true);g.hint();
  assert.equal(g.rush!.guard,'ready');
  g.select(28,true);const hit=g.select(29,true);
  assert.ok(hit.guarded);assert.equal(g.rush!.guard,undefined);
  assert.equal(g.state.score,before.score+GUARD_SCORE+100*(before.combo+1));
  assert.equal(g.state.matchCount,before.matchCount+1);
  assert.equal(g.rush!.total,0);
  if(g.state.phase==='reshuffling')g.advance(550);
  g.advance(6100);assert.equal(g.state.combo,0);
  const p=legalPairs(g.state.board)[0];
  g.select(p.a,true);assert.equal(g.select(p.b,true).guarded,undefined);
});

test('护连爪等补扑窗口结束，补扑消牌或普通帮消有收益后不会再发',()=>{
  const g=blindAlley();
  g.advance(4700);g.select(28,true);g.select(29,true);
  if(g.state.phase==='reshuffling')g.advance(550);
  g.advance(3300);
  assert.equal(g.rush!.guard,'waiting');
  const slow=createGame(getLevel('4')!,'ltc-1',validateRun(g.snapshot()));
  slow.advance(1499);assert.equal(slow.rush!.guard,'waiting');
  slow.advance(1);assert.equal(slow.rush!.guard,'ready');
  const pair=legalPairs(g.state.board)[0];
  g.select(pair.a,true);const blast=g.select(pair.b,true);
  assert.ok(blast.blast);assert.ok(blast.finishes?.length);
  g.advance(2000);assert.equal(g.rush!.guard,undefined);
  const regular=createGame(getLevel('4')!,'ltc-1');
  for(const [a,b] of getLevel('4')!.stages[0].witness){
    regular.select(a,true);regular.select(b,true);
    if(regular.rush!.rounds)break;
  }
  for(let i=0;i<85;i++){regular.advance(100);regular.assist();}
  assert.ok(regular.rush!.assists);assert.equal(regular.rush!.guard,undefined);
});

test('第 63 关只提示还凑得出的星形，被盖的同款仍有机会',()=>{
  const s=createGame(getLevel('63')!,'ltc-1').state;
  const original=s.board.cells;
  const keep=(ids:number[])=>{s.board.cells=original.map((cat,i)=>ids.includes(i)?cat:null);};
  // 两条实玩路径都已点亮横、竖两星。后一盘的 9 和 19 还能斜跨三格。
  s.craft={marks:3};
  keep([3,8,12,15,16,23,24,31,32,33,38,40,42,43,45,57]);
  assert.equal(craftHint(6,s,[]),'暂时连不出新星，接着清盘');
  keep([3,6,8,9,12,16,18,19,23,24,26,28,32,36,37,40,41,56,57,66]);
  assert.equal(isExposed(s.board,19),false);
  assert.equal(s.board.cells[19],s.board.cells[9]);
  assert.match(craftHint(6,s,[]),/^斜星/);
  s.craft.marks=7;assert.equal(craftHint(6,s,[]),'');
});

test('六章提示能推进时优先推进，预测不代打、不扣牌、不提前发奖',()=>{
  const cases:[number,number[],number][]=[
    [10,[50,52,40,53],2],[14,[],1],[14,[55,59],3],[19,[56,60],1],[31,[],3],
    [38,[39,40],1],[52,[9,72,10,47,8,59],1],[63,[1,85],2],
  ];
  for(const [n,taps,expected] of cases){
    const g=createGame(getLevel(String(n))!,'ltc-1');
    for(const tap of taps)g.select(tap,true);
    const before=g.snapshot(),h=g.hint();
    assert.equal(h.kind,'hint');assert.ok(h.hintCraft);
    assert.deepEqual(g.state.board,before.board);assert.equal(g.state.score,before.score);
    assert.deepEqual(g.state.craft,before.craft);
    assert.equal(g.hint().kind,'ignored');
    g.select(h.a!,true);const pair=g.select(h.b!,true);
    assert.ok(pair.craftStep,'第 '+n+' 关');assert.equal(pair.shuffled,false);
    assert.deepEqual(g.state.craft,h.hintCraft);
    assert.equal(g.state.craft!.marks,expected);
  }
});

test('章节只占用空白关，手消只领一次，旧档、道具和猫咪都不能代做，受保护目标保持可点',()=>{
  const list=[...campaignLevels,...journeyLevels].filter(craftFor);
  assert.equal(list.length,18);
  for(let k=1;k<=6;k++)assert.equal(list.filter(l=>l.chapter===k).length,3);
  for(const l of list){
    assert.equal(pawTask(l),undefined);
    const k=craftFor(l);
    let done=0;
    for(let seed=1;seed<=5;seed++){
      const rng=randomFrom(seed*241),g=createGame(l,'ltc-'+seed),s=g.state;
      let paid=0;
      while(s.phase!=='won'){
        if(s.phase==='reshuffling')g.advance(501);
        const reserve=protectedCraftTiles(s),old=g.snapshot();
        for(let n=0;n<14;n++){g.advance(145);g.assist();}
        assert.deepEqual(s.craft,old.craft);
        for(const id of reserve)assert.equal(s.board.cells[id],old.board.cells[id]);
        const opts=legalPairs(s.board),p=opts[Math.floor(rng()*opts.length)];
        g.select(p.a,true);g.advance(160);g.assist();
        const at=g.snapshot();
        assert.equal(at.selected,p.a);assert.notEqual(at.board.cells[p.b],null);
        const hit=g.select(p.b,true);assert.equal(hit.kind,'matched');
        for(const f of hit.finishes??[])assert.ok(!protectedCraftTiles(s).some(id=>f.a===id||f.b===id));
        if(hit.crafted)paid++;
        const hot=(at.rush?.until??0)>at.elapsedMs;
        if(hot||hit.frenzy||hit.shuffled)assert.equal(s.relay,undefined);
        const link=at.relay?.tiles.some(i=>i===p.a||i===p.b)?at.relay.chain+1:0;
        assert.equal(hit.relay??0,link);
        assert.equal(s.score-at.score,100*Math.min(link,3)+s.combo*(hot?200:100)+(hit.blast?500:0)+(hit.finishes?.length??0)*100+
          (hit.guarded?GUARD_SCORE:0)+(hit.crafted?CRAFT_SCORE:0));
        if(s.matchCount===1||hit.craftStep||hit.shuffled)validateRun(g.snapshot());
        if(seed===1&&s.matchCount===1){
          const copy=g.snapshot();delete copy.craft;
          assert.deepEqual(createGame(l,s.runId,validateRun(copy)).state.board,s.board);
        }
        if(seed===2&&s.matchCount===1){
          const backup=g.snapshot();
          const tool=g.useTool('bomb',legalPairs(s.board)[0].a);
          if(tool.kind==='tool')assert.equal(s.craft?.marks,backup.craft?.marks);
        }
      }
      assert.equal(paid,Number(completed(k,s.craft!.marks)));
      assert.equal(s.paw,undefined);assert.equal(tileCount(s.board),0);
      done+=paid;
    }
    assert.ok(done>0,l.id);
  }
});
