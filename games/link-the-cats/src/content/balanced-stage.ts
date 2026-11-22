import type { CatId, StageDefinition } from '../core/types.ts';

/** One digit per source witness pair. A dash omits that pair from the opening board. */
export function recolorStage(source:StageDefinition,colors:string,id:string,label?:string):StageDefinition{
  const cells=source.board.cells.map<CatId|null>(()=>null);
  const witness:[number,number][]=[];
  for(const [i,[a,b]] of source.witness.entries()){
    if(colors[i]==='-')continue;
    cells[a]=cells[b]=Number(colors[i]) as CatId;
    witness.push([a,b]);
  }
  return {id,label,board:{...source.board,cells},witness,bellCat:source.bellCat};
}
