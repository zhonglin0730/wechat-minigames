import type { Board, CatId, LevelDefinition } from '../core/types.ts';
import { shuffleBoard } from '../core/board.ts';
import { CONTENT_SEED } from './recipes.ts';

const names = [
  '一对小伙伴 转个弯 绕到外面 再连一页 留条小路 格子窗纱 晒晒爪子 窗边午后 风吹帘角 窗棂剪影 午睡醒来 收好小书',
  '铺开方纸 纸边脚印 剪刀旁边 铅笔滚过 书签露头 纸间小路 猫爪印章 缎带打结 描一圈耳朵 折起纸角 胡须蹭墨 桌面收齐',
  '坐垫一角 毛线绕圈 条纹抱枕 踩软被子 尾巴露头 三幕小憩 一针一线 羽毛落下 脚边铃铛 沙发缝里 地毯花纹 晚安软垫',
  '推开纱门 薄荷新叶 小小花盆 沿藤找猫 花影摇摇 绿叶拼图 浇水壶边 架上青苔 两片叶尖 开花时分 风过竹篮 阳台晚风',
  '炉边暖手 水纹轻晃 杯沿印记 浮起茶叶 竹编杯垫 一壶热茶 猫守饼干 灯下小碟 茶香绕桌 余温未散 橘灯初上 茶室寻猫',
  '推开天窗 远处灯火 月牙弯弯 踮脚看星 纸风车转 星河一角 猫影并肩 屋脊散步 星夜相遇 收起晚风 最后一盏 满屋星光',
].map(chapter => chapter.split(' '));

/** Pace grows within a chapter, with a shorter midpoint or chapter ending. */
function stageSizes(number: number): number[] {
  if (number === 5) return [14, 18];
  if (number === 6) return [14, 16, 18];
  if (number === 7) return [16, 18, 20];
  const slot = (number - 1) % 12 + 1;
  if (number === 72) return [18, 22, 24];
  if (slot === 12) return [14, 18];
  if (slot === 6) return [16, 16, 16];
  if (slot === 1 || slot === 7) return [16, 18, 21];
  if (slot === 3 || slot === 9) return [18, 24, 24];
  if (slot === 5 || slot === 11) return [21, 22, 24];
  return [18, 20, 24];
}

// Leave readable corridors on the warm-up boards. Dense boards have fewer gaps.
function shapedBoard(pairs: number, kinds: number, motif: number, seed: number) {
  const cols = 6, rows = Math.min(8, Math.ceil(pairs / 3) + 1);
  const cells = Array.from({ length: cols * rows }, (_, index) => {
    const x = index % cols, y = Math.floor(index / cols);
    switch (motif % 4) {
      case 0: return Math.abs(x - 2.5) + Math.abs(y - (rows - 1) / 2);
      case 1: return -Math.abs(x - 2.5) + Math.abs(y - (rows - 1) / 2) * 0.19;
      case 2: return -Math.abs(x - y * 5 / (rows - 1));
      default: return -Math.min(x, 5 - x, y, rows - 1 - y);
    }
  });
  const keep = cells.map((rank, index) => ({ rank, index }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, pairs * 2);
  const board: Board = { cols, rows, cells: Array(cols * rows).fill(null) };
  keep.forEach(({ index }, slot) => { board.cells[index] = (Math.floor(slot / 2) % kinds) as CatId; });
  return shuffleBoard(board, seed);
}

/** Only emits missing numbered levels. Existing sample geometry and saves stay compatible. */
export function buildCampaignAdditions(samples: LevelDefinition[]): LevelDefinition[] {
  const additions: LevelDefinition[] = [];
  for (let number = 1; number <= 72; number++) {
    const id = String(number);
    if (samples.some(level => level.id === id)) continue;
    const chapter = Math.ceil(number / 12), slot = (number - 1) % 12;
    const pairs = stageSizes(number);
    const stages = pairs.map((size, stage) => {
      const kinds = Math.min(8, Math.min(6, chapter + 3) + stage);
      // The original 41-3 deal required a reshuffle in 9/50 seeded plays.
      const deal = CONTENT_SEED + number * 4099 + stage * 17 + (number === 41 && stage === 2 ? 1 : 0);
      return {
        id: id + '-' + (stage + 1),
        ...shapedBoard(size, kinds, slot + stage + chapter, deal),
      };
    });
    additions.push({ id, number, chapter, label: names[chapter - 1][slot],
      timeLimitMs: pairs.length === 2 ? 240_000 : 360_000, stages });
  }
  return additions;
}
