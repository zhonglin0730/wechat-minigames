import type { Board, CatId, LegalPair, LinkPath, Point, TilePlacement } from './types.ts';

export interface SolvedBoard { board: Board; witness: [number, number][] }
export interface SolveResult {
  status: 'solved' | 'unsolvable' | 'budget-exhausted';
  moves: [number, number][];
  statesExplored: number;
}
export const copyBoard = (board: Board): Board => ({
  ...board, cells: [...board.cells],
  ...(board.puzzle?{puzzle:{...board.puzzle,groups:board.puzzle.groups.map(g=>g.slice())}}:{}),
  ...(board.hidden ? { hidden: board.hidden.map(stack => [...stack]) } : {}),
  ...(board.layout ? { layout: board.layout.map(tile => ({ ...tile })) } : {}),
});
export function tileCount(board: Board): number {
  return board.cells.reduce<number>((count, cat) => count + (cat === null ? 0 : 1), 0) +
    (board.hidden?.reduce((count, stack) => count + stack.length, 0) ?? 0);
}
/** Call only after confirming the visible pair; lower tiles reveal immediately. */
export function removePair(board: Board, a: number, b: number): void {
  for (const index of [a, b]) board.cells[index] = board.hidden?.[index].pop() ?? null;
}
export const pointAt = (board: Board, index: number): Point => board.layout
  ? { row: board.layout[index].y, col: board.layout[index].x }
  : { row: Math.floor(index / board.cols), col: index % board.cols };

const coveringTiles = new WeakMap<TilePlacement[], number[][]>();
function covers(layout: TilePlacement[]): number[][] {
  let result = coveringTiles.get(layout);
  if (!result) {
    result = layout.map(lower => layout.flatMap((upper, index) =>
      upper.z > lower.z && Math.abs(upper.x - lower.x) < 1 && Math.abs(upper.y - lower.y) < 1
        ? [index] : []));
    coveringTiles.set(layout, result);
  }
  return result;
}

/** A shared edge is not a cover; any positive-area overlap from above is. */
export function isUncovered(board: Board, index: number): boolean {
  if (!Number.isInteger(index) || index < 0 || index >= board.cells.length || board.cells[index] === null) return false;
  return !board.layout || covers(board.layout)[index].every(upper => board.cells[upper] === null);
}

// Conditions depend only on occupied slots, so search, undo, hints and tool previews agree.
export function isFastened(board:Board,group:number[]){
  if(board.cells[group[0]]===null||board.puzzle?.kind==='bag')return false;
  return board.puzzle?.kind==='sleep'
    ?group.every(i=>board.cells[i]!==null)
    :group.some((i,j)=>j>0&&board.cells[i]!==null);
}

export function isExposed(board:Board,index:number){
  if(!isUncovered(board,index))return false;
  return !board.puzzle?.groups.some(group=>group[0]===index&&isFastened(board,group));
}

export function coveredTiles(board: Board): number[] {
  const ids: number[] = [];
  if (board.layout) board.cells.forEach((cat, i) => {
    if (cat !== null && !isExposed(board, i)) ids.push(i);
  });
  return ids;
}

// 同一盘比较多条路线时，共用消牌前的遮挡清单。旧叠牌的 pop 只能作用于副本。
export function previewPair(board: Board, {a, b}: LegalPair, covered = coveredTiles(board)) {
  const next = board.hidden ? copyBoard(board) : {...board, cells: board.cells.slice()};
  removePair(next, a, b);
  return {next, revealed: covered.filter(i => isExposed(next, i))};
}

// 沿实际叠放关系向上找，跳过已消掉的牌。只指明最上层，配哪张仍由玩家判断。
export function exposedCovers(board:Board,index:number){
  const top=new Set<number>();
  if(!board.layout||board.cells[index]==null)return top;
  const above=covers(board.layout),seen=new Set([index]);
  for(const lower of seen){
    for(const id of above[lower]){
      if(board.cells[id]===null||seen.has(id))continue;
      seen.add(id);
      if(isExposed(board,id))top.add(id);
    }
  }
  return top;
}

