import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { copyBoard, geometryPairs, isExposed, legalPairs, randomFrom, removePair, tileCount, verifyWitness } from '../src/core/board.ts';
import type { Board, CatId, LegalPair, StageDefinition, TilePlacement } from '../src/core/types.ts';
import { legacyBalancedCampaignLevels } from '../src/content/level-history.ts';
import { boardSilhouette, decodeSingleBoard } from '../src/content/single-board-shapes.ts';
import { singleBoardCampaignData } from '../src/content/single-board-campaign-data.ts';
import { singleBoardPilots } from '../src/content/single-board-pilots.ts';
import { playtestShapeRefinements } from '../src/content/playtest-shape-refinements.ts';
import { campaignPacingAdjustments } from '../src/content/campaign-pacing-adjustments.ts';
import { campaignVarietyAdjustments } from '../src/content/campaign-variety-adjustments.ts';
import { CONTENT_SEED } from '../src/content/recipes.ts';

type Pair = [number, number];
type Shape = {source:string; transform:string; board:Board};
type Refinement = {level:number; excluded:string[]; pacing?:true};
const pacingTargets = new Map([
  [14,{opening:[8,13],covered:[35,38],deadlocks:9}],
  [15,{opening:[9,14],covered:[39,42],deadlocks:9}],
  [23,{opening:[8,15],covered:[38,43],deadlocks:9}],
  [26,{opening:[10,16],covered:[47,47],deadlocks:10}],
  [27,{opening:[10,17],covered:[48,48],deadlocks:10}],
  [35,{opening:[9,16],covered:[46,52],deadlocks:8}],
  [48,{opening:[10,16],covered:[46,52],deadlocks:7}],
  [66,{opening:[12,18],covered:[56,56],deadlocks:7}],
  [67,{opening:[13,19],covered:[52,52],deadlocks:11}],
]);
const pilots = [4,8,12];
const startCounts = [8,20,24,32,36,40,44,48,50,54,58,60];
const cardsAt = (level:number) => startCounts[level-1] ?? 60+2*Math.floor((level-12)*16/60);
const near = ({path}:LegalPair) => path.length===1 && path.turns===0;
const place = ({x,y,z}:TilePlacement) => `${x}:${y}:${z}`;
const catalog = legacyBalancedCampaignLevels.flatMap(level=>level.stages);
const templates = new Map<number,StageDefinition[]>();
for(const stage of catalog){
  const counts=[0,0,0];
  if(!stage.board.layout)continue;
  stage.board.layout.forEach((p,i)=>{if(stage.board.cells[i]!==null)counts[p.z]++;});
  if(counts.some(n=>n%2))continue;
  const size=tileCount(stage.board);
  templates.set(size,[...(templates.get(size)??[]),stage]);
}

function tutorialShape(level:number):Shape {
  const lists:TilePlacement[][] = [
    [[1,1],[2,1],[3,1],[4,1],[2,2],[3,2]].map(([x,y])=>({x,y,z:0})),
    [], [],
  ];
  const upper:Pair[][]=[[[1.5,1],[3.5,1]],[[1.5,1.5],[3.5,.5]],[[1.5,1.5],[3.5,1.5]]];
  const rows=4;
  if(level!==1){
    const prior=legacyBalancedCampaignLevels[level-1].stages[0].board;
    const holes=level===2?[16,17]:[17,19];
    lists[level-1]=prior.cells.flatMap((cat,i)=>cat===null||holes.includes(i)?[]:[{x:i%6,y:Math.floor(i/6),z:0}]);
  }
  const layout=[...lists[level-1],...upper[level-1].map(([x,y])=>({x,y,z:1}))];
  return {
    source:layout.map(p=>`${(p.x*2).toString(16)}${(p.y*2).toString(16)}${p.z}`).join(','),transform:String(rows),
    board:{cols:6,rows,layout,cells:layout.map(()=>0)},
  };
}

export function templateChoices(level:number,excluded:string[]=[]){
  return templates.get(cardsAt(level))!.filter(stage=>
    (level<8||stage.board.layout!.some(p=>p.z===2))&&(!excluded.length||!excluded.includes(boardSilhouette(stage.board))));
}

function getShape(level:number, attempt:number, excluded:string[]=[], chosenTemplates?:StageDefinition[]):Shape {
  if(level<=3)return tutorialShape(level);
  const choices=chosenTemplates??templateChoices(level,excluded);
  const stage=level===72 ? choices.find(stage=>stage.id==='72-3')! : choices[(level*7+attempt)%choices.length];
  const {rows,cols}=stage.board;
  const flip=level===72 ? 0 : (level+attempt)%4;
  const layout=stage.board.layout!.map(({x,y,z})=>({x:flip&1?cols-1-x:x,y:flip&2?rows-1-y:y,z}));
  return {source:stage.id,transform:`${flip&1}${(flip>>1)&1}`,board:{...stage.board,layout,
    cells:stage.board.cells.map(cat=>cat===null?null:0)}};
}

