// Targeted and short-first runs share the same board, companion and cadence.
// This is a deterministic input simulation, not a human completion-rate estimate.
import assert from 'node:assert/strict';
import {createGame} from '../src/core/game.ts';
import {legalPairs,randomFrom} from '../src/core/board.ts';
import {waypointAt,waypointDone,waypointStep,nextWaypoint} from '../src/core/waypoint.ts';
import {fitsMove,landmarkAt,landmarkStep} from '../src/core/landmark.ts';
import {firstStop,stationCount,travelId} from '../src/core/itinerary.ts';
import {getLevel} from '../src/content/levels.ts';
import {validateRun} from '../src/platform/store.ts';

const levels=[];
for(let page=0;page<stationCount;page++)for(const offset of [4,9,14,19])
  levels.push(getLevel(travelId(firstStop(page)+offset)));

function play(l,id,pace,targeted,seed=0){
  const n=l.number,g=createGame(l,'ltc-'+n),s=g.state,slot=waypointAt(n);
  const random=randomFrom(n+seed*1301),route=landmarkAt(n);
  s.companionAtStart=id;
  let hands=0;
  while(hands<50&&s.phase!=='won'){
    if(s.phase==='reshuffling')g.advance(600);
    for(let ms=0;ms<pace&&s.phase==='playing';ms+=160){
      const mark=s.waypoint;
      g.advance(Math.min(160,pace-ms));g.assist(id,undefined,undefined,true,true);
      assert.equal(s.waypoint,mark,'assistant changed catch '+n);
    }
    if(s.phase==='timeout')break;
    const pairs=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    const goal=targeted&&!waypointDone(n,s)?pairs.filter(p=>slot===4?
      fitsMove(s.board,landmarkStep(route,s.landmark??0),p.a,p.b,p.path.turns):
      waypointStep({waypoint:nextWaypoint(n,s,p)})>waypointStep(s)):[];
    const options=goal.length?goal:pairs;
    assert.ok(options.length,'no move at '+n);
    const p=options[seed?Math.floor(random()*options.length):0];
    g.select(p.a,!!pace,id);
    assert.equal(g.select(p.b,!!pace,id,true,true,true).kind,'matched');
    if(hands===6&&pace)validateRun(g.snapshot());
    hands++;
  }
  assert.equal(s.phase,'won','timeout at '+n+', '+pace);
  assert.equal(s.matchCount,l.stages[0].witness.length);
  assert.equal(s.goalMask,(1<<l.stages[0].goal.tiles.length)-1);
  assert.equal(hands+(s.rush?.total??0),s.matchCount);
  assert.ok(hands>=s.matchCount*.75,'too much help '+n);
  if(pace)validateRun(g.snapshot());
  return {success:waypointDone(n,s),hands,assists:s.matchCount-hands,shuffles:s.shuffleCount};
}

// Check every companion on both cat-dependent slots, not just a lucky rotation.
let paths=0,retries=0;
for(const l of levels){
  const variant=waypointAt(l.number);
  for(let id=0;id<([2,3].includes(variant)?8:1);id++){
    let solved=false;
    for(let seed=0;seed<16&&!solved;seed++){
      solved=play(l,id,0,true,seed).success;
      if(solved&&seed)retries++;
    }
    assert.ok(solved,'no route '+l.number+', cat '+id);paths++;
  }
}
console.log(JSON.stringify({paths,retries}));
for(const pace of [3200,4800,6500])for(const target of [false,true]){
  const awards=[0,0,0,0];
  let manual=0,auto=0,shuffles=0;
  for(const l of levels){
    const n=l.number,k=waypointAt(n),cat=(Math.floor(n/20)+k)%8;
    const r=play(l,cat,pace,target);
    if(r.success)awards[k-1]++;
    manual+=r.hands;auto+=r.assists;shuffles+=r.shuffles;
  }
  assert.ok(awards.every(x=>target?x>=stationCount*.8:x<stationCount*.8),'lost route contrast '+pace);
  console.log(JSON.stringify({pace,target,wins:levels.length,awards,manual,auto,shuffles}));
}
