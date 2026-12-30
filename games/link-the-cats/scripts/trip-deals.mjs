import assert from 'node:assert/strict';
import {dealTrip,tripBeat,voyageLevel,travelId,lastStop} from '../src/content/voyage.ts';
import {coveredTiles,hasLinkFrom,legalPairs,previewPair,verifyWitness} from '../src/core/board.ts';

export function shapeKey(b){
  return [0,1,2,3].map(mask=>b.layout.flatMap(({x,y,z},i)=>b.cells[i]===null?[]:
    [[mask&1?b.cols-1-x:x,mask&2?b.rows-1-y:y,z].join('/')]).sort().join(',')).sort()[0];
}
export function beatFits(level,opens){
  const {board:b,witness:w}=level.stages[0],k=tripBeat(level.number);
  if(opens.length<3||opens.length>14||opens.some(p=>p.path.length===1&&b.layout[p.a].z===b.layout[p.b].z))return false;
  if(!k)return w.length>=38&&w.length<=44;
  const covered=coveredTiles(b);
  const choices=opens.map(p=>previewPair(b,p,covered));
  const reveals=choices.map(c=>c.revealed.length);
  const high=Math.max(...reveals),low=Math.min(...reveals);
  if(k===1){
    // Enough live relay entries for a fast player, without adjacent twins.
    return w.length>=30&&w.length<=33&&opens.length>=8&&high>=4&&covered.length<=w.length*1.46&&
      choices.filter(p=>p.revealed.length&&hasLinkFrom(p.next,p.revealed)).length>=5;
  }
  if(k===2){
    // Two visibly different decisions on every opening: open three faces or
    // more, or hold those for later and make a short path elsewhere.
    return w.length>=36&&w.length<=38&&opens.length<=6&&low===0&&high>=3&&
      choices.some(p=>p.revealed.length>=2&&hasLinkFrom(p.next,p.revealed));
  }
  return w.length>=42&&w.length<=44&&opens.length<=7&&high>=5&&high-low>=3&&
    covered.length>=w.length*1.6&&b.layout.filter(p=>p.z===3).length===4&&
    b.layout.every(p=>p.z!==3||b.layout.some((q,i)=>b.cells[i]!==null&&q.z===2&&
      Math.abs(q.x-p.x)<1&&Math.abs(q.y-p.y)<1));
}

// Offline only: choose the first seed that fits each slot, never reroll on a phone.
if(process.argv.includes('--seeds')){
  const used=new Set();
  for(let n=141;n<=lastStop;n++)if(!tripBeat(n))used.add(shapeKey(voyageLevel(travelId(n)).stages[0].board));
  let code='';
  for(let n=141;n<=lastStop;n++){
    const k=tripBeat(n);
    if(!k)continue;
    for(let seed=0;seed<10;seed++){
      const level=dealTrip(n,k,seed),stage=level.stages[0];
      if(!beatFits(level,legalPairs(stage.board)))continue;
      const key=shapeKey(stage.board);
      if(used.has(key))continue;
      assert.ok(verifyWitness(stage.board,stage.witness));
      used.add(key);code+=String(seed);break;
    }
    assert.equal(used.size,602+code.length);
    assert.equal(code.length,Math.floor((n-141)/10)*3+k,'no seed for '+n);
  }
  console.log(code);
}
