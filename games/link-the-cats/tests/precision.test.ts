import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {isExposed,legalPairs,findPath,previewPair} from '../src/core/board.ts';
import {travelId} from '../src/core/itinerary.ts';
import {createGame,stars} from '../src/core/game.ts';
import {sealTarget,recordLift,sealMiss,sealed,sealStep} from '../src/core/precision.ts';
import {freshProgress,loadProgress,validateRun} from '../src/platform/store.ts';
import {history} from '../src/render/journal.ts';

test('无瑕印只在选定关卡，达标靠连续手动揭牌，断开后保留最高纪录',()=>{
  const stops=Array.from({length:1000},(_,i)=>i+1).filter(sealTarget);
  assert.equal(stops.length,99);
  assert.deepEqual([3,13,63,73,133,143,493,503,993,1000].map(sealTarget),[0,5,5,7,7,9,9,11,11,0]);
  const l=getLevel('13')!,g=createGame(l,'ltc-1'),s=g.state;
  assert.match(sealStep(s,13),/选做/);
  const prior=g.snapshot();
  const pair=legalPairs(s.board).find(p=>previewPair(s.board,p).revealed.length>=2)!;
  g.select(pair.a);g.select(pair.a);
  assert.equal(sealMiss(s),'');
  g.select(pair.a);g.select(pair.b);
  assert.deepEqual([prior.precision?.row,s.precision?.row],[0,1]);
  const saved=validateRun(g.snapshot());
  const next=createGame(l,s.runId,saved);
  recordLift(next.state,1);
  assert.equal(saved.precision?.row,1);
  assert.deepEqual(next.state.precision,{row:0,peak:1});
  const forged=g.snapshot();delete forged.flair;
  assert.throws(()=>validateRun(forged));
  delete prior.precision;
  assert.equal(createGame(l,prior.runId,validateRun(prior)).state.precision,undefined);
  assert.throws(()=>validateRun({...prior,precision:{row:1,peak:1}}));
  assert.throws(()=>validateRun({...saved,precision:{row:2,peak:1}}));
  assert.throws(()=>validateRun({...saved,precision:{row:0,peak:1,blocked:false}}));
  const other=createGame(getLevel('14')!,'ltc-1').snapshot();
  assert.equal(other.precision,undefined);
  assert.throws(()=>validateRun({...other,precision:{row:0,peak:0}}));
});

test('第 13 关同一起点，先连近牌和先拆高层都有效，只有后者起算连揭',()=>{
  const level=getLevel('13')!;
  const choose=(a:number,b:number)=>{
    const g=createGame(level,'ltc-1');
    g.select(a);const r=g.select(b);
    assert.equal(r.kind,'matched');
    return [r.revealed?.length??0,g.state.precision?.row,g.state.matchCount,g.state.score,g.state.remainingMs];
  };
  const near=choose(11,13),upper=choose(63,65);
  assert.deepEqual(near.slice(0,3),[0,0,1]);
  assert.deepEqual(upper.slice(0,3),[6,1,1]);
  assert.deepEqual(near.slice(3),upper.slice(3));
});

test('换选和取消不罚，同款不通、用提示、道具或续玩只取消额外荣誉',()=>{
  const level=getLevel('13')!,g=createGame(level,'ltc-1'),s=g.state;
  for(let j=0;j<70&&s.phase!=='won';j++){
    if(s.phase==='reshuffling')g.advance(600);
    const p=legalPairs(s.board).sort((a,b)=>previewPair(s.board,b).revealed.length-previewPair(s.board,a).revealed.length)[0];
    g.select(p.a);g.select(p.b);
  }
  const rating=stars(level,s);
  assert.equal(sealed(s,13,rating),true);
  assert.equal(sealed(s,13,2),false);
  for(const flag of [{continued:true},{hintsUsed:[true]},{toolUsed:true},{precision:{...s.precision!,blocked:true as const}}])
    assert.equal(sealed({...s,...flag},13,rating),false);
  const h=createGame(level,'ltc-2'),b=h.state.board;
  const faces=b.cells.map((_,i)=>i).filter(i=>isExposed(b,i));
  for(const i of faces)for(const j of faces){
    if(i===j||b.cells[i]!==b.cells[j]||findPath(b,i,j))continue;
    const k=faces.find(k=>b.cells[k]!==b.cells[i])!;
    h.select(k);h.select(i);assert.equal(sealMiss(h.state),'');
    assert.equal(h.select(j).kind,'blocked');
    assert.equal(validateRun(h.snapshot()).precision?.blocked,true);
    assert.equal(h.state.selected,i);
    assert.equal(h.select(j).kind,'selected');
    assert.equal(h.state.selected,j);return;
  }
  assert.fail('缺少受阻的同款牌');
});

test('普通关不能伪造印记，满册后不再推荐，之前的三星不会被自动补发',()=>{
  const p=freshProgress();
  p.growth.cleared=14;p.sequence=14;
  for(let i=1;i<=14;i++)p.records[travelId(i)]={score:400,stars:3,clears:1,lastRunId:'ltc-'+i};
  const valid=()=>loadProgress({read:()=>JSON.stringify(p),write(){}}).ok;
  assert.ok(valid());
  assert.equal(history(p).unsealed,13);
  p.records['13'].flawless=true;
  assert.ok(valid());
  assert.deepEqual([history(p).unsealed,history(p).seals],[0,1]);
  p.records['13'].stars=2;assert.equal(valid(),false);
  p.records['13'].stars=3;p.records['14'].flawless=true;assert.equal(valid(),false);
});
