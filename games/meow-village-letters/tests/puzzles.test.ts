import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MISTSONG_MEMORY_PUZZLES,
  RIVERBEND_BOAT_PUZZLES,
  STARHILL_OBSERVE_PUZZLES,
} from '../src/content/puzzles.ts';
import {
  computeAllPuzzlesFingerprint,
  computePuzzleFingerprint,
  findHintForAttempt,
  isPlacementValid,
  isWinningPlacement,
  solvePlacementPuzzle,
  validateMemoryPuzzle,
  validateObservationPuzzle,
} from '../src/core/solver.ts';
import type { PlacedPiece } from '../src/core/types.ts';

test('水獭装船全部 24 题（T1 12题 + T2 12题）通过求解器解数(1..4)、步数(>=3)与零死局校验', () => {
  assert.equal(RIVERBEND_BOAT_PUZZLES.length, 24);
  const t1Count = RIVERBEND_BOAT_PUZZLES.filter((p) => p.tier === 'T1').length;
  const t2Count = RIVERBEND_BOAT_PUZZLES.filter((p) => p.tier === 'T2').length;
  assert.equal(t1Count, 12);
  assert.equal(t2Count, 12);

  const ids = new Set<string>();

  for (const puzzle of RIVERBEND_BOAT_PUZZLES) {
    assert.equal(ids.has(puzzle.id), false, `重复题目 ID: ${puzzle.id}`);
    ids.add(puzzle.id);
    assert.equal(puzzle.pieces.length, 3, `${puzzle.id} 必须恰好包含 3 件有身份行李`);

    for (const pc of puzzle.pieces) {
      const maxLen = puzzle.tier === 'T1' ? 2 : 3;
      assert.ok(
        pc.baseShape.length >= 1 && pc.baseShape.length <= maxLen,
        `${puzzle.id}/${pc.id} 尺寸越限`
      );
    }

    const report = solvePlacementPuzzle(puzzle);
    assert.ok(
      report.solutionCount >= 1 && report.solutionCount <= 4,
      `${puzzle.id} 解数应为 1..4，实际为 ${report.solutionCount}`
    );
    assert.ok(
      report.minMoves >= 3,
      `${puzzle.id} 最少步数应 >= 3，实际为 ${report.minMoves}`
    );
    assert.equal(report.deadEndCount, 0, `${puzzle.id} 允许随时拿回与重置，不应存在死局`);
  }

  // 第 1 题严格对齐 docs/riverbend-readthrough.md 纸面校核指标（2 解，最少 3 步）
  const r1 = solvePlacementPuzzle(RIVERBEND_BOAT_PUZZLES[0]);
  assert.equal(r1.solutionCount, 2);
  assert.equal(r1.minMoves, 3);
});

test('船主指路提示器可引导全部 24 题从空盘直达合法胜利，并避开 blocked 船梁', () => {
  for (const puzzle of RIVERBEND_BOAT_PUZZLES) {
    const placements: PlacedPiece[] = [];
    for (let step = 0; step < 3; step++) {
      const hint = findHintForAttempt(puzzle, placements);
      assert.ok(hint, `${puzzle.id} 第 ${step + 1} 步应返回有效提示`);
      const valid = isPlacementValid(puzzle, hint, placements);
      assert.equal(valid.ok, true, `${puzzle.id} 提示落点必须合法`);
      placements.push(hint);
    }
    assert.equal(isWinningPlacement(puzzle, placements), true, `${puzzle.id} 按提示摆满 3 件应获胜`);
  }
});

test('雾松狐狸挂灯 24 题（T1+T2）与星坡观星对图 24 局（72轮）全部通过自动校验', () => {
  assert.equal(MISTSONG_MEMORY_PUZZLES.length, 24);
  assert.equal(STARHILL_OBSERVE_PUZZLES.length, 24);

  const memIds = new Set<string>();
  for (const m of MISTSONG_MEMORY_PUZZLES) {
    assert.equal(memIds.has(m.id), false, `重复记忆题: ${m.id}`);
    memIds.add(m.id);
    const res = validateMemoryPuzzle(m);
    assert.equal(res.ok, true, `${m.id} 校验失败: ${res.reason}`);
  }

  const obsIds = new Set<string>();
  for (const o of STARHILL_OBSERVE_PUZZLES) {
    assert.equal(obsIds.has(o.id), false, `重复观察题: ${o.id}`);
    obsIds.add(o.id);
    const res = validateObservationPuzzle(o);
    assert.equal(res.ok, true, `${o.id} 校验失败: ${res.reason}`);
  }
});

test('题库确定性指纹稳定且随题面变化而改变', () => {
  const fp1 = computePuzzleFingerprint(RIVERBEND_BOAT_PUZZLES);
  const fp2 = computePuzzleFingerprint([...RIVERBEND_BOAT_PUZZLES]);
  assert.equal(fp1.length, 16);
  assert.equal(fp1, fp2);

  const all1 = computeAllPuzzlesFingerprint(
    RIVERBEND_BOAT_PUZZLES,
    MISTSONG_MEMORY_PUZZLES,
    STARHILL_OBSERVE_PUZZLES
  );
  const mutatedMem = structuredClone(MISTSONG_MEMORY_PUZZLES);
  mutatedMem[0].positions[0] = 3;
  const all2 = computeAllPuzzlesFingerprint(
    RIVERBEND_BOAT_PUZZLES,
    mutatedMem,
    STARHILL_OBSERVE_PUZZLES
  );
  assert.notEqual(all1, all2);
});
