import type {ActionResult,Board,CatId,LevelDefinition,RunState,TilePlacement} from './types.ts';

import {stampAt} from './itinerary.ts';

export const CRAFT_SCORE=300;
const stages=[[10,74,82],[14,19,90],[26,31,106],[38,43,114],[52,58,122],[63,69,138]];
export function craftFor(level:LevelDefinition,run?:Pick<RunState,'stampKind'>){
  const i=level.chapter-1,stage=level.stages[0];
  if(level.number>140){
    const k=stampAt(level.number);
    if(!k||stage.goal)return 0;
    // Resume the exact objective shown at the start of the saved run.
    return run?(run.stampKind??level.chapter):k;
  }
  return stages[i]?.includes(level.number)&&level.stages.length===1&&stage.board.layout&&
    !stage.board.puzzle&&!stage.goal&&stage.bellCat===undefined?level.chapter:0;
}
export const craftTargets=[0,2,7,3,2,1,7];
export function completed(k:number,m:number){
  return m===craftTargets[k]&&!!k;
}
export const leftWindow=(board:Board,id:number)=>board.layout![id].x+.5<board.cols/2;
export function starMark(a:TilePlacement,b:TilePlacement){
  const x=Math.abs(a.x-b.x)>=3,y=Math.abs(a.y-b.y)>=3;
  return x&&y?4:x?1:y?2:0;
}
// Preview and actual play use the same post-removal board, before any finisher.
export function nextCraft(k:number,prior:RunState['craft'],board:Board,
  r:Pick<ActionResult,'a'|'b'|'cat'|'path'|'revealed'>){
  const layout=board.layout!;
  const craft=prior?{...prior}:{marks:0};
  const old=craft.marks;
  const a=r.a!,b=r.b!,path=r.path!,cat=r.cat!;
  switch(k){
    case 1:{
      const left=(r.revealed??[]).filter(i=>leftWindow(board,i)).length;
      if(left>0&&left<r.revealed!.length)craft.marks++;
      break;
    }
    case 2:
      if(old===(1<<path.turns)-1)craft.marks|=1<<path.turns;
      break;
    case 3:
      if(layout[a].z!==layout[b].z)craft.marks|=1;
      if(path.points.some(p=>p.col<0||p.col>board.cols-1||p.row<0||p.row>board.rows-1))craft.marks|=2;
      break;
    case 4:
      // Pass a drop from a freshly uncovered tile to the next layer.
      if(r.revealed?.length&&(craft.dew?.includes(a)||craft.dew?.includes(b)))craft.marks++;
      if(!r.revealed?.length||craft.marks===2)delete craft.dew;
      else craft.dew=r.revealed;
      break;
    case 5:{
      const chain=craft.tea??[];
      if(chain.length===2&&cat===chain[0]){craft.marks=1;delete craft.tea;break;}
      const last=chain[chain.length-1];
      const remains=(id:CatId)=>board.cells.includes(id);
      craft.tea=last!==undefined&&last!==cat&&remains(last)?[last,cat]:remains(cat)?[cat]:[];
      break;
    }
    case 6:craft.marks|=starMark(layout[a],layout[b]);break;
  }
  return craft;
}
export function playCraft(k:number,s:RunState,r:ActionResult){
  const old=s.craft?.marks??0;
  if(completed(k,old))return;
  const craft=s.craft=nextCraft(k,s.craft,s.board,r);
  if(old<craft.marks)r.craftStep=true;
  if(completed(k,craft.marks)){
    s.score+=CRAFT_SCORE;r.crafted=true;
  }
}

export function protectedCraftTiles(s:RunState){
  const tea=s.craft?.tea?.[0];
  if(tea!==undefined)return s.board.cells.flatMap((cat,i)=>cat===tea?[i]:[]);
  return s.craft?.dew??[];
}
