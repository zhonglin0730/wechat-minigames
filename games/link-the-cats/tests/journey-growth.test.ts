import test from 'node:test';
import assert from 'node:assert/strict';
import { availableCats, completeJourney, completeLevel, newGrowth, recruit, totalCleared } from '../src/core/growth.ts';
import { freshProgress, loadProgress, saveProgress } from '../src/platform/store.ts';
import type { CatId } from '../src/core/types.ts';
import { createGame } from '../src/core/game.ts';
import { getLevel } from '../src/content/levels.ts';

const day='2026-11-23';

test('journey first clears follow the main story and open one companion every twenty total clears',()=>{
  assert.equal(totalCleared(newGrowth(72)),72);
  assert.equal(completeJourney(newGrowth(71),1,day).growth.journeyCleared,undefined);
  let growth=newGrowth(72);
  const milestones:number[]=[];
  for(let index=1;index<=68;index++){
    const before=availableCats(growth).length;
    assert.equal(completeJourney(growth,index+1,day).growth.journeyCleared,growth.journeyCleared);
    const result=completeJourney(growth,index,day);growth=result.growth;
    assert.equal(growth.cleared,72);
    assert.equal(totalCleared(growth),72+index);
    assert.ok(result.rewards.every(reward=>typeof reward==='string'&&reward.includes('券')));
    if(availableCats(growth).length>before)milestones.push(totalCleared(growth));
    assert.deepEqual(completeJourney(growth,index,day).growth,growth);
  }
  assert.deepEqual(milestones,[80,100,120,140]);
  assert.deepEqual(availableCats(growth),[2,3,4,5,6,7]);
  assert.equal(growth.tickets,18); // six chapter + eleven journey + one daily
  for(const invalid of [0,69,1.5,NaN])assert.equal(completeJourney(growth,invalid,day).rewards.length,0);
  assert.equal(completeLevel(growth,73,day).rewards.length,0);
});

test('main and journey completions share the two-distinct-level daily ticket without replay farming',()=>{
  let growth=completeLevel(newGrowth(71),72,day).growth;
  assert.deepEqual(growth.dailyLevels,[72]);
  const before=growth.tickets;
  growth=completeJourney(growth,1,day).growth;
  assert.deepEqual(growth.dailyLevels,[72,73]);
  assert.equal(growth.tickets,before+1);
  assert.equal(completeJourney(growth,1,day).growth.tickets,growth.tickets);
  let tomorrow=completeJourney(growth,1,'2026-11-24').growth;
  assert.deepEqual(tomorrow.dailyLevels,[73]);
  tomorrow=completeJourney(tomorrow,1,'2026-11-24').growth;
  assert.equal(tomorrow.dailyGranted,false);
  tomorrow=completeLevel(tomorrow,72,'2026-11-24').growth;
  assert.equal(tomorrow.dailyGranted,true);
  assert.equal(tomorrow.journeyCleared,1);
});

test('permanent first-clear tickets cover the worst duplicate sequence without ads or daily rewards',()=>{
  let growth=newGrowth();
  for(let n=1;n<=72;n++)growth=completeLevel(growth,n,day).growth;
  for(let n=1;n<=68;n++)growth=completeJourney(growth,n,day).growth;
  growth={...growth,tickets:growth.tickets-1}; // Exclude the daily ticket entirely.
  assert.equal(growth.tickets,17);
  let owned:CatId[]=[0,1],draws=0;
  while(owned.length<8){
    const result=recruit(growth,owned,'ticket',()=>0);
    assert.ok(result,'first-clear tickets should not run out');
    growth=result.growth;owned=result.owned;draws++;
    assert.ok(draws<=16);
  }
  assert.equal(draws,16);
  assert.equal(growth.tickets,1);
  assert.equal(recruit(growth,owned,'ticket',()=>0),undefined);
});

test('old saves retain owned cats and the new optional journey progress validates independently',()=>{
  const progress=freshProgress();progress.growth.cleared=72;
  progress.owned=[0,1,2,3,4,5,6,7];progress.companion=7;
  const port={value:'',read(){return this.value;},write(value:string){this.value=value;}};
  assert.ok(saveProgress(port,progress));
  let loaded=loadProgress(port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.growth.journeyCleared,undefined);
  assert.deepEqual(loaded.progress.owned,progress.owned);assert.equal(loaded.progress.companion,7);
  progress.growth=completeJourney(progress.growth,1,day).growth;
  assert.ok(saveProgress(port,progress));loaded=loadProgress(port);assert.ok(loaded.ok);
  assert.equal(loaded.progress.growth.journeyCleared,1);
  assert.deepEqual(loaded.progress.growth.dailyLevels,[73]);
  const valid=JSON.stringify(progress);
  for(const invalid of [-1,69,1.5,null,'1']){
    const altered=JSON.parse(valid);altered.growth.journeyCleared=invalid;port.value=JSON.stringify(altered);
    assert.deepEqual(loadProgress(port),{ok:false,reason:'invalid'});
  }
  const locked=JSON.parse(valid);locked.growth.cleared=71;port.value=JSON.stringify(locked);
  assert.deepEqual(loadProgress(port),{ok:false,reason:'invalid'});
  const futureDay=JSON.parse(valid);futureDay.growth.dailyLevels=[74];port.value=JSON.stringify(futureDay);
  assert.deepEqual(loadProgress(port),{ok:false,reason:'invalid'});
  const legacyDaily=JSON.parse(valid);delete legacyDaily.growth.journeyCleared;legacyDaily.growth.cleared=0;
  legacyDaily.growth.dailyLevels=[72];port.value=JSON.stringify(legacyDaily);
  assert.equal(loadProgress(port).ok,true,'retain legacy numeric daily history without tightening its rules');
});

test('journey runs and completed records round trip at each new companion milestone',()=>{
  for(const index of [1,8,28,48,68]){
    const level=getLevel('journey-'+index);assert.ok(level,'registered journey level '+index);
    const progress=freshProgress();progress.sequence=1;progress.lastSampleId=level.id;
    progress.growth={...newGrowth(72),journeyCleared:index-1};
    const game=createGame(level,'ltc-1');
    for(const [a,b] of level.stages[0].witness.slice(0,2)){game.select(a);game.select(b);}
    game.advance(1500);game.pause();progress.active=game.snapshot();
    const port={value:'',read(){return this.value;},write(value:string){this.value=value;}};
    assert.ok(saveProgress(port,progress));
    let loaded=loadProgress(port);assert.ok(loaded.ok);
    assert.deepEqual(loaded.progress.active,progress.active);
    assert.equal(loaded.progress.growth.journeyCleared,index-1);
    const resumed=createGame(level,'ltc-1',loaded.progress.active);resumed.resume();
    for(const [a,b] of level.stages[0].witness.slice(2)){resumed.select(a);resumed.select(b);}
    assert.equal(resumed.state.phase,'won');
    progress.active=resumed.snapshot();
    progress.growth=completeJourney(progress.growth,index,day).growth;
    progress.records[level.id]={score:resumed.state.score,stars:3,clears:1,lastRunId:'ltc-1'};
    assert.ok(saveProgress(port,progress));loaded=loadProgress(port);assert.ok(loaded.ok);
    assert.deepEqual(loaded.progress.records,progress.records);
    assert.equal(loaded.progress.growth.journeyCleared,index);
    assert.deepEqual(loaded.progress.growth.dailyLevels,[72+index]);
    assert.deepEqual(completeJourney(loaded.progress.growth,index,day).growth,progress.growth);
  }
});
