import {canUnstack,hasLegalPair,isExposed,legalPairs,quickRoute,removePair,tileCount} from './board.ts';
import {styleScore,type Style} from './friends.ts';
import type {Board,CatId,LevelDefinition} from './types.ts';

// Losing the last two copies cannot break a solution. For ambiguous removals,
// check at most two full routes per strike at any depth. Already stuck
// deals still get help, as long as the next manual move remains playable.
export function assistCheck(board:Board,intact:boolean){
  if(intact||!board.layout||board.hidden)return hasLegalPair;
  let alreadyStuck:boolean|undefined;
  let trials=0;
  return (after:Board,a:number)=>{
    if(!hasLegalPair(after))return false;
    if(alreadyStuck||!after.cells.includes(board.cells[a]))return true;
    if(trials++<2&&quickRoute(after))return true;
    alreadyStuck??=!canUnstack(board);
    return alreadyStuck;
  };
}

// Resolve the whole cast on the qualifying match. No delayed attacks against a
// board the player may already have changed.
export function finishPairs(board:Board,level:LevelDefinition,id:CatId,limit:number,surge=false,reserved:number[]=[],mastered=false,evolved=false,way?:Style){
  const hits:{a:number;b:number;cat:CatId}[]=[];
  const {witness,goal,bellCat}=level.stages[0],cells=board.cells,pos=board.layout!;
  const locked=new Set([...(board.puzzle?.groups.flat()??[]),...(goal?.tiles??[])]);
  cells.forEach((v,i)=>{if(v===bellCat)locked.add(i)});
  const intact=witness.every(([a,b])=>cells[a]===cells[b]);
  const dist=(i:number,j:number)=>Math.hypot(pos[i].x-pos[j].x,pos[i].y-pos[j].y);
  const axis=(i:number,j:number)=>Math.min(Math.abs(pos[i].x-pos[j].x),Math.abs(pos[i].y-pos[j].y));
  const visible=()=>cells.flatMap((v,i)=>v!==null&&!locked.has(i)&&!reserved.includes(i)&&isExposed(board,i)?[i]:[]);
  const start=visible();
  const depth=(i:number)=>cells.reduce<number>((v,c,j)=>v+Number(c!==null&&pos[j].z<pos[i].z&&dist(i,j)<1),0);
  const density=(i:number)=>start.reduce((n,j)=>n+Number(id===2?axis(i,j)<=.5:dist(i,j)<=1.8),0);
  const center=start.sort((a,b)=>density(b)-density(a))[0];
  const trail:number[]=[];
  const cap=Math.min(limit,id===5||id===7?4:3,tileCount(board)/2-3);
  while(hits.length<cap){
    const options=legalPairs(board);
    if(!options.length)break;
    const open=visible(),picks:{a:number;b:number;score:number}[]=[];
    const weight=open.map(i=>depth(i));
    const prefer=id&&way?styleScore(board,id,way,open,trail.at(-1)):undefined;
    for(const [k,a] of open.entries())for(const [l,b] of open.entries()){
      if(a>=b||cells[a]!==cells[b])continue;
      if(options.length===1&&[a,b].some(i=>i===options[0].a||i===options[0].b))continue;
      if(intact&&!witness.some(([x,y])=>x===a&&y===b||x===b&&y===a))continue;
      const near=(i:number)=>trail.length?Math.min(...trail.map(j=>dist(i,j))):dist(i,center);
      const span=dist(a,b),height=pos[a].z+pos[b].z;
      let score:number;
      switch(id){
        case 0: // Long jumps between scattered faces
          score=span+Math.min(near(a),near(b));
          // Dance starts with the same leap, then follows a newly opened face.
          if(mastered&&hits.length&&(!start.includes(a)||!start.includes(b)))score+=100;
          break;
        case 1: // Expand outwards from the densest patch
          score=-Math.max(dist(center,a),dist(center,b))*3-span;break;
        case 2: // Both arms of a cross, regardless of linking obstacles
          score=-10*(axis(a,center)+axis(b,center))+span;break;
        case 3: // Split into disjoint hunting grounds
          score=4*Math.min(near(a),near(b))-span;break;
        case 4:{ // Roll on one line through the upper layers
          const prev=trail[trail.length-1];
          score=3*height-6*axis(a,b)+span-(prev===undefined?0:Math.min(dist(prev,a),dist(prev,b))*3);
          break;
        }
        case 5: // Each burst seeds both neighbours
          score=-3*Math.min(near(a),near(b))-span;break;
        case 6: // Re-evaluate the newly exposed stack after every impact
          score=20*(weight[k]+weight[l])+height-near(a)-near(b);break;
        default:
          // In round two the chain can relock once its current kind runs out.
          if(!surge&&hits.length&&cells[a]!==hits[0].cat)continue;
          score=open.filter(i=>cells[i]===cells[a]).length*10-span;
          if(surge&&hits.length){
            score+=cells[a]===hits[hits.length-1].cat?1000:-Math.min(near(a),near(b));
          }
      }
      if(prefer)score+=prefer(a,b)*7;
      if(mastered&&id&&hits.length){
        const last=trail[trail.length-1];
        const follow=dist(a,last)+dist(b,last);
        switch(id){
          case 1:score+=3*follow;break;
          case 2:score-=12*(axis(a,last)+axis(b,last));break;
          case 3:score+=10*Math.abs(pos[a].x+pos[b].x-2*pos[last].x);break;
          case 4:score-=10*(axis(a,last)+axis(b,last))+follow;break;
          case 5:score-=4*follow;break;
          case 6:if(!start.includes(a)||!start.includes(b))score+=120;break;
          case 7:score-=4*follow;break;
        }
      }
      // Mastery changes only the priority among already protected candidates.
      if(evolved){
        const peel=weight[k]+weight[l];
        score+=[peel*3,(density(a)+density(b))*2,-axis(a,b)*6,near(a)+near(b),
          height*4,-span*3,peel*15,-open.filter(i=>cells[i]!==cells[a]).length*4][id];
      }
      picks.push({a,b,score});
    }
    const safe=assistCheck(board,intact);
    const pick=picks.sort((a,b)=>b.score-a.score).find(({a,b})=>{
      const next={...board,cells:cells.slice()};
      removePair(next,a,b);
      for(const i of locked)if(isExposed(board,i)!==isExposed(next,i))return false;
      return safe(next,a);
    });
    if(!pick)break;
    const {a,b}=pick;
    hits.push({a,b,cat:cells[a]!});trail.push(a,b);
    removePair(board,a,b);
  }
  return hits;
}
