import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {beforePaceJourney} from '../src/content/journey-levels.ts';
import {journeyData} from '../src/content/journey-data.ts';
import {packJourneyShape} from '../src/content/journey-shape.ts';
import {campaignLevels,journeyLevels} from '../src/content/levels.ts';
import {copyBoard,isUncovered,isExposed,legalPairs,puzzleTargets,shuffleBoard,tileCount,verifyWitness} from '../src/core/board.ts';
import {createGame,hasBoardTools} from '../src/core/game.ts';
import {pawTask} from '../src/core/paw.ts';
import {CONTENT_SIGNATURE,validateRun} from '../src/platform/store.ts';
import {describePuzzle} from '../src/render/board-puzzles.ts';

const all=[...campaignLevels,...journeyLevels],puzzles=all.filter(l=>l.stages[0].board.puzzle);

test('the compact journey grid reproduces every prior deal, witness, layout and objective',()=>{
  assert.equal(createHash('sha256').update(JSON.stringify(beforePaceJourney)).digest('hex'),
    '9f61da74dae525938d29771d7ba44623b267e94849aa79f459423c57ec46f092');
  beforePaceJourney.forEach((l,i)=>{
    const shape=l.stages[0].board.layout!.map(({x,y,z})=>(x*2).toString(16)+(y*2).toString(16)+z).join('');
    assert.equal(packJourneyShape(shape),journeyData[i][0]);
  });
  assert.throws(()=>packJourneyShape('000000'));
});

test('sparse puzzle boards leave goals and paw tasks alone, and the first hint always helps the puzzle',()=>{
  assert.deepEqual(puzzles.map(l=>l.number),[27,33,39,46,51,56,62,70,78,86,94,102,110,118,126,134]);
  for(const l of puzzles){
    const {board:b,witness,goal,bellCat}=l.stages[0];
    assert.equal(l.stages.length,1);assert.ok(!goal&&bellCat===undefined&&!pawTask(l));
    assert.ok(verifyWitness(b,witness));assert.ok(legalPairs(b).length>=4);
    const targets=puzzleTargets(b),g=createGame(l,'ltc-1'),h=g.hint();
    assert.equal(h.kind,'hint');assert.ok(targets.has(h.a!)||targets.has(h.b!),String(l.number));
    assert.equal(g.hint().kind,'ignored');
    assert.deepEqual(g.state.board,b);
    for(const [a,c] of witness){
      assert.equal(g.select(a).kind,'selected');
      assert.equal(g.select(c).kind,'matched');
    }
    assert.equal(g.state.phase,'won');assert.equal(g.state.shuffleCount,0);
    assert.equal(describePuzzle(g.state.board,b.puzzle!).marks.size,0);
  }
});

test('yarn needs both ends, a sleeper any one adjacent note, and a paper bag never blocks a route',()=>{
  for(const l of puzzles){
    const b=l.stages[0].board,p=b.puzzle!,layout=b.layout!;
    if(p.kind==='bag'){
      const plain=copyBoard(b);delete plain.puzzle;
      assert.deepEqual(legalPairs(plain),legalPairs(b));
      assert.ok(p.groups.filter(([i])=>isExposed(b,i)).length>=4);
    }
    if(p.kind!=='yarn'&&p.kind!=='sleep')continue;
    for(const [center,...ids] of p.groups){
      assert.ok(isUncovered(b,center)&&!isExposed(b,center));
      for(const id of ids){
        const board=copyBoard(b),a=layout[center],d=layout[id];
        assert.equal(a.z,d.z);assert.ok(Math.hypot(a.x-d.x,a.y-d.y)<=(p.kind==='sleep'?1:1.42));
        assert.ok(isExposed(board,id));board.cells[id]=null;
        assert.equal(isExposed(board,center),p.kind==='sleep');
        ids.forEach(slot=>board.cells[slot]=null);
        assert.ok(isExposed(board,center));
      }
    }
  }
});

