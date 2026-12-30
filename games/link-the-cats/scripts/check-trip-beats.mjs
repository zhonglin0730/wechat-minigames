// Same card-finding decisions and companion on both versions. Neither policy
// consults the witness, the hidden colours or the results of future shuffles.
import assert from 'node:assert/strict';
import {travelId,tripBeat,voyageLevel} from '../src/content/voyage.ts';
import {firstStop,stationCount,stationSize,stationIndex} from '../src/core/itinerary.ts';
import {createGame} from '../src/core/game.ts';
import {legalPairs,randomFrom,previewPair,coveredTiles} from '../src/core/board.ts';

function attempt(level,pace,peel=false){
  const n=level.number,g=createGame(level,'ltc-'+n),s=g.state;
  const random=randomFrom(n*71+1327);
  // All edited slots are odd. Rotate by station as well so the test plays
  // all eight cats instead of only the four with odd IDs.
  const cat=(stationIndex(n)+n)%8;
  s.companionAtStart=cat;
  let hands=0,peeled=0;
  while(s.phase!=='won'&&s.phase!=='timeout'){
    if(s.phase==='reshuffling')g.advance(500);
    let left=Math.round(pace*(.65+random()*.7));
    while(left>0&&s.phase==='playing'){
      const dt=s.rush?.until>s.elapsedMs?Math.min(160,left):left;
      g.advance(dt);left-=dt;g.assist(cat);
    }
    if(s.phase==='timeout')break;
    const moves=legalPairs(s.board).sort((x,y)=>x.path.turns-y.path.turns||x.path.length-y.path.length);
    const rank=Math.floor(random()**2*Math.min(5,moves.length));
    let p=moves[rank];
    if(peel){
      const covered=coveredTiles(s.board);
      const exposed=moves.map(m=>previewPair(s.board,m,covered).revealed.length);
      p=moves[exposed.indexOf(Math.max(...exposed))];
    }
    assert.ok(p,'deadlock '+n);
    g.select(p.a,true,cat);
    const result=g.select(p.b,true,cat,false,true,false);
    assert.equal(result.kind,'matched');
    if(hands<6)peeled+=result.revealed?.length??0;
    hands++;
    assert.ok(hands<=level.stages[0].witness.length);
  }
  const auto=s.rush?.total??0;
  assert.equal(s.matchCount,hands+auto);
  assert.ok(auto<=Math.floor(level.stages[0].witness.length/4));
  if(s.phase==='won')assert.ok(hands>=s.matchCount*.75);
  return {hands,auto,peeled,won:Number(s.phase==='won'),shuffles:s.shuffleCount,seconds:s.elapsedMs/1000};
}
const all=[];
for(let j=0;j<stationCount;j++)
  for(let i=firstStop(j);i<firstStop(j)+stationSize;i++)if(tripBeat(i))all.push(i);
const deals=all.map(n=>[voyageLevel(travelId(n),true),voyageLevel(travelId(n))]);
for(const pace of [3200,4800,6500,7500]){
  const results={};
  for(const style of ['old','new',...(pace===4800?['peel']:[])]){
    const groups=[[],[],[],[]];
    for(const versions of deals){
      const level=versions[Number(style!=='old')],k=tripBeat(level.number);
      const result=attempt(level,pace,style==='peel');
      groups[k].push(result);
      if(pace<=6500&&!result.won)console.log('timeout',style,level.number,result.hands,result.auto,result.seconds);
    }
    const byBeat=groups.slice(1).map(g=>{
      const sum=k=>g.reduce((a,b)=>a+b[k],0),mean=k=>+(sum(k)/g.length).toFixed(2);
      return {won:sum('won'),hands:mean('hands'),auto:mean('auto'),seconds:mean('seconds'),peeled:mean('peeled'),shuffles:sum('shuffles')};
    });
    results[style]=byBeat;
    console.log(JSON.stringify({pace,style,byBeat}));
  }
  const [short,middle,deep]=results.new;
  if(pace<7500){
    assert.ok(short.hands+4<middle.hands&&middle.hands+4<deep.hands);
    assert.ok(results.new.every(g=>g.won>=stationCount*2*(pace===6500?0.95:1)));
  }else{
    // Very slow play should still be a real challenge. Neither grant easy
    // wins nor turn the extra floor into a wall at the end of every station.
    const wins=groups=>groups.reduce((a,g)=>a+g.won,0);
    assert.ok(Math.abs(wins(results.new)-wins(results.old))<=deals.length*.05);
    assert.ok(deep.won>=stationCount&&deep.won<short.won);
  }
  if(results.peel){
    assert.ok(results.peel[1].peeled>=middle.peeled+4);
    assert.ok(results.peel[1].shuffles<middle.shuffles);
  }
}
