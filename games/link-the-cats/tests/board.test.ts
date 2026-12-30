import test from 'node:test';
import assert from 'node:assert/strict';
import type { Board, CatId } from '../src/core/types.ts';
import { copyBoard, coveredTiles, previewPair, findPath, generateBoard, geometryPairs, isExposed, legalPairs, pointAt, removePair, shuffleBoard, solve, tileCount, verifyWitness } from '../src/core/board.ts';

test('预览旧叠牌不会弹出存档中的下层猫，重复预览与实际消除相同',()=>{
  const board:Board={cols:2,rows:1,cells:[0,0],hidden:[[3,2],[3,2]]};
  const before=copyBoard(board),pair=legalPairs(board)[0];
  const first=previewPair(board,pair);
  assert.deepEqual(previewPair(board,pair),first);
  assert.deepEqual(board,before);
  removePair(before,pair.a,pair.b);
  assert.deepEqual(first.next,before);
  assert.deepEqual(first.revealed,[]);
});

test('交错牌预览区分揭牌与解锁，不能重复计算本来就能点的牌',()=>{
  const board:Board={cols:4,rows:2,cells:[3,3,1,1,0,0],layout:[
    {x:0,y:0,z:0},{x:1,y:0,z:0},{x:2,y:0,z:0},{x:3,y:0,z:0},
    {x:.5,y:0,z:1},{x:.5,y:1,z:1}
  ],puzzle:{kind:'yarn',groups:[[2,5]]}};
  const covered=coveredTiles(board);
  assert.deepEqual(covered,[0,1,2]);
  const hit=previewPair(board,legalPairs(board)[0],covered);
  assert.deepEqual(hit.revealed,[0,1,2]);
  assert.deepEqual(coveredTiles(hit.next),[]);
  assert.deepEqual(coveredTiles(board),covered);
});

const counterexample: Board = { cols: 4, rows: 4, cells: [
  0, 1, 2, 2, 2, 3, 1, 3, 0, 0, 1, 3, 2, 3, 0, 1,
] };
const losingMoves: [number, number][] = [[0, 8], [2, 3], [1, 6], [4, 12], [5, 7]];
const multiset = (board: Board) => board.cells.filter(cat => cat !== null).sort();

test('straight connection uses no bends and rejects wrong identities or the same cell', () => {
  const board: Board = { cols: 3, rows: 1, cells: [0, 0, 1] };
  assert.deepEqual(findPath(board, 0, 1), { points: [{ row: 0, col: 0 }, { row: 0, col: 1 }], turns: 0, length: 1 });
  assert.equal(findPath(board, 0, 0), null);
  assert.equal(findPath(board, 0, 2), null);
  assert.equal(findPath(board, -1, 0), null);
  assert.equal(findPath(board, 0, 3), null);
  assert.equal(findPath(board, 0, NaN), null);
});

test('one-bend route uses actual empty cells', () => {
  const board: Board = { cols: 2, rows: 2, cells: [0, null, 1, 0] };
  assert.deepEqual(findPath(board, 0, 3), {
    points: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 1 }], turns: 1, length: 2,
  });
});

test('outside ring routes around blocking tiles with two bends and stable shortest tie-breaking', () => {
  const board: Board = { cols: 3, rows: 1, cells: [0, 1, 0] };
  assert.deepEqual(findPath(board, 0, 2), {
    points: [{ row: 0, col: 0 }, { row: -1, col: 0 }, { row: -1, col: 2 }, { row: 0, col: 2 }],
    turns: 2, length: 4,
  });
  assert.deepEqual(findPath(board, 0, 2), findPath(board, 0, 2));
});

test('an occupied corridor cannot be crossed and a three-bend route is rejected', () => {
  const enclosed: Board = { cols: 3, rows: 3, cells: [1, 1, 1, 1, 0, 1, 1, 1, 0] };
  assert.equal(findPath(enclosed, 4, 8), null);
  // The free path 0 -> 8 -> 10 -> 6 -> 7 requires three bends.
  const threeBends: Board = { cols: 4, rows: 4, cells: [
    0, 1, 1, 1, null, 1, null, 0, null, null, null, 1, 1, 1, 1, 1,
  ] };
  assert.equal(findPath(threeBends, 0, 7), null);
  const layoutVersion = { ...threeBends, layout: threeBends.cells.map((_, i) => ({x:i % 4,y:Math.floor(i / 4),z:0})) };
  assert.equal(findPath(layoutVersion, 0, 7), null, 'quarter-cell lanes do not bypass the two-turn limit');
});