export function puzzleTargets(board:Board){
  const ids=new Set<number>();
  for(const group of board.puzzle?.groups??[]){
    if(board.puzzle?.kind==='bag'&&isExposed(board,group[0]))ids.add(group[0]);
    if(isFastened(board,group))for(let i=1;i<group.length;i++){
      const slot=group[i];
      if(isExposed(board,slot))ids.add(slot);
    }
  }
  return ids;
}

interface PlaneGrid { horizontal: Uint16Array; vertical: Uint16Array }
interface RouteContext {
  key: string; layout: TilePlacement[]; width: number; height: number;
  planes: Map<number, PlaneGrid>;
}
const routeContexts = new WeakMap<Board, RouteContext>();
const quarterIndex = (coordinate: number) => (coordinate + 1) * 4;

function contextFor(board: Board): RouteContext {
  // Callers may remove cells directly when replaying a witness, so occupancy,
  // rather than an external revision number, owns this small cache.
  const key = board.cells.map(cat => cat === null ? '0' : '1').join('');
  const width = (board.cols + 1) * 4 + 1, height = (board.rows + 1) * 4 + 1;
  let context = routeContexts.get(board);
  if (!context || context.key !== key || context.layout !== board.layout || context.width !== width || context.height !== height) {
    context = { key, layout: board.layout!, width, height, planes: new Map() };
    routeContexts.set(board, context);
  }
  return context;
}

function gridFor(board: Board, context: RouteContext, plane: number): PlaneGrid {
  const cached = context.planes.get(plane);
  if (cached) return cached;
  const { width, height } = context;
  const occupied = new Uint8Array(width * height);
  context.layout.forEach((tile, i) => {
    if (board.cells[i] === null || tile.z < plane) return;
    for (let y = quarterIndex(tile.y - .5); y <= quarterIndex(tile.y + .5); y++) {
      for (let x = quarterIndex(tile.x - .5); x <= quarterIndex(tile.x + .5); x++) occupied[y * width + x]++;
    }
  });
  const horizontal = new Uint16Array((width + 1) * height);
  const vertical = new Uint16Array(width * (height + 1));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    horizontal[y * (width + 1) + x + 1] = horizontal[y * (width + 1) + x] + occupied[y * width + x];
    vertical[(y + 1) * width + x] = vertical[y * width + x] + occupied[y * width + x];
  }
  const grid = { horizontal, vertical };
  context.planes.set(plane, grid);
  return grid;
}

/** Quarter-cell lanes contain the middle of every gap between half-cell tiles.
 * Inclusive obstacle edges prevent a route squeezing through touching tiles.
 * Segment prefix sums make checking a lane independent of the tile count. */
function layoutSegmentChecker(board: Board, a: number, b: number, context: RouteContext) {
  const ends = [context.layout[a], context.layout[b]];
  const plane = Math.max(ends[0].z, ends[1].z);
  const grid = gridFor(board, context, plane);
  return (from: Point, to: Point): boolean => {
    const x1 = quarterIndex(Math.min(from.col, to.col)), x2 = quarterIndex(Math.max(from.col, to.col));
    const y1 = quarterIndex(Math.min(from.row, to.row)), y2 = quarterIndex(Math.max(from.row, to.row));
    const horizontal = y1 === y2;
    if (!horizontal && x1 !== x2) return false;
    let count = horizontal
      ? grid.horizontal[y1 * (context.width + 1) + x2 + 1] - grid.horizontal[y1 * (context.width + 1) + x1]
      : grid.vertical[(y2 + 1) * context.width + x1] - grid.vertical[y1 * context.width + x1];
    for (const tile of ends) {
      if (tile.z < plane) continue;
      const left = quarterIndex(tile.x - .5), right = quarterIndex(tile.x + .5);
      const top = quarterIndex(tile.y - .5), bottom = quarterIndex(tile.y + .5);
      if (horizontal && y1 >= top && y1 <= bottom) count -= Math.max(0, Math.min(x2, right) - Math.max(x1, left) + 1);
      if (!horizontal && x1 >= left && x1 <= right) count -= Math.max(0, Math.min(y2, bottom) - Math.max(y1, top) + 1);
    }
    return count === 0;
  };
}
function clearSegment(board: Board, a: Point, b: Point, start: Point, end: Point): boolean {
  if (a.row !== b.row && a.col !== b.col) return false;
  const dr = Math.sign(b.row - a.row), dc = Math.sign(b.col - a.col);
  let row = a.row, col = a.col;
  for (;;) {
    const endpoint = (row === start.row && col === start.col) || (row === end.row && col === end.col);
    if (!endpoint && row >= 0 && row < board.rows && col >= 0 && col < board.cols &&
        board.cells[row * board.cols + col] !== null) return false;
    if (row === b.row && col === b.col) return true;
    row += dr; col += dc;
  }
}

