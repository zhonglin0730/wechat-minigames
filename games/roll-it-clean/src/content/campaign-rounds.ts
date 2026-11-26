import type {Level} from '../core/game';
import {paperPoint} from '../core/geometry';
import {trayMainLevels} from './tray-main';

// 每关先开本关原构图，后续按此顺序换纸层。每盘沿用同一七格规则。
// 配盘时同时约束总步数及随手点、优先同色、多看一步三种策略的逐盘连过率。
// 数字是构图来源关号，游戏只按玩家当前所在关发奖、解锁和计时。
const extraBoards: readonly (readonly number[])[] = [
  // 第 1–10 关
  [39],
  [12],
  [8, 34],
  [15, 39],
  [11, 34],
  [2, 13],
  [2, 37],
  [3, 22],
  [32, 71],
  [9, 29],
  // 第 11–20 关
  [22, 71],
  [29, 71],
  [17, 29],
  [1, 5, 11],
  [1, 3, 14],
  [17, 38],
  [18, 37],
  [12, 37],
  [12, 38],
  [2, 4, 97],
  // 第 21–30 关
  [2, 3, 97],
  [1, 19, 26],
  [3, 25, 43],
  [1, 20, 14],
  [71, 22, 43],
  [12, 71, 51],
  [2, 20, 78],
  [3, 11, 78],
  [5, 30, 44],
  [5, 34, 46],
  // 第 31–40 关
  [23, 89, 46],
  [9, 99, 87],
  [9, 13, 61],
  [5, 13, 76],
  [2, 78, 89],
  [3, 13, 76],
  [5, 35, 61],
  [10, 20, 61],
  [21, 38, 61],
  [99, 29, 79],
  // 第 41–50 关
  [10, 98, 51],
  [19, 16, 84],
  [37, 22, 96],
  [30, 22, 91],
  [24, 37, 49],
  [35, 16, 49],
  [93, 37, 67],
  [20, 24, 59],
  [16, 91, 52],
  [76, 93, 37],
  // 第 51–60 关
  [30, 22, 59],
  [18, 40, 49],
  [16, 40, 59],
  [42, 19, 67],
  [9, 21, 88],
  [30, 76, 37],
  [53, 16, 49],
  [30, 76, 40],
  [13, 35, 60],
  [13, 69, 28],
  // 第 61–70 关
  [19, 76, 49],
  [20, 30, 60],
  [24, 88, 60],
  [35, 53, 49],
  [53, 76, 37],
  [13, 76, 65],
  [100, 54, 37],
  [90, 76, 50],
  [13, 92, 62],
  [100, 69, 93],
  // 第 71–80 关
  [2, 84, 76, 69],
  [20, 95, 49],
  [20, 95, 49],
  [100, 88, 60],
  [1, 84, 89, 87],
  [100, 35, 49],
  [2, 88, 75, 10],
  [1, 95, 92, 89],
  [2, 86, 77, 98],
  [1, 77, 98, 87],
  // 第 81–90 关
  [3, 95, 54, 50],
  [3, 95, 54, 28],
  [2, 90, 75, 69],
  [90, 54, 10, 50],
  [94, 54, 10, 87],
  [95, 85, 98, 10],
  [84, 75, 10, 69],
  [84, 75, 89, 50],
  [95, 85, 88, 58],
  [100, 85, 54, 10],
  // 第 91–100 关
  [95, 92, 94, 89],
  [80, 84, 76, 89],
  [95, 85, 80, 76],
  [95, 90, 77, 15],
  [92, 86, 75, 10],
  [80, 84, 76, 69],
  [90, 85, 88, 80],
  [90, 86, 85, 76],
  [95, 90, 92, 88],
  [95, 84, 75, 81],
];