test('solver distinguishes exhausted budgets from actual unsolvability', () => {
  const board: Board = { cols: 2, rows: 1, cells: [0, 0] };
  assert.equal(solve(board, 0).status, 'budget-exhausted');
  assert.deepEqual(solve(board, 1), { status: 'solved', moves: [[0, 1]], statesExplored: 1 });
  assert.equal(solve({ cols: 2, rows: 1, cells: [0, 1] }).status, 'unsolvable');
  assert.equal(solve({ cols: 2, rows: 1, cells: [null, null] }, 0).status, 'solved');
});

test('known initially solvable 4x4 board reaches a dead end after five legal pairs', () => {
  const solution = solve(counterexample);
  assert.equal(solution.status, 'solved');
  assert.ok(verifyWitness(counterexample, solution.moves));
  const board = copyBoard(counterexample);
  for (const [a, b] of losingMoves) {
    assert.ok(findPath(board, a, b));
    board.cells[a] = board.cells[b] = null;
  }
  assert.deepEqual(board.cells, [null, null, null, null, null, null, null, null, null, 0, 1, 3, null, 3, 0, 1]);
  assert.equal(legalPairs(board).length, 0);
  assert.equal(solve(board).status, 'unsolvable');
  assert.equal(counterexample.cells.filter(cat => cat !== null).length, 16);
});

test('reshuffle preserves occupied locations and cat counts and supplies a complete witness', () => {
  const board = copyBoard(counterexample);
  for (const [a, b] of losingMoves) board.cells[a] = board.cells[b] = null;
  for (let seed = 0; seed < 50; seed++) {
    const result = shuffleBoard(board, seed);
    assert.deepEqual(result.board.cells.map(cat => cat === null), board.cells.map(cat => cat === null));
    assert.deepEqual(multiset(result.board), multiset(board));
    assert.ok(verifyWitness(result.board, result.witness));
    assert.equal(result.witness.length, 3);
    assert.deepEqual(result, shuffleBoard(board, seed));
  }
  assert.equal(legalPairs(board).length, 0, 'source remains untouched');
});

test('even irregular occupancy masks always admit the constructive fallback', () => {
  for (let mask = 0; mask < 1 << 12; mask++) {
    const cells: (CatId | null)[] = Array.from({ length: 12 }, (_, i) => mask & 1 << i ? 0 : null);
    if (cells.filter(cat => cat !== null).length % 2) continue;
    const board = { cols: 3, rows: 4, cells };
    const result = shuffleBoard(board, mask);
    assert.ok(verifyWitness(result.board, result.witness), 'mask ' + mask);
  }
});

test('generated dense boards are deterministic, even-counted, and fully solvable by their witness', () => {
  for (let seed = 0; seed < 30; seed++) {
    const result = generateBoard(6, 8, 24, 8, seed);
    assert.ok(verifyWitness(result.board, result.witness));
    assert.deepEqual(result, generateBoard(6, 8, 24, 8, seed));
    for (let cat = 0; cat < 8; cat++) assert.equal(result.board.cells.filter(value => value === cat).length % 2, 0);
  }
  assert.throws(() => shuffleBoard({ cols: 1, rows: 1, cells: [0] }, 1), /odd/);
  assert.throws(() => generateBoard(6, 8, 25, 8, 1), /recipe/);
});

test('witness verification rejects illegal, partial, and repeated removals', () => {
  const board: Board = { cols: 4, rows: 1, cells: [0, 0, 1, 1] };
  assert.equal(verifyWitness(board, [[0, 2], [1, 3]]), false);
  assert.equal(verifyWitness(board, [[0, 1]]), false);
  assert.equal(verifyWitness(board, [[0, 1], [0, 1]]), false);
  assert.equal(verifyWitness(board, [[0, 1], [2, 3]]), true);
});

test('stack removal reveals from top to bottom and counts every hidden tile', () => {
  const board: Board = { cols: 2, rows: 1, cells: [0, 0], hidden: [[2, 1], [2, 1]] };
  const copy = copyBoard(board);
  assert.equal(tileCount(copy), 6);
  removePair(copy, 0, 1);
  assert.deepEqual(copy.cells, [1, 1]);
  assert.deepEqual(copy.hidden, [[2], [2]]);
  assert.equal(tileCount(copy), 4);
  removePair(copy, 0, 1);
  assert.deepEqual(copy.cells, [2, 2]);
  removePair(copy, 0, 1);
  assert.deepEqual(copy.cells, [null, null]);
  assert.equal(tileCount(copy), 0);
  assert.deepEqual(board.hidden, [[2, 1], [2, 1]], 'copy does not alias nested stacks');
  assert.deepEqual(board.cells, [0, 0]);
});

