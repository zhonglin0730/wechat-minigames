import type {Board,CatId,LegalPair,LevelDefinition,RunState} from './types.ts';
import {coveredTiles,previewPair,hasLinkFrom,tileCount} from './board.ts';
import {eveningAt,eveningGoal,eveningProgress} from './evenings.ts';

// Old in-progress games have no counter and keep their old rating contract.
export const rated=(l:LevelDefinition)=>l.number>=13&&l.timeLimitMs!==null&&l.stages.length===1&&
  !!l.stages[0].board.layout&&l.stages[0].goal?.theme!=='rescue';
export const flairTarget=(n:number)=>n<=36?8:n<=72?10:14;
export const streakTarget=(n:number)=>n<=36?12:n<=72?15:18;
export const flairValue=(s:RunState)=>(s.flair??0)+(s.talent?2:0);
// Unlike timed flair this route rewards choosing which layers to take apart.
export const cutTarget=(l:LevelDefinition)=>Math.ceil(l.stages[0].witness.length*.30);
export function cutStar(l:LevelDefinition,s:RunState){
  return !!s.cuts&&s.flair!==undefined&&!s.continued&&!s.toolUsed&&eveningAt(l.number,s)<0&&s.cuts>=cutTarget(l);
}
export function skilled(l:LevelDefinition,s:RunState){
  if(s.flair===undefined)return true;
  const k=eveningAt(l.number,s);
  if(k>=0)return eveningProgress(k,s)===eveningGoal(k,s);
  return flairValue(s)>=flairTarget(l.number)||(s.peakCombo??0)>=streakTarget(l.number);
}

// A concrete, presently playable signature, never a claim about an unseen face.
export function fitsPair(board:Board,p:LegalPair,id:CatId,combo:number,relay?:RunState['relay'],openedCount?:number){
  const map=board.layout;
  if(!map)return false;
  const {a,b,path}=p,first=map[a],second=map[b];
  switch(id){
    case 0:return !!relay&&(relay.tiles.includes(a)||relay.tiles.includes(b));
    case 1:return (openedCount??previewPair(board,p).revealed.length)>=4;
    case 2:return path.points.some(v=>v.row<0||v.col<0||v.row>=board.rows||v.col>=board.cols);
    case 3:return combo>=9;
    case 4:return !!first.z&&!!second.z&&first.y===second.y&&!path.turns;
    case 5:return !path.turns&&path.length>=3;
    case 6:return Math.abs(first.z-second.z)>=2;
    case 7:return false;
  }
}
// Three specialists need more than one hand. Label an actual opportunity,
// keeping it distinct from signatures that can trigger on the first move.
export function openingBadges(board:Board,pairs:LegalPair[],owned:readonly CatId[]){
  const labels:Partial<Record<CatId,string>>={};
  // 小橘和花花看的是同一次揭牌。其余首手专长只用读取已有的连线。
  let relay=owned.includes(0),lift=owned.includes(1);
  if(relay||lift){
    const covered=coveredTiles(board);
    for(const p of pairs){
      const {next,revealed}=previewPair(board,p,covered);
      if(lift&&fitsPair(board,p,1,0,undefined,revealed.length)){labels[1]='首手可用';lift=false;}
      if(relay&&revealed.length&&hasLinkFrom(next,revealed)){labels[0]='能接绿角';relay=false;}
      if(!relay&&!lift)break;
    }
  }
  for(const id of owned)if(id>1&&pairs.some(p=>fitsPair(board,p,id,0)))labels[id]='首手可用';
  if(owned.includes(3)&&pairs.filter(p=>p.path.turns<=1&&p.path.length<=4).length>=3)labels[3]='短线多';
  if(owned.includes(7)&&tileCount(board)>=80)labels[7]='长局双星';
  return labels;
}
