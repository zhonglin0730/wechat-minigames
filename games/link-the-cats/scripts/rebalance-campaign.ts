import { writeFile } from 'node:fs/promises';
import { copyBoard, geometryPairs, isExposed, legalPairs, randomFrom, removePair, verifyWitness } from '../src/core/board.ts';
import { legacyOffsetCampaignLevels as original } from '../src/content/level-history.ts';
import { recolorStage } from '../src/content/balanced-stage.ts';
import type { LevelDefinition, StageDefinition } from '../src/core/types.ts';

const early=[4,10,12,31,37,43,50,57,58,59,60,62];
const total=(level:number)=>early[level-1]??level+50;
const stages=original.flatMap(level=>level.stages.map(stage=>({level,stage})));
const used=new Map<string,number>();

function budgets(n:number):number[]{
  const sum=total(n);
  if(n===4)return [13,18];
  if(n===5)return [16,21];
  if(n===8)return [20,19,18];
  if(n===12)return [20,24,18];
  if(n===72)return [35,41,46];
  const first=Math.floor(sum*.30),second=Math.floor(sum*.333);
  return [first,second,sum-first-second];
}

function retained(source:StageDefinition,size:number):Set<number>{
  return new Set(Array.from({length:size},(_,i)=>source.witness.length-size+i));
}

// Keep both opening branches and the base tiles they reveal. Adding a raised
// pair also adds the pairs under it, so remaining tiles never float.
function rhythmSelection(stage:StageDefinition,size:number,page:number):Set<number>{
  if(page===0)return retained(stage,size);
  const chosen=new Set<number>();
  if(page===1){chosen.add(0);chosen.add(1);chosen.add(2);chosen.add(3);}
  else for(let i=stage.witness.length-4;i<stage.witness.length;i++)chosen.add(i);
  const layout=stage.board.layout!;
  const owner=new Map(stage.witness.flatMap(([a,b],i)=>[[a,i],[b,i]] as const));
  function include(set:Set<number>,step:number){
    if(set.has(step))return;
    set.add(step);
    for(const i of stage.witness[step]){
      const p=layout[i];
      if(p.z)layout.forEach((q,j)=>{
        if(q.z===p.z-1&&Math.abs(p.x-q.x)<1&&Math.abs(p.y-q.y)<1)include(set,owner.get(j)!);
      });
    }
  }
  const kept=new Set<number>();
  chosen.forEach(i=>include(kept,i));
  for(let i=0;i<stage.witness.length&&kept.size<size;i++){
    const candidate=new Set(kept);
    include(candidate,i);
    if(candidate.size<=size)candidate.forEach(step=>kept.add(step));
  }
  if(kept.size!==size)throw Error('Rhythm selection '+stage.id);
  return kept;
}

function template(level:LevelDefinition,page:number,size:number){
  const n=level.number;
  if(n===4||n===8||n===72||n===12&&page===2)return level.stages[n===12?1:page];
  const desiredDepth=level.chapter>=3?2:1;
  const options=stages.flatMap(item=>{
    const source=item.stage,count=source.witness.length;
    if(!source.board.layout||source.bellCat!==undefined||[4,8,72].includes(item.level.number)||count<size)return [];
    const depth=Math.max(...source.witness.slice(-size).flatMap(pair=>pair.map(i=>source.board.layout![i].z)));
    if(depth!==desiredDepth)return [];
    const rank=(count-size)*1.8+Math.abs(level.chapter-item.level.chapter)*6+
      Math.abs(n-item.level.number)*.12+(used.get(source.id)??0)*12;
    return [{source,rank}];
  }).sort((a,b)=>a.rank-b.rank);
  if(!options.length)throw Error('No table for '+n+' / '+size);
  const source=options[0].source;
  used.set(source.id,(used.get(source.id)??0)+1);
  return source;
}

