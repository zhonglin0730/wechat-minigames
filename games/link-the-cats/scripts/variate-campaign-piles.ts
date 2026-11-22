import { readFile, writeFile } from 'node:fs/promises';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { copyBoard, isExposed, legalPairs, randomFrom, removePair, verifyWitness } from '../src/core/board.ts';
import { createGame, RESHUFFLE_MS } from '../src/core/game.ts';
import type { Board, TilePlacement } from '../src/core/types.ts';
import { beforeShapeRefinementLevels } from '../src/content/levels.ts';
import { playtestShapeRefinements } from '../src/content/playtest-shape-refinements.ts';
import { boardSilhouette, decodeSingleBoard } from '../src/content/single-board-shapes.ts';
import { buildWitness, paintDeal, stalls, templateChoices } from './generate-single-board-campaign.ts';

const adjusted=[30,33,41,44,49,53,56,59,60,63,68,71];
const release=beforeShapeRefinementLevels.map(level=>{
  const deal=playtestShapeRefinements[level.number];
  return deal===undefined?level.stages[0]:decodeSingleBoard(level.number,deal);
});
const touches=(a:TilePlacement,b:TilePlacement)=>Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1;

function exposedFlags(board:Board){
  return board.cells.map((cat,slot)=>cat!==null&&isExposed(board,slot));
}

function rhythm(board:Board){
  const open=exposedFlags(board);
  const layout=board.layout!;
  const lower=layout.filter((p,slot)=>p.z===0&&open[slot]).length;
  const middle=layout.filter((p,slot)=>p.z===1&&open[slot]).length;
  const pairs=legalPairs(board);
  const unlocks=pairs.map(({a,b})=>{
    const next=copyBoard(board);
    removePair(next,a,b);
    return exposedFlags(next).filter((visible,slot)=>visible&&!open[slot]).length;
  });
  const current=copyBoard(board);
  const firstReveals:number[]=[];
  for(let i=0;i<5;i++){
    const [pair]=legalPairs(current).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length||a.a-b.a);
    if(!pair)break;
    const before=exposedFlags(current);
    removePair(current,pair.a,pair.b);
    firstReveals.push(exposedFlags(current).filter((visible,slot)=>visible&&!before[slot]).length);
  }
  return {opening:pairs.length,lower,middle,unlocking:unlocks.filter(n=>n>0).length,
    burst:Math.max(0,...unlocks),firstReveals};
}

function shapeVariations(board:Board,random:()=>number,focused:boolean){
  const {rows,cols}=board;
  const positions=board.layout!.flatMap((p,i)=>board.cells[i]===null?[]:[p]);
  const support=positions.filter(p=>p.z===1);
  const upper=positions.filter(p=>p.z===2);
  const base=positions.filter(p=>p.z<2);
  const spaces:TilePlacement[]=[];
  for(let y=0;y<rows;y+=.5)
    for(let x=0;x<cols;x+=.5){
      const p={x,y,z:2};
      if(x>cols-1||y>rows-1||upper.some(q=>touches(p,q)))continue;
      const count=support.filter(q=>touches(p,q)).length;
      if(count===2||count===4)spaces.push(p);
    }
  if(spaces.length<2)return [];
  const results:Board[]=[];
  const seen=new Set<string>();
  for(let attempt=0;attempt<160&&results.length<(focused?12:6);attempt++){
    const moved=attempt%3===0?3:2;
    const removed=[...upper].map(p=>({p,key:random()})).sort((a,b)=>a.key-b.key).slice(0,moved).map(x=>x.p);
    const rest=upper.filter(p=>!removed.includes(p));
    const additions:TilePlacement[]=[];
    const order=spaces.map(p=>({p,key:random()})).sort((a,b)=>a.key-b.key);
    for(const {p} of order){
      if(additions.some(q=>touches(p,q)))continue;
      additions.push(p);
      if(additions.length===moved)break;
    }
    if(additions.length!==moved)continue;
    const height=[...rest,...additions].sort((a,b)=>a.y-b.y||a.x-b.x);
    const layout=[...base,...height];
    const varied={rows,cols,layout,cells:layout.map(()=>0 as const)};
    const key=boardSilhouette(varied);
    if(seen.has(key))continue;
    seen.add(key);results.push(varied);
  }
  return results;
}

function distinctTemplates(level:number,excluded:Set<string>){
  const options:Board[]=[];
  const seen=new Set(excluded);
  for(const stage of templateChoices(level)){
    const key=boardSilhouette(stage.board);
    if(seen.has(key))continue;
    seen.add(key);
    if(level===49&&stage.id==='54-3')continue;
    const layout=stage.board.layout!.flatMap((p,i)=>stage.board.cells[i]===null?[]:[p]);
    options.push({...stage.board,layout,cells:layout.map(()=>0)});
  }
  return options;
}

function encode(board:Board, witness:[number,number][]){
  const layout=board.layout!.map(p=>`${(p.x*2).toString(16)}${(p.y*2).toString(16)}${p.z}`).join(',');
  const pairs=witness.map(([a,b])=>String.fromCharCode(32+a,32+b)+board.cells[a]).join('');
  return `${layout}|${board.rows}|${pairs}`;
}

