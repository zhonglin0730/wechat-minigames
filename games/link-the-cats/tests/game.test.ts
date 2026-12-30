import test from 'node:test';
import assert from 'node:assert/strict';
import type { Board, LevelDefinition, LinkGame } from '../src/core/types.ts';
import { exposedCovers, isExposed, legalPairs, tileCount, verifyWitness } from '../src/core/board.ts';
import { createGame, stars } from '../src/core/game.ts';
import { getLevel } from '../src/content/levels.ts';

function level(stages = 1, timeLimitMs: number | null = 60_000, cells: Board['cells'] = [0, 0]): LevelDefinition {
  return { id: 'test', number: 8, label: '测试', chapter: 1, timeLimitMs,
    stages: Array.from({ length: stages }, (_, i) => ({
      id: 'test-' + i, board: { cols: cells.length, rows: 1, cells: [...cells] }, witness: [],
    })) };
}
function match(game: LinkGame, a = 0, b = 1) {
  game.select(a); return game.select(b);
}

test('different cats switch selection; selecting the same cell or blank clears it', () => {
  const game = createGame(level(1, 60_000, [0, 0, 1, 1, null]), 'run');
  assert.equal(game.select(0).kind, 'selected');
  assert.equal(game.select(2).kind, 'selected');
  assert.equal(game.state.selected, 2);
  assert.equal(game.select(2).kind, 'deselected');
  game.select(0);
  assert.equal(game.select(4).kind, 'deselected');
  game.select(0);
  assert.equal(game.select(-1).kind, 'deselected');
});

test('blocked same-cat pair keeps the original selection without penalties', () => {
  const definition = level();
  definition.stages[0].board = { cols: 3, rows: 3, cells: [1, 1, 1, 1, 0, 1, 1, 1, 0] };
  const game = createGame(definition, 'run');
  game.select(4);
  const before = game.snapshot();
  assert.equal(game.select(8).kind, 'blocked');
  assert.deepEqual(game.snapshot(), before);
});

test('两次被挡后可以直接改连另一对同款，第一次被挡仍能接着试原牌',()=>{
  const board:Board={cols:3,rows:3,cells:[0,0,1,1,0,1,null,1,0]};
  const start=()=>{
    const l=level();l.stages[0].board=board;
    const g=createGame(l,'blocked');
    g.select(8);
    assert.equal(g.select(4).kind,'blocked');
    assert.equal(g.state.selected,8);
    return g;
  };
  const g=start();
  assert.equal(g.select(0).kind,'selected');
  assert.equal(g.state.selected,0);
  assert.equal(g.state.score,0);
  assert.equal(g.select(1).kind,'matched');
  assert.equal(g.state.matchCount,1);
  const retry=level(1,60_000,[0,0,1,1,0,0]);
  retry.stages[0].board.cols=3;retry.stages[0].board.rows=2;
  const same=createGame(retry,'retry');
  same.select(0);
  assert.equal(same.select(5).kind,'blocked');
  assert.equal(same.select(1).kind,'matched');
  assert.equal(same.state.board.cells[0],null);
});
test('matched cells become empty immediately; subsequent matches never wait for animation', () => {
  const game = createGame(level(1, 60_000, [0, 0, 1, 1]), 'run');
  assert.equal(match(game).kind, 'matched');
  assert.equal(game.state.board.cells[0], null);
  assert.equal(game.state.board.cells[1], null);
  assert.equal(match(game, 2, 3).kind, 'matched');
  assert.equal(game.state.phase, 'won');
  assert.equal(game.state.score, 300);
  assert.equal(game.state.matchCount, 2);
});

test('a final pair before the deadline wins even if presentation continues later', () => {
  const game = createGame(level(1, 100), 'run');
  game.advance(99);
  match(game);
  game.advance(1000);
  assert.equal(game.state.phase, 'won');
  assert.equal(game.state.remainingMs, 1);
});

test('at the exact deadline timeout wins before another input can be accepted', () => {
  const game = createGame(level(1, 100), 'run');
  game.select(0);
  game.advance(100);
  assert.equal(game.state.phase, 'timeout');
  assert.equal(game.select(1).kind, 'ignored');
  assert.equal(game.state.board.cells.filter(cat => cat !== null).length, 2);
  assert.equal(game.state.remainingMs, 0);
});