// 去除远端出口判定后，部分原配色会把顺手凑色的玩家逼进死局。
// 只交换两条纸的颜色，使同一关多次连续清盘仍有合理成功机会。
const colorExchanges: Partial<Record<number, readonly [string, string]>> = {
  12: ['m12-15', 'm12-16'],
  18: ['m18-8', 'm18-18'],
  20: ['m20-14', 'm20-19'],
  21: ['m21-15', 'm21-16'],
  24: ['m24-5', 'm24-18'],
  26: ['m26-6', 'm26-7'],
  27: ['m27-14', 'm27-15'],
  28: ['m28-1', 'm28-12'],
  29: ['m29-4', 'm29-7'],
  30: ['m30-2', 'm30-21'],
  33: ['m33-1', 'm33-10'],
  35: ['m35-1', 'm35-15'],
  38: ['m38-6', 'm38-7'],
  40: ['m40-1', 'm40-16'],
  41: ['m41-2', 'm41-6'],
  42: ['m42-7', 'm42-13'],
  44: ['m44-3', 'm44-7'],
  46: ['m46-6', 'm46-7'],
  47: ['m47-10', 'm47-18'],
  49: ['m49-5', 'm49-10'],
  50: ['m50-12', 'm50-13'],
  51: ['m51-4', 'm51-18'],
  52: ['m52-2', 'm52-6'],
  53: ['m53-3', 'm53-10'],
  54: ['m54-3', 'm54-15'],
  56: ['m56-2', 'm56-3'],
  57: ['m57-5', 'm57-6'],
  59: ['m59-3', 'm59-8'],
  60: ['m60-6', 'm60-12'],
  62: ['m62-1', 'm62-11'],
  64: ['m64-4', 'm64-7'],
  65: ['m65-3', 'm65-5'],
  67: ['m67-2', 'm67-5'],
  72: ['m72-1', 'm72-8'],
  73: ['m73-2', 'm73-18'],
  77: ['m77-9', 'm77-15'],
  80: ['m80-11', 'm80-21'],
  85: ['m85-1', 'm85-18'],
  86: ['m86-1', 'm86-14'],
  88: ['m88-1', 'm88-16'],
  90: ['m90-7', 'm90-10'],
  92: ['m92-1', 'm92-2'],
  95: ['m95-1', 'm95-9'],
};

const cache = new Map<number, readonly Level[]>();

function roundBoard(level: number, source: number, index: number): Level {
  const board = trayMainLevels[source - 1];
  const exchange = colorExchanges[source];
  const colors = exchange?.map(id => board.ribbons.find(ribbon => ribbon.id === id)!.color);
  const mirror = index > 0 && (level + index) % 2 === 0;
  const tint = index > 0 ? (level + index) % 6 : 0;
  const ribbons = board.ribbons.map(ribbon => {
    const slot = exchange?.indexOf(ribbon.id) ?? -1;
    const color = ((slot < 0 ? ribbon.color : colors![1 - slot]) + tint) % 6;
    if (!mirror) return {...ribbon, color};
    const end = paperPoint(ribbon, ribbon.length, 0);
    return {...ribbon, x: 360 - end.x, y: end.y,
      angle: -(ribbon.angle ?? (ribbon.axis === 'v' ? 90 : 0)),
      from: ribbon.from === 'start' ? 'end' as const : 'start' as const, color};
  });
  return {...board, id: level, ribbons, liftAfterRoll: true};
}

export function campaignRounds(level: number): readonly Level[] {
  const saved = cache.get(level);
  if (saved) return saved;
  const extra = extraBoards[level - 1];
  if (!extra) throw Error('unknown-campaign-level');
  const rounds = [level, ...extra].map((source, index) => roundBoard(level, source, index));
  cache.set(level, rounds);
  return rounds;
}

// 分盘清架，因此全关的最少占格峰值等于各盘最优峰值中的最大值。
const slotTargets: readonly number[] = [
  3, 7, 7, 5, 7, 5, 5, 7, 6, 6, 7, 7, 6, 7, 6, 7, 7, 7, 7, 6,
  6, 6, 7, 6, 7, 7, 7, 7, 7, 7, 6, 6, 6, 7, 6, 6, 7, 7, 7, 7,
  7, 7, 7, 5, 7, 7, 7, 6, 7, 6, 6, 7, 7, 6, 7, 6, 7, 7, 6, 6,
  7, 6, 7, 7, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7,
  7, 7, 5, 7, 6, 7, 7, 7, 7, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7,
];

export function campaignSlotTarget(level: number): number {
  const target = slotTargets[level - 1];
  if (target === undefined) throw Error('unknown-campaign-level');
  return target;
}