function compare(a: LinkPath, b: LinkPath): number {
  if (a.turns !== b.turns) return a.turns - b.turns;
  if (a.length !== b.length) return a.length - b.length;
  for (let i = 0; i < a.points.length; i++) {
    const difference = a.points[i].row - b.points[i].row || a.points[i].col - b.points[i].col;
    if (difference) return difference;
  }
  return 0;
}

function route(board: Board, a: number, b: number, context?: RouteContext, firstOnly=false): LinkPath | null {
  const start = pointAt(board, a), end = pointAt(board, b);
  const sameRow=start.row===end.row,sameCol=start.col===end.col;
  if(sameRow&&sameCol)return null;
  const clear = context ? layoutSegmentChecker(board, a, b, context)
    : (from: Point, to: Point) => clearSegment(board, from, to, start, end);
  let best: LinkPath | null = null;
  const inspect = (points: Point[]) => {
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      if (!clear(points[i - 1], points[i])) return;
      length += Math.abs(points[i].row - points[i - 1].row) + Math.abs(points[i].col - points[i - 1].col);
    }
    const path = { points, turns: points.length - 2, length };
    if (!best || compare(path, best) < 0) best = path;
  };
  if (sameRow || sameCol) {
    inspect([start, end]);
  } else {
    inspect([start, { row: start.row, col: end.col }, end]);
    inspect([start, { row: end.row, col: start.col }, end]);
  }
  if (best) return best;
  // A zero-length leg reduces to a route we already tried. Only construct
  // genuine two-bend paths. Solvability probes don't need the shortest one.
  const step = context ? .25 : 1;
  if(!sameRow)for (let col = -1; col <= board.cols; col += step) {
    if(col===start.col||col===end.col)continue;
    inspect([start, { row: start.row, col }, { row: end.row, col }, end]);
    if(firstOnly&&best)return best;
  }
  if(!sameCol)for (let row = -1; row <= board.rows; row += step) {
    if(row===start.row||row===end.row)continue;
    inspect([start, { row, col: start.col }, { row, col: end.col }, end]);
    if(firstOnly&&best)return best;
  }
  return best;
}

/** Logical tile rectangles, not the small painted gaps, block the line. */
export function findPath(board: Board, a: number, b: number): LinkPath | null {
  if (a === b || !isExposed(board, a) || !isExposed(board, b) || board.cells[a] !== board.cells[b]) return null;
  return route(board, a, b, board.layout ? contextFor(board) : undefined);
}

function pairsFor(board: Board, ignoreCats: boolean, firstOnly=false, touching?:readonly number[]): LegalPair[] {
  const groups: number[][] = Array.from({ length: 8 }, () => []);
  board.cells.forEach((cat, index) => {
    if (cat !== null && isExposed(board, index)) groups[ignoreCats ? 0 : cat].push(index);
  });
  const context = board.layout ? contextFor(board) : undefined;
  const pairs: LegalPair[] = [];
  for (const group of groups) for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
    if(touching&&!touching.includes(group[i])&&!touching.includes(group[j]))continue;
    const path = route(board, group[i], group[j], context,firstOnly);
    if (path) {
      pairs.push({ a: group[i], b: group[j], path });
      if(firstOnly)return pairs;
    }
  }
  return pairs;
}

