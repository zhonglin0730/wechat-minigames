import {pawTask,trackPaw} from './paw.ts';
import type { ActionResult, Board, CatId, LegalPair, LevelDefinition, LinkGame, LinkPath, RunState, StageGoal, ToolKind } from './types.ts';
import { copyBoard, findPath, hasLegalPair, isExposed, puzzleTargets, legalPairs, removePair, shuffleBoard, solve, tileCount } from './board.ts';

export const STAGE_TRANSITION_MS = 800;
export const RESHUFFLE_MS = 500;
export const CONTINUE_MS = 120_000;
export const COMBO_WINDOW_MS = 5_000;

function clone(state: RunState): RunState {
  return { ...state, board: copyBoard(state.board), hintsUsed: [...state.hintsUsed] };
}
function runSeed(runId: string, stage: number, count: number): number {
  let hash = 2166136261;
  for (const letter of runId) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return (hash ^ Math.imul(stage + 1, 0x9e3779b1) ^ count) >>> 0;
}
const remaining = (board: Board) => tileCount(board) > 0;

export function visibleGoalMask(board: Board, goal: StageGoal): number {
  return goal.tiles.reduce((mask, id, bit) => board.cells[id] === null ||
    (goal.kind === 'reveal' && isExposed(board, id)) ? mask | (1 << bit) : mask, 0);
}

export function hasBoardTools(level:LevelDefinition){
  return toolsInRun(level,{toolSchedule:1});
}

// Four charges per full chapter. Vary the spacing so each type of target gets a turn.
const journeyToolDays=[[0,3,7,11],[1,3,6,9],[0,3,7,10]];
export function toolsInRun(level:LevelDefinition,run:Pick<RunState,'toolSchedule'>){
  const n=level.number;
  // Preserve the original rotation for unfinished saves.
  const cycle=journeyToolDays[Math.floor((n-73)/12)%3];
  const scheduled=n>=73&&n<=140&&level.id==='journey-'+(n-72)?(run.toolSchedule?cycle.includes((n-73)%12):(n-73)%3===0):
    n >= 25 && n <= 70 && (n - 25) % 3 === 0 && level.id === String(n);
  return scheduled &&
    level.stages.length === 1 && !!level.stages[0].board.layout && level.stages[0].bellCat === undefined;
}

function bombTargets(board: Board, index: number, bellCat: CatId | undefined): number[] {
  const layout = board.layout!;
  const center = layout[index];
  const nearby = layout.flatMap(({ x, y }, id) => {
    const dx = x - center.x, dy = y - center.y;
    return board.cells[id] === null || board.cells[id] === bellCat || Math.abs(dx) > 1 || Math.abs(dy) > 1
      ? [] : [{ id, distance: dx * dx + dy * dy }];
  }).sort((a, b) => a.distance - b.distance);
  const pairs = nearby.flatMap(({id:a,distance}, offset) => nearby.slice(offset + 1).flatMap(({id:b,distance:other}) =>
    board.cells[a] === board.cells[b] ? [{a,b,depth:layout[a].z + layout[b].z - (distance + other) / 10}] : []));
  if (!pairs.length) return [];
  const centerPairs = pairs.filter(({a,b}) => a === index || b === index);
  const preview = { ...board, cells: [...board.cells] };
  const covered = layout.flatMap((_, id) => board.cells[id] !== null && !isExposed(board, id) ? [id] : []);
  const removed: number[] = [];
  while (removed.length < 8) {
    const stillCovered = covered.filter(id => preview.cells[id] !== null && !isExposed(preview, id));
    const eligible = !removed.length && centerPairs.length ? centerPairs : pairs;
    let best: typeof pairs[number] | undefined, bestRank = -Infinity;
    for (const pair of eligible) {
      const {a, b} = pair;
      if (preview.cells[a] === null || preview.cells[b] === null) continue;
      preview.cells[a] = preview.cells[b] = null;
      const newlyExposed = stillCovered.filter(id => isExposed(preview, id)).length;
      preview.cells[a] = board.cells[a]; preview.cells[b] = board.cells[b];
      // Uncover cards first. Prefer higher and nearer pairs when the reveal is equal.
      const rank = newlyExposed * 20 + pair.depth;
      if (rank > bestRank) { best = pair; bestRank = rank; }
    }
    if (!best) break;
    preview.cells[best.a] = preview.cells[best.b] = null;
    removed.push(best.a, best.b);
  }
  return removed;
}

