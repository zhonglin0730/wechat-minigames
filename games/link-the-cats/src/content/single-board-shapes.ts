import type { Board, CatId, StageDefinition } from '../core/types.ts';
import { legacyBalancedCampaignLevels } from './level-history.ts';
import { applyOpeningDeal } from './opening-deal.ts';

const sources = new Map(legacyBalancedCampaignLevels.flatMap(level =>
  level.stages.map(stage => [stage.id, stage.board] as const)));

export function boardSilhouette({cols,rows,layout,cells}:Board):string {
  return [0,1,2,3].map(flip=>layout!.flatMap(({x,y,z},i)=>cells[i]===null?[]:[
    [flip&1?cols-1-x:x,flip&2?rows-1-y:y,z].join(':'),
  ]).sort().join(',')).sort()[0];
}

export function decodeSingleBoard(number: number, deal: string): StageDefinition {
  const [source, transformation, ...encodedPairs] = deal.split('|');
  const tutorial = source.includes(',');
  const board = tutorial ? {
    cols: 6,
    rows: Number(transformation),
    layout: source.split(',').map(cell => ({x:parseInt(cell[0],16)/2, y:parseInt(cell[1],16)/2, z:Number(cell[2])})),
    cells: source.split(',').map(() => 0 as CatId),
  } : sources.get(source)!;
  const [flipX, flipY] = transformation;
  const layout = tutorial || transformation === '00' ? board.layout : board.layout!.map(({x,y,z})=>({
    x:flipX === '1' ? board.cols - 1 - x : x,
    y:flipY === '1' ? board.rows - 1 - y : y,
    z,
  }));
  return applyOpeningDeal({id:number+'-1',board:{...board,layout},witness:[]},encodedPairs.join('|'));
}
