import {packJourneyShape} from '../src/content/journey-shape.ts';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { copyBoard, isExposed, legalPairs, randomFrom, removePair, tileCount, verifyWitness } from '../src/core/board.ts';
import type { Board, CatId, StageGoal, TilePlacement } from '../src/core/types.ts';
import { campaignLevels } from '../src/content/levels.ts';
import { boardSilhouette } from '../src/content/single-board-shapes.ts';
import { buildWitness, paintDeal, stalls } from './generate-single-board-campaign.ts';
import { decodeOpeningDeal } from '../src/content/opening-deal.ts';

type Entry={number:number;rows:number;shape:string;deal:string;seconds:number;goal?:StageGoal;opening:number;sampledStalls:number};
const folder=new URL('../artifacts/journey/',import.meta.url);
await mkdir(folder,{recursive:true});
const checkpoint=new URL('generated.json',folder);
const cached:Entry[]=process.argv.includes('--resume')||process.argv.includes('--refine')||process.argv.includes('--retarget')?JSON.parse(await readFile(checkpoint,'utf8').catch(()=>'[]')):[];
const refineRows=process.argv.includes('--refine')?
  JSON.parse(await readFile(new URL('level-metrics.json',folder),'utf8')).rows:[];
const refine=new Set<number>(refineRows.filter((row:any)=>row.sampledDeadlockRate>.30).map((row:any)=>row.number-72));
for(let i=1;i<refineRows.length;i++)if(Math.abs(refineRows[i].sampledDeadlockRate-refineRows[i-1].sampledDeadlockRate)>.25){
  const higher=refineRows[i].sampledDeadlockRate>refineRows[i-1].sampledDeadlockRate?refineRows[i]:refineRows[i-1];
  refine.add(higher.number-72);
}
const excluded=new Set(campaignLevels.map(level=>boardSilhouette(level.stages[0].board)));
for(const entry of cached)excluded.add(boardSilhouette({cols:6,rows:entry.rows,
  layout:entry.shape.match(/.../g)!.map(p=>({x:parseInt(p[0],16)/2,y:parseInt(p[1],16)/2,z:Number(p[2])})),
  cells:Array(entry.shape.length/3).fill(0)}));

function shuffled<T>(values:T[],rng:()=>number){
  for(let i=values.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[values[i],values[j]]=[values[j],values[i]];}
  return values;
}

function shapeFor(n:number,attempt:number):Board {
  const rng=randomFrom(261123+n*7919+attempt*104729);
  const rows=8,cols=6;
  const base:TilePlacement[]=Array.from({length:48},(_,i)=>({x:i%6,y:Math.floor(i/6),z:0}));
  // Six recurring construction ideas, with different real holes and cover positions.
  const family=(n-1)%6;
  const prefer=(p:TilePlacement)=>family===0?Math.abs(p.x-2.5):family===1?Math.abs(p.y-3.5):
    family===2?Math.abs(p.x-p.y*.65):family===3?(p.x+p.y)%2:family===4?Math.min(p.x,5-p.x,p.y,7-p.y):Math.abs(p.x+p.y*.6-4.6);
  const chosen=shuffled([...base],rng).sort((a,b)=>prefer(a)-prefer(b));
  const holes=new Set(chosen.slice(0,n<23?4:2).map(p=>p.x+':'+p.y));
  const bottom=base.filter(p=>!holes.has(p.x+':'+p.y));
  const overlaps=(a:TilePlacement,b:TilePlacement)=>Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1;
  const targetMiddle=n<45?28:30;
  const middle=shuffled(Array.from({length:35},(_,i)=>({x:i%5+.5,y:Math.floor(i/5)+.5,z:1}))
    .filter(p=>bottom.filter(q=>overlaps(p,q)).length>=2),rng).slice(0,targetMiddle);
  const targetTop=16;
  const upper=shuffled(Array.from({length:24},(_,i)=>({x:i%4+1,y:Math.floor(i/4)+1,z:2}))
    .filter(p=>middle.filter(q=>overlaps(p,q)).length>=2),rng).slice(0,targetTop);
  if(middle.length<targetMiddle||upper.length<targetTop)return shapeFor(n,attempt+10000);
  const layout=[...bottom,...middle,...upper].sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);
  return {cols,rows,layout,cells:layout.map(()=>0 as CatId)};
}

function goalFor(n:number,board:Board,witness:[number,number][]):StageGoal|undefined {
  if(n%4!==0)return;
  const kind=(['reveal','collect','dismantle'] as const)[(n/4-1)%3];
  const lower=board.layout!.flatMap((p,i)=>p.z===0&&!isExposed(board,i)?[i]:[]);
  const revealed=new Map<number,number>();
  const removed=new Map(witness.flatMap(([a,b],step)=>[[a,step],[b,step]] as const));
  const replay=copyBoard(board);
  for(const [step,[a,b]] of witness.entries()){
    removePair(replay,a,b);
    for(const id of lower)if(!revealed.has(id)&&(replay.cells[id]===null||isExposed(replay,id)))revealed.set(id,step);
  }
  const target=kind==='collect'?2:kind==='dismantle'?6:3;
  const eligible=lower.filter(id=>revealed.get(id)!>=3&&revealed.get(id)!<witness.length-3&&
    (kind==='reveal'||removed.get(id)!<witness.length-3))
    .sort((a,b)=>revealed.get(a)!-revealed.get(b)!);
  for(let attempt=0;attempt<30;attempt++){
    const selected:number[]=[],candidates=attempt?shuffled([...eligible],randomFrom(n*7919+attempt*997)):[...eligible];
    while(selected.length<target&&candidates.length){
      const index=Math.floor((selected.length/(target+1))*candidates.length);
      const [id]=candidates.splice(index,1),p=board.layout![id];
      if(selected.every(other=>{
        const q=board.layout![other];
        return Math.hypot(p.x-q.x,p.y-q.y)>=2.5;
      }))selected.push(id);
    }
    if(selected.length===target)return {kind,tiles:selected};
  }
}