export function buildWitness(shape:Board, level:number, rng:()=>number):Pair[]|undefined {
  const board=copyBoard(shape), layout=board.layout!;
  const originallyExposed=layout.map((_,i)=>isExposed(shape,i));
  const witness:Pair[]=[];
  const pairs=tileCount(shape)/2;
  while(witness.length<pairs){
    const step=witness.length;
    const routes=geometryPairs(board);
    const forceTutorial=level<=3 && step===0;
    let best:LegalPair|undefined, bestRank=-Infinity;
    for(const route of routes){
      const {a,b,path}=route;
      if(layout[a].z!==layout[b].z)continue;
      if(forceTutorial && (path.turns!==level-1 || level===3 && !path.points.some(({row,col})=>row<0||row>=board.rows||col<0||col>=board.cols)))continue;
      const wasExposed=originallyExposed[a]&&originallyExposed[b];
      const rank=rng()*8+Math.min(path.length,7)*.25+path.turns*.35+
        (wasExposed && near(route)?-20:0)+(step<2&&layout[a].z>0?2:0);
      if(rank>bestRank){best=route;bestRank=rank;}
    }
    if(!best)return undefined;
    witness.push([best.a,best.b]);
    removePair(board,best.a,best.b);
  }
  return witness;
}

export function paintDeal(shape:Board, level:number, witness:Pair[], rng:()=>number, openingLimit?:number){
  const layout=shape.layout!;
  const owner=new Map(witness.flatMap(([a,b],i)=>[[a,i],[b,i]] as const));
  const exposed=geometryPairs(shape).map(p=>[owner.get(p.a)!,owner.get(p.b)!,Number(near(p)),
    Number(layout[p.a].z===0&&layout[p.b].z===0),Number(layout[p.a].z!==layout[p.b].z)] as const);
  const positions=new Map(layout.flatMap((p,i)=>shape.cells[i]===null?[]:[[place(p),owner.get(i)!] as const]));
  const adjacent:Pair[]=[], lines:[number,number,number][]=[];
  for(const [i,p] of layout.entries())for(const [dx,dy] of [[1,0],[0,1]]){
    if(shape.cells[i]===null)continue;
    const a=owner.get(i)!,b=positions.get(place({...p,x:p.x+dx,y:p.y+dy}));
    if(b===undefined)continue;
    adjacent.push([a,b]);
    const c=positions.get(place({...p,x:p.x+dx*2,y:p.y+dy*2}));
    if(c!==undefined)lines.push([a,b,c]);
  }
  const catCount=level<=3?4:witness.length<20?7:8;
  const colors=witness.map((_,i)=>(i%catCount) as CatId);
  const top = witness.flatMap(([a],i)=>layout[a].z===2 ? [i] : []);
  const remaining = witness.map((_,index)=>index).filter(i=>level!==72||!top.includes(i));
  if(level===72)top.forEach((i,cat)=>{colors[i]=cat as CatId;});
  remaining.forEach((i,index)=>{colors[i]=(index%catCount) as CatId;});
  for(let i=remaining.length-1;i>0;i--){
    const a=remaining[i],b=remaining[Math.floor(rng()*(i+1))];
    [colors[a],colors[b]]=[colors[b],colors[a]];
  }
  let best=[...colors], bestRank=rank(), current=bestRank;
  for(let step=0;step<450;step++){
    const allowed=level===72&&step%4===0?top:remaining;
    const a=allowed[Math.floor(rng()*allowed.length)],b=allowed[Math.floor(rng()*allowed.length)];
    if(colors[a]===colors[b])continue;
    [colors[a],colors[b]]=[colors[b],colors[a]];
    const next=rank();
    if(next<=current||rng()<Math.exp((current-next)/(7*(1-step/450)))){
      current=next;
      if(next<bestRank){bestRank=next;best=[...colors];}
    }else [colors[a],colors[b]]=[colors[b],colors[a]];
  }
  const cells=shape.cells.map((cat,i)=>cat===null?null:best[owner.get(i)!]);
  return {board:{...shape,cells}, rank:bestRank};

  function rank(){
    let count=0, direct=0, base=0, mixed=0, neighbors=0, triples=0;
    for(const [a,b,short,low,split] of exposed)if(colors[a]===colors[b]){
      count++;direct+=short;base+=low;mixed+=split;
    }
    for(const [a,b] of adjacent)if(colors[a]===colors[b])neighbors++;
    for(const [a,b,c] of lines)if(colors[a]===colors[b]&&colors[b]===colors[c])triples++;
    const options=level<=3?0:Math.max(0,4-count)*15+Math.max(0,count-9)*2;
    const excess=openingLimit===undefined?0:Math.max(0,count-openingLimit)*30;
    return direct*1500+triples*950+neighbors*5+options+excess+(level===72&&(!base||!mixed)?150:0);
  }
}