test('pause and background recovery freeze time and reset the combo window', () => {
  const game = createGame(level(1, 60_000, [0, 0, 1, 1]), 'run');
  match(game);
  game.advance(100);
  game.pause();
  const saved = game.snapshot();
  game.advance(30_000);
  assert.equal(game.state.remainingMs, saved.remainingMs);
  assert.equal(game.state.elapsedMs, saved.elapsedMs);
  assert.equal(game.state.combo, 0);
  assert.equal(game.select(2).kind, 'ignored');
  game.resume();
  match(game, 2, 3);
  assert.equal(game.state.score, 200);
});

test('combo includes exactly five seconds but expires after that', () => {
  const game = createGame(level(1, 60_000, [0, 0, 1, 1, 2, 2]), 'run');
  match(game);
  game.advance(5000);
  match(game, 2, 3);
  assert.equal(game.state.combo, 2);
  game.advance(5001);
  match(game, 4, 5);
  assert.equal(game.state.combo, 1);
  assert.equal(game.state.score, 400);
});

test('each stage gets one hint; hints do not remove tiles, stop time, or clear combo', () => {
  const game = createGame(level(2), 'run');
  assert.equal(game.hint().kind, 'hint');
  assert.deepEqual(game.state.board.cells, [0, 0]);
  assert.equal(game.hint().kind, 'ignored');
  game.advance(250);
  match(game);
  const time = game.state.remainingMs;
  assert.equal(game.state.phase, 'transition');
  game.advance(500);
  assert.equal(game.state.phase, 'transition');
  assert.equal(game.state.remainingMs, time);
  game.advance(300);
  assert.equal(game.state.stageIndex, 1);
  assert.equal(game.state.remainingMs, time);
  assert.equal(game.state.combo, 1);
  assert.equal(game.hint().kind, 'hint');
  assert.equal(game.state.combo, 1);
  assert.deepEqual(game.state.hintsUsed, [true, true]);
  match(game);
  assert.equal(game.state.phase, 'won');
  assert.equal(game.state.score, 300);
});

test('a paused stage transition resumes its own countdown, not active play', () => {
  const game = createGame(level(2), 'run');
  match(game); game.advance(200); game.pause();
  const restored = createGame(level(2), 'run', game.snapshot());
  restored.advance(5000);
  assert.equal(restored.state.stageIndex, 0);
  restored.resume();
  assert.equal(restored.state.phase, 'transition');
  restored.advance(600);
  assert.equal(restored.state.stageIndex, 1);
  assert.equal(restored.state.phase, 'playing');
  assert.equal(restored.state.remainingMs, 60_000);
});

test('dead ends trigger free verified reshuffle without changing time, hints, score or combo', () => {
  const definition = level();
  definition.stages[0].board = { cols: 4, rows: 4, cells: [0,1,2,2,2,3,1,3,0,0,1,3,2,3,0,1] };
  const game = createGame(definition, 'dead-end');
  game.hint();
  for (const [a, b] of [[0, 8], [2, 3], [1, 6], [4, 12], [5, 7]]) match(game, a, b);
  assert.equal(game.state.phase, 'reshuffling');
  assert.equal(game.state.shuffleCount, 1);
  assert.equal(game.state.combo, 5);
  assert.equal(game.state.score, 1500);
  assert.deepEqual(game.state.hintsUsed, [true]);
  const time = game.state.remainingMs;
  game.advance(500);
  assert.equal(game.state.remainingMs, time);
  assert.equal(game.state.phase, 'playing');
  const pair = legalPairs(game.state.board)[0];
  assert.ok(pair);
  match(game, pair.a, pair.b);
  assert.equal(game.state.score, 2100);
});

test('every challenge allows only one 120-second continuation', () => {
  const game = createGame(level(1, 100), 'run');
  assert.equal(game.continueOnce(), false);
  game.advance(100);
  assert.equal(game.continueOnce(), true);
  assert.equal(game.state.remainingMs, 120_000);
  game.advance(120_000);
  assert.equal(game.state.phase, 'timeout');
  assert.equal(game.continueOnce(), false);
});