export function hasLegalPair(board: Board): boolean { return pairsFor(board,false,true).length>0; }
// 用于可连性判断或保留搭档。只取端点，首条可行路径未必是最短路径。
export function firstLinkFrom(board: Board, touching: readonly number[]): Pick<LegalPair, 'a'|'b'> | undefined {
  return pairsFor(board,false,true,touching)[0];
}
export function hasLinkFrom(board: Board, touching: readonly number[]): boolean {
  return !!firstLinkFrom(board, touching);
}
export function legalPairs(board: Board): LegalPair[] { return pairsFor(board, false); }

// Once we see a pair, optimistically release all current and future faces
// of that kind. Deep in the stack we even ignore routes. Stalling despite
// those shortcuts proves a trap. A search timeout by itself proves nothing.
export function canUnstack(board:Board){
  if(!board.layout||board.hidden)return true;
  const left=tileCount(board);
  if(left<=22){
    const {status}=solve(board,56);
    if(status!=='budget-exhausted')return status==='solved';
  }
  const test={...board,cells:board.cells.slice()},routes=left<=32;
  const first=Array<number>(8).fill(-1); // -1 unseen, -2 released
  let changed;
  do{
    changed=false;
    if(routes)for(const {a} of legalPairs(test))first[test.cells[a]!]=-2;
    for(let i=test.cells.length-1;i>=0;i--){
      const cat=test.cells[i];
      if(cat===null||first[cat]===i||!isExposed(test,i))continue;
      if(first[cat]===-1){if(!routes)first[cat]=i;continue;}
      if(first[cat]>=0){test.cells[first[cat]]=null;first[cat]=-2;}
      test.cells[i]=null;changed=true;
    }
  }while(changed);
  return test.cells.every(c=>c===null);
}

// A short search for live assists. Try the topmost tiles in reverse paint
// order, then the other way around within each layer. Success is a complete
// route. Failure only means we could not certify the choice in time.
export function quickRoute(input:Board){
  const board={...input,cells:input.cells.slice()};
  const order=board.cells.flatMap((v,i)=>v===null?[]:[i]).reverse();
  let budget=Math.max(32,order.length/2+3);
  function visit(left:number):boolean{
    if(!left)return true;
    if(--budget<0)return false;
    const groups:number[][]=Array.from({length:8},()=>[]);
    const ctx=contextFor(board);
    for(const i of order){
      const cat=board.cells[i];
      if(cat===null||!isExposed(board,i))continue;
      for(const j of groups[cat]){
        if(!route(board,i,j,ctx,true))continue;
        board.cells[i]=board.cells[j]=null;
        if(visit(left-2))return true;
        board.cells[i]=board.cells[j]=cat;
        if(budget<=0)return false;
      }
      groups[cat].push(i);
    }
    return false;
  }
  if(visit(order.length))return true;
  budget=order.length/2+2;
  order.sort((i,j)=>board.layout![j].z-board.layout![i].z||i-j);
  return visit(order.length);
}

/** Geometry-only pairs for content construction; cat identities are ignored. */
export function geometryPairs(board: Board): LegalPair[] { return pairsFor(board, true); }

export function solve(input: Board, budget = 20_000): SolveResult {
  // Search mutates only occupancy and hidden stacks. Keep the layout's cover cache.
  const board = input.hidden ? copyBoard(input) : {...input,cells:input.cells.slice()};
  const visited = new Set<bigint | string>();
  let statesExplored = 0, exhausted = false;
  const moves: [number, number][] = [];
  const visit = (): boolean => {
    if (tileCount(board) === 0) return true;
    let key: bigint | string = 0n;
    if (board.hidden) {
      // Fixed stacks make remaining depths an exact state identity. Occupancy
      // alone would merge different exposed faces and prune valid solutions.
      key = board.cells.map((cat, i) => (cat === null ? 0 : 1) + board.hidden![i].length).join(',');
    } else {
      for (let i = 0; i < board.cells.length; i++) if (board.cells[i] !== null) key |= 1n << BigInt(i);
    }
    if (visited.has(key)) return false;
    if (statesExplored >= budget) { exhausted = true; return false; }
    statesExplored++;
    visited.add(key);
    for (const { a, b } of legalPairs(board)) {
      const cat = board.cells[a];
      removePair(board, a, b);
      moves.push([a, b]);
      if (visit()) return true;
      moves.pop();
      for (const index of [a, b]) {
        if (board.hidden && board.cells[index] !== null) board.hidden[index].push(board.cells[index]!);
        board.cells[index] = cat;
      }
      if (exhausted) return false;
    }
    return false;
  };
  const solved = visit();
  return { status: solved ? 'solved' : exhausted ? 'budget-exhausted' : 'unsolvable',
    moves: solved ? moves : [], statesExplored };
}

