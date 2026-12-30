// Pair the same board and timing seed. Only the way the player chooses a pair changes.
import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {travelId} from '../src/core/itinerary.ts';
import {createGame} from '../src/core/game.ts';
import {complete,fitsStroke,strokeAt} from '../src/core/scroll.ts';
import {legalPairs,randomFrom,previewPair,coveredTiles} from '../src/core/board.ts';

function play(n,seed,strategy,slow){
  const l=getLevel(travelId(n)),g=createGame(l,'ltc-1'),s=g.state,r=randomFrom(seed);
  s.companionAtStart=0;
  while(s.phase!=='won'&&s.phase!=='timeout'){
    if(s.phase==='reshuffling')g.advance(500);
    let ms=slow?Math.round(7500*(.67+.66*r())):4700;
    while(ms>0&&s.phase==='playing'){
      const step=Math.min(350,ms);g.advance(step);ms-=step;g.assist(0);
    }
    if(s.phase==='won'||s.phase==='timeout')break;
    const ps=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
    if(strategy==='peel'&&s.matchCount<8){
      const c=coveredTiles(s.board),score=new Map(ps.map(p=>[p,previewPair(s.board,p,c).revealed.length]));
      ps.sort((a,b)=>score.get(b)-score.get(a));
    }
    const ordinary=ps[Math.floor(r()**2*Math.min(4,ps.length))];
    const p=(strategy==='draw'&&!complete(s)&&ps.find(p=>fitsStroke(s.board,p,strokeAt(s))))||ordinary;
    assert.ok(p);
    g.select(p.a,true,0);
    assert.equal(g.select(p.b,true,0,false,true,false).kind,'matched');
  }
  assert.ok((s.rush?.total??0)<=l.stages[0].witness.length/4);
  return +(s.phase==='won'&&(slow||complete(s)));
}

function compare(levels,size,action){
  const sample=(n,way)=>Array.from({length:size},(_,i)=>play(n,i+20,way,action==='peel')).reduce((a,b)=>a+b);
  const rows=levels.map(n=>({n,short:sample(n,'short'),aim:sample(n,action)}));
  const total=k=>rows.reduce((s,r)=>s+r[k],0);
  console.log(JSON.stringify({action,boards:rows.length*size,short:total('short'),aim:total('aim'),rows}));
  assert.ok(rows.every(r=>r.aim>0));
  assert.ok(total('aim')>total('short'));
  if(action==='draw')assert.ok(total('short')<rows.length*size/2);
}
compare([100,102,111,112,116,118,127],30,'peel');
compare(Array.from({length:10},(_,i)=>100*(i+1)),20,'draw');
