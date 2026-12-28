import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {travelId,lastStop} from '../src/content/voyage.ts';
import {createGame} from '../src/core/game.ts';
import {legalPairs,randomFrom,verifyWitness,isExposed} from '../src/core/board.ts';
import {completed,craftFor} from '../src/core/craft.ts';
import {validateRun} from '../src/platform/store.ts';

const talents=Array(8).fill(0),both=Array(8).fill(0);
const shapes=new Set(),opens=[],pairs=[],wins=Array(8).fill(0);
let shuffles=0,auto=0,full=0,low=Infinity,stamps=0;
const deals=[];
assert.equal(lastStop,1000);
for(let n=141;n<=lastStop;n++){
  const l=getLevel(travelId(n)),{board:b,goal,witness}=l.stages[0];
  assert.equal(l.number,n);assert.ok(verifyWitness(b,witness),String(n));
  assert.ok(!goal||goal.tiles.every(i=>b.cells[i]!==null&&!isExposed(b,i)));
  assert.equal(!!goal,n%5===0);
  const key=[0,1,2,3].map(mask=>b.layout.flatMap(({x,y,z},i)=>b.cells[i]===null?[]:
    [[mask&1?b.cols-1-x:x,mask&2?b.rows-1-y:y,z].join('/')]).sort().join(',')).sort()[0];
  assert.ok(!shapes.has(key),'duplicate '+n);shapes.add(key);
  const play=legalPairs(b);
  assert.ok(!play.some(p=>p.path.length===1&&b.layout[p.a].z===b.layout[p.b].z),'adjacent '+n);
  assert.ok(play.length>=3&&play.length<=14&&witness.length>=38&&witness.length<=44,String(n));
  opens.push(play.length);pairs.push(witness.length);deals.push(l);
}
console.log(JSON.stringify({shapes:shapes.size,opens:[Math.min(...opens),Math.max(...opens)],pairs:[Math.min(...pairs),Math.max(...pairs)]}));
if(process.argv.includes('--layouts'))process.exit(0);
for(const l of deals){
  const craft=craftFor(l);
  if(craft){
    let earned=false;
    for(let i=0;i<8&&!earned;i++){
      const trial=createGame(l,'ltc-1'),s=trial.state,r=randomFrom(l.number+i*73);
      for(let j=0;j<50&&s.phase!=='won';j++){
        if(s.phase==='reshuffling')trial.advance(800);
        const moves=legalPairs(s.board);
        const p=moves[Math.floor(r()*moves.length)];
        trial.select(p.a);trial.select(p.b);
      }
      earned=s.phase==='won'&&completed(craft,s.craft?.marks??0);
    }
    assert.ok(earned,'stamp '+l.number);stamps++;
  }
  const n=l.number,cat=n%8,g=createGame(l,'ltc-'+n),s=g.state,r=randomFrom(n*71);
  s.companionAtStart=cat;
  let hands=0;
  while(s.phase!=='won'&&hands<50){
    if(s.phase==='reshuffling')g.advance(800);
    let ms=Math.round(1700+r()*3100);
    while(ms>0){
      const dt=Math.min(ms,s.rush&&s.rush.until>s.elapsedMs?175:ms);
      g.advance(dt);ms-=dt;g.assist(cat);
    }
    const choices=legalPairs(s.board).sort((x,y)=>x.path.turns-y.path.turns||x.path.length-y.path.length);
    assert.ok(choices.length,'stuck '+n);
    const p=choices[Math.floor(r()**2*Math.min(5,choices.length))];
    g.select(p.a,true,cat);
    const result=g.select(p.b,true,cat,true,true,true);
    assert.equal(result.kind,'matched','match '+n);
    hands++;
    if(result.full&&result.finishes?.length)full++;
    if(hands===7||result.shuffled)validateRun(g.snapshot());
  }
  validateRun(g.snapshot());
  assert.equal(s.phase,'won',String(n));assert.equal(hands+s.rush.total,s.matchCount);
  assert.ok(hands>=.75*s.matchCount);
  if(l.stages[0].goal)assert.equal(s.goalMask,(1<<l.stages[0].goal.tiles.length)-1);
  if(s.talent)talents[cat]++;if(s.talent&&s.fullHit)both[cat]++;
  wins[cat]++;auto+=s.rush.total;shuffles+=s.shuffleCount;low=Math.min(low,s.remainingMs);
}
assert.equal(stamps,172);
assert.ok(both.every(n=>n>20));
console.log(JSON.stringify({wins,talents,both,auto,full,shuffles,stamps,minRemainingMs:low}));