function shortestPlay(level:number,board:Board,witness:[number,number][]){
  const stages=[{...release[level-1],board,witness}];
  const game=createGame({...beforeShapeRefinementLevels[level-1],stages},'ltc-1');
  let firstReshuffle=Infinity,constrained=0;
  while(game.state.phase==='playing'){
    const pairs=legalPairs(game.state.board).sort((a,b)=>a.path.turns-b.path.turns||a.path.length-b.path.length||a.a-b.a);
    if(!pairs.length)throw Error(`No legal pair on active board ${level}`);
    if(pairs.length<=2&&game.state.board.cells.filter(cat=>cat!==null).length>8)constrained++;
    const [{a,b}]=pairs;
    game.select(a);
    const result=game.select(b);
    if(result.kind!=='matched')throw Error(`Unexpected failure to match at ${level}`);
    if(result.shuffled){
      firstReshuffle=Math.min(firstReshuffle,game.state.matchCount);
      game.advance(RESHUFFLE_MS);
    }
  }
  return {firstReshuffle,constrained};
}

function generate(level:number):[number,string]{
  const prior=release[level-1].board;
  const baseline=rhythm(prior);
  const oldDeadlocks=stalls(prior,level,50);
  const previousPlay=level===49?shortestPlay(level,prior,release[level-1].witness):undefined;
  const random=randomFrom(39723+level*15797);
  const excluded=new Set(release.slice(Math.max(0,level-5),level+4)
    .map(stage=>boardSilhouette(stage.board)));
  const templates=distinctTemplates(level,excluded);
  const varied=shapeVariations(prior,random,templates.length===0||level===49);
  const boards=[...templates,...varied].filter(board=>!excluded.has(boardSilhouette(board)));
  if(!boards.length)throw Error(`No distinct silhouette for ${level}`);
  const openingMin=level===44?14:6;
  const openingMax=level===41?18:level===44?21:23;
  const preferredDeadlocks=level===44?8:12;
  const candidates=[];
  for(let attempt=0;attempt<(previousPlay?500:44);attempt++){
    const shape=boards[attempt%boards.length];
    const witness=buildWitness(shape,level,random);
    if(!witness)continue;
    const {board,rank}=paintDeal(shape,level,witness,random,Math.min(20,openingMax));
    if(rank>=950||!verifyWitness(board,witness))continue;
    const metrics=rhythm(board);
    if(metrics.opening<openingMin||metrics.opening>openingMax)continue;
    const play=previousPlay?shortestPlay(level,board,witness):undefined;
    if(previousPlay&&play&&(play.firstReshuffle<previousPlay.firstReshuffle||play.constrained>previousPlay.constrained))continue;
    const dead=stalls(board,level,14);
    const variety=Math.abs(metrics.lower-baseline.lower)+Math.abs(metrics.middle-baseline.middle)+
      Math.abs(metrics.burst-baseline.burst)*3+
      metrics.firstReveals.reduce((sum,n,i)=>sum+Math.abs(n-(baseline.firstReveals[i]??0)),0);
    candidates.push({board,witness,metrics,fast:dead*6-variety+rank*.07,variety,play});
  }
  let best: { candidate:typeof candidates[number]; dead:number; score:number }|undefined;
  let fewestDeadlocks=Infinity;
  for(const candidate of candidates.sort((a,b)=>a.fast-b.fast).slice(0,previousPlay?70:level===44?25:16)){
    const dead=stalls(candidate.board,level,50);
    fewestDeadlocks=Math.min(fewestDeadlocks,dead);
    if(dead>(previousPlay?oldDeadlocks:18))continue;
    const playPenalty=candidate.play&&Number.isFinite(candidate.play.firstReshuffle)?7:0;
    const earlyReveal=candidate.play?(candidate.metrics.firstReveals[0]??0):0;
    const score=Math.max(0,dead-preferredDeadlocks)*35+dead*2-candidate.variety+(candidate.metrics.opening>18?3:0)
      +playPenalty-earlyReveal*4;
    if(!best||score<best.score)best={candidate,dead,score};
  }
  if(!best)throw Error(`No acceptable opening and stall rate for ${level}: ${candidates.length} candidates, best sample ${fewestDeadlocks}`);
  const deal=encode(best.candidate.board,best.candidate.witness);
  const decoded=decodeSingleBoard(level,deal);
  if(!verifyWitness(decoded.board,decoded.witness))throw Error(`Decode check failed for ${level}`);
  console.log(JSON.stringify({level,before:baseline,after:best.candidate.metrics,oldDeadlocks,deadlocks:best.dead,
    priorShortestPlay:previousPlay,shortestPlay:best.candidate.play}));
  return [level,deal];
}

const output=new URL('../src/content/campaign-variety-adjustments.ts',import.meta.url);
const dealLine=([level,deal]:[number,string])=>`  ${level}: ${JSON.stringify(deal)},`;
if(!isMainThread)parentPort!.postMessage((workerData as number[]).map(generate));
else {
  const specific=process.argv.slice(2).map(Number);
  const selected=specific.length?specific:adjusted;
  const count=Math.min(6,selected.length);
  const groups=Array.from({length:count},(_,n)=>selected.filter((_,i)=>i%count===n));
  const results=(await Promise.all(groups.map(group=>new Promise<[number,string][]>((done,fail)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:group});
    worker.once('message',done);worker.once('error',fail);
    worker.once('exit',code=>{if(code)fail(Error(`Variety worker exited ${code}`));});
  })))).flat().sort((a,b)=>a[0]-b[0]);
  if(specific.length){
    let existing=await readFile(output,'utf8');
    for(const result of results){
      const re=new RegExp(`^  ${result[0]}: .+$`,'m');
      if(!re.test(existing))throw Error(`No existing adjustment for ${result[0]}`);
      existing=existing.replace(re,()=>dealLine(result));
    }
    await writeFile(output,existing);
  }else await writeFile(output,[
    '// Generated by scripts/variate-campaign-piles.ts.',
    'export const campaignVarietyAdjustments: Readonly<Partial<Record<number,string>>> = {',
    ...results.map(dealLine),' };','',
  ].join('\n'));
}
