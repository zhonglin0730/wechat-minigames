// 《喵村来信 · 商业验证版》72 个可自动验证题目单元
// 1) 河湾 · 水獭装船 24 题（T1 12 题 + T2 12 题）
// 2) 雾松 · 狐狸挂灯 24 题（T1 12 题 + T2 12 题）
// 3) 星坡 · 鹿观星图 24 局 / 72 轮（T1 12 局 + T2 12 局）

import type {
  Cell,
  LanternDesignSpec,
  MemoryPuzzle,
  ObservationPuzzle,
  ObservationRound,
  PlacementPuzzle,
  PuzzlePieceSpec,
  StarGraphSpec,
} from '../core/types.ts';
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

const L3 = (id: string, name: string, colorHex: string, edgeHex: string, canRotate = true): PuzzlePieceSpec => ({
  id,
  name,
  colorHex,
  edgeHex,
  craftIconIndex: CARGO_ICONS[id] ?? 8,
  baseShape: cells([
    [0, 0],
    [1, 0],
    [1, 1],
  ]),
  canRotate,
});

const I3 = (id: string, name: string, colorHex: string, edgeHex: string, canRotate = true): PuzzlePieceSpec => ({
  id,
  name,
  colorHex,
  edgeHex,
  craftIconIndex: CARGO_ICONS[id] ?? 7,
  baseShape: cells([
    [0, 0],
    [0, 1],
    [0, 2],
  ]),
  canRotate,
});

// ==================== 1. 河湾 · 装好小船 24 题（T1 12 + T2 12） ====================