function encode(board:Board,witness:[number,number][]) {
  const shape=board.layout!.map(p=>(p.x*2).toString(16)+(p.y*2).toString(16)+p.z).join('');
  const deal=witness.map(([a,b])=>String.fromCharCode(32+a,32+b)+board.cells[a]).join('');
  return {shape,deal};
}

function trainingStalls(board:Board,number:number,limit:number,seed=1281123){
  let count=0;
  const layout=board.layout!;
  for(let trial=0;trial<50;trial++){
    const current=copyBoard(board),rng=randomFrom(seed+number*997+trial*31);
    for(let step=0;step<tileCount(board)/2;step++){
      const pairs=legalPairs(current);
      if(!pairs.length){count++;break;}
      const pair=pairs[Math.floor(rng()*pairs.length)];
      removePair(current,pair.a,pair.b);
    }
    if(count>limit)return count;
  }
  return count;
}

const limit=Number(process.argv.find(arg=>arg.startsWith('--limit='))?.split('=')[1]??68);
for(let n=1;n<=limit;n++){
  if(cached[n-1]&&!refine.has(n))continue;
  let best:Entry|undefined,bestRank=Infinity;
  for(let attempt=0;attempt<600;attempt++){
    const shape=shapeFor(n,Math.floor(attempt/3));
    const silhouette=boardSilhouette(shape);
    if(excluded.has(silhouette))continue;
    const rng=randomFrom(123011+n*3571+attempt*997);
    const witness=buildWitness(shape,72+n,rng);
    if(!witness)continue;
    const painted=paintDeal(shape,72,witness,rng,14);
    const opening=legalPairs(painted.board);
    if(opening.length<4||opening.length>16||opening.some(pair=>pair.path.length===1&&pair.path.turns===0))continue;
    if(!verifyWitness(painted.board,witness))throw Error('Invalid witness '+n);
    const goal=goalFor(n,painted.board,witness);
    if(n%4===0&&!goal)continue;
    const sampledStalls=stalls(painted.board,72+n,12);
    if(sampledStalls>2)continue;
    const trainingLimit=refine.has(n)?6:8;
    const independent=trainingStalls(painted.board,72+n,trainingLimit);
    if(independent>trainingLimit)continue;
    if(refine.has(n)&&trainingStalls(painted.board,72+n,10,2281123)>10)continue;
    const rank=sampledStalls*25+painted.rank+independent*20;
    if(rank>=bestRank)continue;
    const entry={number:n,rows:8,...encode(painted.board,witness),seconds:Math.round(witness.length*(6.4-(n-1)*.35/67)*10)/10,
      ...(goal?{goal}:{}),opening:opening.length,sampledStalls};
    best=entry;bestRank=rank;
    if(sampledStalls<=2)break;
  }
  if(!best)throw Error('Could not generate journey '+n);
  cached[n-1]=best;
  excluded.add(boardSilhouette({cols:6,rows:8,layout:best.shape.match(/.../g)!.map(s=>({x:parseInt(s[0],16)/2,y:parseInt(s[1],16)/2,z:Number(s[2])})),cells:Array(best.shape.length/3).fill(0)}));
  await writeFile(checkpoint,JSON.stringify(cached,null,2)+'\n');
  console.log(JSON.stringify({number:n,cards:best.shape.length/3,opening:best.opening,stalls:best.sampledStalls,goal:best.goal?.kind,seconds:best.seconds}));
}
if(cached.length===68){
  if(process.argv.includes('--retarget'))for(const entry of cached){
    if(entry.number%4)continue;
    const layout=entry.shape.match(/.../g)!.map(p=>({x:parseInt(p[0],16)/2,y:parseInt(p[1],16)/2,z:Number(p[2])}));
    const {cells,witness}=decodeOpeningDeal(layout.length,entry.deal);
    const goal=goalFor(entry.number,{cols:6,rows:8,layout,cells},witness);
    if(!goal)throw Error('Retarget failed '+entry.number);
    entry.goal=goal;
  }
  await writeFile(checkpoint,JSON.stringify(cached,null,2)+'\n');
  const lines=cached.map(entry=>'  '+JSON.stringify([packJourneyShape(entry.shape),entry.deal,entry.seconds,entry.goal??null])+',');
  await writeFile(new URL('../src/content/journey-data.ts',import.meta.url),
    '// Generated offline by scripts/generate-journey.ts. Published layouts are stable.\n'+
    'import type { StageGoal } from "../core/types.ts";\n'+
    'export const journeyData:readonly (readonly [string,string,number,StageGoal|null])[]=[\n'+lines.join('\n')+'\n];\n');
}
