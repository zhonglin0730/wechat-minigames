import type { CatId, StageDefinition } from '../core/types.ts';

// Three characters per pair, in clear order. The first two are tile indices
// offset into printable ASCII, followed by the identity shared by the pair.
export function applyOpeningDeal(stage:StageDefinition,deal:string):StageDefinition {
  const {cells,witness}=decodeOpeningDeal(stage.board.cells.length,deal);
  return {...stage,board:{...stage.board,cells},witness};
}

export function decodeOpeningDeal(size:number,deal:string) {
  const cells=Array<CatId|null>(size).fill(null);
  const witness:[number,number][]=[];
  for(let i=0;i<deal.length;i+=3){
    const a=deal.charCodeAt(i)-32,b=deal.charCodeAt(i+1)-32;
    cells[a]=cells[b]=Number(deal[i+2]) as CatId;
    witness.push([a,b]);
  }
  return {cells,witness};
}