test('keys release in order, locked taps keep the selection, and the release appears on the very same turn',()=>{
  for(const l of puzzles.filter(l=>l.stages[0].board.puzzle?.kind==='relay')){
    const g=createGame(l,'ltc-1'),{board:b}=g.state,[[second,first],...locks]=b.puzzle!.groups;
    assert.ok(isExposed(b,first));assert.ok(!isExposed(b,second));
    assert.ok(locks.every(([i])=>!isExposed(b,i)));
    g.select(first);
    assert.equal(g.select(second).kind,'ignored');assert.equal(g.state.selected,first);
    assert.deepEqual(g.toolTargets('cat-clear',second),[]);
    g.select(first);
    for(const [a,c] of l.stages[0].witness){
      g.select(a);const result=g.select(c);
      if([a,c].includes(first)){
        assert.ok(result.revealed?.includes(second));assert.ok(isExposed(b,second));
        assert.ok(locks.every(([i])=>!isExposed(b,i)));
      }
      if([a,c].includes(second)){
        assert.ok(locks.every(([i])=>result.revealed?.includes(i)&&isExposed(b,i)));
        break;
      }
    }
  }
});

test('old active boards remain plain, new boards resume, and invalid fastener IDs are rejected',()=>{
  assert.equal(CONTENT_SIGNATURE,'384ab98c');
  for(const l of puzzles){
    const g=createGame(l,'ltc-2');
    const original=g.snapshot();delete original.board.puzzle;
    assert.deepEqual(createGame(l,'ltc-2',validateRun(original)).state,original);
    const bad=g.snapshot();bad.board.puzzle!.groups[0][0]=999;
    assert.throws(()=>validateRun(bad));
    if(g.state.board.puzzle!.kind!=='bag')assert.throws(()=>validateRun({...g.snapshot(),selected:g.state.board.puzzle!.groups[0][0]}));
    for(const [a,b] of l.stages[0].witness.slice(0,5)){g.select(a);g.select(b);}
    g.pause();
    const current=g.snapshot();
    assert.deepEqual(createGame(l,'ltc-2',validateRun(current)).state,g.state);
  }
});

test('same-slot shuffles preserve cleared fasteners, moved-slot recovery cannot bring back a lock',()=>{
  for(const l of puzzles){
    const {board,witness}=l.stages[0],g=createGame(l,'ltc-1');
    for(const [a,b] of witness.slice(0,8)){g.select(a);g.select(b);}
    const now=g.state.board,reshuffled=shuffleBoard(now,1,board,witness);
    assert.ok(verifyWitness(reshuffled.board,reshuffled.witness));
    if(reshuffled.board.puzzle){
      assert.deepEqual(reshuffled.board.cells.map(c=>c===null),now.cells.map(c=>c===null));
      assert.deepEqual(describePuzzle(reshuffled.board,board.puzzle!),describePuzzle(now,board.puzzle!));
    }
  }
  const {board,witness}=all[45].stages[0],stuck=copyBoard(board);
  const [[key],[lock]]=board.puzzle!.groups;
  stuck.cells.fill(null);stuck.cells[lock]=stuck.cells[key]=1;
  const rescued=shuffleBoard(stuck,1,board,witness);
  assert.equal(rescued.board.puzzle,undefined);
  assert.ok(verifyWitness(rescued.board,rescued.witness));
});

test('tools preview the same removal they commit, spend only once and keep the save valid',()=>{
  const toolLevels=puzzles.filter(hasBoardTools);
  assert.deepEqual(toolLevels.map(l=>l.number),[46,70,86,94]);
  for(const l of toolLevels)for(const kind of ['bomb','cat-clear'] as const){
    const g=createGame(l,'ltc-1'),before=g.snapshot(),b=before.board;
    const id=[...puzzleTargets(b)].find(i=>g.toolTargets(kind,i).length)!;
    const ids=g.toolTargets(kind,id);
    assert.deepEqual(g.state,before);
    assert.ok(ids.length>0&&ids.length%2===0);
    if(kind==='bomb')assert.ok(ids.length<=8);
    else assert.deepEqual(ids,b.cells.flatMap((cat,i)=>cat===b.cells[id]?[i]:[]));
    const result=g.useTool(kind,id);
    assert.deepEqual(result.removed,ids);
    assert.equal(tileCount(g.state.board),tileCount(b)-ids.length);
    assert.equal(g.useTool(kind,id).kind,'ignored');
    assert.deepEqual(validateRun(g.snapshot()),g.state);
  }
});