test('solver distinguishes equal occupancy at different stack depths', () => {
  const board: Board = { cols: 2, rows: 1, cells: [0, 0], hidden: [[1], [1]] };
  const solution = solve(board);
  assert.equal(solution.status, 'solved');
  assert.deepEqual(solution.moves, [[0, 1], [0, 1]]);
  assert.equal(solution.statesExplored, 2);
  assert.ok(verifyWitness(board, solution.moves));
  assert.equal(verifyWitness(board, [[0, 1]]), false, 'surface clear is not full clear');
  assert.deepEqual(board.hidden, [[1], [1]]);
});

test('layered solver backtracking restores exposed faces and hidden order', () => {
  const board: Board = { cols: 3, rows: 3, cells: [0,0,1,0,0,1,null,null,null],
    hidden: [[1],[2],[2],[2],[2],[1],[],[],[]] };
  const before = copyBoard(board);
  const solution = solve(board);
  assert.equal(solution.status, 'solved');
  assert.ok(solution.statesExplored > tileCount(board) / 2, 'fixture actually requires backtracking');
  assert.ok(verifyWitness(board, solution.moves));
  assert.deepEqual(board, before);
  assert.equal(solve(board, 1).status, 'budget-exhausted');
  assert.deepEqual(board, before);
});

test('odd visible counts are valid when the complete stack multiset is even', () => {
  const board: Board = { cols: 3, rows: 1, cells: [0, 1, 2], hidden: [[1], [2], [0]] };
  assert.equal(legalPairs(board).length, 0);
  const result = shuffleBoard(board, 42, board);
  assert.equal(tileCount(result.board), 6);
  assert.deepEqual(result.board.hidden?.map(stack => stack.length), [1, 1, 1]);
  const allCats = (value: Board) => [...value.cells.filter(cat => cat !== null), ...(value.hidden ?? []).flat()].sort();
  assert.deepEqual(allCats(result.board), allCats(board));
  assert.ok(verifyWitness(result.board, result.witness));
  assert.throws(() => shuffleBoard({ cols: 2, rows: 1, cells: [0,0], hidden: [[1],[]] }, 1), /odd/);
});

test('a single remaining stack spreads only into original usable cells', () => {
  const initial: Board = { cols: 3, rows: 3, cells: [0,null,0,null,0,null,null,null,0],
    hidden: [[0],[],[],[],[0,0,0,0,0],[],[],[],[]] };
  const remaining: Board = { cols: 3, rows: 3, cells: [null,null,null,null,0,null,null,null,null],
    hidden: [[],[],[],[],[0,0,0,0,0],[],[],[],[]] };
  const result = shuffleBoard(remaining, 9, initial);
  assert.equal(tileCount(result.board), 6);
  assert.ok(result.board.cells.filter(cat => cat !== null).length >= 2);
  result.board.cells.forEach((cat, i) => {
    if (cat !== null) assert.notEqual(initial.cells[i], null);
    assert.ok((cat === null ? 0 : 1) + (result.board.hidden?.[i].length ?? 0) <= 6);
  });
  assert.ok(verifyWitness(result.board, result.witness));
  assert.equal(tileCount(remaining), 6);
  assert.throws(() => shuffleBoard(remaining, 9), /distinct cells/, 'missing original footprint cannot invent new cells');
});

test('bounded layered reshuffle handles every small depth vector and preserves feasible depths', () => {
  const initial: Board = { cols: 3, rows: 2, cells: [0,0,0,0,0,0],
    hidden: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]] };
  for (let encoded = 0; encoded < 4 ** 6; encoded++) {
    const depths = Array.from({ length: 6 }, (_, i) => Math.floor(encoded / 4 ** i) % 4);
    const count = depths.reduce((total, depth) => total + depth, 0);
    if (count % 2) continue;
    const board: Board = { cols: 3, rows: 2, cells: depths.map(depth => depth ? 0 : null),
      hidden: depths.map(depth => Array<CatId>(Math.max(0, depth - 1)).fill(0)) };
    const result = shuffleBoard(board, encoded, initial);
    const actualDepths = result.board.cells.map((cat, i) => (cat === null ? 0 : 1) + (result.board.hidden?.[i].length ?? 0));
    assert.equal(tileCount(result.board), count, 'count for depth vector ' + depths);
    assert.ok(actualDepths.every(depth => depth <= 3));
    if (Math.max(...depths) <= count / 2) assert.deepEqual(actualDepths, depths);
    assert.ok(verifyWitness(result.board, result.witness), 'witness for depth vector ' + depths);
  }
});