export const RIVERBEND_BOAT_PUZZLES: PlacementPuzzle[] = [
  {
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

  // --- 进阶 T2 12 题（带 blocked 船舱木梁 + 2~3 格折角/长杆拼片） ---
  {
    id: 'rb_t2_01',
    title: '拐角避横梁',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[0, 2], [2, 2]]),
    targetRegion: cells([
      [0, 0], [1, 0], [1, 1],
      [0, 3], [1, 3],
      [3, 1],
    ]),
    pieces: [
      L3('oar_bundle', '拐角长桨', '#5d8296', '#3a5768', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    id: 'rb_t2_02',
    title: '三尺竹竿顺放',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[1, 1], [3, 0]]),
    targetRegion: cells([
      [0, 0], [0, 1], [0, 2],
      [2, 2], [2, 3],
      [3, 3],
    ]),
    pieces: [
      I3('herb_tray', '三尺晒竹架', '#7a9e6b', '#4d6d40', true),
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      S1('bento_box', '油纸食盒', '#dfac55', '#9e7229'),
    ],
  },
  {
    id: 'rb_t2_03',
    title: '船腹留栓柱',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[1, 2], [2, 1]]),
    targetRegion: cells([
      [0, 1], [0, 2], [0, 3],
      [2, 2], [3, 2],
      [1, 0],
    ]),
    pieces: [
      I3('oar_bundle', '长木桨捆', '#5d8296', '#3a5768', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('rope_coil', '麻绳小卷', '#8d7b65', '#5c4e3e'),
    ],
  },
  {
    id: 'rb_t2_04',
    title: '曲尺绕礁柱',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[0, 1], [2, 3]]),
    targetRegion: cells([
      [0, 2], [0, 3], [1, 2],
      [2, 0], [3, 0],
      [3, 2],
    ]),
    pieces: [
      L3('basket_long', '折角竹篓', '#d98c4a', '#9c5d28', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    id: 'rb_t2_05',
    title: '双曲护茶席',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[1, 1], [2, 2]]),
    targetRegion: cells([
      [0, 0], [1, 0], [2, 0],
      [0, 2], [0, 3],
      [1, 3], [3, 2],
    ]),
    pieces: [
      I3('herb_tray', '晒草长匾', '#7a9e6b', '#4d6d40', true),
      L3('oar_bundle', '拐角桨袋', '#5d8296', '#3a5768', true),
      S1('rope_coil', '麻绳小卷', '#8d7b65', '#5c4e3e'),
    ],
  },
  {
    id: 'rb_t2_06',
    title: '双拐拼中舱',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[0, 0], [3, 3]]),
    targetRegion: cells([
      [0, 1], [1, 1], [1, 2],
      [2, 2], [3, 2], [3, 1],
      [2, 0],
    ]),
    pieces: [
      L3('basket_long', '左舱折篓', '#d98c4a', '#9c5d28', true),
      L3('oar_bundle', '右舱折袋（定角）', '#5d8296', '#3a5768', false),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    id: 'rb_t2_07',
    title: '纵横避木栓',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[1, 0], [2, 2]]),
    targetRegion: cells([
      [0, 1], [0, 2], [0, 3],
      [1, 3], [2, 3],
      [3, 0], [3, 1],
    ]),
    pieces: [
      I3('herb_tray', '三尺晾草架', '#7a9e6b', '#4d6d40', true),
      H2('basket_long', '竹编长篓', '#d98c4a', '#9c5d28', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
    ],
  },
  {
    id: 'rb_t2_08',
    title: '左舷锁长匣',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[0, 1], [1, 2]]),
    targetRegion: cells([
      [1, 0], [2, 0], [3, 0],
      [2, 2], [2, 3],
      [0, 3],
    ]),
    pieces: [
      I3('oar_bundle', '长木桨捆', '#5d8296', '#3a5768', true),
      V2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      S1('bento_box', '油纸食盒', '#dfac55', '#9e7229'),
    ],
  },
  {
    id: 'rb_t2_09',
    title: '七格船底拼席',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[0, 2], [3, 1]]),
    targetRegion: cells([
      [0, 0], [1, 0], [1, 1],
      [2, 1], [2, 2], [2, 3],
      [1, 3],
    ]),
    pieces: [
      L3('basket_long', '折角竹篓', '#d98c4a', '#9c5d28', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
      H2('herb_tray', '晒草扁匾（横放）', '#7a9e6b', '#4d6d40', false),
    ],
  },
  {
    id: 'rb_t2_10',
    title: '对角三尺斜避',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[1, 1], [2, 1]]),
    targetRegion: cells([
      [0, 2], [1, 2], [2, 2],
      [3, 0], [3, 1], [3, 2],
      [0, 0],
    ]),
    pieces: [
      I3('herb_tray', '三尺晾草架', '#7a9e6b', '#4d6d40', true),
      I3('oar_bundle', '长木桨捆', '#5d8296', '#3a5768', true),
      S1('tea_jar', '粗陶茶罐', '#c85a3b', '#8c3720'),
    ],
  },
  {
    id: 'rb_t2_11',
    title: '后舱双件严缝',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[0, 0], [1, 3]]),
    targetRegion: cells([
      [0, 1], [0, 2], [1, 2],
      [2, 0], [3, 0], [3, 1],
      [3, 3],
    ]),
    pieces: [
      L3('basket_long', '折角竹篓', '#d98c4a', '#9c5d28', true),
      L3('oar_bundle', '拐角桨袋', '#5d8296', '#3a5768', true),
      S1('rope_coil', '麻绳小卷', '#8d7b65', '#5c4e3e'),
    ],
  },
  {
    id: 'rb_t2_12',
    title: '满舱稳渡八格',
    tier: 'T2',
    contentVersion: CONTENT_VERSION,
    blocked: cells([[1, 1], [2, 2]]),
    targetRegion: cells([
      [0, 0], [0, 1], [0, 2],
      [1, 3], [2, 3], [3, 3],
      [3, 0], [3, 1],
    ]),
    pieces: [
      I3('herb_tray', '三尺晾草架', '#7a9e6b', '#4d6d40', true),
      I3('oar_bundle', '长木桨捆', '#5d8296', '#3a5768', true),
      H2('reed_mat', '防潮卷席', '#6f9c76', '#446b4b', true),
    ],
  },
];

// ==================== 2. 雾松 · 狐狸灯笼挂在哪 24 题（T1 12 + T2 12） ====================

export const LANTERN_CATALOG: Record<string, LanternDesignSpec> = {
  lan_round: {
    id: 'lan_round',
    name: '条纹暖圆灯',
    shape: 'round',
    pattern: 'stripe',
    bodyHex: '#df7847',
    accentHex: '#fff2cf',
  },
  lan_tall: {
    id: 'lan_tall',
    name: '红梅冬瓜灯',
    shape: 'tall',
    pattern: 'plum',
    bodyHex: '#c84b31',
    accentHex: '#ffe3c4',
  },
  lan_gourd: {
    id: 'lan_gourd',
    name: '云浪葫芦灯',
    shape: 'gourd',
    pattern: 'wave',
    bodyHex: '#d99a3e',
    accentHex: '#2f5848',
  },
  lan_hex: {
    id: 'lan_hex',
    name: '星点六角灯',
    shape: 'hex',
    pattern: 'star',
    bodyHex: '#507264',
    accentHex: '#ffe18c',
  },
  lan_lotus: {
    id: 'lan_lotus',
    name: '松叶莲花灯',
    shape: 'lotus',
    pattern: 'leaf',
    bodyHex: '#e4b363',
    accentHex: '#8d3a24',
  },
  lan_diamond: {
    id: 'lan_diamond',
    name: '方格走马灯',
    shape: 'diamond',
    pattern: 'check',
    bodyHex: '#6c8899',
    accentHex: '#fdf2d8',
  },
};