test('snapshot and restoration do not alias caller arrays', () => {
  const game = createGame(level(2), 'run');
  const saved = game.snapshot();
  saved.board.cells[0] = null;
  saved.hintsUsed[0] = true;
  assert.equal(game.state.board.cells[0], 0);
  assert.equal(game.state.hintsUsed[0], false);
  const original = game.snapshot();
  const restored = createGame(level(2), 'run', original);
  original.board.cells[0] = null;
  original.hintsUsed[0] = true;
  assert.equal(restored.state.board.cells[0], 0);
  assert.equal(restored.state.hintsUsed[0], false);
});

test('star thresholds ignore hints and preserve the continuation distinction', () => {
  const three = level(1, 1000);
  const high = createGame(three, 'high');
  high.hint(); high.advance(800); match(high);
  assert.equal(stars(three, high.state), 3);
  const low = createGame(three, 'low');
  low.advance(801); match(low);
  assert.equal(stars(three, low.state), 2);
  const continued = createGame(three, 'continued');
  continued.advance(1000); continued.continueOnce(); match(continued);
  assert.equal(stars(three, continued.state), 1);
  const tutorial = level(1, null);
  const noTimer = createGame(tutorial, 'tutorial');
  noTimer.advance(1_000_000); match(noTimer);
  assert.equal(stars(tutorial, noTimer.state), 3);
  assert.equal(stars(three, createGame(three, 'unplayed').state), 0);
});

test('semantic revision is stable while a normal clock advances and terminal states remain still', () => {
  const game = createGame(level(), 'run');
  const revision = game.state.revision;
  game.advance(10);
  assert.equal(game.state.revision, revision);
  game.advance(NaN); game.advance(-50);
  assert.equal(game.state.elapsedMs, 10);
  match(game);
  const terminal = game.snapshot();
  game.pause(); game.resume(); game.hint(); game.advance(50_000);
  assert.deepEqual(game.snapshot(), terminal);
});

test('a surface match reveals the next pair immediately and only the final layer clears the stage', () => {
  const definition = level();
  definition.stages[0].board.hidden = [[1], [1]];
  const game = createGame(definition, 'layers');
  assert.equal(tileCount(game.state.board), 4);
  const result = match(game);
  assert.equal(result.kind, 'matched');
  assert.equal(result.cat, 0);
  assert.deepEqual(game.state.board.cells, [1, 1]);
  assert.equal(game.state.phase, 'playing');
  assert.equal(tileCount(game.state.board), 2);
  assert.equal(match(game).cat, 1);
  assert.equal(game.state.phase, 'won');
  assert.equal(game.state.matchCount, 2);
  assert.equal(game.state.score, 300);
  assert.deepEqual(definition.stages[0].board.hidden, [[1], [1]]);
});

test('a revealed single stack uses the original footprint for free recovery', () => {
  const definition = level();
  definition.stages[0].board.hidden = [[1,1], []];
  const game = createGame(definition, 'single-stack');
  const result = match(game);
  assert.equal(result.shuffled, true);
  assert.equal(game.state.phase, 'reshuffling');
  assert.equal(tileCount(game.state.board), 2);
  assert.deepEqual(game.state.board.cells, [1, 1]);
  assert.equal(game.state.shuffleCount, 1);
  assert.equal(game.state.score, 100);
  const time = game.state.remainingMs;
  game.advance(500);
  assert.equal(game.state.remainingMs, time);
  match(game);
  assert.equal(game.state.phase, 'won');
  assert.equal(game.state.score, 300);
});

test('a layered dead surface can be repaired without consuming its hint', () => {
  const definition = level();
  definition.stages[0].board = { cols: 3, rows: 1, cells: [0,1,2], hidden: [[1],[2],[0]] };
  const game = createGame(definition, 'odd-surface');
  assert.equal(game.hint().kind, 'ignored');
  assert.equal(game.state.phase, 'reshuffling');
  assert.deepEqual(game.state.hintsUsed, [false]);
  assert.equal(tileCount(game.state.board), 6);
  game.advance(500);
  assert.equal(game.hint().kind, 'hint');
});

