import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {freshProgress} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import {newWishes} from '../src/core/wishes.ts';
import {lastStop,stampAt,travelId} from '../src/core/itinerary.ts';
import {pawTask} from '../src/core/paw.ts';
import {landmarkAt} from '../src/core/landmark.ts';
import {craftFor} from '../src/core/craft.ts';
import {eveningAt} from '../src/core/evenings.ts';
import {canWarmUp,recordPlay,suggest,validSuggestions,type Suggestions} from '../src/core/suggestions.ts';

const date=(i:number)=>new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
function diary(n:number){
  const p=freshProgress();
  p.growth.cleared=Math.min(n,72);
  p.growth.journeyCleared=Math.min(68,Math.max(0,n-72));
  p.growth.voyage=Math.max(0,n-140);
  return p as typeof p & {suggestions?:Suggestions};
}
function recorded(n:number){
  const p=diary(n);
  for(let i=1;i<=n;i++)p.records[travelId(i)]={score:2000,stars:3,lastRunId:'ltc-'+i,clears:1,
    ...(stampAt(i)?{stamp:true}:{}),...(i>140&&i%20===0?{keepsake:true}:{})};
  p.memories={0:{readyMask:7,savedMask:7}};
  return p;
}

test('normal starts follow the exact route, optional review never jumps to a locked board',()=>{
  for(let n=0;n<lastStop;n++){
    const p=diary(n);
    assert.equal(suggest(p,date(n)).id,travelId(n+1));
    const {id,n:review}=suggest(p,date(n),'review');
    assert.ok(review>=1&&review<=Math.max(1,n));
    assert.equal(getLevel(id)?.number,review);
  }
});

test('same board with different search times changes only the optional gold paw suggestion',()=>{
  const level=getLevel('35')!;
  const histories=[];
  for(const ms of [3200,6800]){
    const game=createGame(level,'ltc-1');
    for(const [a,b] of level.stages[0].witness){
      game.advance(ms);game.select(a);game.select(b);
    }
    assert.equal(game.state.phase,'won');
    const p=recorded(140);
    p.suggestions=recordPlay(undefined,35,game.state,date(0));
    const before=JSON.stringify(p);
    const options=Array.from({length:10},(_,i)=>suggest(p,date(i),'review'));
    for(const {id} of options)assert.equal(pawTask(getLevel(id)!),ms===3200?'combo':'peel');
    assert.equal(suggest(p,date(1)).n,141);
    assert.equal(JSON.stringify(p),before);
    histories.push(p.suggestions);
  }
  assert.deepEqual(histories.map(h=>h.pace),[1,-1]);
});

test('warm-up after three Beijing date changes is optional, ignores idle tutorials and preserves recent choices',()=>{
  const p=diary(40),game=createGame(getLevel('4')!,'ltc-1');
  assert.equal(canWarmUp(p,date(8)),false);
  for(const n of [1,2,3,4,4,5,6,7])p.suggestions=recordPlay(p.suggestions,n,game.state,date(0));
  assert.deepEqual(p.suggestions,{pace:0,last:date(0),recent:[7,6,5,4,3,2]});
  assert.equal(canWarmUp(p,date(2)),false);
  assert.equal(canWarmUp(p,date(3)),true);
  assert.equal(suggest(p,date(3),'warmup').n,8);
  assert.equal(suggest(p,date(3)).n,41);
  assert.ok(validSuggestions(p.suggestions));
  for(const change of [{last:'2026-02-29'},{recent:[9,9]},{recent:[0]},{recent:[1001]},{pace:4},{pace:0.4}]){
    assert.equal(validSuggestions({...p.suggestions,...change}),false);
  }
  p.suggestions=recordPlay(p.suggestions,8,game.state,date(3));
  assert.equal(canWarmUp(p,date(3)),false);
});

test('completed diaries vary the offered board even when left untouched and do not recycle a single gap',()=>{
  const p=recorded(lastStop);
  delete p.records['trip-142'].stamp;
  delete p.records['trip-160'].keepsake;
  p.records['1'].stars=2;
  p.memories={0:{readyMask:6,savedMask:6}};
  const offered=Array.from({length:7},(_,i)=>suggest(p,date(i)));
  assert.deepEqual(new Set(offered.filter(c=>c.reason!=='重温一关').map(c=>c.n)),new Set([1,3,142,160]));
  for(const n of offered.slice(1).keys())assert.notEqual(offered[n].n,offered[n+1].n);
  p.growth.day=date(1);p.growth.dailyLevels=[142];
  p.suggestions={last:date(1),recent:[160,3,1],pace:0};
  assert.equal(suggest(p,date(1)).reason,'重温一关');
});

test('千关后的星河重温避开教学、百关画卷、最近六关和本幅已收星的牌局',()=>{
  const p=recorded(lastStop);
  p.sky={lights:2,stops:[142,160]};
  p.suggestions={last:date(0),recent:[13,14,15,16,17,18],pace:0};
  for(let n of [1,3,13,14,15,16,17,18,100,142,160,200])p.records[travelId(n)].stars=2;
  for(let d=0;d<90;d++){
    const {n}=suggest(p,date(d),'sky');
    assert.ok(n>18&&n%100!==0&&!p.sky.stops.includes(n));
  }
});

test('overlapping missing stamps, stars and souvenirs never repeat the same suggestion on successive days',()=>{
  const p=recorded(lastStop);
  for(const i of [1,142,160])p.records[travelId(i)].stars=2;
  delete p.records['trip-142'].stamp;
  delete p.records['trip-160'].keepsake;
  const ids=Array.from({length:31},(_,i)=>suggest(p,date(i)).n);
  assert.ok(new Set(ids).size>=17);
  assert.ok(ids.every((n,i)=>i===0||n!==ids[i-1]));
});

test('all gold paw recommendations correspond to actual challenges and an active wish excludes spent boards',()=>{
  const p=recorded(lastStop);
  for(const pace of [1,-1]){
    p.suggestions={last:date(0),recent:[1000],pace};
    p.wishes=newWishes();p.wishes.target=1;p.wishes.tracks[0]=[1,2,3,4,77,79,83,85];
    const kinds=new Set();
    for(let i=0;i<133;i++){
      const {id,n,reason}=suggest(p,date(i));
      kinds.add(reason);
      assert.ok(!p.wishes.tracks[0].includes(n));
      if(reason==='挑战六连击'||reason==='一手揭五张')assert.equal(pawTask(getLevel(id)!),pace>0?'combo':'peel');
    }
    assert.ok(kinds.has('攒猫咪心愿')&&kinds.has(pace>0?'挑战六连击':'一手揭五张'));
  }
});

test('seasonal boards carry matching objectives and a fresh player gets no locked teaser',()=>{
  const p=diary(lastStop),early=diary(3);
  const found=Array.from({length:4},()=>new Set<number>());
  for(let i=0;i<365;i++){
    const day=date(i),season=Math.floor(Number(day.slice(5,7))/3)%4;
    const {n,id}=suggest(p,day,'season');
    found[season].add(n);
    const level=getLevel(id)!;
    assert.ok(landmarkAt(n)||eveningAt(n)>=0||craftFor(level)||level.stages[0].goal||level.stages[0].bellCat!==undefined);
    assert.ok(suggest(early,day,'season').n<=3);
  }
  for(const [i,n] of [780,840,700,540].entries())assert.ok(found[i].has(n));
});
