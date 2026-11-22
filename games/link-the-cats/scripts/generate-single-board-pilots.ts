import { writeFile } from 'node:fs/promises';
import { copyBoard, geometryPairs, isExposed, legalPairs, randomFrom, removePair, verifyWitness } from '../src/core/board.ts';
import type { Board, CatId, StageDefinition, TilePlacement } from '../src/core/types.ts';
import { CONTENT_SEED } from '../src/content/recipes.ts';

type Pair = [number, number];
type Pilot = {
  level: number; rows: number; label: string; missing: Pair[];
  middle: Pair[]; top?: Pair[]; openings: Pair[];
};
const twoPiles = (rows:number[]) => rows.flatMap<Pair>(y=>[.5,1.5,3.5,4.5].map(x=>[x,y]));
const pilots:Pilot[] = [
  {
    level:4,rows:5,label:'揭开窗边',missing:[[0,4],[5,4]],
    middle:[[1.5,1.5],[3.5,1.5],[.5,2.5],[4.5,2.5]],openings:[[0,1],[2,3]],
  },
  {
    level:8,rows:6,label:'两摞之间',missing:[],
    middle:twoPiles([2.5,3.5]),top:[[1,2],[4,2],[1,4],[4,4]],openings:[[0,2],[1,3]],
  },
  {
    level:12,rows:7,label:'找回风铃',missing:[],
    middle:twoPiles([2.5,3.5,4.5]),top:[[1,2],[4,2],[1,3],[4,3],[1,5],[4,5]],openings:[[0,1]],
  },
];
const bellCat:CatId=4;

function makeShape(pilot:Pilot):Board {
  const layout=Array.from({length:6*pilot.rows},(_,i)=>({x:i%6,y:Math.floor(i/6),z:0}))
    .filter(p=>!pilot.missing.some(([x,y])=>p.x===x&&p.y===y));
  for(const [index,plane] of [pilot.middle,pilot.top??[]].entries()) {
    layout.push(...plane.map(([x,y])=>({x,y,z:index+1})));
  }
  return {cols:6,rows:pilot.rows,layout,cells:layout.map(()=>0)};
}

function peel(shape:Board,first:Pair[],rng:()=>number,lateBell:boolean){
  const current=copyBoard(shape),layout=current.layout!;
  const covered=layout.map((_,i)=>!isExposed(shape,i));
  const revealedAt=layout.map(()=>0);
  const witness:Pair[]=[];
  let bellStep=-1;
  while(witness.length*2<layout.length){
    const step=witness.length,choices=geometryPairs(current);
    const pinned=first[step];
    const canRing=(a:number,b:number)=>lateBell&&bellStep===-1&&step>=19&&step<layout.length/2-2&&
      !layout[a].z&&!layout[b].z&&covered[a]&&covered[b]&&Math.max(revealedAt[a],revealedAt[b])>=14;
    const pair=pinned?choices.find(({a,b})=>a===pinned[0]&&b===pinned[1]):bestRoute();
    if(!pair)return;
    if(canRing(pair.a,pair.b))bellStep=step;
    witness.push([pair.a,pair.b]);
    removePair(current,pair.a,pair.b);
    for(const i of layout.keys()){
      if(!revealedAt[i]&&covered[i]&&isExposed(current,i))revealedAt[i]=step+1;
    }
    function bestRoute(){
      let best:typeof choices[number]|undefined,bestRank=-Infinity;
      for(const candidate of choices){
        const {a,b,path}=candidate;
        if(layout[a].z!==layout[b].z)continue;
        // Spread opening matches. Later adjacent matches can run down a cleared aisle.
        const isNeighbor=path.length===1&&path.turns===0;
        const rank=rng()*5+Math.min(path.length,7)*.16+path.turns*.2+
          (isNeighbor?(step<7?-4:-1.25):0)+(canRing(a,b)?10:0);
        if(rank>bestRank){best=candidate;bestRank=rank;}
      }
      return best;
    }
  }
  if(lateBell&&bellStep<0)return;
  return {witness,bellStep,bellReveal:bellStep<0?undefined:Math.max(...witness[bellStep].map(i=>revealedAt[i]))};
}

