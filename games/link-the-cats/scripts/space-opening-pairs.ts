import {writeFile} from 'node:fs/promises';
import {copyBoard,findPath,geometryPairs,legalPairs,randomFrom,removePair,verifyWitness} from '../src/core/board.ts';
import {legacyBalancedCampaignLevels} from '../src/content/level-history.ts';
import {CONTENT_SEED} from '../src/content/recipes.ts';
import {applyOpeningDeal} from '../src/content/opening-deal.ts';
import type {Board,CatId,StageDefinition} from '../src/core/types.ts';

type Pair=[number,number];
const key=(a:number,b:number)=>Math.min(a,b)*128+Math.max(a,b);
const pairKey=([a,b]:Pair)=>key(a,b);
const directCount=(board:Board)=>legalPairs(board).filter(({path})=>path.length===1).length;

function reroute(stage:StageDefinition,adjacent:Set<number>){
  const neutral=copyBoard(stage.board);
  neutral.cells=neutral.cells.map(cat=>cat===null?null:0);
  const witness=stage.witness.map(([a,b]):Pair=>[a,b]);
  const depth=(i:number)=>neutral.layout?.[i].z??0;
  const direct=(p:Pair)=>Number(adjacent.has(pairKey(p)));
  // Swap endpoints of two witness pairs only when all intervening clears still
  // work. After the second swap the board has the exact previous occupancy.
  function replacePair():boolean {
    const before=copyBoard(neutral);
    for(const [i,first] of witness.entries()){
      const [a,b]=first;
      for(let j=i+1;j<witness.length;j++){
        const second=witness[j],old=direct(first)+direct(second);
        if(!old)continue;
        for(const [c,d] of [second,[second[1],second[0]]]){
          const left:Pair=[a,c],right:Pair=[b,d];
          if(depth(a)!==depth(c)||depth(b)!==depth(d)||
            direct(left)+direct(right)>=old||!findPath(before,...left))continue;
          const probe=copyBoard(before);
          removePair(probe,...left);
          let valid=true;
          for(let k=i+1;k<=j;k++){
            const pair=k===j?right:witness[k];
            if(!findPath(probe,...pair)){valid=false;break;}
            removePair(probe,...pair);
          }
          if(valid){witness[i]=left;witness[j]=right;return true;}
        }
      }
      removePair(before,...first);
    }
    return false;
  }
  while(replacePair()){ /* Every swap removes at least one forced opening neighbor. */ }
  return witness;
}

function openingLayout(stage:StageDefinition,seed:number,validationSeed:number):string|undefined {
  const previousDirect=directCount(stage.board);
  if(previousDirect===0)return undefined;
  const routes=geometryPairs(stage.board);
  const touch=new Set(routes.filter(({path})=>path.length===1).map(({a,b})=>key(a,b)));
  const colors=stage.witness.map(([a])=>stage.board.cells[a] as CatId);
  const witness=reroute(stage,touch);
  const owner=new Map(witness.flatMap(([a,b],i)=>[[a,i],[b,i]] as const));
  const openings=routes.map(({a,b,path})=>[owner.get(a)!,owner.get(b)!,Number(path.length===1)] as const);
  const layout=stage.board.layout!;
  const positions=new Map(layout.flatMap((p,i)=>stage.board.cells[i]===null?[]:[[p.x+':'+p.y+':'+p.z,i] as const]));
  const neighbors:Pair[]=[],triples:[number,number,number][]=[];
  for(const [i,p] of layout.entries()){
    if(stage.board.cells[i]===null)continue;
    for(const [dx,dy] of [[1,0],[0,1]]){
      const j=positions.get((p.x+dx)+':'+(p.y+dy)+':'+p.z);
      const k=positions.get((p.x+dx*2)+':'+(p.y+dy*2)+':'+p.z);
      if(j!==undefined)neighbors.push([owner.get(i)!,owner.get(j)!]);
      if(j!==undefined&&k!==undefined)triples.push([owner.get(i)!,owner.get(j)!,owner.get(k)!]);
    }
  }
  const openLimit=Math.max(5,legalPairs(stage.board).length);
  function rate(deal:CatId[]){
    let direct=0,choices=0,linear=0,near=0;
    for(const [a,b,short] of openings)if(deal[a]===deal[b]){choices++;direct+=short;}
    for(const [a,b,c] of triples)if(deal[a]===deal[b]&&deal[a]===deal[c])linear++;
    for(const [a,b] of neighbors)if(deal[a]===deal[b])near++;
    const rank=linear*3000+direct*1200+Math.max(0,choices-openLimit)*9+near*4+choices*.25;
    return {rank,direct,linear};
  }
  function encode(deal:CatId[]){
    return witness.map(([a,b],i)=>String.fromCharCode(32+a,32+b)+deal[i]).join('');
  }
  const rng=randomFrom(seed),finalists=new Map<string,ReturnType<typeof rate>>();
  for(let trial=0;trial<8;trial++){
    const deal=[...colors];
    for(let i=deal.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));[deal[i],deal[j]]=[deal[j],deal[i]];
    }
    let best=[...deal],rating=rate(deal),bestRating=rating;
    for(let step=0;step<330;step++){
      const a=Math.floor(rng()*deal.length),b=Math.floor(rng()*deal.length);
      if(deal[a]===deal[b])continue;
      [deal[a],deal[b]]=[deal[b],deal[a]];
      const next=rate(deal);
      if(next.rank<=rating.rank||rng()<Math.exp((rating.rank-next.rank)/(7*(1-step/330)))){
        rating=next;
        if(next.rank<bestRating.rank){bestRating=next;best=[...deal];}
      }else [deal[a],deal[b]]=[deal[b],deal[a]];
    }
    if(bestRating.linear===0&&bestRating.direct<previousDirect)finalists.set(encode(best),bestRating);
  }
  if(!finalists.size)return undefined;
  const stalls=(board:Board,limit=50)=>{
    let count=0;
    for(let trial=0;trial<50;trial++){
      const random=randomFrom(validationSeed+31*trial),current=copyBoard(board);
      for(let i=0;i<witness.length;i++){
        const pairs=legalPairs(current);
        if(!pairs.length){count++;break;}
        const {a,b}=pairs[Math.floor(random()*pairs.length)];
        removePair(current,a,b);
      }
      if(count>limit)break;
    }
    return count;
  };
  const baseline=stalls(stage.board);
  for(const [code] of [...finalists.entries()].sort((a,b)=>a[1].rank-b[1].rank)){
    const updated=applyOpeningDeal(stage,code);
    if(!verifyWitness(updated.board,updated.witness))throw Error('Invalid witness '+stage.id);
    if(stalls(updated.board,baseline)<=baseline)return code;
  }
  return undefined;
}

const entries:string[]=[];
for(const level of legacyBalancedCampaignLevels){
  if(level.number<=3||[4,8,12].includes(level.number))continue;
  for(const [index,stage] of level.stages.entries()){
    // The final layout's eight top identities and mixed-height openings are authored.
    if(level.number===72&&index===2)continue;
    const code=openingLayout(stage,261121+level.number*751+index*43,CONTENT_SEED+level.number*997+index*53);
    if(code)entries.push('  '+JSON.stringify(stage.id)+': '+JSON.stringify(code));
  }
}
await writeFile(new URL('../src/content/opening-deals.ts',import.meta.url),
  '// Generated by scripts/space-opening-pairs.ts.\nexport const openingDeals:Readonly<Record<string,string>>={\n'+entries.join(',\n')+'\n};\n');
console.log(JSON.stringify({stagesUpdated:entries.length}));