export function stalls(board:Board, level:number, samples:number){
  let count=0;
  for(let trial=0;trial<samples;trial++){
    const random=randomFrom(CONTENT_SEED+level*997+trial*31),current=copyBoard(board);
    for(let i=0;i<tileCount(board)/2;i++){
      const pairs=legalPairs(current);
      if(!pairs.length){count++;break;}
      const {a,b}=pairs[Math.floor(random()*pairs.length)];
      removePair(current,a,b);
    }
  }
  return count;
}

function publishedStage(level:number){
  return singleBoardPilots[level]??decodeSingleBoard(level,playtestShapeRefinements[level]??singleBoardCampaignData[level]);
}

function pacingNeighbor(level:number,includeAdjustments:boolean){
  const deal=includeAdjustments?(campaignPacingAdjustments[level]??campaignVarietyAdjustments[level]):undefined;
  return deal===undefined?publishedStage(level):decodeSingleBoard(level,deal);
}

function greedyRun(input:Board,mode:'shortest'|'spatial'|'reading'){
  const board=copyBoard(input);
  const position=(id:number)=>board.layout![id].y*(mode==='spatial'?12:board.cols)+board.layout![id].x;
  const first=({a,b}:LegalPair)=>Math.min(position(a),position(b));
  const short=(a:LegalPair,b:LegalPair)=>a.path.turns-b.path.turns||a.path.length-b.path.length||a.a-b.a;
  let fewOptions=0;
  for(let cards=tileCount(board);cards>0;cards-=2){
    const pairs=legalPairs(board);
    if(!pairs.length)return {cards,fewOptions};
    if(pairs.length<=2&&cards>8)fewOptions++;
    if(mode==='spatial'){
      pairs.sort((a,b)=>first(a)-first(b)||
        Math.max(position(a.a),position(a.b))-Math.max(position(b.a),position(b.b)));
    }else pairs.sort((a,b)=>(mode==='reading'?first(a)-first(b):0)||short(a,b));
    removePair(board,pairs[0].a,pairs[0].b);
  }
  return {cards:0,fewOptions};
}

