import assert from 'node:assert/strict';
import test from 'node:test';
import { isExposed, legalPairs, tileCount, verifyWitness } from '../src/core/board.ts';
import { createGame, hasBoardTools, RESHUFFLE_MS } from '../src/core/game.ts';
import type { CatId, LevelDefinition } from '../src/core/types.ts';

function makeLevel(cells: CatId[], positions: [number, number, number][],
  witness: [number, number][] = []): LevelDefinition {
  const board = { cols: 6, rows: 5, cells, layout: positions.map(([x, y, z]) => ({ x, y, z })) };
  return { id: '25', number: 25, label: '道具测试', chapter: 3, timeLimitMs: 20_000,
    stages: [{ id: '25-1', board, witness }] };
}

function stackedLevel() {
  return makeLevel([1, 0, 1, 0, 0, 0],
    [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0], [.5, 0, 1], [1.5, 0, 1]],
    [[4, 5], [1, 3], [0, 2]]);
}

test('board tools follow the main campaign cadence and skip bell stages and historical shapes', () => {
  const level = stackedLevel();
  const numbers = Array.from({ length: 72 }, (_, i) => i + 1);
  const available = numbers.filter(n => hasBoardTools({ ...level, id: String(n), number: n }));
  assert.deepEqual(available, Array.from({ length: 16 }, (_, i) => 25 + i * 3));
  assert.equal(hasBoardTools({ ...level, id: '25a' }), false);
  assert.equal(hasBoardTools({ ...level, stages: [...level.stages, ...level.stages] }), false);
  const bell = { ...level, stages: [{ ...level.stages[0], bellCat: 1 as const }] };
  const game = createGame(bell, 'bell-stage');
  assert.equal(game.useTool('cat-clear', 4).kind, 'ignored');
  assert.deepEqual(game.toolTargets('bomb', 4), []);
  assert.equal(game.state.toolUsed, undefined);
});

test('a blast uses only paired cats in its three-by-three area and caps the removal at eight', () => {
  const level = makeLevel([3, 1, 0, 2, 0, 2, 3, 1, 4, 0, 3, 4, 4, 3, 4, 0],
    [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0], [0, 2, 0],
      [1, 2, 0], [2, 2, 0], [4, 2, 0], [4, 1, 0], [3, 0, 0], [4, 0, 0], [0, 2, 1],
      [2, 2, 1], [2, 0, 1]]);
  const game = createGame(level, 'capped-blast');
  const before = game.snapshot();
  const targets = game.toolTargets('bomb', 4);
  assert.equal(targets.length, 8);
  assert.ok(targets.includes(4));
  assert.deepEqual(game.snapshot(), before);
  for (const id of targets) {
    const { x, y } = before.board.layout![id];
    assert.ok(Math.abs(x - 1) <= 1 && Math.abs(y - 1) <= 1);
  }
  const outcome = game.useTool('bomb', 4);
  assert.deepEqual(outcome.removed, targets);
  assert.equal(game.state.matchCount, 4);
  assert.equal(game.state.score, 400);
  assert.equal(tileCount(game.state.board), 8);
  for (let cat = 0; cat < 8; cat++) {
    assert.equal(game.state.board.cells.filter(value => value === cat).length % 2, 0);
  }
});

test('a crowded blast spends its slots on a cover pair that opens a path to the lower layer', () => {
  const level = makeLevel([2, 1, 1, 0, 0, 3, 4, 3, 4, 5, 5, 2],
    [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0], [0, 2, 0],
      [1, 2, 0], [2, 2, 0], [0, 0, 1], [2, 2, 1], [5, 0, 0]]);
  const game = createGame(level, 'uncovering-blast');
  assert.equal(isExposed(game.state.board, 0), false);
  const targets = game.toolTargets('bomb', 4);
  assert.equal(targets.length, 8);
  assert.deepEqual(targets.slice(0, 2), [4, 3]);
  assert.ok(targets.includes(9) && targets.includes(10));
  const result = game.useTool('bomb', 4);
  assert.deepEqual(result.removed, targets);
  assert.ok(result.revealed?.includes(0));
});

test('clearing a cat includes covered copies and its single shared charge stays spent after restoring', () => {
  const level = stackedLevel();
  const game = createGame(level, 'cat-clear');
  assert.ok(verifyWitness(game.state.board, level.stages[0].witness));
  assert.equal(isExposed(game.state.board, 1), false);
  assert.deepEqual(game.toolTargets('cat-clear', 4), [1, 3, 4, 5]);
  const result = game.useTool('cat-clear', 4);
  assert.deepEqual(result.removed, [1, 3, 4, 5]);
  assert.deepEqual(result.revealed, [0, 2]);
  assert.equal(game.state.bestReveal, 2);
  assert.equal(game.state.combo, 0);
  assert.equal(game.state.lastMatchAt, null);
  assert.equal(game.state.remainingMs, 20_000);
  assert.equal(game.state.score, 200);
  game.pause();
  const restored = createGame(level, 'cat-clear', game.snapshot());
  restored.resume();
  assert.equal(restored.state.toolUsed, true);
  assert.equal(restored.useTool('bomb', 0).kind, 'ignored');
  restored.select(0);
  assert.equal(restored.select(2).kind, 'matched');
  assert.equal(restored.state.phase, 'won');
});

test('unusable targets and non-playing phases neither remove tiles nor spend the charge', () => {
  const level = stackedLevel();
  const game = createGame(level, 'invalid-target');
  const before = game.snapshot();
  assert.equal(game.useTool('bomb', 3).kind, 'ignored');
  assert.equal(game.useTool('cat-clear', 1).kind, 'ignored');
  assert.equal(game.useTool('bomb', -1).kind, 'ignored');
  assert.equal(game.useTool('cat-clear', NaN).kind, 'ignored');
  assert.deepEqual(game.snapshot(), before);
  game.pause();
  assert.equal(game.useTool('cat-clear', 4).kind, 'ignored');
  game.resume();
  game.advance(20_000);
  assert.equal(game.state.phase, 'timeout');
  assert.equal(game.useTool('cat-clear', 4).kind, 'ignored');
  assert.equal(game.state.toolUsed, undefined);
});

test('a tool can finish the last pair or safely recover a stranded stack', () => {
  const final = makeLevel([1, 1], [[0, 0, 0], [1, 0, 0]], [[0, 1]]);
  const victory = createGame(final, 'tool-win');
  assert.equal(victory.useTool('cat-clear', 0).kind, 'tool');
  assert.equal(victory.state.phase, 'won');
  const stack = makeLevel([1, 1, 1, 1], [[0, 0, 0], [2, 0, 0], [3, 0, 0], [0, 0, 1]], [[3, 1], [0, 2]]);
  const recovery = createGame(stack, 'tool-recovery');
  assert.ok(verifyWitness(recovery.state.board, stack.stages[0].witness));
  const result = recovery.useTool('bomb', 1);
  assert.deepEqual(result.removed, [1, 2]);
  assert.equal(result.shuffled, true);
  assert.equal(recovery.state.phase, 'reshuffling');
  assert.equal(recovery.state.shuffleCount, 1);
  assert.equal(tileCount(recovery.state.board), 2);
  recovery.advance(RESHUFFLE_MS);
  const [pair] = legalPairs(recovery.state.board);
  recovery.select(pair.a);
  recovery.select(pair.b);
  assert.equal(recovery.state.phase, 'won');
  assert.equal(recovery.state.matchCount, 2);
});
