import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, RESHUFFLE_MS, visibleGoalMask } from '../src/core/game.ts';
import { legalPairs, verifyWitness } from '../src/core/board.ts';
import type { CatId, LevelDefinition, StageGoal } from '../src/core/types.ts';

function makeLevel(goal?: StageGoal, recover = false): LevelDefinition {
  const positions = recover ? [[0, 0, 0], [2, 0, 0], [3, 0, 0], [0, 0, 1]] :
    [[0, 0, 0], [2, 0, 0], [.5, 0, 1], [1.5, 0, 1]];
  const cells: CatId[] = recover ? [1, 1, 1, 1] : [1, 1, 0, 0];
  const board = { cols: 6, rows: 5, cells, layout: positions.map(([x, y, z]) => ({ x, y, z })) };
  return { id: '67', number: 67, label: '测试', chapter: 6, timeLimitMs: 20_000,
    stages: [{ id: '67-1', board, witness: recover ? [[3, 1], [0, 2]] : [[2, 3], [0, 1]], goal }] };
}

test('reveal goals credit an accessible marker while collection waits for its removal', () => {
  for (const kind of ['reveal', 'collect'] as const) {
    const goal = { kind, tiles: [0, 1] };
    const level = makeLevel(goal);
    const game = createGame(level, 'ltc-1');
    assert.equal(game.state.goalMask, undefined);
    assert.equal(visibleGoalMask(game.state.board, goal), 0);
    game.select(2);
    const first = game.select(3);
    assert.equal(first.goalAdvanced, kind === 'reveal' ? true : undefined);
    assert.equal(game.state.goalMask, kind === 'reveal' ? 3 : undefined);
    assert.equal(game.state.phase, 'playing');

    // Existing saves without the field still credit currently reachable or removed markers.
    const saved = game.snapshot();
    delete saved.goalMask;
    const restored = createGame(level, saved.runId, saved);
    assert.equal(restored.state.goalMask, game.state.goalMask);
    restored.select(0);
    const last = restored.select(1);
    assert.equal(last.goalAdvanced, kind === 'collect' ? true : undefined);
    assert.equal(restored.state.goalMask, 3);
    assert.equal(restored.state.phase, 'won');
    assert.equal(restored.state.remainingMs, 20_000);
    assert.equal(restored.state.score, 300);
  }
});

test('a goal earned with the bomb survives recovery repopulating its original slot', () => {
  const goal = { kind: 'dismantle', tiles: [2, 3] } as const;
  const level = makeLevel({ ...goal, tiles: [...goal.tiles] }, true);
  const game = createGame(level, 'ltc-1');
  assert.ok(verifyWitness(game.state.board, level.stages[0].witness));
  const action = game.useTool('bomb', 1);
  assert.equal(action.shuffled, true);
  assert.equal(action.goalAdvanced, true);
  assert.notEqual(game.state.board.cells[2], null);
  assert.equal(game.state.goalMask, 3);
  const restored = createGame(level, 'ltc-1', game.snapshot());
  restored.advance(RESHUFFLE_MS);
  assert.equal(restored.state.goalMask, 3);
  const [{ a, b }] = legalPairs(restored.state.board);
  restored.select(a);
  assert.equal(restored.select(b).goalAdvanced, undefined);
  assert.equal(restored.state.phase, 'won');
});

test('ordinary levels do not acquire objective metadata', () => {
  const game = createGame(makeLevel(), 'ltc-1');
  game.select(2);
  assert.equal(game.select(3).goalAdvanced, undefined);
  assert.equal('goalMask' in game.snapshot(), false);
});