test('a half-cell overlap covers every intersected lower tile until all covering tiles are gone', () => {
  const board: Board = { cols: 3, rows: 2, cells: [0,0,0,0,1,1], layout: [
    {x:0,y:0,z:0}, {x:1,y:0,z:0}, {x:0,y:1,z:0}, {x:1,y:1,z:0},
    {x:.5,y:.5,z:1}, {x:1.5,y:.5,z:2},
  ] };
  assert.deepEqual(board.cells.map((_, i) => isExposed(board, i)), [false,false,false,false,true,true]);
  assert.equal(findPath(board, 0, 1), null);
  board.cells[4] = null;
  assert.deepEqual(board.cells.map((_, i) => isExposed(board, i)), [true,false,true,false,false,true]);
  board.cells[5] = null;
  assert.ok([0,1,2,3].every(i => isExposed(board, i)));
  assert.equal(isExposed(board, -1), false);
  assert.equal(isExposed(board, .5), false);
  assert.equal(isExposed(board, 6), false);
});

test('edge contact does not cover a lower tile, and geometric pairs ignore cat identities', () => {
  const board: Board = { cols: 2, rows: 1, cells: [0,1], layout: [{x:0,y:0,z:0}, {x:1,y:0,z:1}] };
  assert.ok(isExposed(board, 0));
  assert.ok(isExposed(board, 1));
  assert.equal(legalPairs(board).length, 0);
  assert.deepEqual(geometryPairs(board).map(({a,b}) => [a,b]), [[0,1]]);
  assert.deepEqual(board.cells, [0,1]);
});

test('cross-layer paths use the higher endpoint plane and ignore tiles strictly below it', () => {
  const board: Board = { cols: 4, rows: 1, cells: [0,1,0], layout: [
    {x:0,y:0,z:0}, {x:1.5,y:0,z:0}, {x:3,y:0,z:1},
  ] };
  assert.deepEqual(findPath(board, 0, 2), { points: [{row:0,col:0},{row:0,col:3}], turns:0, length:3 });
  for (const z of [1,2]) {
    const obstructed = { ...board, layout: board.layout!.map((tile, i) => ({...tile, z:i === 1 ? z : tile.z})) };
    assert.deepEqual(findPath(obstructed, 0, 2), {
      points: [{row:0,col:0},{row:-.75,col:0},{row:-.75,col:3},{row:0,col:3}], turns:2, length:4.5,
    });
  }
});

test('routing cannot squeeze through a shared tile edge but can use a real quarter-cell corridor', () => {
  const touching: Board = { cols:4, rows:3, cells:[0,0,1,1], layout:[
    {x:0,y:1,z:0}, {x:3,y:1,z:0}, {x:1.5,y:.5,z:0}, {x:1.5,y:1.5,z:0},
  ] };
  const outside = findPath(touching, 0, 1)!;
  assert.equal(outside.turns, 2, 'the apparent straight line lies on two touching boundaries');
  assert.equal(outside.length, 5.5);
  const corridor: Board = { cols:4, rows:4, cells:[0,0,1,1], layout:[
    {x:0,y:1.5,z:0}, {x:3,y:1.5,z:0}, {x:1.5,y:1,z:0}, {x:1.5,y:2.5,z:0},
  ] };
  assert.deepEqual(findPath(corridor, 0, 1), {
    points:[{row:1.5,col:0},{row:1.75,col:0},{row:1.75,col:3},{row:1.5,col:3}], turns:2, length:3.5,
  });
  assert.deepEqual(pointAt(corridor, 0), {row:1.5,col:0});
  assert.deepEqual(findPath(corridor, 0, 1), findPath(corridor, 0, 1), 'tie breaking is deterministic');
});

test('layout solver respects covers, restores cells while backtracking, and retains bounded outcomes', () => {
  const board: Board = { ...counterexample, layout: counterexample.cells.map((_, i) => ({x:i % 4,y:Math.floor(i / 4),z:0})) };
  const original = copyBoard(board);
  const solved = solve(board);
  assert.equal(solved.status, 'solved');
  assert.ok(verifyWitness(board, solved.moves));
  assert.equal(solve(board, 1).status, 'budget-exhausted');
  assert.deepEqual(board, original);
  const coveredPair: Board = { cols:2,rows:1,cells:[0,0],layout:[{x:0,y:0,z:0},{x:.5,y:0,z:1}] };
  assert.equal(solve(coveredPair).status, 'unsolvable');
  assert.equal(verifyWitness(coveredPair, [[0,1]]), false);
});