test('layered snapshots and restore copy hidden stacks independently', () => {
  const definition = level();
  definition.stages[0].board.hidden = [[1,2], [1,2]];
  const game = createGame(definition, 'saved-layers');
  const saved = game.snapshot();
  saved.board.hidden![0].pop();
  assert.deepEqual(game.state.board.hidden, [[1,2], [1,2]]);
  const restoredInput = game.snapshot();
  const restored = createGame(definition, 'saved-layers', restoredInput);
  restoredInput.board.hidden![1].pop();
  assert.deepEqual(restored.state.board.hidden, [[1,2], [1,2]]);
});

test('legacyFlat is preserved across saved transitions and uses the supplied historical level', () => {
  const historical = level(2);
  const old = createGame(historical, 'legacy');
  match(old);
  const snapshot = old.snapshot();
  snapshot.legacyFlat = true;
  old.advance(800);
  const restored = createGame(historical, 'legacy', snapshot);
  restored.advance(800);
  assert.equal(restored.state.legacyFlat, true);
  assert.equal(restored.state.stageIndex, 1);
  assert.equal(restored.state.board.hidden, undefined);
  assert.deepEqual(restored.state.board.cells, historical.stages[1].board.cells);
  match(restored);
  assert.equal(restored.state.phase, 'won');
  assert.equal(restored.snapshot().legacyFlat, true);
});

function staggeredLevel(): LevelDefinition {
  const definition = level();
  definition.stages[0] = { id:'staggered', board:{cols:5,rows:3,cells:[1,1,0,1,1,0],layout:[
    {x:0,y:0,z:0}, {x:2,y:0,z:0}, {x:4,y:0,z:0},
    {x:.5,y:0,z:1}, {x:2,y:2,z:1}, {x:4,y:2,z:1},
  ]}, witness:[[3,4],[0,1],[2,5]] };
  return definition;
}

test('covered tiles cannot be selected and preserve an existing selection; clearing covers immediately unlocks them', () => {
  const definition = staggeredLevel();
  const game = createGame(definition, 'covers');
  assert.equal(game.select(0).kind, 'ignored');
  assert.equal(game.state.selected, null);
  game.select(3);
  const before = game.snapshot();
  assert.equal(game.select(0).kind, 'ignored');
  assert.deepEqual(game.snapshot(), before);
  assert.equal(game.select(4).kind, 'matched');
  assert.ok(isExposed(game.state.board, 0));
  assert.equal(game.state.phase, 'playing');
  assert.equal(game.select(0).kind, 'selected');
  assert.equal(game.select(1).kind, 'matched');
  assert.equal(match(game, 2, 5).kind, 'matched', 'exposed matching cats can connect across layers');
  assert.equal(game.state.phase, 'won');
});

test('hints select only exposed cards and neither remove tiles nor freeze the clock', () => {
  const game = createGame(staggeredLevel(), 'layout-hint');
  const before = game.snapshot();
  const hint = game.hint();
  assert.equal(hint.kind, 'hint');
  assert.ok(isExposed(game.state.board, hint.a!));
  assert.ok(isExposed(game.state.board, hint.b!));
  assert.notEqual(hint.a, 0);
  assert.notEqual(hint.b, 0);
  assert.deepEqual(game.state.board, before.board);
  game.advance(250);
  assert.equal(game.state.remainingMs, before.remainingMs! - 250);
});

test('逐层找出真实挡牌，移开上层后重新判断，边缘相接和机关锁定的牌不标箭头',()=>{
  const b:Board={cols:4,rows:2,cells:[0,1,2,3,4,5],layout:[
    {x:0,y:0,z:0},{x:.5,y:.5,z:1},{x:0,y:1,z:2},{x:1,y:1,z:2},
    {x:.5,y:.5,z:3},{x:2,y:1,z:3},
  ]};
  assert.deepEqual([...exposedCovers(b,0)],[4]);
  b.cells[4]=null;
  assert.deepEqual([...exposedCovers(b,0)],[2,3]);
  b.puzzle={kind:'yarn',groups:[[2,5]]};
  assert.deepEqual([...exposedCovers(b,0)],[3]);
  b.cells[2]=b.cells[3]=null;
  assert.deepEqual([...exposedCovers(b,0)],[1]);
  b.cells[1]=null;
  assert.equal(exposedCovers(b,0).size,0);
});

