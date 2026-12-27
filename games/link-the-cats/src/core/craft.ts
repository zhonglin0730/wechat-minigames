import type {ActionResult,CatId,LevelDefinition,RunState} from './types.ts';

export const CRAFT_SCORE=300;
const stages=[[10,74,82],[14,19,90],[26,31,106],[38,43,114],[52,58,122],[63,69,138]];
export function craftFor(level:LevelDefinition){
  const i=level.chapter-1,stage=level.stages[0];
  return stages[i]?.includes(level.number)&&level.stages.length===1&&stage.board.layout&&
    !stage.board.puzzle&&!stage.goal&&stage.bellCat===undefined?level.chapter:0;
}
export function completed(k:number,m:number){
  return m===[0,2,7,3,2,1,7][k]&&!!k;
}
// Only take measurements of the player's two cards, before any finisher.
export function playCraft(k:number,s:RunState,r:ActionResult){
  const {board}=s,layout=board.layout!;
  const craft=s.craft??={marks:0};
  const old=craft.marks;
  if(completed(k,old))return;
  const a=r.a!,b=r.b!,path=r.path!,cat=r.cat!;
  switch(k){
    case 1:{
      const left=(r.revealed??[]).filter(i=>layout[i].x+.5<board.cols/2).length;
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
    case 6:{
      const dx=Math.abs(layout[a].x-layout[b].x),dy=Math.abs(layout[a].y-layout[b].y);
      if(dx>=3&&dy>=3)craft.marks|=4;
      else if(dx>=3)craft.marks|=1;
      else if(dy>=3)craft.marks|=2;
      break;
    }
  }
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