export function teachesRoute(path:LinkPath,board:Board,tutorial:LevelDefinition['tutorial']){
  if(tutorial==='straight')return path.turns===0;
  if(tutorial==='bend')return path.turns===1;
  return tutorial==='outside'&&path.turns===2&&path.points.some(p=>p.row<0||p.row>=board.rows||p.col<0||p.col>=board.cols);
}

function preferredHint(level:LevelDefinition,state:RunState,pairs:LegalPair[]) {
  const {board}=state;
  const covered=board.layout?board.cells.flatMap((cat,id)=>cat!==null&&!isExposed(board,id)?[id]:[]):[];
  const {bellCat:target,goal}=level.stages[state.stageIndex];
  const targets=puzzleTargets(board);
  const outside=!state.paw&&pawTask(level)==='edge';
  const pending=goal?.tiles.filter((_,i)=>!((state.goalMask??0)&(1<<i)))??[];
  const goalWeight=(i:number)=>pending.reduce((sum,id)=>{
    if(id===i)return sum+10;
    const top=board.layout?.[i],lower=board.layout?.[id];
    return sum+Number(!!top&&!!lower&&top.z>lower.z&&Math.abs(top.x-lower.x)<1&&Math.abs(top.y-lower.y)<1);
  },0);
  const ranked=pairs.map(pair=>{
    const {a,b,path}=pair;
    const next=board.layout?{...board,cells:board.cells.slice()}:copyBoard(board);
    removePair(next,a,b);
    const safe=!remaining(next)||hasLegalPair(next);
    const teaches=teachesRoute(path,board,level.tutorial);
    const revealed=covered.filter(id=>isExposed(next,id)).length;
    const advance=Number(targets.has(a))+Number(targets.has(b))+goalWeight(a)+goalWeight(b)+Number(outside&&teachesRoute(path,board,'outside'));
    return {pair,safe,bell:board.cells[a]===target,teaches,advance,revealed};
  });
  ranked.sort((a,b)=>Number(b.safe)-Number(a.safe)||Number(b.bell)-Number(a.bell)||
    Number(b.teaches)-Number(a.teaches)||b.advance-a.advance||b.revealed-a.revealed);
  // In a small layered endgame prefer a verified route over one that only lasts one move.
  if(board.layout&&tileCount(board)<=10){
    for(const {pair,safe} of ranked){
      if(!safe)break;
      const after={...board,cells:board.cells.slice()};
      removePair(after,pair.a,pair.b);
      if(solve(after,24).status==='solved')return pair;
    }
  }
  return ranked[0].pair;
}