test('主动提示接续已选猫牌，两端都能先点，现有选择连不上再换一对',()=>{
  for(const i of [30,31]){
    const g=createGame(getLevel('4')!,'ltc-1');
    g.select(i);
    const before=g.snapshot(),h=g.hint();
    assert.deepEqual([h.a,h.b],[30,31]);
    assert.equal(g.state.selected,i);
    assert.deepEqual(g.state.board,before.board);
    assert.equal(g.hint().kind,'ignored');
    assert.equal(g.select(i===30?31:30).kind,'matched');
  }
  const first=createGame(getLevel('1')!,'ltc-2');
  first.select(4);
  const h=first.hint();
  assert.deepEqual([h.a,h.b],[6,7]);
  assert.equal(first.state.selected,null);
});

test('tutorial hints show the intended route and a later hint helps uncover the pile',()=>{
  const bend=createGame(getLevel('2')!,'bend-hint').hint();
  assert.equal(bend.path?.turns,1);
  const outside=createGame(getLevel('3')!,'outside-hint');
  const route=outside.hint().path;
  assert.equal(route?.turns,2);
  assert.ok(route?.points.some(p=>p.row<0||p.col<0||p.row>=outside.state.board.rows||p.col>=outside.state.board.cols));
  const bell=createGame(getLevel('12')!,'uncover-hint');
  const exposedBefore=bell.state.board.cells.map((_,id)=>isExposed(bell.state.board,id));
  const hint=bell.hint();
  const result=match(bell,hint.a!,hint.b!);
  assert.ok(result.revealed?.length);
  assert.ok(result.revealed.every(id=>!exposedBefore[id]&&isExposed(bell.state.board,id)));
  const {bellCat}=getLevel('12')!.stages[0];
  const {cells,layout}=bell.state.board;
  assert.ok(result.revealed.some(id=>layout!.some((seal,i)=>{
    const top=layout![id];
    return cells[i]===bellCat&&top.z>seal.z&&Math.abs(top.x-seal.x)<1&&Math.abs(top.y-seal.y)<1;
  })),'揭开的牌中要有能直接拆向铃印的盖牌');
  assert.equal(bell.state.shuffleCount,0);
});

test('a lone exposed tile triggers a free layout-preserving reshuffle and the remaining pair can win', () => {
  const definition = staggeredLevel();
  const game = createGame(definition, 'geometry-dead-end');
  match(game, 1, 4);
  const result = match(game, 2, 5);
  assert.equal(result.kind, 'matched');
  assert.equal(result.shuffled, true);
  assert.equal(game.state.phase, 'reshuffling');
  assert.equal(game.state.shuffleCount, 1);
  assert.equal(game.state.matchCount, 2);
  assert.equal(tileCount(game.state.board), 2);
  assert.deepEqual(game.state.board.layout, definition.stages[0].board.layout);
  assert.deepEqual(game.state.board.cells, [null,null,1,null,null,1]);
  assert.ok(verifyWitness(game.state.board, [[2,5]]));
  assert.equal(game.state.score, 300);
  assert.equal(game.state.combo, 2);
  assert.deepEqual(game.state.hintsUsed, [false]);
  game.advance(500);
  assert.equal(game.state.remainingMs, 60_000);
  assert.equal(match(game, 2, 5).kind, 'matched');
  assert.equal(game.state.phase, 'won');
  assert.equal(game.state.score, 600);
});

test('layout snapshot placements cannot mutate the active game or a restored game', () => {
  const definition = staggeredLevel();
  const game = createGame(definition, 'layout-copy');
  const saved = game.snapshot();
  const restored = createGame(definition, 'layout-copy', saved);
  saved.board.layout![3].x = 4;
  saved.board.cells[3] = null;
  assert.equal(game.state.board.layout![3].x, .5);
  assert.equal(restored.state.board.layout![3].x, .5);
  assert.equal(game.state.board.cells[3], 1);
  assert.equal(restored.state.board.cells[3], 1);
  assert.equal(isExposed(restored.state.board, 0), false);
});

