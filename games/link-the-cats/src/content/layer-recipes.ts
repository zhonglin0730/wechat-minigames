import type { CatId, LevelDefinition, StageDefinition } from '../core/types.ts';
import { legalPairs, randomFrom } from '../core/board.ts';

export type Cover = [number, number, CatId];
// These ten original overlays reached a dead end in at least ten of fifty simulations.
// Picked replacement deals using two separate sets of fifty move sequences.
const variations: Record<string,number> = {
  '30-2':1, '30-3':1, '37-3':2, '42-2':4, '44-1':1,
  '52-1':3, '55-1':8, '58-1':1, '59-3':2, '67-3':1,
};

function extraPairs(level: LevelDefinition, page: number, pairs: number): number {
  const { number, chapter } = level;
  if (number < 4 || (number % 12 === 0 && number <= 48)) return 0;
  if (number === 4) return page + 1;
  if (number % 12 === 1 && page === 0) return 0;
  const budgets = [2, 4, 6, 9, 13, 16];
  const normal = budgets[chapter - 1] + page * 2 + (number % 3 === 0 ? 1 : 0);
  const last = page === level.stages.length - 1;
  if (number === 72 && last) return 46 - pairs;
  if (chapter >= 4 && last) return Math.max(40 - pairs, normal);
  return normal;
}

// Offline only. Use routes legal on the original occupied surface. Other
// removals may shorten a route, but cannot invalidate an earlier cover.
export function planStage(level: LevelDefinition, stage: StageDefinition, page: number): Cover[] {
  const count = extraPairs(level, page, stage.witness.length);
  if (!count) return [];
  const { board } = stage;
  const geometry = { ...board, cells: board.cells.map(c => c === null ? null : 0 as CatId) };
  const edges = legalPairs(geometry);
  const palette = [...new Set(board.cells.filter((c): c is CatId => c !== null))];
  const maxHidden = level.chapter < 3 ? 1 : 2;
  const random = randomFrom(level.number * 7919 + page * 997 + (variations[stage.id] ?? 0) * 4099);
  for (let attempt = 0; attempt < 32; attempt++) {
    const cells = [...board.cells], depth = cells.map(() => 0);
    const used = new Set(stage.witness.map(([a,b]) => Math.min(a,b)*64+Math.max(a,b)));
    const result: Cover[] = [];
    for (let index = 0; index < count; index++) {
      const options = edges.filter(({a,b}) => depth[a] < maxHidden && depth[b] < maxHidden &&
        !used.has(a*64+b) && cells[a] !== cells[b]);
      if (!options.length) break;
      // First spread the stacks; later bridge stacks to adjacent shallow tiles.
      const bridge = level.chapter >= 3 && index >= Math.floor(count * .6);
      const weight = (a: number, b: number) => bridge ? Number(depth[a] + depth[b] === 1) : Number(depth[a] + depth[b] === 0);
      const preferRoute = index % 3 !== 1;
      const ranked = options.map(edge => ({edge, score: weight(edge.a,edge.b) * 4 +
        Number((edge.path.length > 1) === preferRoute) * 2 + random()}));
      const {a,b} = ranked.reduce((best, entry) => best.score > entry.score ? best : entry).edge;
      const colors = palette.filter(cat => cat !== cells[a] && cat !== cells[b]);
      const cat = colors[Math.floor(random() * colors.length)];
      cells[a] = cells[b] = cat;
      depth[a]++; depth[b]++; used.add(a*64+b);
      result.push([a,b,cat]);
    }
    if (result.length === count) return result;
  }
  throw Error('Cannot place layer budget on ' + stage.id);
}
