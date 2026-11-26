// 《喵村来信 · 河湾体验小样》水獭装船 T1 12 题题库
// 每题均由 src/core/solver.ts 自动校验：1 <= 解数 <= 4，minMoves >= 3

import type { Cell, PlacementPuzzle, PuzzlePieceSpec } from '../core/types.ts';
import { CONTENT_VERSION } from './catalog.ts';

function cells(coords: Array<[number, number]>): Cell[] {
  return coords.map(([r, c]) => ({ r, c }));
}

const CARGO_ICONS: Record<string, number> = {
  basket_long: 5,
  reed_mat: 6,
  herb_tray: 7,
  oar_bundle: 8,
  tea_jar: 9,
  bento_box: 10,
  rope_coil: 11,
};

const H2 = (id: string, name: string, colorHex: string, edgeHex: string, canRotate = true): PuzzlePieceSpec => ({
  id,
  name,
  colorHex,
  edgeHex,
  craftIconIndex: CARGO_ICONS[id] ?? 5,
  baseShape: cells([
    [0, 0],
    [0, 1],
  ]),
  canRotate,
});

const V2 = (id: string, name: string, colorHex: string, edgeHex: string, canRotate = true): PuzzlePieceSpec => ({
  id,
  name,
  colorHex,
  edgeHex,
  craftIconIndex: CARGO_ICONS[id] ?? 6,
  baseShape: cells([
    [0, 0],
    [1, 0],
  ]),
  canRotate,
});

const S1 = (id: string, name: string, colorHex: string, edgeHex: string): PuzzlePieceSpec => ({
  id,
  name,
  colorHex,
  edgeHex,
  craftIconIndex: CARGO_ICONS[id] ?? 9,
  baseShape: cells([[0, 0]]),
  canRotate: false,
});

export const RIVERBEND_BOAT_PUZZLES: PlacementPuzzle[] = [
  {
    // 第 1 题：严格复刻 docs/riverbend-readthrough.md 纸面校核示例（A1B1, B3C3, D4 -> 2 解, minMoves=3）
    id: 'rb_t1_01',
    title: '初试渡船舱',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [0, 0],
      [0, 1],
      [2, 1],
      [2, 2],
      [3, 3],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    // 第 2 题：双竖舷槽（需旋转长篓 1 次 -> 2 解, minMoves=4）
    id: 'rb_t1_02',
    title: '双舷顺水摆',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [0, 0],
      [1, 0],
      [1, 3],
      [2, 3],
      [3, 1],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      V2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('bento_box', '油纸食盒', '#dfac55', '#9e7229'),
    ],
  },
  {
    // 第 3 题：船头曲尺垫（L 形 3 格 + 横槽 2 格 -> 4 解, minMoves=3）
    id: 'rb_t1_03',
    title: '船头曲尺垫',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [0, 1],
      [1, 1],
      [1, 2],
      [3, 0],
      [3, 1],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      V2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    // 第 4 题：单长双小件（L 形 3 格 + 单格 1 格？3件共 2+1+1=4 格：L 形 3 格有两种放 2 格法 × 两小件互换 -> 刚好 6 解？不对，若 L 形 3 格内剩 1 格 + 外部孤立 1 格，两件 1x1 互换只有 2 种！2 种 2 格位 × 2 种小件互换 = 精确 4 解！）
    id: 'rb_t1_04',
    title: '两只小陶罐',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [1, 1],
      [2, 1],
      [2, 2],
      [0, 3],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
      S1('rope_coil', '麻绳小卷', '#8d7b65', '#5c4e3e'),
    ],
  },
  {
    // 第 5 题：定舱专位（横框不可转 + 竖席不可转 -> 精确 1 解, minMoves=3）
    id: 'rb_t1_05',
    title: '对号入船舱',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [0, 1],
      [0, 2],
      [2, 0],
      [3, 0],
      [2, 3],
    ]),
    pieces: [
      H2('herb_tray', '晒草扁匾（横放）', '#7a9e6b', '#4d6d40', false),
      V2('oar_bundle', '短桨布袋（竖放）', '#5d8296', '#3a5768', false),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    // 第 6 题：船尾拐角锁位（扁匾只能横放锁住底边 -> 精确 1 解, minMoves=4）
    id: 'rb_t1_06',
    title: '船尾留扁匾',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [2, 1],
      [3, 1],
      [3, 2],
      [0, 0],
      [1, 0],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      H2('herb_tray', '晒草扁匾（横放）', '#7a9e6b', '#4d6d40', false),
      S1('bento_box', '油纸食盒', '#dfac55', '#9e7229'),
    ],
  },
  {
    // 第 7 题：一横一竖斜对舱（两件初始皆横，需旋转 1 件 -> 2 解, minMoves=4）
    id: 'rb_t1_07',
    title: '斜对两件套',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [0, 2],
      [1, 2],
      [3, 0],
      [3, 1],
      [1, 0],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    // 第 8 题：中舱四方垫（2x2 方垫双横或双竖 -> 精确 4 解, minMoves=4）
    id: 'rb_t1_08',
    title: '中舱四方席',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [1, 1],
      [1, 2],
      [2, 1],
      [2, 2],
      [0, 0],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      V2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    // 第 9 题：右舷方舱限横（扁匾不可转锁死双横方向 -> 精确 2 解, minMoves=3）
    id: 'rb_t1_09',
    title: '右舷叠双横',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [3, 1],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      H2('herb_tray', '晒草扁匾（横放）', '#7a9e6b', '#4d6d40', false),
      S1('rope_coil', '麻绳小卷', '#8d7b65', '#5c4e3e'),
    ],
  },
  {
    // 第 10 题：纵向阶梯舱（若横放中间会卡死首尾，必须双竖 -> 2 解, minMoves=5）
    id: 'rb_t1_10',
    title: '错落竖阶垫',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [0, 1],
      [1, 1],
      [1, 2],
      [2, 2],
      [3, 0],
    ]),
    pieces: [
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('bento_box', '油纸食盒', '#dfac55', '#9e7229'),
    ],
  },
  {
    // 第 11 题：横向阶梯舱（若竖放中间会卡死左右，必须双横 -> 2 解, minMoves=5）
    id: 'rb_t1_11',
    title: '错落横阶垫',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
      [0, 3],
    ]),
    pieces: [
      V2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      V2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    // 第 12 题：五格连体折舱（横匾+竖袋+茶罐三种切分位置 -> 精确 3 解, minMoves=3）
    id: 'rb_t1_12',
    title: '五格转角舱',
    tier: 'T1',
    contentVersion: CONTENT_VERSION,
    targetRegion: cells([
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 2],
      [3, 2],
    ]),
    pieces: [
      H2('herb_tray', '晒草扁匾（横放）', '#7a9e6b', '#4d6d40', false),
      V2('oar_bundle', '短桨布袋（竖放）', '#5d8296', '#3a5768', false),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
];