function generate(level:number,refinement?:Refinement):[number,string]{
  const rng=randomFrom(261121+level*7919);
  type Candidate={deal:string;rank:number;adjacent:number;opening:number;dead:number};
  let best:Candidate|undefined;
  const candidates:Candidate[]=[];
  const pacing=refinement?.pacing?pacingTargets.get(level)!:undefined;
  const openingLimit=pacing?.opening[1]??(refinement&&level===41?18:undefined);
  const keepSilhouette=level===26||level===27||level>=66;
  const priorSilhouette=pacing&&keepSilhouette?boardSilhouette(publishedStage(level).board):undefined;
  const options=pacing?templateChoices(level,refinement?.excluded).filter(({id,board})=>{
    if(level===48&&id!=='54-3')return false;
    if(priorSilhouette&&boardSilhouette(board)!==priorSilhouette)return false;
    const covered=tileCount(board)-board.cells.filter((cat,i)=>cat!==null&&isExposed(board,i)).length;
    return covered>=pacing.covered[0]&&covered<=pacing.covered[1];
  }):undefined;
  if(options?.length===0)throw Error('No template fits pacing targets at level '+level);
  const attempts=pacing?(level===48?180:level===66?190:100):openingLimit?60:32;
  for(let attempt=0;attempt<attempts;attempt++){
    const shape=getShape(level,Math.floor(attempt/3),refinement?.excluded,options);
    const witness=buildWitness(shape.board,level,rng);
    if(!witness)continue;
    const paint=paintDeal(shape.board,level,witness,rng,openingLimit);
    const opening=legalPairs(paint.board),adjacent=opening.filter(near).length;
    if(paint.rank>=950||(openingLimit&&opening.length>openingLimit+2))continue;
    if(pacing&&(opening.length<pacing.opening[0]||opening.length>pacing.opening[1]))continue;
    const dead=stalls(paint.board,level,14);
    const rank=paint.rank+dead*14;
    const pairs=witness.map(([a,b])=>String.fromCharCode(32+a,32+b)+paint.board.cells[a]).join('');
    const candidate={deal:[shape.source,shape.transform,pairs].join('|'),rank,adjacent,dead,opening:opening.length};
    if(refinement)candidates.push(candidate);
    if(!best||rank<best.rank)best=candidate;
    if(!pacing&&best.rank<16 && best.dead===0 && attempt>=4)break;
  }
  if(pacing){
    const priorBoard=publishedStage(level).board;
    const prior=stalls(priorBoard,level,50);
    const otherOrder=level===48?'reading':'spatial';
    const priorProbes=[greedyRun(priorBoard,'shortest'),greedyRun(priorBoard,otherOrder)];
    const priorGreedy=priorProbes.map(run=>run.cards);
    let bestScore=Infinity,selectedDeadlocks:number|undefined,selectedGreedy:number[]|undefined,selectedFewOptions:number[]|undefined;
    best=undefined;
    for(const candidate of candidates.sort((a,b)=>a.rank-b.rank)){
      const {board}=decodeSingleBoard(level,candidate.deal);
      const probes=[greedyRun(board,'shortest'),greedyRun(board,otherOrder)];
      const greedy=probes.map(run=>run.cards);
      if(level!==66&&greedy.some((cards,i)=>cards>priorGreedy[i]))continue;
      if(level===48&&greedy.some(cards=>cards!==0))continue;
      if(level===15&&greedy[0]>=priorGreedy[0])continue;
      if(level===66&&greedy.some(cards=>cards>12))continue;
      const count=stalls(board,level,50);
      if(count>Math.min(12,level===66?12:prior))continue;
      const constrained=probes.map(run=>run.fewOptions);
      const readingCost=level===48?Math.max(0,constrained[1]-3)*20:0;
      const score=Math.abs(count-pacing.deadlocks)+greedy.reduce((sum,cards)=>sum+cards,0)*.2+readingCost+
        (level===66?Math.max(0,candidate.opening-16):0);
      if(score<bestScore){best=candidate;bestScore=score;selectedDeadlocks=count;selectedGreedy=greedy;selectedFewOptions=constrained;}
      if(bestScore===0)break;
    }
    if(!best)throw Error('No candidate meets the pacing checks for level '+level+' ('+candidates.length+' acceptable openings)');
    console.log(JSON.stringify({paced:level,previousDeadlocks:prior,deadlocks:selectedDeadlocks,
      previousGreedyStallCards:priorGreedy,greedyStallCards:selectedGreedy,
      previousFewOptions:priorProbes.map(run=>run.fewOptions),fewOptions:selectedFewOptions,samples:50}));
  }else if(refinement){
    const original=decodeSingleBoard(level,singleBoardCampaignData[level]);
    const prior=stalls(original.board,level,50);
    let fewest=19;
    best=undefined;
    const priority=(candidate:Candidate)=>openingLimit&&candidate.opening>openingLimit?1:0;
    for(const candidate of candidates.sort((a,b)=>priority(a)-priority(b)||a.rank-b.rank)){
      if(best&&!priority(best)&&priority(candidate))break;
      const count=stalls(decodeSingleBoard(level,candidate.deal).board,level,50);
      if(count<fewest){best=candidate;fewest=count;}
      if(fewest<=prior)break;
    }
    if(!best)throw Error('No refinement clears the 36% deadlock limit at level '+level);
    console.log(JSON.stringify({refined:level,previousDeadlocks:prior,deadlocks:fewest,samples:50}));
  }
  if(!best)throw Error('No acceptable opening produced for '+level);
  const decoded=decodeSingleBoard(level,best.deal);
  if(!verifyWitness(decoded.board,decoded.witness))throw Error('Invalid witness for '+level);
  console.log(JSON.stringify({level,cards:cardsAt(level),adjacent:best.adjacent,opening:best.opening,sampledStalls:best.dead}));
  return [level,best.deal];
}