test('legacyPile survives a saved transition and uses the supplied historical hidden stacks', () => {
  const historical = level(2);
  historical.stages[1].board.hidden = [[1], [1]];
  const old = createGame(historical, 'legacy-pile');
  match(old);
  const saved = old.snapshot();
  saved.legacyPile = true;
  const restored = createGame(historical, 'legacy-pile', saved);
  restored.advance(800);
  assert.equal(restored.state.legacyPile, true);
  assert.equal(restored.state.board.layout, undefined);
  assert.deepEqual(restored.state.board.hidden, [[1],[1]]);
  match(restored);
  assert.equal(restored.state.phase, 'playing');
  assert.deepEqual(restored.state.board.cells, [1,1]);
  match(restored);
  assert.equal(restored.state.phase, 'won');
  assert.equal(restored.snapshot().legacyPile, true);
});

test('the first level-four match reports six newly exposed tiles and permits an immediate next match', () => {
  const definition = getLevel('4')!;
  const game = createGame(definition, 'six-reveals');
  const [opening, next] = definition.stages[0].witness;
  const before = game.snapshot().board;
  assert.equal(game.state.bestReveal, undefined);
  const result = match(game, ...opening);
  const revealed = before.cells.flatMap((_, id) =>
    !isExposed(before, id) && isExposed(game.state.board, id) ? [id] : []);
  assert.equal(result.kind, 'matched');
  assert.equal(revealed.length, 6);
  assert.deepEqual(result.revealed, revealed);
  assert.equal(game.state.bestReveal, 6);
  assert.equal(match(game, ...next).kind, 'matched');
  assert.equal(game.state.bestReveal, 8);
  game.pause();
  const restored = createGame(definition, 'six-reveals', game.snapshot());
  assert.equal(restored.state.bestReveal, 8);
});

test('a double-covered tile is reported only after the last cover and a bell pair only when matched', () => {
  const definition = level();
  definition.stages[0] = {
    id: 'double-cover-bell',
    board: { cols: 5, rows: 4, cells: [2,2,0,1,0,1], layout: [
      { x: 1, y: 0, z: 0 }, { x: 4, y: 0, z: 0 },
      { x: .5, y: .5, z: 1 }, { x: 1.5, y: .5, z: 1 },
      { x: .5, y: 2.5, z: 1 }, { x: 1.5, y: 2.5, z: 1 },
    ] },
    witness: [[2,4],[3,5],[0,1]],
    bellCat: 2,
  };
  const game = createGame(definition, 'double-cover-bell');
  const first = match(game, 2, 4);
  assert.equal(first.kind, 'matched');
  assert.equal(first.revealed, undefined);
  assert.equal(first.bellFound, undefined);
  assert.equal(game.select(0).kind, 'ignored');
  const second = match(game, 3, 5);
  assert.equal(second.kind, 'matched');
  assert.deepEqual(second.revealed, [0]);
  assert.equal(second.bellFound, undefined);
  assert.equal(game.state.bestReveal, 1);
  assert.equal(match(game).bellFound, true);
  assert.equal(game.state.phase, 'won');
  assert.equal(match(game).bellFound, undefined);
});

test('a bell match still reports the sound cue if it also triggers recovery', () => {
  const definition = staggeredLevel();
  definition.stages[0].bellCat = 0;
  const game = createGame(definition, 'bell-recovery');
  match(game, 1, 4);
  const result = match(game, 2, 5);
  assert.equal(result.kind, 'matched');
  assert.equal(result.shuffled, true);
  assert.equal(result.revealed, undefined);
  assert.equal(result.bellFound, true);
  assert.equal(game.state.bestReveal, undefined);
  assert.equal(game.state.board.cells.includes(0), false);
  game.advance(500);
  assert.equal(match(game, 2, 5).bellFound, undefined);
});

