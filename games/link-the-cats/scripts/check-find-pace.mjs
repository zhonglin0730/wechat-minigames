import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {travelId} from '../src/core/itinerary.ts';
import {createGame,stars} from '../src/core/game.ts';
import {legalPairs,randomFrom} from '../src/core/board.ts';

// Fixed first attempt, base companion. Choose among short paths without
// consulting the solution, relay marks or AI targets. Never retry a timeout.
function attempt(n,pace){
  const level=getLevel(travelId(n)),game=createGame(level,'ltc-1');
  const s=game.state,random=randomFrom(1327+n*71);
  s.companionAtStart=0;
  let hands=0,solo=0,manual=0;
  while(s.phase!=='won'&&s.phase!=='timeout'){
    if(s.phase==='reshuffling')game.advance(500);
    let left=Math.round(pace*(.65+random()*.7));
    while(left>0&&s.phase==='playing'){
      const dt=s.rush?.until>s.elapsedMs?Math.min(160,left):left;
      game.advance(dt);
      left-=dt;
      if(game.assist(0)?.finishes?.length)solo++;
    }
    if(s.phase==='timeout')break;
    const choices=legalPairs(s.board).sort((x,y)=>x.path.turns-y.path.turns||x.path.length-y.path.length);
    const pair=choices[Math.floor(random()**2*Math.min(5,choices.length))];
    assert.ok(pair,'无可走配对 '+n);
    game.select(pair.a,true,0);
    const hit=game.select(pair.b,true,0,false,true,false);
    assert.equal(hit.kind,'matched');
    if(hit.full&&hit.finishes?.length)manual++;
    hands++;
    assert.ok(hands<=level.stages[0].witness.length);
  }
  const auto=s.rush?.total??0;
  assert.equal(hands+auto,s.matchCount);
  assert.ok(auto<=level.stages[0].witness.length/4);
  assert.ok(solo+manual<=(s.rush?.rounds??0));
  return {stars:stars(level,s),hands,auto,solo,full:solo+manual};
}

for(const [from,to] of [[1,3],[4,12],[13,72],[73,140],[141,160],[561,580],[981,1000]]){
  for(const pace of [3200,4800,6000,7500]){
    const games=Array.from({length:to-from+1},(_,i)=>attempt(from+i,pace));
    const count=fn=>games.filter(fn).length;
    const average=key=>+(games.reduce((sum,g)=>sum+g[key],0)/games.length).toFixed(2);
    console.log(JSON.stringify({from,to,pace,wins:count(g=>g.stars),three:count(g=>g.stars===3),
      full:count(g=>g.full),twice:count(g=>g.full===2),solo:count(g=>g.solo),
      avgHands:average('hands'),avgAssisted:average('auto')}));
  }
}
