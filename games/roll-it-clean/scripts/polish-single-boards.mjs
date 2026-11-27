import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';

const bundle = await build({
  stdin: {
    contents: `
      export { buildSingleBoard } from './src/content/single-board-generator';
      export { singleBoardSpecs } from './src/content/single-board-specs';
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

function targetLookahead(level) {
  if (level <= 2) return 10000;
  const t = (level - 1) / 99;
  return Math.round(10000 * Math.pow(0.08, Math.pow(t, 1.05)));
}

const specs = mod.singleBoardSpecs.map(s => ({ ...s }));
const audits = specs.map(s => mod.auditMainlineDifficulty(mod.buildSingleBoard(s), undefined, 1200));
const templates = [0, 2, 4, 6];

// 只修复所有回落点及偏离超过 1200bp 的异常点，确保 0 处回落
for (let pass = 0; pass < 3; pass++) {
  let changed = 0;
  for (let i = 2; i < 100; i++) {
    const level = i + 1;
    const prev = audits[i - 1].lookahead;
    const next = i + 1 < 100 ? audits[i + 1].lookahead : 500;
    const isReg = audits[i].lookahead > prev || audits[i].lookahead === 0;
    const isHugeOutlier = Math.abs(audits[i].lookahead - targetLookahead(level)) > 1500;
    if (!isReg && !isHugeOutlier) continue;

    const base = specs[i];
    const upper = prev;
    const ideal = Math.max(400, Math.min(upper - 20, Math.round((prev + Math.min(prev - 40, Math.max(next, targetLookahead(level)))) / 2)));

    let bestSpec = null;
    let bestAudit = null;
    let bestErr = Infinity;

    outer: for (let ti = 0; ti < templates.length; ti++) {
      const template = templates[(i + ti + pass) % templates.length];
      for (let si = 0; si < 12; si++) {
        const seed = level * 31337 + pass * 997 + template * 193 + si * 53 + 17;
        let lo = 0.0, hi = 1.0;
        for (let iter = 0; iter < 7; iter++) {
          const bury = Math.round(((lo + hi) / 2) * 1000) / 1000;
          const cand = { ...base, template, seed, bury };
          const board = mod.buildSingleBoard(cand);
          if (mod.validateLevel(board).length > 0 || !mod.createStorageSolver(board).solve([], 7)) {
            hi = bury;
            continue;
          }
          const fast = mod.auditMainlineDifficulty(board, undefined, 200);
          if (fast.lookahead > ideal) lo = bury;
          else hi = bury;
          if (fast.lookahead <= upper + 200 && fast.lookahead >= Math.max(200, ideal - 600)) {
            const full = mod.auditMainlineDifficulty(board, undefined, 1200);
            if (full.lookahead <= upper && full.lookahead > 0) {
              const err = Math.abs(full.lookahead - ideal);
              if (err < bestErr) {
                bestErr = err;
                bestSpec = cand;
                bestAudit = full;
              }
              if (err <= 150) break outer;
            }
          }
        }
      }
    }
    if (bestSpec) {
      specs[i] = bestSpec;
      audits[i] = bestAudit;
      changed++;
    }
  }
  const regs = audits.slice(1).filter((a, idx) => a.lookahead > audits[idx].lookahead).length;
  console.log(`Pass ${pass + 1}: 修正 ${changed} 关，剩余回落 ${regs} 处`);
  if (regs === 0) break;
}

const slotTargets = specs.map(s => mod.minimumSevenSlots(mod.buildSingleBoard(s)));
const regressions = audits.slice(1).filter((a, i) => a.lookahead > audits[i].lookahead).length;

for (const lv of [1, 2, 5, 6, 10, 20, 21, 40, 60, 80, 81, 100]) {
  const s = specs[lv - 1], a = audits[lv - 1], m = slotTargets[lv - 1];
  console.log(`Lv${String(lv).padStart(3)} | ${s.count}卷 ${s.colors}色 模板${s.template} | 最低${m}格 | 随手:${(a.chance / 100).toFixed(1)}% 同色:${(a.matching / 100).toFixed(1)}% 提前一步:${(a.lookahead / 100).toFixed(1)}%`);
}
console.log(`最终 lookahead 相邻回落: ${regressions} 处`);

const out = `// 由 scripts/calibrate-single-boards.mjs + polish-single-boards.mjs 自动生成与校准：百关一关一盘多层厚叠配方。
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
await writeFile(directory + '/polished-specs.ts', out, 'utf8');
console.log('候选配方已写入 ' + directory + '/polished-specs.ts');
