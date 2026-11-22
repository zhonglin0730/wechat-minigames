import type { CatId, StageDefinition, TilePlacement } from '../core/types.ts';

interface Page {
  label: string;
  rows: number;
  raised: [number, number][];
  deal: [CatId, number, number][];
}
const cols = 6;
const pages: Page[] = [
  // 中央两张花花连掉后，窗下的三张底牌一起露出。
  {
    label: '先揭一角', rows: 6,
    raised: [[1.5, 2.5], [2.5, 2.5], [1.5, 3.5], [2.5, 3.5]],
    deal: [
      [1, 36, 37], [2, 13, 14], [0, 10, 38], [3, 22, 39], [3, 8, 20],
      [1, 23, 28], [0, 0, 6], [3, 25, 26], [3, 7, 9], [1, 24, 27],
      [0, 16, 17], [3, 21, 33], [2, 18, 30], [2, 3, 15], [0, 4, 34],
      [2, 31, 32], [1, 1, 2], [1, 11, 19], [2, 5, 12], [1, 29, 35],
    ],
  },
  // 两边各有一对独立的开局盖牌，可以任意选择起手。
  {
    label: '左右两摞', rows: 8,
    raised: [[0.5, 2.5], [1.5, 2.5], [0.5, 3.5], [1.5, 3.5], [3.5, 2.5], [4.5, 2.5], [3.5, 3.5], [4.5, 3.5]],
    deal: [
      [1, 48, 49], [3, 52, 53], [2, 12, 13], [4, 15, 16], [4, 50, 54],
      [0, 36, 55], [4, 3, 51], [0, 6, 7], [2, 30, 31], [2, 38, 39],
      [2, 20, 21], [1, 17, 23], [0, 11, 29], [2, 34, 40], [4, 24, 42],
      [2, 9, 10], [1, 43, 44], [1, 33, 45], [0, 26, 32], [2, 18, 46],
      [0, 8, 14], [1, 22, 28], [3, 41, 47], [0, 4, 5], [3, 25, 35],
      [3, 2, 19], [3, 0, 27], [1, 1, 37],
    ],
  },
  // 顶层早拆开，最后四对都是一格距离的直线。
  {
    label: '一口气收好', rows: 8,
    raised: [[0.5, 0.5], [1.5, 0.5], [2.5, 0.5], [3.5, 0.5], [0.5, 1.5], [1.5, 1.5], [2.5, 1.5], [3.5, 1.5], [1.5, 2.5], [2.5, 2.5], [3.5, 2.5], [3.5, 3.5]],
    deal: [
      [1, 48, 49], [4, 58, 59], [3, 50, 51], [4, 54, 55], [4, 53, 57],
      [2, 52, 56], [0, 33, 34], [2, 14, 15], [2, 32, 35], [1, 6, 12],
      [0, 9, 21], [3, 4, 10], [4, 1, 7], [1, 13, 20], [2, 24, 25],
      [1, 30, 31], [0, 3, 27], [4, 23, 29], [3, 19, 37], [3, 5, 16],
      [0, 2, 8], [4, 0, 18], [0, 28, 36], [3, 22, 26], [3, 11, 42],
      [2, 17, 43], [0, 38, 39], [1, 40, 41], [2, 44, 45], [3, 46, 47],
    ],
  },
];

/** Fixed layouts and paired tile IDs from verified full clears. */
export function makeRhythmStages(previous: readonly StageDefinition[]): StageDefinition[] {
  return pages.map(({ label, rows, raised, deal }, index) => {
    const layout: TilePlacement[] = [
      ...Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols, y: Math.floor(i / cols), z: 0 })),
      ...raised.map(([x,y]) => ({ x, y, z: 1 })),
    ];
    const cells = layout.map<CatId | null>(() => null);
    const witness = deal.map<[number, number]>(([cat, a, b]) => {
      cells[a] = cat;
      cells[b] = cat;
      return [a,b];
    });
    return { id: previous[index].id, label, board: { cols, rows, layout, cells }, witness };
  });
}
