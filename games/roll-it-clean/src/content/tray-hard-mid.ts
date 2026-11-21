import type { Level } from '../core/game';

// 同色纸卷分到不同出口。第 13 关保留先打包、先揭盒两条路，第 21 关保留开局三条朱橘卷。
const colorsByLevel: Partial<Record<number, string>> = {
  9: '233241414130200',
  10: '230002131320010',
  11: '113210242403430',
  12: '103011442423130112',
  13: '100120322031302211210',
  14: '132002300430410241',
  15: '110010130132201023',
  16: '221103213204403242',
  17: '140413030212342',
  18: '402143405312215503',
  19: '230211323313221000200311',
  20: '003102000312000111231',
  21: '000131342552452413444',
  22: '330301412200441200',
  23: '103202130004410423',
};

export function hardenMidLevel(level: Level): Level {
  const colors = colorsByLevel[level.id];
  if (!colors) return level;
  return { ...level, ribbons: level.ribbons.map((ribbon, index) => ({ ...ribbon, color: Number(colors[index]) })) };
}
