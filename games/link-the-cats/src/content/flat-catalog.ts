import type { LevelDefinition } from '../core/types.ts';
import { decodeOpeningDeal } from './opening-deal.ts';

export type PackedFlatLevel = Omit<LevelDefinition,'stages'> & {stages: string[]};

/** Legacy flat pages start with one row-count digit, then the original clear order. */
export function decodeFlatCatalog(packed: PackedFlatLevel[]): LevelDefinition[] {
  return packed.map(({stages,...level}) => ({
    ...level,
    stages: stages.map((page,index) => {
      const cols = 6, rows = Number(page[0]);
      const {cells,witness} = decodeOpeningDeal(cols * rows,page.slice(1));
      return {id:level.id+'-'+(index+1),board:{cols,rows,cells},witness};
    }),
  }));
}