const ALL_LANTERN_IDS = Object.keys(LANTERN_CATALOG) as [string, string, string, string, string, string];

const MEMORY_TITLES_T1 = [
  '檐角试双灯',
  '初挂门前盏',
  '三盏护松梯',
  '窗前小彩穗',
  '石阶暖风排',
  '松影三连灯',
  '狐狸试纸罩',
  '门楣对花纹',
  '晚雾挂长廊',
  '挑盏认轮廓',
  '檐下排灯序',
  '三形映苔阶',
];

const MEMORY_TITLES_T2 = [
  '细竹扎花灯',
  '同廊错落挂',
  '松枝掩一钩',
  '霜夜挑同纹',
  '风摆双穗灯',
  '窑边守夜灯',
  '左檐挂梅纹',
  '右钩系葫芦',
  '四钩选三挂',
  '长廊夜灯试',
  '雾浓辨星纹',
  '收工满檐灯',
];

const POS_POOL_2: Array<[number, number]> = [
  [0, 2],
  [1, 3],
];

const POS_POOL_3: Array<[number, number, number]> = [
  [0, 1, 2],
  [0, 1, 3],
  [0, 2, 3],
  [1, 2, 3],
];

function pickUniqueIds(seed: number, count: number): string[] {
  const pool = [...ALL_LANTERN_IDS];
  const out: string[] = [];
  let cursor = seed;
  for (let i = 0; i < count; i++) {
    cursor = (cursor * 5 + 3 + i) % pool.length;
    out.push(pool.splice(cursor, 1)[0]);
  }
  return out;
}

function buildMemoryPuzzle(index: number, tier: 'T1' | 'T2'): MemoryPuzzle {
  const isTutorial = tier === 'T1' && index < 2;
  const count = isTutorial ? 2 : 3;
  const targetItemIds = pickUniqueIds(index + (tier === 'T2' ? 17 : 1), count);
  const positions = isTutorial ? [...POS_POOL_2[index]] : [...POS_POOL_3[(index + (tier === 'T2' ? 2 : 0)) % POS_POOL_3.length]];
  // 确定性旋转展示 6 个候选
  const rot = (index + (tier === 'T2' ? 3 : 0)) % ALL_LANTERN_IDS.length;
  const options = [
    ...ALL_LANTERN_IDS.slice(rot),
    ...ALL_LANTERN_IDS.slice(0, rot),
  ] as [string, string, string, string, string, string];
  const numStr = String(index + 1).padStart(2, '0');
  return {
    id: `ms_mem_${tier.toLowerCase()}_${numStr}`,
    title: tier === 'T1' ? MEMORY_TITLES_T1[index] : MEMORY_TITLES_T2[index],
    theme: 'mistsong_lantern',
    tier,
    contentVersion: CONTENT_VERSION,
    targetItemIds,
    positions,
    options,
    displayMs: 4000,
    replayBudget: 1,
  };
}

export const MISTSONG_MEMORY_PUZZLES: MemoryPuzzle[] = [
  ...Array.from({ length: 12 }, (_, i) => buildMemoryPuzzle(i, 'T1')),
  ...Array.from({ length: 12 }, (_, i) => buildMemoryPuzzle(i, 'T2')),
];

// ==================== 3. 星坡 · 鹿观星师星图对一对 24 局（72 轮） ====================

