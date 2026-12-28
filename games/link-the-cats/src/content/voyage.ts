import type {Board,CatId,LevelDefinition,StageGoal} from '../core/types.ts';
import {geometryPairs,isExposed,randomFrom} from '../core/board.ts';
import {journeyLevels} from './journey-levels.ts';

import {travelId,destination,tripNumber,stationIndex} from '../core/itinerary.ts';
export {travelId,destination,tripNumber,lastStop} from '../core/itinerary.ts';

// Removing complete witness pairs can only open routes. Keep their order and
// recolour the remaining pairs together. Neither the date nor a retry changes a deal.
function build(n:number):LevelDefinition{
  const rand=randomFrom(301139+n*733),chapter=stationIndex(n)%6+1;
  const source=journeyLevels[((n-141)*29+17)%68].stages[0];
  const {cols,rows}=source.board;
  const flipX=rand()<.5,flipY=rand()<.5;
  const layout=source.board.layout!.map(({x,y,z})=>({x:flipX?cols-1-x:x,y:flipY?rows-1-y:y,z}));
  const board:Board={cols,rows,layout,cells:source.board.cells.slice()};
  const {cells}=board;
  const drop=([a,b]:number[])=>{cells[a]=cells[b]=null;};
  const draw=()=>Math.floor(rand()*source.witness.length);
  const remove=new Set<number>();
  const count=2+Math.floor(rand()*3)+(n%5===1?2:0);
  while(remove.size<count)remove.add(draw());
  for(const i of remove)drop(source.witness[i]);
  const adjacent=(i:number,j:number)=>{
    const a=layout[i],b=layout[j];
    return a.z===b.z&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
  };
  for(const pair of source.witness){
    const [a,b]=pair;
    if(adjacent(a,b)&&isExposed(board,a)&&isExposed(board,b))drop(pair);
  }
  const witness=source.witness.filter(([i])=>cells[i]!==null);
  const painted:number[]=[],counts=Array(8).fill(0);
  const free=new Set(cells.flatMap((_,i)=>isExposed(board,i)?[i]:[]));
  // Spread copies that would otherwise give away the next several links.
  const links=layout.map(()=>new Set<number>());
  for(const {a,b} of geometryPairs(board)){links[a].add(b);links[b].add(a);}
  for(const [a,b] of witness){
    const blocked=new Set(painted.filter(j=>free.has(a)&&adjacent(a,j)||free.has(b)&&adjacent(b,j)).map(j=>cells[j]));
    const conflicts=Array(8).fill(0);
    for(const j of painted)if(links[a].has(j)||links[b].has(j))conflicts[cells[j]!]++;
    let best=Infinity,cat=0;
    for(let i=0;i<8;i++){
      const score=(blocked.has(i as CatId)?100:0)+counts[i]+conflicts[i]*(n%5===1?1:3)+rand()*1.8;
      if(score<best){best=score;cat=i;}
    }
    counts[cat]++;
    cells[a]=cells[b]=cat as CatId;
    for(const i of [a,b])if(free.has(i))painted.push(i);
  }
  // Adjust only cross-links, retaining both the witness and opening spacing.
  let open=0;
  for(const i of free)for(const j of links[i])if(j>i&&cells[i]===cells[j])open++;
  const target=n%5===1?14:12;
  for(const [a,b] of witness){
    if(open>=3&&open<=target)break;
    const old=cells[a]!,touch=Array(8).fill(0),avoid=new Set<number>();
    for(const i of [a,b])for(const j of links[i]){
      if(j===a||j===b)continue;
      touch[cells[j]!]++;
      if(adjacent(i,j))avoid.add(cells[j]!);
    }
    for(let k=0;k<8;k++){
      if(k===old||counts[k]>=7||counts[old]<=3||avoid.has(k))continue;
      const next=open+touch[k]-touch[old];
      if(open<3?next>open:next<open&&next>=3){
        open=next;cells[a]=cells[b]=k as CatId;counts[old]--;counts[k]++;break;
      }
    }
  }
  const id=travelId(n);
  let goal:StageGoal|undefined;
  if(n%5===0){
    const kind=n%20===5?'reveal':n%20===10?'collect':n%20===15?'dismantle':
      (['reveal','collect','dismantle'] as const)[(chapter-1)%3];
    const size=(n%20===0?5:3)+Number(n>600);
    const buried=witness.flat().filter(i=>!free.has(i));
    const tiles=Array.from({length:size},(_,j)=>buried[Math.floor(buried.length*(j+.45)/size)]);
    goal={kind,tiles};
  }
  const label=destination(n);
  // The first outing after each target is a lighter board. Tighten by at
  // most 25 seconds over the whole trip, with more time on marked boards.
  const seconds=280-Math.floor((n-141)/34)+(goal?12:0);
  return {id,number:n,label,chapter,timeLimitMs:seconds*1000,stages:[{id,label,board,witness,goal}]};
}
let last:LevelDefinition|undefined;
export function voyageLevel(id:string){
  if(last?.id===id)return last;
  const n=tripNumber(id);
  if(n)return last=build(n);
}
