import type { CatId, StageDefinition, TilePlacement } from '../core/types.ts';

const columns = 6;
const rows = 4;
const bellCat = 4;
const raisedRows = [
  [0, 1, 2, 3],
  [0, 1, 3, 4],
  [1, 2, 3, 4],
];

// Each deal entry is [cat, first tile index, second tile index]. The order
// follows one verified clear and puts the two bell cats in opposite stacks.
const deal: [CatId, number, number][] = [
  [3, 24, 25], [0, 27, 35], [0, 4, 30], [1, 18, 33], [2, 1, 31],
  [0, 17, 34], [0, 15, 32], [3, 21, 26], [1, 28, 29],
  [2, 8, 9], [3, 0, 10], [3, 22, 23], [bellCat, 7, 16],
  [0, 3, 20], [1, 2, 14], [2, 12, 19], [1, 6, 13], [2, 5, 11],
];

export function makeBellStage(id: string): StageDefinition {
  const layout: TilePlacement[] = [
    ...Array.from({ length: columns * rows }, (_, i) =>
      ({ x: i % columns, y: Math.floor(i / columns), z: 0 })),
    ...raisedRows.flatMap((row, y) => row.map(x => ({ x: x + .5, y: y + .5, z: 1 }))),
  ];
  const cells = layout.map<CatId | null>(() => null);
  const witness = deal.map<[number, number]>(([cat, a, b]) => {
    cells[a] = cat;
    cells[b] = cat;
    return [a, b];
  });
  return { id, board: { cols: columns, rows, layout, cells }, witness, bellCat };
}
