import test from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {stampAt,travelId} from '../src/core/itinerary.ts';
import {createGame,stars,hasBoardTools} from '../src/core/game.ts';
import {craftFor} from '../src/core/craft.ts';
import {pawTask} from '../src/core/paw.ts';
import {openingBadges,flairTarget,flairValue,streakTarget,skilled} from '../src/core/flair.ts';
import {evenings,eveningGoals,eveningAt,eveningGoal,eveningTitle,shortEvenings,eveningProgress,protectEvening} from '../src/core/evenings.ts';
import {eveningHint,eveningWin} from '../src/render/evenings.ts';
import {legalPairs} from '../src/core/board.ts';
import {validateRun} from '../src/platform/store.ts';
import {chooseEvening,tryEvening} from '../scripts/evening-play.ts';

const level=(n:number)=>getLevel(travelId(n))!;
test('首次通关仍可拿两星，第三颗看手法和余时，旧局、续玩与前十二关各沿用原规则',()=>{
  for(const n of [12,13,37,73,141]){
    const l=level(n),g=createGame(l,'ltc-1');
    const s=g.state;
    assert.equal(s.flair,n===12?undefined:0);
    for(const [a,b] of l.stages[0].witness){g.select(a);g.select(b);}
    assert.equal(s.phase,'won');
    assert.equal(stars(l,s),3);
    s.peakCombo=1;
    if(n===12)continue;
    s.flair=flairTarget(n)-2;
    assert.equal(stars(l,s),2);
    s.talent=true;
    assert.equal(stars(l,s),3);
    delete s.talent;s.peakCombo=streakTarget(n);
    assert.equal(stars(l,s),3);
    s.remainingMs=l.timeLimitMs!*.2-1;
    assert.equal(stars(l,s),2);
    s.continued=true;assert.equal(stars(l,s),1);
    const old=createGame(l,'ltc-1').snapshot();
    // A save predating flair also predates optional seal tracking.
    delete old.flair;delete old.precision;
    const saved=createGame(l,old.runId,validateRun(old));
    assert.equal(saved.state.flair,undefined);
    assert.equal(saved.state.precision,undefined);
    assert.throws(()=>validateRun({...old,flair:1}));
  }
});
test('第 35 关首手推荐来自盘面。同一手花花有专长，墨墨须找到外圈，小橘要接力',()=>{
  const l=level(35),b=l.stages[0].board;
  const cats=[0,1,2,3,4,5,6,7] as const;
  const badges=openingBadges(b,legalPairs(b),cats);
  const fits=cats.filter(id=>badges[id]==='首手可用');
  assert.equal(badges[0],'能接绿角');
  assert.deepEqual(openingBadges(b,legalPairs(b),[1]),{1:'首手可用'});
  assert.deepEqual(fits,[1,2,6]);
  for(const cat of cats){
    const available=legalPairs(b).some(p=>{
      const g=createGame(l,'ltc-1');g.state.companionAtStart=cat;
      g.select(p.a,true,cat);const hit=g.select(p.b,true,cat,false,true);
      assert.equal(flairValue(g.state),Number((hit.revealed?.length??0)>=3)+(g.state.talent?2:0));
      return !!g.state.talent;
    });
    assert.equal(available,fits.includes(cat));
  }
});
test('前两篇的短挑战只在新盘开启，未过关的旧盘仍按妙手和连击计星',()=>{
  assert.deepEqual(shortEvenings,[22,44,68,98]);
  for(const [k,n] of shortEvenings.entries()){
    const l=level(n),stage=l.stages[0],g=createGame(l,'ltc-1');
    assert.ok(!stage.board.puzzle&&!stage.goal&&stage.bellCat===undefined);
    assert.ok(!craftFor(l)&&!pawTask(l)&&!stampAt(n)&&!hasBoardTools(l));
    const s=g.snapshot();
    assert.equal(s.shortVisit,true);
    assert.equal(eveningAt(n,s),k);
    assert.equal(eveningTitle(k,n),eveningTitle(k,s));
    assert.equal(eveningGoal(k,s),[3,3,2,4][k]);
    assert.equal(skilled(l,{...s,peakCombo:streakTarget(n)}),false);
    assert.throws(()=>validateRun({...s,shortVisit:false}));
    assert.throws(()=>validateRun({...s,flair:undefined}));
    delete s.shortVisit;
    const old=createGame(l,s.runId,validateRun(s));
    assert.equal(eveningAt(n,old.state),-1);
    assert.equal(skilled(l,old.state),false);
    assert.equal(skilled(l,{...old.state,peakCombo:streakTarget(n)}),true);
    for(const [a,b] of l.stages[0].witness){old.select(a);old.select(b);}
    assert.equal(old.state.phase,'won');
    assert.equal(old.state.evening,undefined);
    assert.equal(old.state.leaves,undefined);
    assert.equal(stars(l,old.state),3);
    const full=createGame(level(evenings[k]),'ltc-1').snapshot();
    assert.throws(()=>validateRun({...full,shortVisit:true}));
  }
});
test('同一盘第 68 关，小橘和花花按序连会相遇，换其他四对仍可正常清盘',()=>{
  const l=level(68);
  for(const [seq,success] of [
    [[[2,76],[75,81]],true],
    [[[16,74],[30,36],[37,78],[67,79]],false],
  ] as const){
    const g=createGame(l,'ltc-1'),s=g.state;
    for(const [a,b] of seq){g.select(a);assert.equal(g.select(b).kind,'matched');}
    assert.equal(skilled(l,s),success);
    assert.match(eveningHint(2,s),success?/月下双影/:/仍可清盘/);
    while(s.phase!=='won'){
      if(s.phase==='reshuffling')g.advance(510);
      const p=legalPairs(s.board)[0];assert.ok(p);
      g.select(p.a);assert.equal(g.select(p.b).kind,'matched');
    }
    assert.equal(stars(l,s),success?3:2);
    assert.equal(s.matchCount,l.stages[0].witness.length);
  }
});
test('长短特别关须自己连，暂停保留当前步骤，旁观、点错和读档都不代做',()=>{
  for(const n of [...shortEvenings,...evenings]){
    const k=eveningAt(n);
    const l=level(n);let g=createGame(l,'ltc-1');
    const goal=eveningGoal(k,g.state);
    if(n>140)assert.equal(goal,eveningGoals[k]);
    const old=g.snapshot();delete old.flair;
    assert.throws(()=>validateRun({...old,evening:1}));
    assert.equal(skilled(l,old),true);
    while(eveningProgress(k,g.state)<goal){
      assert.ok(g.state.matchCount<12);
      const p=chooseEvening(l,g.state);
      g.select(p.a);g.select(p.b);
      const before=eveningProgress(k,g.state);
      g.pause();const saved=validateRun(g.snapshot());
      assert.throws(()=>validateRun({...saved,evening:256}));
      if(saved.leaves){
        const reserved=protectEvening(k,saved);
        const first=legalPairs(saved.board).find(p=>saved.leaves!.includes(p.a)||saved.leaves!.includes(p.b));
        assert.ok(first);
        assert.deepEqual(reserved,[...saved.leaves,first.a,first.b]);
        assert.throws(()=>validateRun({...saved,leaves:[p.a]}));
        assert.notEqual(saved.leaves,g.state.leaves);
      }
      g=createGame(l,saved.runId,saved);g.resume();
      assert.equal(eveningProgress(k,g.state),before);
    }
    assert.ok(skilled(l,g.state));
    assert.ok(eveningHint(k,g.state).includes(eveningWin(k,g.state)));
    if(n===98){
      assert.equal(g.state.evening,15);
      assert.throws(()=>validateRun({...g.snapshot(),evening:16}));
      assert.deepEqual(protectEvening(k,g.state),[]);
    }
  }
});
test('四种速度、八组变速，顺路与追目标都有解，考验走法，不放宽通关限制',()=>{
  for(const n of [...shortEvenings,...evenings]){
    let casual=0;
    for(let seed=0;seed<8;seed++)for(const pace of [3200,4800,6000,7500])for(const active of [false,true]){
      const r=tryEvening(n,pace,seed,active);
      if(active)assert.ok(r.done);
      else if(r.done)casual++;
      if(r.rating===3)assert.ok(r.done);
      assert.ok(r.auto<=Math.floor(level(n).stages[0].witness.length/4));
      if(pace<=6000)assert.equal(r.phase,'won');
    }
    assert.ok(casual>0&&casual<(n<=140?16:20),'顺手触发过高或过低 '+n+':'+casual);
  }
});