/** Snapshots have already been validated at the platform storage boundary. */
export function createGame(level: LevelDefinition, runId: string, snapshot?: RunState): LinkGame {
  const state: RunState = snapshot ? clone(snapshot) : {
    version: 1, levelId: level.id, runId, stageIndex: 0, board: copyBoard(level.stages[0].board),
    phase: 'playing', remainingMs: level.timeLimitMs, elapsedMs: 0, score: 0, combo: 0,
    lastMatchAt: null, hintsUsed: level.stages.map(() => false), continued: false,
    shuffleCount: 0, selected: null, matchCount: 0, transitionRemainingMs: 0, revision: 0,
  };
  if(!snapshot&&level.number>=73)state.toolSchedule=1;
  const toolsAvailable=toolsInRun(level,state);
  const goal = level.stages[state.stageIndex].goal;
  if (goal?.previousTiles && state.goalRevision === undefined) {
    let migrated = 0;
    const previousMask = state.goalMask ?? 0;
    for (const [index, tile] of goal.tiles.entries()) {
      const previousIndex = goal.previousTiles.indexOf(tile);
      if (previousIndex >= 0 && (previousMask & (1 << previousIndex))) migrated |= 1 << index;
    }
    if (migrated) state.goalMask = migrated;
    else delete state.goalMask;
    state.goalRevision = 1;
  }
  function recordGoal() {
    const { goal } = level.stages[state.stageIndex];
    if (!goal) return;
    const mask = (state.goalMask ?? 0) | visibleGoalMask(state.board, goal);
    if (mask) state.goalMask = mask;
  }
  recordGoal();
  const changed = () => { state.revision++; };
  const clearCombo = () => { state.combo = 0; state.lastMatchAt = null; };
  function reshuffleIfNeeded(): boolean {
    if (!remaining(state.board) || hasLegalPair(state.board)) return false;
    state.shuffleCount++;
    state.board = shuffleBoard(state.board, runSeed(state.runId, state.stageIndex, state.shuffleCount),
      level.stages[state.stageIndex].board, level.stages[state.stageIndex].witness).board;
    recordGoal();
    state.selected = null;
    state.phase = 'reshuffling';
    state.transitionRemainingMs = RESHUFFLE_MS;
    return true;
  }
  function coveredTiles(board: Board) {
    return board.layout ? board.cells.flatMap((cat, id) => cat !== null && !isExposed(board, id) ? [id] : []) : [];
  }
  function settleRemoval(covered: number[],path?:LinkPath) {
    const priorGoal = state.goalMask;
    // A fallback shuffle can repopulate a slot that was just cleared.
    recordGoal();
    let shuffled = false;
    if (!remaining(state.board)) {
      if (state.stageIndex === level.stages.length - 1) state.phase = 'won';
      else { state.phase = 'transition'; state.transitionRemainingMs = STAGE_TRANSITION_MS; }
    } else shuffled = reshuffleIfNeeded();
    const revealed = shuffled ? [] : covered.filter(id => isExposed(state.board, id));
    if (revealed.length > (state.bestReveal ?? 0)) state.bestReveal = revealed.length;
    changed();
    trackPaw(level,state,path);
    return { shuffled, ...(revealed.length ? { revealed } : {}),
      ...(state.goalMask !== priorGoal ? { goalAdvanced: true as const } : {}) };
  }
  function toolTargets(tool: ToolKind, index: number): number[] {
    const board = state.board;
    const bellCat = level.stages[state.stageIndex].bellCat;
    if (!toolsAvailable || state.toolUsed || state.phase !== 'playing' || !isExposed(board, index) ||
        board.cells[index] === bellCat) return [];
    return tool === 'cat-clear'
      ? board.cells.flatMap((cat, id) => cat === board.cells[index] ? [id] : [])
      : bombTargets(board, index, bellCat);
  }
  return {
    get state() { return state; },
    select(index: number): ActionResult {
      if (state.phase !== 'playing') return { kind: 'ignored' };
      if (index < 0 || index >= state.board.cells.length || state.board.cells[index] === null) {
        if (state.selected === null) return { kind: 'ignored' };
        state.selected = null; changed(); return { kind: 'deselected' };
      }
      if (!isExposed(state.board, index)) return { kind: 'ignored' };
      const cat = state.board.cells[index]!;
      if (state.selected === index) {
        state.selected = null; changed(); return { kind: 'deselected' };
      }
      if (state.selected === null || state.board.cells[state.selected] !== cat) {
        state.selected = index; changed(); return { kind: 'selected', a: index };
      }
      const a = state.selected, path = findPath(state.board, a, index);
      if (!path) return { kind: 'blocked', a, b: index };
      const board = state.board;
      const covered = coveredTiles(board);
      const bellFound = level.stages[state.stageIndex].bellCat === cat;
      removePair(board, a, index);
      state.selected = null;
      state.combo = state.lastMatchAt !== null && state.elapsedMs - state.lastMatchAt <= COMBO_WINDOW_MS
        ? state.combo + 1 : 1;
      state.lastMatchAt = state.elapsedMs;
      state.score += 100 * state.combo;
      state.matchCount++;
      return {
        kind: 'matched', a, b: index, cat, path, ...settleRemoval(covered,path),
        ...(bellFound ? { bellFound: true } : {}),
      };
    },
    toolTargets,
    useTool(tool: ToolKind, index: number): ActionResult {
      const removed = toolTargets(tool, index);
      if (!removed.length) return { kind: 'ignored' };
      const { board } = state;
      const cat = board.cells[index]!;
      const covered = coveredTiles(board);
      for (const id of removed) board.cells[id] = null;
      state.toolUsed = true;
      state.selected = null;
      state.matchCount += removed.length / 2;
      state.score += removed.length * 50;
      return { kind: 'tool', a: index, cat, removed, ...settleRemoval(covered) };
    },
    advance(deltaMs: number): void {
      if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;
      if (state.phase === 'transition' || state.phase === 'reshuffling') {
        const wasTransition = state.phase === 'transition';
        state.transitionRemainingMs = Math.max(0, state.transitionRemainingMs - deltaMs);
        if (state.transitionRemainingMs === 0) {
          if (wasTransition) {
            state.stageIndex++;
            state.board = copyBoard(level.stages[state.stageIndex].board);
            state.selected = null;
            delete state.goalMask;
            delete state.goalRevision;
            recordGoal();
          }
          state.phase = 'playing';
          changed();
        }
        return; // Frame remainder never charges time while switching boards.
      }
      if (state.phase !== 'playing') return;
      const elapsed = state.remainingMs === null ? deltaMs : Math.min(state.remainingMs, deltaMs);
      state.elapsedMs += elapsed;
      if(state.lastMatchAt!==null&&state.elapsedMs-state.lastMatchAt>COMBO_WINDOW_MS)clearCombo();
      if (state.remainingMs !== null) {
        state.remainingMs = Math.max(0, state.remainingMs - elapsed);
        if (state.remainingMs === 0) {
          state.phase = 'timeout'; state.selected = null; clearCombo(); changed();
        }
      }
    },
    hint(): ActionResult {
      if (state.phase !== 'playing' || state.hintsUsed[state.stageIndex]) return { kind: 'ignored' };
      const pairs=legalPairs(state.board);
      if(!pairs.length){
        if(reshuffleIfNeeded())changed();
        return {kind:'ignored'};
      }
      const pair=preferredHint(level,state,pairs);
      state.hintsUsed[state.stageIndex] = true;
      state.selected = null;
      changed();
      return { kind: 'hint', a: pair.a, b: pair.b, path: pair.path };
    },
    pause(): void {
      if (state.phase !== 'playing' && state.phase !== 'transition' && state.phase !== 'reshuffling') return;
      state.pausedFrom = state.phase;
      state.phase = 'paused'; state.selected = null; clearCombo(); changed();
    },
    resume(): void {
      if (state.phase !== 'paused') return;
      state.phase = state.pausedFrom ?? 'playing';
      delete state.pausedFrom;
      changed();
    },
    continueOnce(): boolean {
      if (state.phase !== 'timeout' || state.continued) return false;
      state.continued = true; state.remainingMs = CONTINUE_MS;
      state.phase = 'playing'; state.selected = null; clearCombo(); changed();
      return true;
    },
    snapshot(): RunState { return clone(state); },
  };
}

export function stars(level: LevelDefinition, state: RunState): 0 | 1 | 2 | 3 {
  if (state.phase !== 'won') return 0;
  if (state.continued) return 1;
  if (level.timeLimitMs === null || (state.remainingMs ?? 0) >= level.timeLimitMs * 0.2) return 3;
  return 2;
}