function deal(source:StageDefinition,keep:Set<number>,n:number,page:number):string {
  const pairs=[...keep].sort((a,b)=>a-b);
  const mask=source.witness.map((_,i)=>keep.has(i)?'0':'-').join('');
  const stage=recolorStage(source,mask,source.id);
  const board=stage.board,layout=board.layout!;
  const occupied=layout.map((_,i)=>i).filter(i=>board.cells[i]!==null);
  const owner=new Map(stage.witness.flatMap(([a,b],i)=>[[a,i],[b,i]] as const));
  const positions=new Map(occupied.map(i=>[layout[i].x+':'+layout[i].y+':'+layout[i].z,i]));
  const triples:number[][]=[],neighbors:number[][]=[];
  for(const i of occupied){
    const p=layout[i];
    for(const [dx,dy] of [[1,0],[0,1]]){
      const j=positions.get((p.x+dx)+':'+(p.y+dy)+':'+p.z);
      const k=positions.get((p.x+2*dx)+':'+(p.y+2*dy)+':'+p.z);
      if(j!==undefined)neighbors.push([owner.get(i)!,owner.get(j)!]);
      if(j!==undefined&&k!==undefined)triples.push([owner.get(i)!,owner.get(j)!,owner.get(k)!]);
    }
  }
  const opening=geometryPairs(board).map(({a,b,path})=>[owner.get(a)!,owner.get(b)!,Number(path.length===1)] as const);
  const exposure=occupied.filter(i=>isExposed(board,i)).length;
  const palette=Array.from({length:n<8?6:n<13?7:8},(_,i)=>i).filter(i=>i!==source.bellCat);
  const fixed=new Map<number,number>();
  if(source.bellCat!==undefined){
    const i=stage.witness.findIndex(([a])=>source.board.cells[a]===source.bellCat);
    fixed.set(i,source.bellCat);
  }
  if(n===8&&page===2){
    for(let i=pairs.length-4;i<pairs.length;i++)fixed.set(i,i-(pairs.length-4));
  }
  if(n===72&&page===2){
    for(const [i,[a]] of stage.witness.entries())if(layout[a].z===2)fixed.set(i,source.board.cells[a]!);
    for(const pair of [
      legalPairs(source.board).find(({a,b})=>!layout[a].z&&!layout[b].z)!,
      legalPairs(source.board).find(({a,b})=>layout[a].z!==layout[b].z)!,
    ])for(const i of [pair.a,pair.b])fixed.set(owner.get(i)!,source.board.cells[i]!);
  }
  const free=pairs.map((_,i)=>i).filter(i=>!fixed.has(i));
  const rng=randomFrom(637631+n*3019+page*79);
  const openingsTarget=Math.max(4,Math.round(exposure*(.50-(n-4)*.0021)));
  function score(colors:number[]){
    let adjacent=0,runs=0,choices=0,direct=0;
    for(const [a,b] of neighbors)if(colors[a]===colors[b])adjacent++;
    for(const [a,b,c] of triples)if(colors[a]===colors[b]&&colors[b]===colors[c])runs++;
    for(const [a,b,straight] of opening)if(colors[a]===colors[b]){choices++;direct+=straight;}
    return runs*180+adjacent*3+direct*5+Math.max(0,choices-openingsTarget)*10+choices*.3;
  }
  const finalists:{colors:number[];rank:number}[]=[];
  for(let trial=0;trial<12;trial++){
    const colors:number[]=Array(pairs.length);
    fixed.forEach((cat,i)=>{colors[i]=cat;});
    for(let i=0;i<free.length;i++)colors[free[i]]=palette[i%palette.length];
    for(let i=free.length-1;i>0;i--){
      const a=free[i],b=free[Math.floor(rng()*(i+1))];
      [colors[a],colors[b]]=[colors[b],colors[a]];
    }
    let rank=score(colors),bestRank=rank,best=[...colors];
    for(let move=0;move<380;move++){
      if(rank<bestRank){bestRank=rank;best=[...colors];}
      const a=free[Math.floor(rng()*free.length)],b=free[Math.floor(rng()*free.length)];
      if(colors[a]===colors[b])continue;
      [colors[a],colors[b]]=[colors[b],colors[a]];
      const next=score(colors),temperature=6*(1-move/380);
      if(next<=rank||rng()<Math.exp((rank-next)/temperature))rank=next;
      else [colors[a],colors[b]]=[colors[b],colors[a]];
    }
    finalists.push({colors:best,rank:bestRank});
  }
  finalists.sort((a,b)=>a.rank-b.rank);
  function stalled(candidate:number[]){
    const filled=copyBoard(board);
    candidatesToBoard(candidate,filled.cells);
    let failures=0;
    for(let trial=0;trial<12;trial++){
      const random=randomFrom(n*997+page*53+trial*31+8131),current=copyBoard(filled);
      for(let step=0;step<pairs.length;step++){
        const choices=legalPairs(current);
        if(!choices.length){failures++;break;}
        const {a,b}=choices[Math.floor(random()*choices.length)];
        removePair(current,a,b);
      }
    }
    return failures;
  }
  function candidatesToBoard(colors:number[],cells:typeof board.cells){
    stage.witness.forEach(([a,b],i)=>{cells[a]=cells[b]=colors[i] as Exclude<typeof cells[number],null>;});
  }
  let best=finalists[0];
  const initialStalls=stalled(best.colors);
  if(initialStalls>=4){
    let penalty=best.rank+initialStalls*9;
    for(const finalist of finalists.slice(1)){
      if(finalist.rank>finalists[0].rank+32)break;
      const risk=finalist.rank+stalled(finalist.colors)*9;
      if(risk<penalty){penalty=risk;best=finalist;}
    }
  }
  const digits=[...mask];
  pairs.forEach((p,i)=>{digits[p]=String(best.colors[i]);});
  const result=digits.join('');
  const checked=recolorStage(source,result,source.id);
  if(!verifyWitness(checked.board,checked.witness))throw Error('Invalid release deal: '+source.id);
  return source.id+':'+result;
}

const rows=original.map(level=>{
  if(level.number<=3)return [];
  return budgets(level.number).map((size,page)=>{
    const source=template(level,page,size);
    return deal(source,level.number===8?rhythmSelection(source,size,page):retained(source,size),level.number,page);
  });
});
await writeFile(new URL('../src/content/balanced-deals.ts',import.meta.url),
  '// Generated by scripts/rebalance-campaign.ts.\nexport const balancedDeals: readonly string[][] = [\n'+
  rows.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n];\n');