const output=new URL('../src/content/single-board-campaign-data.ts',import.meta.url);
const refinementsOutput=new URL('../src/content/playtest-shape-refinements.ts',import.meta.url);
const pacingOutput=new URL('../src/content/campaign-pacing-adjustments.ts',import.meta.url);
const dealLine=([level,deal]:[number,string])=>`  ${level}: ${JSON.stringify(deal)},`;
const selected=Number(process.argv[2]);
const refineLevel=Number(process.argv[2]?.match(/^--refine-playtest=(\d+)$/)?.[1]);
const pacingSelection=process.argv[2]?.match(/^--refine-pacing=(\d+(?:,\d+)*)$/)?.[1].split(',').map(Number);
const scriptEntry=process.argv[1]!==undefined&&pathToFileURL(process.argv[1]).href===import.meta.url;
if(scriptEntry&&!isMainThread){
  parentPort!.postMessage((workerData as (number|Refinement)[]).map(job=>
    typeof job==='number'?generate(job):generate(job.level,job)));
}else if(scriptEntry&&(pacingSelection||process.argv.includes('--refine-pacing'))){
  const targets=pacingSelection??[...pacingTargets.keys()];
  if(targets.some(level=>!pacingTargets.has(level)))throw Error('No pacing targets for selected levels');
  const jobs=targets.map(level=>({level,pacing:true as const,
    excluded:Array.from({length:7},(_,i)=>level+i-3)
      .filter(n=>n>=1&&n<=72&&n!==level)
      .map(n=>boardSilhouette(pacingNeighbor(n,pacingSelection!==undefined||level===26||level===27).board)),
  }));
  const results=await runWorkers(jobs);
  const deals=pacingSelection?{...campaignPacingAdjustments,...Object.fromEntries(results)}:Object.fromEntries(results);
  await writeFile(pacingOutput,[
    '// Generated by scripts/generate-single-board-campaign.ts --refine-pacing.',
    'export const campaignPacingAdjustments: Readonly<Partial<Record<number,string>>> = {',
    ...Object.entries(deals).map(([level,deal])=>dealLine([Number(level),deal!])),
    '};',
    '',
  ].join('\n'));
}else if(scriptEntry&&(refineLevel||process.argv.includes('--refine-playtest'))){
  const shapes=Array.from({length:72},(_,i)=>{
    const level=i+1;
    return boardSilhouette((singleBoardPilots[level]??decodeSingleBoard(level,singleBoardCampaignData[level])).board);
  });
  const jobs:Refinement[]=[];
  for(let i=1;i<shapes.length-1;i++){
    if(shapes[i]!==shapes[i-1])continue;
    const level=i+1,excluded=[shapes[i-1],shapes[i+1]];
    if(!pilots.includes(level)&&templateChoices(level,excluded).length){
      jobs.push({level,excluded});
      shapes[i]=''; // The next original board may keep its shape after this board changes.
    }
  }
  if(refineLevel){
    const job=jobs.find(({level})=>level===refineLevel);
    if(!job)throw Error('No refinement at level '+refineLevel);
    const written=await readFile(refinementsOutput,'utf8');
    const line=new RegExp(`^  ${refineLevel}: .+$`,'m');
    if(!line.test(written))throw Error('No refinement entry to replace at level '+refineLevel);
    await writeFile(refinementsOutput,written.replace(line,()=>dealLine(generate(refineLevel,job))));
  }else{
    const results=await runWorkers(jobs);
    await writeFile(refinementsOutput,[
      '// Generated by scripts/generate-single-board-campaign.ts --refine-playtest.',
      'export const playtestShapeRefinements: Readonly<Partial<Record<number,string>>> = {',
      ...results.map(dealLine),
      '};',
      '',
    ].join('\n'));
  }
}else if(scriptEntry&&selected){
  if(selected<1||selected>72||pilots.includes(selected))throw Error('No generated board at level '+selected);
  const written=await readFile(output,'utf8');
  const line=new RegExp(`^  ${selected}: .+$`,'m');
  if(!line.test(written))throw Error('No entry to replace at level '+selected);
  await writeFile(output,written.replace(line,()=>dealLine(generate(selected))));
}else if(scriptEntry){
  const levels=Array.from({length:72},(_,i)=>i+1).filter(level=>!pilots.includes(level));
  const results=await runWorkers(levels);
  await writeFile(output,[
    '// Generated by scripts/generate-single-board-campaign.ts.',
    'export const singleBoardCampaignData: Readonly<Record<number,string>> = {',
    ...results.map(dealLine),
    '};',
    '',
  ].join('\n'));
}

async function runWorkers(jobs:(number|Refinement)[]){
  const workers=6;
  const chunks=Array.from({length:workers},(_,i)=>jobs.filter((_,index)=>index%workers===i));
  const results=await Promise.all(chunks.map(chunk=>new Promise<[number,string][]>((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:chunk});
    worker.once('message',resolve);worker.once('error',reject);
    worker.once('exit',code=>{if(code)reject(Error('Generator failed: '+code));});
  })));
  return results.flat().sort((a,b)=>a[0]-b[0]);
}