export function randomFrom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = Math.imul(state ^ state >>> 15, 1 | state);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}
function mix<T>(values: T[], random: () => number): void {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
}

/**
 * Pair the occupied geometry first, then assign cat identities to each pair.
 * The recorded removal order is a full solution, including for irregular masks.
 * A bounded random search improves variety. Its fallback always finds a pair:
 * nearest occupied cells on one row, or one cell in each of two consecutive rows.
 */
function assignPairs(shape: Board, cats: CatId[], random: () => number,
  depths: number[] = shape.cells.map(cat => cat === null ? 0 : 1)): SolvedBoard {
  const geometry: Board = { cols: shape.cols, rows: shape.rows, cells: depths.map(depth => depth ? 0 : null) };
  const board: Board = { cols: shape.cols, rows: shape.rows, cells: shape.cells.map(() => null) };
  const remainingDepths = [...depths];
  const revealOrder: CatId[][] = shape.cells.map(() => []);
  const witness: [number, number][] = [];
  mix(cats, random);
  while (cats.length) {
    const occupied = geometry.cells.flatMap((cat, index) => cat === null ? [] : [index]);
    // If one stack owns half the remaining tiles it must participate now.
    // Otherwise any pair preserves max(depth) <= remainingCount / 2.
    const required = remainingDepths.findIndex(depth => depth === cats.length);
    let selected: [number, number] | undefined;
    for (let attempt = 0; attempt < 32; attempt++) {
      const a = required >= 0 ? required : occupied[Math.floor(random() * occupied.length)];
      const b = occupied[Math.floor(random() * occupied.length)];
      if (findPath(geometry, a, b)) { selected = [Math.min(a, b), Math.max(a, b)]; break; }
    }
    if (!selected && required >= 0) {
      const neighbor = occupied.find(index => findPath(geometry, required, index));
      if (neighbor !== undefined) selected = [Math.min(required, neighbor), Math.max(required, neighbor)];
    }
    if (!selected) {
      for (let i = 1; i < occupied.length; i++) {
        if (Math.floor(occupied[i - 1] / shape.cols) === Math.floor(occupied[i] / shape.cols)) {
          selected = [occupied[i - 1], occupied[i]]; break;
        }
      }
      selected ??= [occupied[0], occupied[1]];
    }
    const [a, b] = selected, cat = cats.pop()!;
    for (const index of [a, b]) {
      revealOrder[index].push(cat);
      if (--remainingDepths[index] === 0) geometry.cells[index] = null;
    }
    witness.push(selected);
  }
  board.cells = revealOrder.map(stack => stack[0] ?? null);
  if (shape.hidden || depths.some(depth => depth > 1)) {
    board.hidden = revealOrder.map(stack => stack.slice(1).reverse());
  }
  return { board, witness };
}

export function generateBoard(cols: number, rows: number, pairs: number, kinds: number, seed: number): SolvedBoard {
  if (pairs < 1 || pairs * 2 > cols * rows || kinds < 1 || kinds > 8 || kinds > pairs) {
    throw new Error('Invalid board generation recipe');
  }
  const random = randomFrom(seed);
  const indices = Array.from({ length: cols * rows }, (_, i) => i);
  mix(indices, random);
  const occupied = new Set(indices.slice(0, pairs * 2));
  const shape: Board = { cols, rows, cells: indices.map((_, i) => occupied.has(i) ? 0 : null) };
  const cats = Array.from({ length: pairs }, (_, i) => (i % kinds) as CatId);
  return assignPairs(shape, cats, random);
}

