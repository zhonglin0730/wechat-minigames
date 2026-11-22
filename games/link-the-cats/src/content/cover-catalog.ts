import type { CatId } from '../core/types.ts';
import type { Cover } from './layer-recipes.ts';
import { alphabet } from './offset-encoding.ts';

/** Each cover uses one character per position and one for its cat identity. */
export function decodeCoverPlans(packed: Record<string,string>): Record<string,Cover[]> {
  return Object.fromEntries(Object.entries(packed).map(([id,plan]) => {
    const covers: Cover[] = [];
    for (let i = 0; i < plan.length; i += 3) {
      covers.push([alphabet.indexOf(plan[i]),alphabet.indexOf(plan[i+1]),alphabet.indexOf(plan[i+2]) as CatId]);
    }
    return [id,covers];
  }));
}
