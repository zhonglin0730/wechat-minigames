import type {Board,CatId,LevelDefinition,StageGoal} from '../core/types.ts';
import {geometryPairs,isExposed,randomFrom} from '../core/board.ts';
import {journeyLevels} from './journey-levels.ts';

import {travelId,destination,tripNumber,stationIndex} from '../core/itinerary.ts';
export {travelId,destination,tripNumber,lastStop} from '../core/itinerary.ts';

// Leave all authored tasks, trips with recorded routes and station finales
// untouched. Each half-station opens fast and builds into a four-layer climb.
export const tripBeat=(n:number)=>n%10===1?1:n%10===3?2:n%10===9?3:0;

// Removing complete witness pairs can only open routes. Keep their order and
// recolour the remaining pairs together. Neither the date nor a retry changes a deal.
export function dealTrip(n:number,beat:number,seed:number):LevelDefinition{
  const rand=randomFrom(301139+n*733+seed*100003),chapter=stationIndex(n)%6+1;
  const source=journeyLevels[((n-141)*29+17+seed*13)%68].stages[0];
  const {cols,rows}=source.board;
  const flipX=rand()<.5,flipY=rand()<.5;
  const layout=source.board.layout!.map(({x,y,z})=>({x:flipX?cols-1-x:x,y:flipY?rows-1-y:y,z}));
  const board:Board={cols,rows,layout,cells:source.board.cells.slice()};
  const {cells}=board;
  const drop=([a,b]:number[])=>{cells[a]=cells[b]=null;};
  if(beat){
    // Short climbs take more from the canopy; the middle deal leaves that
    // canopy in place. No pair is split and the untouched solution stays valid.
    const keep=(beat===1?31:beat===2?36:40)+Math.floor(rand()*3);
    const ranked=source.witness.map(pair=>{
      const height=layout[pair[0]].z+layout[pair[1]].z;
      return {pair,key:rand()+(beat===1?-.12:.15)*height};
    }).sort((a,b)=>a.key-b.key);
    for(let i=0;i<ranked.length-keep;i++)drop(ranked[i].pair);
  }else{
    const remove=new Set<number>();
    const count=2+Math.floor(rand()*3)+(n%5===1?2:0);
    while(remove.size<count)remove.add(Math.floor(rand()*source.witness.length));
    for(const i of remove)drop(source.witness[i]);
  }
  const roof:[number,number][]=[];
  if(beat===3){
    // Cycle through a rectangle, diamond, staircase and fork. Vary which
    // two go together independently, so a familiar silhouette is not a hint.
    const top=layout.length,visit=Math.floor(n/10);
    const form=visit%4,start=1.5+Math.floor(rand()*[3,1,2,1][form]);
    const points=[[[1,0],[3,0],[1,2],[3,2]],[[2,0],[1,2],[3,2],[2,4]],
      [[1,0],[3,1],[1,2],[3,3]],[[1,0],[3,0],[2,2],[2,4]]][form];
    for(const [x,y] of points){
      layout.push({x:x+.5,y:start+y,z:3});cells.push(0);
    }
    const p=visit%3;
    roof.push([top,top+p+1],[top+(p+1)%3+1,top+(p+2)%3+1]);
  }
  const adjacent=(i:number,j:number)=>{
    const a=layout[i],b=layout[j];
    return a.z===b.z&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
  };
  for(const pair of source.witness){
    const [a,b]=pair;
    if(adjacent(a,b)&&isExposed(board,a)&&isExposed(board,b))drop(pair);
  }
  const witness=roof.concat(source.witness.filter(([i])=>cells[i]!==null));
  const painted:number[]=[],counts=Array(8).fill(0);
  const free=new Set(cells.flatMap((_,i)=>isExposed(board,i)?[i]:[]));
  // Spread copies that would otherwise give away the next several links.
  const links=layout.map(()=>new Set<number>());
  for(const {a,b} of geometryPairs(board)){links[a].add(b);links[b].add(a);}
  const conflictWeight=beat===1?0.6:beat===2?6:n%5===1?1:3;
  for(const [a,b] of witness){
    const blocked=new Set(painted.filter(j=>free.has(a)&&adjacent(a,j)||free.has(b)&&adjacent(b,j)).map(j=>cells[j]));
    const conflicts=Array(8).fill(0);
    for(const j of painted)if(links[a].has(j)||links[b].has(j))conflicts[cells[j]!]++;
    let best=Infinity,cat=0;
    for(let i=0;i<8;i++){
      const score=(blocked.has(i as CatId)?100:0)+counts[i]+conflicts[i]*conflictWeight+rand()*1.8;
      if(score<best){best=score;cat=i;}
    }
    counts[cat]++;
    cells[a]=cells[b]=cat as CatId;
    for(const i of [a,b])if(free.has(i))painted.push(i);
  }
  // Adjust only cross-links, retaining both the witness and opening spacing.
  let open=0;
  for(const i of free)for(const j of links[i])if(j>i&&cells[i]===cells[j])open++;
  const target=beat===2?6:n%5===1?14:12;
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
  // Keep the original station slope and the original limit on long climbs.
  // Scale shorter boards against the 41-pair norm, not a flat time bonus.
  let seconds=280-Math.floor((n-141)/34)+(goal?12:0);
  if(beat&&beat!==3)seconds=Math.round(seconds*witness.length/41);
  return {id,number:n,label,chapter,timeLimitMs:seconds*1000,stages:[{id,label,board,witness,goal}],
    ...(beat?{tripPace:1 as const}:{})};
}
let last:LevelDefinition|undefined;
// One fixed seed per changed slot. Regenerate with scripts/trip-deals.mjs --seeds.
const seeds='000100000020110721000041100000021120110430000110020040431000110000010081451300220010001070140000460520101010100230010220200341100000021021100230100111220151031200010000411681002000020110000010040000160020000240000330150220060041000000021171000030000011020351';
export function voyageLevel(id:string,legacy=false){
  if(last?.id===id&&(!tripBeat(last.number)||!!last.tripPace!==legacy))return last;
  const n=tripNumber(id);
  if(!n)return;
  const beat=legacy?0:tripBeat(n);
  const seed=beat&&Number(seeds[Math.floor((n-141)/10)*3+beat-1]);
  return last=dealTrip(n,beat,seed);
}
