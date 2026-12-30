import {findPath} from './board.ts';
import {lastStop,stationIndex,stationSize,voyageStart} from './itinerary.ts';
import type {ActionResult,Board,CatId,RunState} from './types.ts';

// Slot six is clear of stamps, letters, gold paws, searches and keepsakes.
export const outingAt=(n:number)=>n>=voyageStart&&n<=lastStop&&n%stationSize===6?stationIndex(n)%4+1:0;
export const outingTitles=['','双生猫牌','毛线牵引','躲猫猫','双猫接力'];
export const outingSteps=[0,2,3,2,4];
export const hideLimit=16;

const right=(b:Board,i:number)=>b.layout![i].x+.5>=b.cols/2;
function twinAvailable(b:Board,cat:CatId){
  for(let i=0;i<b.cells.length;i++)if(b.cells[i]===cat&&right(b,i)){
    for(let j=0;j<i;j++)if(b.cells[j]===cat&&right(b,j)&&findPath(b,i,j))return true;
  }
  return false;
}
// A tool or pounce can consume the other twin. Never ask for a pair that has gone.
export function twinTarget(s:RunState){
  const cat=s.outingCat;
  if(s.outing===1&&cat!==undefined&&twinAvailable(s.board,cat))return cat;
}

// At match time the two cards have just left the board. Include their face
// when reconstructing the same clue the player saw before tapping.
export function hidingCat(n:number,s:RunState,removed?:CatId){
  for(let i=0;i<8;i++){
    const cat=(Math.floor(stationIndex(n)/4)+(s.outing?3:0)+i)%8 as CatId;
    if(cat!==s.outingCat&&(removed===cat||s.board.cells.includes(cat)))return cat;
  }
}

// Only the player's matched pair calls this. Never move a card, change its
// reachability or issue another assist. The rim and the miniatures carry the action.
export function playOuting(n:number,s:RunState,r:ActionResult){
  const kind=outingAt(n),step=s.outing??0;
  if(!kind||step===outingSteps[kind]||r.kind!=='matched')return;
  const board=s.board,a=r.a!,b=r.b!,cat=r.cat!;
  if(kind===1){
    if(!right(board,a)&&!right(board,b)&&twinAvailable(board,cat)){
      s.outing=1;s.outingCat=cat;
    }else if(step===1&&cat===s.outingCat&&right(board,a)&&right(board,b)){
      s.outing=2;
    }else{
      clear(s);
      return;
    }
  }else if(kind===2){
    // Only count newly exposed faces. A reshuffle isn't an unravelling.
    const opens=(top:boolean)=>(r.revealed?.filter(i=>(board.layout![i].y+.5<board.rows/2)===top).length??0)>=2;
    if(opens(step!==1))s.outing=step+1;
    else if(opens(true))s.outing=1;
    else {clear(s);return;}
  }else if(kind===3){
    if((s.hideTries??0)>=hideLimit)return;
    s.hideTries=(s.hideTries??0)+1;
    if(!r.path!.turns||cat!==hidingCat(n,s,cat))return;
    s.outing=step+1;s.outingCat=cat;
  }else{
    const turn=r.path!.turns>0;
    if(turn&&step%2===0){clear(s);return;}
    // A wrong straight still starts another relay. The third pass must go vertically.
    const vertical=board.layout![a].x===board.layout![b].x;
    s.outing=turn?step+1:step===2&&vertical?3:1;
  }
  s.outingTime=s.elapsedMs;
}

function clear(s:RunState){
  delete s.outing;delete s.outingCat;delete s.outingTime;
}