const CONSTELLATION_PROTOTYPES: StarGraphSpec[] = [
  { nodes: [{ x: 0.20, y: 0.30 }, { x: 0.38, y: 0.28 }, { x: 0.52, y: 0.45 }, { x: 0.72, y: 0.45 }, { x: 0.78, y: 0.72 }, { x: 0.54, y: 0.72 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]] },
  { nodes: [{ x: 0.50, y: 0.18 }, { x: 0.50, y: 0.44 }, { x: 0.24, y: 0.44 }, { x: 0.76, y: 0.44 }, { x: 0.50, y: 0.80 }], edges: [[0, 1], [1, 4], [2, 1], [1, 3]] },
  { nodes: [{ x: 0.22, y: 0.26 }, { x: 0.36, y: 0.66 }, { x: 0.50, y: 0.36 }, { x: 0.66, y: 0.68 }, { x: 0.80, y: 0.26 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { nodes: [{ x: 0.26, y: 0.22 }, { x: 0.74, y: 0.22 }, { x: 0.36, y: 0.50 }, { x: 0.50, y: 0.50 }, { x: 0.64, y: 0.50 }, { x: 0.26, y: 0.80 }, { x: 0.74, y: 0.80 }], edges: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
  { nodes: [{ x: 0.50, y: 0.20 }, { x: 0.24, y: 0.68 }, { x: 0.76, y: 0.68 }, { x: 0.50, y: 0.52 }], edges: [[0, 1], [1, 2], [2, 0], [0, 3]] },
  { nodes: [{ x: 0.22, y: 0.50 }, { x: 0.44, y: 0.26 }, { x: 0.74, y: 0.50 }, { x: 0.44, y: 0.74 }], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 3]] },
  { nodes: [{ x: 0.22, y: 0.64 }, { x: 0.36, y: 0.34 }, { x: 0.56, y: 0.26 }, { x: 0.76, y: 0.42 }, { x: 0.70, y: 0.72 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { nodes: [{ x: 0.26, y: 0.70 }, { x: 0.32, y: 0.40 }, { x: 0.50, y: 0.26 }, { x: 0.68, y: 0.40 }, { x: 0.74, y: 0.70 }, { x: 0.50, y: 0.76 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
  { nodes: [{ x: 0.22, y: 0.28 }, { x: 0.50, y: 0.28 }, { x: 0.50, y: 0.64 }, { x: 0.68, y: 0.78 }, { x: 0.80, y: 0.60 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { nodes: [{ x: 0.24, y: 0.50 }, { x: 0.50, y: 0.24 }, { x: 0.78, y: 0.50 }, { x: 0.50, y: 0.78 }, { x: 0.50, y: 0.50 }], edges: [[0, 4], [4, 2], [1, 4], [4, 3], [1, 2]] },
  { nodes: [{ x: 0.22, y: 0.34 }, { x: 0.46, y: 0.34 }, { x: 0.74, y: 0.24 }, { x: 0.60, y: 0.68 }, { x: 0.30, y: 0.74 }], edges: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 0]] },
  { nodes: [{ x: 0.24, y: 0.24 }, { x: 0.74, y: 0.26 }, { x: 0.50, y: 0.52 }, { x: 0.24, y: 0.76 }, { x: 0.76, y: 0.76 }], edges: [[0, 2], [1, 2], [2, 3], [2, 4], [3, 4]] },
];

function cloneGraph(g: StarGraphSpec): StarGraphSpec {
  return {
    nodes: g.nodes.map((n) => ({ x: Number(n.x.toFixed(2)), y: Number(n.y.toFixed(2)) })),
    edges: g.edges.map(([a, b]) => [a, b]),
  };
}

function mirrorX(g: StarGraphSpec): StarGraphSpec {
  return {
    nodes: g.nodes.map((n) => ({ x: Number((1 - n.x).toFixed(2)), y: n.y })),
    edges: g.edges.map(([a, b]) => [a, b]),
  };
}

function mirrorY(g: StarGraphSpec): StarGraphSpec {
  return {
    nodes: g.nodes.map((n) => ({ x: n.x, y: Number((1 - n.y).toFixed(2)) })),
    edges: g.edges.map(([a, b]) => [a, b]),
  };
}

function addCrossEdge(g: StarGraphSpec): StarGraphSpec {
  const res = cloneGraph(g);
  for (let i = 0; i < res.nodes.length; i++) {
    for (let j = i + 1; j < res.nodes.length; j++) {
      const exists = res.edges.some(([a, b]) => (a === i && b === j) || (a === j && b === i));
      if (!exists) {
        res.edges.push([i, j]);
        return res;
      }
    }
  }
  res.nodes[0].y = Number((Math.min(0.84, res.nodes[0].y + 0.14)).toFixed(2));
  return res;
}

function dropEdge(g: StarGraphSpec, idx = 0): StarGraphSpec {
  const res = cloneGraph(g);
  if (res.edges.length > 1) {
    res.edges.splice(idx % res.edges.length, 1);
  } else {
    res.nodes[0].x = Number((1 - res.nodes[0].x).toFixed(2));
  }
  return res;
}

function buildObserveRound(seed: number, roundIdx: number, tier: 'T1' | 'T2'): ObservationRound {
  const protoIdx = (seed * 3 + roundIdx) % CONSTELLATION_PROTOTYPES.length;
  const target = cloneGraph(CONSTELLATION_PROTOTYPES[protoIdx]);

  const distractors: StarGraphSpec[] =
    tier === 'T1'
      ? [
          cloneGraph(CONSTELLATION_PROTOTYPES[(protoIdx + 1) % 12]),
          cloneGraph(CONSTELLATION_PROTOTYPES[(protoIdx + 2) % 12]),
          cloneGraph(CONSTELLATION_PROTOTYPES[(protoIdx + 3) % 12]),
          cloneGraph(CONSTELLATION_PROTOTYPES[(protoIdx + 4) % 12]),
          addCrossEdge(target),
        ]
      : [
          mirrorX(target),
          mirrorY(target),
          addCrossEdge(target),
          dropEdge(target, 0),
          dropEdge(addCrossEdge(mirrorX(target)), 1),
        ];

  // 防碰撞：若对称原型碰巧与目标同签名，兜底换相邻原型变化
  const seen = new Set<string>();
  const keyOf = (g: StarGraphSpec) =>
    `${g.nodes.map((n) => `${n.x.toFixed(2)},${n.y.toFixed(2)}`).join(';')}#${g.edges
      .map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`))
      .sort()
      .join(',')}`;
  seen.add(keyOf(target));

  const cleanDistractors: StarGraphSpec[] = [];
  let altOffset = 5;
  for (const cand of distractors) {
    let cur = cand;
    while (seen.has(keyOf(cur))) {
      cur = addCrossEdge(cloneGraph(CONSTELLATION_PROTOTYPES[(protoIdx + altOffset) % 12]));
      altOffset += 1;
    }
    seen.add(keyOf(cur));
    cleanDistractors.push(cur);
  }

  const correctIndex = (seed * 2 + roundIdx * 3) % 6;
  const options: StarGraphSpec[] = [];
  let dPtr = 0;
  for (let i = 0; i < 6; i++) {
    if (i === correctIndex) options.push(cloneGraph(target));
    else options.push(cleanDistractors[dPtr++]);
  }

  return {
    target,
    options: options as [
      StarGraphSpec,
      StarGraphSpec,
      StarGraphSpec,
      StarGraphSpec,
      StarGraphSpec,
      StarGraphSpec,
    ],
    correctIndex,
  };
}

const OBSERVE_TITLES_T1 = [
  '初认北天勺',
  '松顶连星线',
  '风车南坡夜',
  '双星跨竹梁',
  '观星台初试',
  '猎户三连星',
  '秋夜小熊座',
  '菱形亮星图',
  '风声读星盘',
  '山坡三轮对',
  '鹿角指北极',
  '夜半描轮廓',
];

const OBSERVE_TITLES_T2 = [
  '镜中对称星',
  '微调连线判',
  '星翼添斜弦',
  '倒影天鹅座',
  '山坡起薄霭',
  '重排连星图',
  '细辨皇冠弧',
  '星盘双轮转',
  '观星手记夜',
  '远山连星线',
  '守夜辨星群',
  '黎明前对星',
];

function buildObservePuzzle(index: number, tier: 'T1' | 'T2'): ObservationPuzzle {
  const numStr = String(index + 1).padStart(2, '0');
  const seed = index + (tier === 'T2' ? 23 : 2);
  return {
    id: `sh_obs_${tier.toLowerCase()}_${numStr}`,
    title: tier === 'T1' ? OBSERVE_TITLES_T1[index] : OBSERVE_TITLES_T2[index],
    theme: 'starhill_star',
    tier,
    contentVersion: CONTENT_VERSION,
    rounds: [
      buildObserveRound(seed, 0, tier),
      buildObserveRound(seed, 1, tier),
      buildObserveRound(seed, 2, tier),
    ],
  };
}

export const STARHILL_OBSERVE_PUZZLES: ObservationPuzzle[] = [
  ...Array.from({ length: 12 }, (_, i) => buildObservePuzzle(i, 'T1')),
  ...Array.from({ length: 12 }, (_, i) => buildObservePuzzle(i, 'T2')),
];
