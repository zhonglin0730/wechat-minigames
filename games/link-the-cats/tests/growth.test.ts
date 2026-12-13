import {test} from 'node:test';
import assert from 'node:assert/strict';
import {availableCats,canShow,completeLevel,markShown,newGrowth,recruit,redeem,todayGrowth} from '../src/core/growth.ts';
import {freshProgress,loadProgress} from '../src/platform/store.ts';
import {sampleLevels,getLevel} from '../src/content/levels.ts';
import {createGame} from '../src/core/game.ts';

test('72 sequential clears award 24 distinct decorations, six chapter tickets, one daily ticket',()=>{
  let g=newGrowth(); const rewards=[];
  for(let n=1;n<=72;n++){
    const result=completeLevel(g,n,'2026-11-19');
    g=result.growth;rewards.push(...result.rewards);
  }
  assert.equal(g.cleared,72);assert.equal(g.tickets,7);
  assert.equal(new Set(rewards.filter(label=>!label.includes('券'))).size,24);
  assert.deepEqual(availableCats(g),[2,3]);
  assert.deepEqual(completeLevel(g,72,'2026-11-19').growth,g);
  let next=completeLevel(g,1,'2026-11-20').growth;
  assert.equal(completeLevel(next,1,'2026-11-20').growth.tickets,7);
  assert.equal(completeLevel(next,2,'2026-11-20').growth.tickets,8);
  assert.equal(completeLevel(newGrowth(),69,'2026-11-19').growth.cleared,0);
});
test('draws preserve tickets on empty pool, guarantee a new cat after two repeats and redeem selected cat',()=>{
  let g={...newGrowth(60),tickets:5,paws:1};
  let owned:any=[0,1,2];
  for(let i=0;i<2;i++){const r=recruit(g,owned,'ticket',()=>0)!;assert.equal(r.duplicate,true);g=r.growth;owned=r.owned;}
  const r=recruit(g,owned,'video',()=>0)!;
  assert.equal(r.cat,3);assert.equal(r.growth.tickets,3);assert.equal(r.growth.repeats,0);
  assert.equal(redeem(g,owned,2),undefined);
  const exchanged=redeem(g,owned,3)!;assert.ok(exchanged.owned.includes(3));assert.equal(exchanged.growth.paws,0);
  assert.equal(redeem(g,owned,7),undefined);
  assert.deepEqual([19,20,39,40,59,60,72].map(cleared=>availableCats(newGrowth(cleared))),[[],[],[],[2],[2],[2,3],[2,3]]);
  assert.equal(recruit(newGrowth(39),[0,1],'video'),undefined);
  assert.equal(recruit(newGrowth(40),[0,1],'ticket',()=>0)?.cat,2);
  assert.equal(redeem({...newGrowth(59),paws:3},[0,1,2],3),undefined);
});
test('impression intervals and ten-minute window carry across midnight while daily caps reset',()=>{
  let g=todayGrowth(newGrowth(),'2026-11-19');
  g=markShown(g,'recruit',1000);
  assert.equal(canShow(g,'continue',120999),false);
  g=markShown(g,'recruit',121000);
  assert.equal(canShow(g,'continue',241000),false);
  assert.equal(canShow(g,'recruit',900000),false);
  const tomorrow=todayGrowth(g,'2026-11-20');
  assert.equal(canShow(tomorrow,'continue',241000),false);
  assert.equal(canShow(tomorrow,'recruit',601000),true);
});
test('prototype save retains active comparison board and only contiguous clears unlock the campaign',()=>{
  let hash=2166136261;
  const catalog=JSON.stringify(sampleLevels.map(l=>[l.id,l.timeLimitMs,l.stages.map(s=>s.board)]));
  for(let i=0;i<catalog.length;i++)hash=Math.imul(hash^catalog.charCodeAt(i),16777619)>>>0;
  const record={score:100,stars:2,clears:1,lastRunId:'ltc-1'};
  const active=createGame(getLevel('30a')!,'ltc-2').snapshot();
  const raw=JSON.stringify({...freshProgress(),version:1,contentSignature:hash.toString(16),growth:undefined,
    sequence:2,records:{1:record,69:record},active,owned:[0,1],lastSampleId:'30a'});
  const result=loadProgress({read:()=>raw,write:()=>assert.fail()});assert.ok(result.ok);
  assert.equal(result.progress.growth.cleared,1);assert.deepEqual(result.progress.active,active);
  assert.equal(result.progress.records['69'].score,100);
});
