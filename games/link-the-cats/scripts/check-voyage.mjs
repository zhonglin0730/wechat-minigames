import assert from 'node:assert/strict';
import {getLevel} from '../src/content/levels.ts';
import {travelId,lastStop} from '../src/content/voyage.ts';
import {createGame} from '../src/core/game.ts';
import {legalPairs,randomFrom,verifyWitness,isExposed} from '../src/core/board.ts';
import {completed,craftFor} from '../src/core/craft.ts';
import {validateRun} from '../src/platform/store.ts';
import {postalRoute,postalStep,requiredStep} from '../src/core/post.ts';
import {shapeKey,beatFits} from './trip-deals.mjs';
import {pawTask} from '../src/core/paw.ts';

// The original clear route may miss the gold paw when it favours interior
// links. In that case test alternate, legal outer paths without assistance.
function earnsPaw(level,variant=0){
  const g=createGame(level,'ltc-'+level.number),s=g.state;
  const random=randomFrom(level.number+(variant-1)*23);
  for(const [x,y] of level.stages[0].witness){
    let a=x,b=y;
    if(variant){
      if(s.phase==='reshuffling')g.advance(500);
      const {rows,cols}=s.board,pairs=legalPairs(s.board);
      const edge=pairs.find(p=>p.path.points.some(t=>t.row<0||t.col<0||t.row>=rows||t.col>=cols));
      ({a,b}=edge??pairs[Math.floor(random()*pairs.length)]);
    }
    g.select(a);assert.equal(g.select(b).kind,'matched');
  }
  assert.equal(s.phase,'won');
  return s.paw;
}

const talents=Array(8).fill(0),both=Array(8).fill(0);
const shapes=new Set(),opens=[],pairs=[],wins=Array(8).fill(0);
let shuffles=0,auto=0,full=0,low=Infinity,stamps=0,letters=0,incidental=0;
const deals=[];
assert.equal(lastStop,1000);
for(let n=141;n<=lastStop;n++){
  const l=getLevel(travelId(n)),{board:b,goal,witness}=l.stages[0];
  assert.equal(l.number,n);assert.ok(verifyWitness(b,witness),String(n));
  assert.ok(!goal||goal.tiles.every(i=>b.cells[i]!==null&&!isExposed(b,i)));
  assert.equal(!!goal,n%5===0);
  const key=shapeKey(b);
  assert.ok(!shapes.has(key),'duplicate '+n);shapes.add(key);
  const play=legalPairs(b);
  assert.ok(!play.some(p=>p.path.length===1&&b.layout[p.a].z===b.layout[p.b].z),'adjacent '+n);
  assert.ok(play.length>=3&&play.length<=14&&beatFits(l,play),String(n));
  opens.push(play.length);pairs.push(witness.length);deals.push(l);
}
console.log(JSON.stringify({shapes:shapes.size,opens:[Math.min(...opens),Math.max(...opens)],pairs:[Math.min(...pairs),Math.max(...pairs)]}));
if(process.argv.includes('--layouts'))process.exit(0);
for(const l of deals){
  if(l.tripPace)assert.ok(earnsPaw(l)||pawTask(l)==='edge'&&[1,2,3].some(i=>earnsPaw(l,i)),'paw '+l.number);
  const craft=craftFor(l);
  const route=postalRoute(l.number);
  if(route){
    assert.ok(!craft&&!l.stages[0].goal);
    const trial=createGame(l,'ltc-1'),s=trial.state;
    for(let hand=0;hand<50&&s.phase!=='won';hand++){
      if(s.phase==='reshuffling')trial.advance(800);
      const moves=legalPairs(s.board);
      const p=moves.find(m=>postalStep(route,s.board,m.a,m.b)===requiredStep(s.post??0))??moves[0];
      trial.select(p.a);trial.select(p.b);
    }
    assert.equal(s.phase,'won');assert.equal(s.post,route.steps,'letter '+l.number);letters++;
  }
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
      g.advance(dt);ms-=dt;
      if(g.assist(cat,undefined,undefined,true,true)?.finishes?.length)full++;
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
  if(route&&s.post===route.steps)incidental++;
  assert.equal(s.phase,'won',String(n));assert.equal(hands+s.rush.total,s.matchCount);
  assert.ok(hands>=.75*s.matchCount);
  if(l.stages[0].goal)assert.equal(s.goalMask,(1<<l.stages[0].goal.tiles.length)-1);
  if(s.talent)talents[cat]++;if(s.talent&&s.fullHit)both[cat]++;
  wins[cat]++;auto+=s.rush.total;shuffles+=s.shuffleCount;low=Math.min(low,s.remainingMs);
}
assert.equal(stamps,172);
assert.equal(letters,86);
console.log(JSON.stringify({letters,incidental}));
assert.ok(both.every(n=>n>20));
console.log(JSON.stringify({wins,talents,both,auto,full,shuffles,stamps,minRemainingMs:low}));