function optimize(shape:Board,witness:Pair[],bellStep:number,pilot:Pilot,rng:()=>number){
  const layout=shape.layout!;
  const owner=new Map(witness.flatMap(([a,b],step)=>[[a,step],[b,step]] as const));
  const place=(p:TilePlacement)=>[p.x,p.y,p.z].join(':');
  const at=new Map(layout.map((p,i)=>[place(p),owner.get(i)!]));
  const adjacency:Pair[]=[],lines:number[][]=[];
  for(const [i,p] of layout.entries())for(const [dx,dy] of [[1,0],[0,1]]){
    const here=owner.get(i)!;
    const next=at.get(place({...p,x:p.x+dx,y:p.y+dy}));
    const further=at.get(place({...p,x:p.x+2*dx,y:p.y+2*dy}));
    if(next!==undefined)adjacency.push([here,next]);
    if(next!==undefined&&further!==undefined)lines.push([here,next,further]);
  }
  const opening=geometryPairs(shape).map(({a,b,path})=>
    [owner.get(a)!,owner.get(b)!,Number(path.length===1&&path.turns===0)] as const);
  const cats=(pilot.level===12?[0,1,2,3,5,6,7]:pilot.level===8?[0,1,2,3,4,5,6,7]:[0,1,2,3,4,5,6]) as CatId[];
  const movable=witness.map((_,i)=>i).filter(i=>i>=pilot.openings.length&&i!==bellStep);
  const colors:CatId[]=Array(witness.length);
  pilot.openings.forEach((_,i)=>{colors[i]=cats[i];});
  if(bellStep>=0)colors[bellStep]=bellCat;
  const fillers=cats.slice(pilot.openings.length);
  movable.forEach((step,i)=>{colors[step]=fillers[i%fillers.length];});
  for(let i=movable.length-1;i>0;i--){
    const a=movable[i],b=movable[Math.floor(rng()*(i+1))];
    [colors[a],colors[b]]=[colors[b],colors[a]];
  }
  let best=[...colors],bestScore=score(),rank=bestScore;
  for(let move=0;move<260;move++){
    const a=movable[Math.floor(rng()*movable.length)],b=movable[Math.floor(rng()*movable.length)];
    if(colors[a]===colors[b])continue;
    [colors[a],colors[b]]=[colors[b],colors[a]];
    const next=score();
    if(next<=rank||rng()<Math.exp((rank-next)/(4*(1-move/260)))){
      rank=next;
      if(rank<bestScore){bestScore=rank;best=[...colors];}
    }else [colors[a],colors[b]]=[colors[b],colors[a]];
  }
  const cells:CatId[]=Array(layout.length);
  witness.forEach(([a,b],i)=>{cells[a]=cells[b]=best[i];});
  return {board:{...shape,cells},rank:bestScore};

  function score(){
    let easy=0,options=0,extras=0,runs=0;
    for(const [a,b,neighbor] of opening)if(colors[a]===colors[b]){easy+=neighbor;options++;}
    for(const [a,b] of adjacency)if(a!==b&&colors[a]===colors[b])extras++;
    for(const [a,b,c] of lines)if(colors[a]===colors[b]&&colors[b]===colors[c])runs++;
    return easy*120+runs*110+extras*3+Math.max(0,options-8)*5;
  }
}

function trialStalls(board:Board,firstSeed:number,spacing:number,count:number){
  let stalls=0;
  for(let trial=0;trial<count;trial++){
    const test=copyBoard(board),rand=randomFrom(firstSeed+trial*spacing);
    for(let i=0;i<test.cells.length;i+=2){
      const pairs=legalPairs(test);
      if(!pairs.length){stalls++;break;}
      const {a,b}=pairs[Math.floor(rand()*pairs.length)];
      removePair(test,a,b);
    }
  }
  return stalls;
}

function generate(pilot:Pilot):StageDefinition{
  const shape=makeShape(pilot),first:Pair[]=pilot.openings.map(([a,b])=>{
    const offset=shape.cells.length-(pilot.top??pilot.middle).length;
    return [a+offset,b+offset];
  });
  const finalists:{board:Board;witness:Pair[];bellReveal?:number;rank:number}[]=[];
  for(let attempt=0;attempt<90;attempt++){
    const rng=randomFrom(404739+pilot.level*1907+attempt*9973);
    const route=peel(shape,first,rng,pilot.level===12);
    if(!route)continue;
    const {witness,bellStep,bellReveal}=route;
    const pick=optimize(shape,witness,bellStep,pilot,rng);
    finalists.push({...pick,witness,bellReveal});
  }
  finalists.sort((a,b)=>a.rank-b.rank);
  let best:typeof finalists[number]|undefined,bestRank=Infinity,bestStalls:number[]=[];
  for(const candidate of finalists.slice(0,32)){
    const stalls=[
      trialStalls(candidate.board,CONTENT_SEED+pilot.level*997,31,50),
      trialStalls(candidate.board,20261123+pilot.level*8191,19,50),
    ];
    const rank=candidate.rank+stalls[0]*4+stalls[1]*4+Math.max(...stalls)*3;
    if(rank<bestRank){best=candidate;bestRank=rank;bestStalls=stalls;}
  }
  if(!best||!verifyWitness(best.board,best.witness))throw Error('No verified deal for '+pilot.level);
  const adjacent=legalPairs(best.board).filter(({path})=>path.length===1&&path.turns===0).length;
  if(adjacent)throw Error('Adjacent opening for '+pilot.level);
  console.log(JSON.stringify({level:pilot.level,tiles:shape.cells.length,legalPairs:legalPairs(best.board).length,
    adjacent,bellReveal:best.bellReveal,stalls:bestStalls}));
  return {
    id:pilot.level+'-1',label:pilot.label,board:best.board,witness:best.witness,
    ...(pilot.level===12?{bellCat}:{}),
  };
}

const stages=pilots.map(pilot=>[pilot.level,generate(pilot)] as const);
await writeFile(new URL('../src/content/single-board-pilots.ts',import.meta.url),[
  '// Generated by scripts/generate-single-board-pilots.ts.',
  "import type { StageDefinition } from '../core/types.ts';",
  '',
  'export const singleBoardPilots: Readonly<Partial<Record<number, StageDefinition>>> = {',
  ...stages.map(([level,stage])=>'  '+level+': '+JSON.stringify(stage)+','),
  '};',
  '',
].join('\n'));
