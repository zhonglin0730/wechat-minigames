import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { getLevel } from '../src/content/levels.ts';
import { isExposed, legalPairs, randomFrom, tileCount, verifyWitness } from '../src/core/board.ts';
import { createGame, RESHUFFLE_MS, visibleGoalMask } from '../src/core/game.ts';
import { CONTENT_SIGNATURE, freshProgress, loadProgress, saveProgress } from '../src/platform/store.ts';

const level = getLevel('24')!;
const stage = level.stages[0];
const goal = stage.goal!;

test('lamp parts occupy three separate covered pockets without changing the published board or timer', () => {
  assert.deepEqual(goal, { kind: 'reveal', theme: 'lamp', tiles: [39, 24, 21] });
  assert.equal(level.timeLimitMs, 243100);
  assert.equal(stage.witness.length, 33);
  assert.equal(createHash('sha256').update(JSON.stringify(stage.board)).digest('hex'),
    '1abbec3b80b0087ca03eed7f0af66eaa5088a214070c74a2ae73c846fbc4230a');
  assert.equal(CONTENT_SIGNATURE, '384ab98c');
  assert.ok(verifyWitness(stage.board, stage.witness));
  assert.equal(visibleGoalMask(stage.board, goal), 0);
  for (const [offset, id] of goal.tiles.entries()) {
    assert.equal(isExposed(stage.board, id), false);
    const p = stage.board.layout![id];
    assert.equal(p.z, 0);
    for (const other of goal.tiles.slice(offset + 1)) {
      const q = stage.board.layout![other];
      assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 3);
    }
  }
});

test('uncovering lamp parts gives three separate milestones and still requires clearing the board', () => {
  const game = createGame(level, 'ltc-1');
  const milestones: number[] = [];
  for (const [index, [a, b]] of stage.witness.entries()) {
    game.select(a);
    const action = game.select(b);
    assert.equal(action.kind, 'matched');
    if (action.goalAdvanced) milestones.push(index + 1);
    if (index === 22) {
      assert.equal(game.state.goalMask, 7);
      assert.equal(game.state.phase, 'playing');
      assert.equal(tileCount(game.state.board), 20);
    }
  }
  assert.deepEqual(milestones, [6, 13, 23]);
  assert.equal(game.state.goalMask, 7);
  assert.equal(game.state.phase, 'won');
});

test('new lamp progress round trips and an already-playing pre-goal save resumes its original board', () => {
  const game = createGame(level, 'ltc-1');
  for (const [a, b] of stage.witness.slice(0, 13)) { game.select(a); game.select(b); }
  game.pause();
  const active = game.snapshot();
  assert.equal(active.goalMask, 3);
  const progress = { ...freshProgress(), sequence: 1, active };
  progress.growth.cleared = 23;
  const storage = { value: '', read() { return this.value; }, write(value: string) { this.value = value; } };
  assert.ok(saveProgress(storage, progress));
  const loaded = loadProgress(storage);
  assert.ok(loaded.ok);
  assert.deepEqual(loaded.progress.active, active);
  delete progress.active.goalMask;
  storage.value = JSON.stringify(progress);
  const legacy = loadProgress(storage);
  assert.ok(legacy.ok);
  const resumed = createGame(level, active.runId, legacy.progress.active);
  assert.deepEqual(resumed.state.board, active.board);
  assert.equal(resumed.state.remainingMs, active.remainingMs);
  assert.equal(resumed.state.goalMask, 3);
});

test('lamp progress is monotonic through sampled alternative moves, recovery and reload', () => {
  let recoveries = 0;
  for (let trial = 0; trial < 12; trial++) {
    let game = createGame(level, 'ltc-' + (trial + 1));
    const random = randomFrom(24001 + trial * 97);
    let prior = 0;
    for (let move = 0; move < 33; move++) {
      if (game.state.phase === 'reshuffling') { game.advance(RESHUFFLE_MS); recoveries++; }
      const pairs = legalPairs(game.state.board);
      assert.ok(pairs.length);
      const { a, b } = pairs[Math.floor(random() * pairs.length)];
      game.select(a);
      assert.equal(game.select(b).kind, 'matched');
      const mask = game.state.goalMask ?? 0;
      assert.equal(mask & prior, prior);
      game = createGame(level, game.state.runId, game.snapshot());
      assert.equal((game.state.goalMask ?? 0) & mask, mask);
      prior = mask;
    }
    assert.equal(game.state.phase, 'won');
    assert.equal(game.state.goalMask, 7);
  }
  assert.ok(recoveries > 0, 'sample must exercise a real automatic recovery');
});
