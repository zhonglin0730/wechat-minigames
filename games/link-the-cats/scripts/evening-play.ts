import {legalPairs,randomFrom} from '../src/core/board.ts';
import {createGame,stars} from '../src/core/game.ts';
import {eveningAt,eveningProgress,eveningGoal} from '../src/core/evenings.ts';
import {getLevel} from '../src/content/levels.ts';
import {travelId} from '../src/core/itinerary.ts';
import type {LevelDefinition,RunState} from '../src/core/types.ts';

// Test-only strategy. Look ahead by a single hand, without following the solution.
export function chooseEvening(level:LevelDefinition,s:RunState,random?:()=>number){
  const k=eveningAt(level.number,s);
  const pairs=legalPairs(s.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length);
  if(random)return pairs[Math.floor(random()**2*Math.min(5,pairs.length))];
  return pairs.map(p=>{
    const g=createGame(level,s.runId,s);
    g.select(p.a);const r=g.select(p.b);
    const leaf=g.state.leaves;
    return {p,rank:eveningProgress(k,g.state)*100+Number(!!leaf)*10+(r.revealed?.length??0)-p.path.turns*.2};
  }).sort((a,b)=>b.rank-a.rank)[0].p;
}
export function tryEvening(n:number,pace:number,seed:number,active:boolean){
  const level=getLevel(travelId(n))!,k=eveningAt(n);
  const g=createGame(level,'ltc-1'),s=g.state,random=randomFrom(1327+n*71+seed*173);
  s.companionAtStart=0;
  let hands=0,done=0;
  while(s.phase!=='won'&&s.phase!=='timeout'){
    if(s.phase==='reshuffling')g.advance(510);
    let left=Math.round(pace*(.65+random()*.7));
    while(left>0&&s.phase==='playing'){
      const dt=(s.rush?.until??0)>s.elapsedMs?Math.min(160,left):left;
      g.advance(dt);left-=dt;g.assist(0);
    }
    if(s.phase!=='playing')break;
    const p=chooseEvening(level,s,active&&!done?undefined:random);
    g.select(p.a,true,0);
    if(g.select(p.b,true,0,false,true).kind!=='matched')throw Error('配对失败 '+n);
    if(++hands>level.stages[0].witness.length)throw Error('未收盘 '+n);
    if(!done&&eveningProgress(k,s)===eveningGoal(k,s))done=hands;
  }
  return {n,pace,seed,active,hands,done,auto:s.rush?.total??0,rating:stars(level,s),phase:s.phase};
}
