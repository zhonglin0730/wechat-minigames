import { expect, it } from 'vitest';
import { campaignRounds } from '../src/content/campaign-rounds';
import { trayMainLevels } from '../src/content/tray-main';
import { replayStorage } from '../src/core/storage-game';
import type { Level } from '../src/core/game';
import { exactCampaignDifficulty } from '../scripts/exact-campaign-difficulty';
import { auditReserveStrategies, createReserveChoices, reserveWarnings, type ReserveWarning } from '../scripts/reserve-strategies';

function choicesAt(level: Level, prefix: number[]) {
  const board = replayStorage(level, prefix.map(i => ({ kind: 'take', id: level.ribbons[i - 1].id })));
  const choices = createReserveChoices(level)(board);
  return (n: number) => choices.find(o => o.id === level.ribbons[n - 1].id)!;
}

it('五格时只能预判点击前已露出的颜色，牛皮纸和被整条盖住的卷头不能偷看', () => {
  const level: Level = { id: 1, liftAfterRoll: true, ribbons: [0,0,1,1,2,0,2,1,3,2,3,3].map((color,i) => ({
    id: String(i), color, z: i + 1, x: 30, y: 40 + i * 50, length: 120, width: 24, axis: 'h', from: 'start',
  })) };
  // 7 压住 6 的尾端，8 被 9 完全盖住。先收 7 就可以再收 6 成包。
  const gate = level.ribbons[6], third = level.ribbons[5];
  Object.assign(gate, { x: 110, y: third.y });
  level.ribbons[8].y = level.ribbons[7].y;
  // 第三卷 2 色也要压住，避免取 7 后能直接靠它打包，掩盖对 6 的判断。
  level.ribbons[10].y = level.ribbons[11].y = level.ribbons[9].y;
  const prefix = [1,2,3,4,5];
  const visible = choicesAt(level, prefix);
  expect(visible(7).follow).toBe(2);
  expect(visible(9).follow).toBeLessThan(2);
  expect(visible(7).lateReserve).toBeGreaterThan(visible(9).lateReserve);
  third.kraft = true;
  expect(choicesAt(structuredClone(level), prefix)(7).follow).toBeLessThan(2);
  delete third.kraft;
  gate.x = third.x;
  expect(choicesAt(structuredClone(level), prefix)(7).follow).toBeLessThan(2);
});

it('第 81 关先算整夹占格。四格时夹子能开红包，五格时再取会满架', () => {
  const board = campaignRounds(81)[0];
  const start = [46,47,48,37,49,38];
  const room = choicesAt(board, [...start,51,52,54]);
  const tight = choicesAt(board, [...start,28,51,52,54]);
  for (const end of [44,50]) {
    expect(room(end).after.tray).toHaveLength(6);
    expect(room(end).follow).toBe(2);
    expect(tight(end).after.tray).toHaveLength(7);
    expect(tight(end).lateReserve).toBeLessThan(tight(45).lateReserve);
  }
});

it('第 5 关的早期分叉不能被临满检查补救，第 6 关可用作留格练习', () => {
  const fifth = auditReserveStrategies(campaignRounds(5)[0]);
  const sixth = auditReserveStrategies(campaignRounds(6)[0]);
  expect(fifth.lateReserve).toBeCloseTo(fifth.matching, 10);
  expect(fifth.earlyReserve - fifth.lateReserve).toBeGreaterThan(.25);
  expect(sixth.lateReserve).toBeCloseTo(1, 10);
  expect(sixth.matching).toBeLessThan(.55);
});

it('两种留格预警互相独立，按未取整的概率比较', () => {
  const previous = { lateReserve: .65 };
  expect(reserveWarnings({ matching: .49, lateReserve: .9 }, previous)).toEqual(['lateShortcut', 'lateSpike']);
  expect(reserveWarnings({ matching: .5, lateReserve: .9 }, previous)).toEqual(['lateSpike']);
  expect(reserveWarnings({ matching: .49, lateReserve: .9 })).toEqual(['lateShortcut']);
  expect(reserveWarnings({ matching: .49, lateReserve: .89999 }, previous)).toEqual([]);
});

it('百关用实际取卷规则交叉校验，新增临满就能过或相邻大幅变易的关卡须复核', async () => {
  const rows: Array<{ id: number } & ReturnType<typeof auditReserveStrategies>> = [];
  for (const { id } of trayMainLevels) {
    await new Promise(resolve => setTimeout(resolve, 0));
    const board = campaignRounds(id)[0];
    const rates = auditReserveStrategies(board);
    expect(rates.matching, String(id)).toBeCloseTo(exactCampaignDifficulty(board).matching, 10);
    for (const chance of [rates.lateReserve, rates.earlyReserve]) {
      expect(chance).toBeGreaterThanOrEqual(0);
      expect(chance).toBeLessThanOrEqual(1 + 1e-10);
    }
    rows.push({ id, ...rates });
  }
  expect(rows).toHaveLength(100);
  // 已定位的盘面允许改善。两类问题分别检查，避免旧关新增另一类问题却被过滤。
  const known: Record<ReserveWarning, number[]> = {
    lateShortcut: [],
    lateSpike: [6],
  };
  for (const id of [24,28,30,58,67]) {
    const row = rows[id - 1];
    expect(row.lateReserve, String(id)).toBeLessThan(.7);
    expect(row.earlyReserve - row.lateReserve, String(id)).toBeGreaterThan(.25);
  }
  for (const row of [...rows.slice(9, 12), rows[16], rows[18]]) {
    expect(row.lateReserve, String(row.id)).toBeLessThan(rows[row.id - 2].lateReserve);
    expect(row.earlyReserve, String(row.id)).toBeGreaterThan(.8);
    expect(row.earlyReserve - row.lateReserve, String(row.id)).toBeGreaterThan(row.id === 19 ? .2 : .25);
  }
  const newWarnings = rows.flatMap((row, i) => reserveWarnings(row, rows[i - 1])
    .filter(reason => !known[reason].includes(row.id)).map(reason => [row.id, reason]));
  expect(newWarnings).toEqual([]);
}, 180000);
