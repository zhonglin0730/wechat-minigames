import type { CatId, StageDefinition } from '../core/types.ts';
import { offsetPlans } from './offset-plans.ts';
import { alphabet } from './offset-encoding.ts';
const values = new Map(Array.from(alphabet, (char, i) => [char, i]));

/** Each four-character pair stores two half-grid positions and one cat identity. */
export function unfoldStage(flat: StageDefinition): StageDefinition {
  const plan = offsetPlans[flat.id];
  if (!plan) return flat;
  const rows = values.get(plan[0])!;
  const planes: { x: number; y: number; z: number; cat: CatId; step: number }[][] = [[],[],[]];
  for (let cursor = 1; cursor < plan.length; cursor += 4) {
    const first = values.get(plan[cursor])! * 64 + values.get(plan[cursor+1])!;
    const second = values.get(plan[cursor+2])! * 64 + values.get(plan[cursor+3])!;
    const cat = Math.floor(first / 512) as CatId;
    for (const code of [first % 512, second]) {
      const z = Math.floor(code / 165), xy = code % 165;
      planes[z].push({x: (xy % 11) / 2, y: Math.floor(xy / 11) / 2, z, cat, step: (cursor - 1) / 4});
    }
  }
  const witness: [number,number][] = [];
  const ordered = planes.flat();
  const layout = ordered.map(({x,y,z,step}, i) => {
    if (!witness[step]) witness[step] = [i,-1];
    else witness[step][1] = i;
    return {x,y,z};
  });
  return { id: flat.id, board: { cols:6, rows, layout, cells: ordered.map(tile => tile.cat) }, witness };
}
