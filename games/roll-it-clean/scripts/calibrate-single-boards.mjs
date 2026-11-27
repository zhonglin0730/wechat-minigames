import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';

const bundle = await build({
  stdin: {
    contents: `
      export { buildSingleBoard } from './src/content/single-board-generator';
      export { validateLevel, clipPairs } from './src/core/game';
      export { createStorageSolver } from './src/core/storage-game';
      export { auditMainlineDifficulty } from './scripts/mainline-difficulty';
      export { minimumSevenSlots } from './scripts/minimum-seven-slots';
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'esm',
});

const mod = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

function targetProfile(level) {
  let count;
  if (level === 1) count = 12;
  else if (level === 2) count = 15;
  else if (level === 3) count = 18;
  else if (level === 4) count = 21;
  else if (level <= 8) count = 24;
  else if (level <= 14) count = 27;
  else if (level <= 20) count = 30;
  else if (level <= 28) count = 33;
  else if (level <= 36) count = 36;
  else if (level <= 44) count = 39;
  else if (level <= 52) count = 42;
  else if (level <= 60) count = 45;
  else if (level <= 70) count = 48;
  else if (level <= 80) count = 51;
  else if (level <= 88) count = 54;
  else if (level <= 95) count = 57;
  else count = 60;

  const colors = level <= 2 ? 3 : level <= 6 ? 4 : level <= 20 ? 5 : 6;
  const kraft = level < 5 ? 0 : level < 27 ? 1 : (level % 3 === 0 ? 2 : 1);
  const clips = level < 23 ? 0 : level < 42 ? 1 : (level % 4 === 0 ? 2 : 1);

  // 目标 lookahead 首过率：Lv1=100%，Lv100=15%，平滑指数递减
  const t = (level - 1) / 99;
  const targetLookahead = level === 1 ? 10000 : Math.round(10000 * Math.pow(0.15, Math.pow(t, 1.05)));
  return { count, colors, kraft, clips, targetLookahead };
}

// 5 套高自由度多层构图模板（织布/双塔/窗花/斜阶/三簇）
const richTemplates = [0, 2, 4, 6, 7];

const specs = [];
const slotTargets = [];
const rows = [];

for (let level = 1; level <= 100; level++) {
  const prof = targetProfile(level);
  const prev = rows[rows.length - 1];
  const maxAllowed = !prev ? 10000 : level <= 2 ? 10000 : Math.max(prof.targetLookahead, prev.audit.lookahead - 1);
  const ideal = prof.targetLookahead;

  const preferredTpl = richTemplates[(level - 1) % richTemplates.length];
  const tplOrder = [preferredTpl, ...richTemplates.filter(t => t !== preferredTpl)];

  let best = null;
  let bestErr = Infinity;

  if (level <= 2) {
    const spec = { level, count: prof.count, colors: prof.colors, template: preferredTpl, seed: level * 101, bury: 0, kraft: prof.kraft, clips: prof.clips };
    const board = mod.buildSingleBoard(spec);
    const audit = mod.auditMainlineDifficulty(board, undefined, 1200);
    best = { spec, board, audit };
  } else {
    // 对每个候选 (template, seed) 用二分查找精准锁定 bury，使 lookahead 紧贴 targetLookahead 且不高于上一关
    outer: for (let ti = 0; ti < tplOrder.length; ti++) {
      const template = tplOrder[ti];
      for (let si = 0; si < 3; si++) {
        const seed = level * 1000 + template * 71 + si * 17 + 3;
        let lo = 0.0, hi = 1.0;
        for (let iter = 0; iter < 6; iter++) {
          const bury = Math.round(((lo + hi) / 2) * 1000) / 1000;
          const spec = { level, count: prof.count, colors: prof.colors, template, seed, bury, kraft: prof.kraft, clips: prof.clips };
          const board = mod.buildSingleBoard(spec);
          if (mod.validateLevel(board).length > 0 || !mod.createStorageSolver(board).solve([], 7)) {
            hi = bury;
            continue;
          }
          const fast = mod.auditMainlineDifficulty(board, undefined, 240);
          if (fast.lookahead > ideal) lo = bury;
          else hi = bury;

          if (Math.abs(fast.lookahead - ideal) < 600) {
            const audit = mod.auditMainlineDifficulty(board, undefined, 1200);
            const strictOk = !prev || audit.lookahead <= prev.audit.lookahead;
            const err = Math.abs(audit.lookahead - ideal) + (strictOk ? 0 : 8000) + (ti === 0 ? 0 : 30);
            if (err < bestErr) {
              bestErr = err;
              best = { spec, board, audit };
            }
            if (strictOk && Math.abs(audit.lookahead - ideal) <= 180) break outer;
          }
        }
      }
    }
  }

  // 兜底：若极少数关二分未触发精算，直接扫描细粒度 bury
  if (!best) {
    for (let b = 0; b <= 100; b += 5) {
      const spec = { level, count: prof.count, colors: prof.colors, template: preferredTpl, seed: level * 997 + b, bury: b / 100, kraft: prof.kraft, clips: prof.clips };
      const board = mod.buildSingleBoard(spec);
      if (mod.validateLevel(board).length > 0 || !mod.createStorageSolver(board).solve([], 7)) continue;
      const audit = mod.auditMainlineDifficulty(board, undefined, 1200);
      const strictOk = !prev || audit.lookahead <= prev.audit.lookahead;
      const err = Math.abs(audit.lookahead - ideal) + (strictOk ? 0 : 8000);
      if (err < bestErr) {
        bestErr = err;
        best = { spec, board, audit };
      }
      if (strictOk && Math.abs(audit.lookahead - ideal) < 300) break;
    }
  }

  if (!best) throw new Error(`第 ${level} 关未找到满足条件的单盘方案`);
  const minSlots = mod.minimumSevenSlots(best.board);
  specs.push(best.spec);
  slotTargets.push(minSlots);
  rows.push({ level, ...best, minSlots });

  if ([1, 2, 5, 6, 10, 20, 21, 40, 60, 80, 81, 100].includes(level)) {
    console.log(
      `Lv${String(level).padStart(3)} | ${best.spec.count}卷 ${best.spec.colors}色 模板${best.spec.template} bury=${best.spec.bury} | 最低${minSlots}格 | 随手:${(best.audit.chance / 100).toFixed(1)}% 同色:${(best.audit.matching / 100).toFixed(1)}% 提前一步:${(best.audit.lookahead / 100).toFixed(1)}% (目标${(prof.targetLookahead / 100).toFixed(1)}%)`
    );
  }
}

const regressions = rows.slice(1).filter((r, i) => r.audit.lookahead > rows[i].audit.lookahead).length;
const nonStrict = rows.slice(2).filter((r, i) => r.audit.lookahead >= rows[i + 1].audit.lookahead).length;
console.log(`校准完成！100 关全部七格可解。lookahead 回落: ${regressions} 处，Lv3+ 非严格下降: ${nonStrict} 处`);

const out = `// 由 scripts/calibrate-single-boards.mjs 自动生成与校准：百关一关一盘多层厚叠配方。
// 字段顺序：[level, count, colors, template, seed, bury, kraft, clips]
import type { SingleBoardSpec } from './single-board-generator';

const rawSpecs: readonly (readonly [number, number, number, number, number, number, number, number])[] = [
${specs.map(s => `  [${s.level}, ${s.count}, ${s.colors}, ${s.template}, ${s.seed}, ${s.bury}, ${s.kraft}, ${s.clips}],`).join('\n')}
];

export const singleBoardSpecs: readonly SingleBoardSpec[] = rawSpecs.map(
  ([level, count, colors, template, seed, bury, kraft, clips]) => ({ level, count, colors, template, seed, bury, kraft, clips }),
);

export const singleBoardSlotTargets: readonly number[] = [
${Array.from({ length: 5 }, (_, row) => '  ' + slotTargets.slice(row * 20, row * 20 + 20).join(', ') + ',').join('\n')}
];
`;

// 首轮采样仅产生候选盘，正式盘须按精确概率逐对校验。
const directory = 'artifacts/paper-v1/single-board-candidates';
await mkdir(directory, { recursive: true });
await writeFile(directory + '/calibrated-specs.ts', out, 'utf8');
console.log('候选配方已写入 ' + directory + '/calibrated-specs.ts');