const staggeredInitial: Board = { cols:5,rows:3,cells:[1,1,0,1,1,0],layout:[
  {x:0,y:0,z:0}, {x:2,y:0,z:0}, {x:4,y:0,z:0},
  {x:.5,y:0,z:1}, {x:2,y:2,z:1}, {x:4,y:2,z:1},
] };
const staggeredWitness: [number,number][] = [[3,4],[0,1],[2,5]];

test('a geometry dead end restores an original witness suffix without losing cats or changing layout IDs', () => {
  assert.ok(verifyWitness(staggeredInitial, staggeredWitness));
  const board = copyBoard(staggeredInitial);
  removePair(board, 1, 4);
  removePair(board, 2, 5);
  assert.equal(tileCount(board), 2);
  assert.equal(geometryPairs(board).length, 0, 'only one tile is exposed');
  const reshuffled = shuffleBoard(board, 42, staggeredInitial, staggeredWitness);
  assert.deepEqual(reshuffled.board.layout, staggeredInitial.layout);
  assert.deepEqual(multiset(reshuffled.board), multiset(board));
  assert.deepEqual(reshuffled.witness, [[2,5]]);
  assert.ok(verifyWitness(reshuffled.board, reshuffled.witness));
  assert.deepEqual(board.cells, [1,null,null,1,null,null], 'input is untouched');
  assert.ok(verifyWitness(shuffleBoard(board, 42, staggeredInitial).board,
    shuffleBoard(board, 42, staggeredInitial).witness), 'three-argument callers can derive a bounded initial plan');
  assert.throws(() => shuffleBoard(board, 42), /initial layout witness/);
});

test('odd exposed cat counts reshuffle in place when the entire layout remains geometrically solvable', () => {
  const board: Board = { cols:4,rows:1,cells:[0,1,0,1],layout:[
    {x:0,y:0,z:0}, {x:2,y:0,z:0}, {x:.5,y:0,z:1}, {x:2.5,y:0,z:1},
  ] };
  assert.equal(legalPairs(board).length, 0);
  assert.equal(geometryPairs(board).length, 1);
  for (let seed = 0; seed < 20; seed++) {
    const result = shuffleBoard(board, seed, board, [[2,3],[0,1]]);
    assert.deepEqual(result.board.cells.map(cat => cat === null), board.cells.map(cat => cat === null));
    assert.deepEqual(multiset(result.board), multiset(board));
    assert.deepEqual(result.board.layout, board.layout);
    assert.ok(verifyWitness(result.board, result.witness));
    assert.deepEqual(result, shuffleBoard(board, seed, board, [[2,3],[0,1]]));
  }
});

test('every even subset of a three-layer half-cell layout has a bounded count-preserving reshuffle', () => {
  const initial: Board = { cols:4,rows:1,cells:Array<CatId>(8).fill(0),layout:[
    ...Array.from({length:4}, (_, x) => ({x,y:0,z:0})),
    ...Array.from({length:3}, (_, x) => ({x:x + .5,y:0,z:1})),
    {x:1,y:0,z:2},
  ] };
  const witness: [number,number][] = [[7,6],[4,5],[0,1],[2,3]];
  assert.ok(verifyWitness(initial, witness));
  for (let mask = 0; mask < 256; mask++) {
    const board = copyBoard(initial);
    board.cells = board.cells.map((cat, i) => mask & 1 << i ? cat : null);
    if (tileCount(board) % 2) continue;
    const result = shuffleBoard(board, mask, initial, witness);
    assert.equal(tileCount(result.board), tileCount(board), 'mask ' + mask);
    assert.deepEqual(result.board.layout, initial.layout);
    assert.ok(verifyWitness(result.board, result.witness), 'mask ' + mask);
    if (solve(board, 256).status === 'solved') {
      assert.deepEqual(result.board.cells.map(cat => cat === null), board.cells.map(cat => cat === null));
    }
  }
});

test('copyBoard deeply copies layout placements', () => {
  const copied = copyBoard(staggeredInitial);
  copied.layout![0].x = 3;
  copied.cells[0] = null;
  assert.equal(staggeredInitial.layout![0].x, 0);
  assert.equal(staggeredInitial.cells[0], 1);
});