const initialGeometryPlans = new WeakMap<Board, [number, number][]>();
function shuffleLayout(input: Board, cats: CatId[], random: () => number, initialBoard: Board,
  initialWitness?: readonly (readonly [number, number])[]): SolvedBoard {
  const board = copyBoard(input);
  if (!cats.length) return { board, witness: [] };
  // Removing colours answers only whether these remaining tile IDs can still
  // be paired. This bounded attempt preserves their positions when possible.
  const geometry = copyBoard(input);
  geometry.cells = geometry.cells.map(cat => cat === null ? null : 0);
  const current = solve(geometry, 256);
  let witness = current.moves;
  if (current.status !== 'solved') {
    let complete = initialWitness ?? initialGeometryPlans.get(initialBoard);
    if (!complete) {
      const original = copyBoard(initialBoard);
      original.cells = original.cells.map(cat => cat === null ? null : 0);
      const result = solve(original, 4_096);
      if (result.status !== 'solved') throw new Error('A verified initial layout witness is required for reshuffling');
      complete = result.moves;
      initialGeometryPlans.set(initialBoard, result.moves);
    }
    // Rebuilding a suffix can bring back a cleared fastener or a closed bag.
    // Let the cat finish this puzzle if recovery must move occupied slots.
    delete board.puzzle;
    // The suffix is exactly the geometry after removing its prefix. Restoring
    // those fixed original IDs rescues even a lone exposed tile without moving
    // the layout, dropping tiles, or guessing through random retries.
    witness = complete.slice(complete.length - cats.length).map(([a, b]) => [a, b]);
    if (witness.length !== cats.length) throw new Error('Initial layout has too few tiles for this reshuffle');
  }
  board.cells.fill(null);
  mix(cats, random);
  for (const [a, b] of witness) board.cells[a] = board.cells[b] = cats.pop()!;
  return { board, witness };
}

export function shuffleBoard(input: Board, seed: number, initialBoard = input,
  initialWitness?: readonly (readonly [number, number])[]): SolvedBoard {
  const counts = Array<number>(8).fill(0);
  for (const cat of input.cells) if (cat !== null) counts[cat]++;
  for (const stack of input.hidden ?? []) for (const cat of stack) counts[cat]++;
  if (counts.some(count => count % 2 !== 0)) throw new Error('Cannot reshuffle an odd cat count');
  const cats = counts.flatMap((count, cat) => Array<CatId>(count / 2).fill(cat as CatId));
  if (input.layout) return shuffleLayout(input, cats, randomFrom(seed), initialBoard, initialWitness);
  const depths = input.cells.map((cat, i) => (cat === null ? 0 : 1) + (input.hidden?.[i].length ?? 0));
  const maximumInitialDepth = Math.max(0, ...initialBoard.cells.map((cat, i) =>
    (cat === null ? 0 : 1) + (initialBoard.hidden?.[i].length ?? 0)));
  const depthLimit = Math.min(maximumInitialDepth, cats.length);
  let overflow = 0;
  for (let i = 0; i < depths.length; i++) {
    overflow += Math.max(0, depths[i] - depthLimit);
    depths[i] = Math.min(depths[i], depthLimit);
  }
  // A lone remaining stack cannot match itself. Spread only the overflow,
  // within original usable cells and never deeper than the original maximum.
  for (let i = 0; i < depths.length && overflow; i++) {
    if (initialBoard.cells[i] === null) continue;
    const moved = Math.min(overflow, depthLimit - depths[i]);
    depths[i] += moved;
    overflow -= moved;
  }
  if (overflow) throw new Error('Initial board has insufficient distinct cells for a solvable reshuffle');
  return assignPairs(input, cats, randomFrom(seed), depths);
}

export function verifyWitness(input: Board, witness: readonly (readonly [number, number])[]): boolean {
  const board = copyBoard(input);
  for (const [a, b] of witness) {
    if (!findPath(board, a, b)) return false;
    removePair(board, a, b);
  }
  return tileCount(board) === 0;
}

