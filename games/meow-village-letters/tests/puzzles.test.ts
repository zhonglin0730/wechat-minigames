import test from 'node:test';
import assert from 'node:assert/strict';
import { RIVERBEND_BOAT_PUZZLES } from '../src/content/puzzles.ts';
import {
  computePuzzleFingerprint,
  findHintForAttempt,
  isPlacementValid,
  isWinningPlacement,
  solvePlacementPuzzle,
} from '../src/core/solver.ts';
import type { PlacedPiece } from '../src/core/types.ts';

test('水獭装船 T1 全部 12 题通过求解器解数(1..4)、步数(>=3)与零死局校验', () => {
  assert.equal(RIVERBEND_BOAT_PUZZLES.length, 12);
  const ids = new Set<string>();

  for (const puzzle of RIVERBEND_BOAT_PUZZLES) {
    assert.equal(ids.has(puzzle.id), false, `重复题目 ID: ${puzzle.id}`);
    ids.add(puzzle.id);
    assert.equal(puzzle.pieces.length, 3, `${puzzle.id} 必须恰好包含 3 件有身份行李`);

    for (const pc of puzzle.pieces) {
      assert.ok(
        pc.baseShape.length >= 1 && pc.baseShape.length <= 2,
        `${puzzle.id}/${pc.id} 入门档每片应占 1~2 格`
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

test('船主指路提示器可引导任意 T1 题目从空盘直达合法胜利，并兼容冲突盘面', () => {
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

test('题库确定性指纹稳定且随题面变化而改变', () => {
  const fp1 = computePuzzleFingerprint(RIVERBEND_BOAT_PUZZLES);
  const fp2 = computePuzzleFingerprint([...RIVERBEND_BOAT_PUZZLES]);
  assert.equal(fp1.length, 16);
  assert.equal(fp1, fp2);

  const mutated = structuredClone(RIVERBEND_BOAT_PUZZLES);
  mutated[0].targetRegion[0] = { r: 3, c: 2 };
  const fpMutated = computePuzzleFingerprint(mutated);
  assert.notEqual(fp1, fpMutated);
});
