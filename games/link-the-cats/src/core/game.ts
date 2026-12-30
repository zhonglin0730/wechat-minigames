import {styleScore,type Style} from './friends.ts';
import type {Habit} from './orange.ts';
import {rated,skilled,cutStar} from './flair.ts';
import {sealTarget,recordLift} from './precision.ts';
import {weave} from './scroll.ts';
import {eveningAt,eveningHand,protectEvening,shortEvenings} from './evenings.ts';
import {noteTalent} from './orange.ts';
import {pawTask,trackPaw} from './paw.ts';
import {carryLetter,postalRoute} from './post.ts';
import {visitLandmark} from './landmark.ts';
import {playWaypoint} from './waypoint.ts';
import {playOuting} from './outings.ts';
import {relayBonus} from './tempo.ts';
import {completed,craftFor,nextCraft,playCraft,protectedCraftTiles} from './craft.ts';
import {assistCheck,finishPairs} from './finisher.ts';
import type { ActionResult, Board, CatId, LegalPair, LevelDefinition, LinkGame, LinkPath, RunState, StageGoal, ToolKind } from './types.ts';
import { canUnstack, copyBoard, coveredTiles, previewPair, findPath, hasLegalPair, hasLinkFrom, isExposed, puzzleTargets, legalPairs, removePair, shuffleBoard, solve, tileCount } from './board.ts';

export const STAGE_TRANSITION_MS = 800;
export const RESHUFFLE_MS = 500;
export const CONTINUE_MS = 120_000;
export const COMBO_WINDOW_MS = 5_000;
export const RELAY_GRACE_MS=750;
// A green corner selected in time reserves only that tile. No new timer on reselect.
export function relayHeld(s:RunState){
  if(!s.relay||s.selected===null||s.lastMatchAt===null)return false;
  const extra=s.elapsedMs-s.lastMatchAt-COMBO_WINDOW_MS;
  return extra>0&&extra<=RELAY_GRACE_MS&&s.relay.tiles.includes(s.selected);
}
export const RUSH_START_MS=8000;
export const SOLO_AT_MS=7200;
export const EXTRA_POUNCE_MS=1500;
export const GUARD_SCORE=200;
// One final link can finish a slow cast. It never freezes the clock or doubles points.
export function lastChance(s:RunState){
  const r=s.rush;
  return !!r&&r.steps===1&&s.elapsedMs>=r.until&&s.elapsedMs<r.until+EXTRA_POUNCE_MS&&r.until>0;
}
export const RUSH_ROUNDS=2;
export function rushRules(level:LevelDefinition,rounds=0){
  const n=level.number,pairs=level.stages[0].witness.length;
  return {
    skill:n<4?0:n===4?2:rounds?3:6,
    peels:n<5||rounds>=2||level.stages[0].goal?.kind==='dismantle'?0:!rounds&&n<=72?4:2,
    charge:n===1?2:n===2?5:n===3?6:n===4?10:rounds&&pairs>=30?6:pairs<32?12:14,
    perMatch:n===2?2:1,
    finish:n===1?4:n<=3?8:n===4?12:14,
    power:n===1?1:pairs<30?2:3,
    limit:Math.min(Math.floor(pairs/4),pairs<20?3:pairs<30?5:pairs<40?8:11,
      level.stages[0].goal?.theme==='rescue'?level.stages[0].goal.tiles.length:Infinity),
  };
}

// Describe a route, never name the matching tile. The same face can have
// several valid partners. Avoid showing a promise that the last hand can't keep.
export function lastChargeClue(s:RunState,pairs:LegalPair[],rules:ReturnType<typeof rushRules>,
  countReveals=(p:LegalPair)=>previewPair(s.board,p).revealed.length){
  const a=s.selected,board=s.board;
  if(a===null||s.phase!=='playing'||!s.rush||(s.rush.skill??0)+1!==rules.skill||
    tileCount(board)<=rules.finish+2||s.rush.until>s.elapsedMs||s.rush.guard||lastChance(s))return '';
  let bend=false,small=false;
  for(const p of pairs){
    if(p.a!==a&&p.b!==a)continue;
    if(s.relay&&(s.relay.tiles.includes(p.a)||s.relay.tiles.includes(p.b)))return '接上绿角';
    if(p.path.turns===2){bend=true;continue;}
    const opened=countReveals(p);
    if(opened>=3)return '一手揭三张';
    if(opened&&(s.rush.petals??0)%2)small=true;
  }
  return bend?'绕两个弯':small?'再揭一张':'';
}

// Times mark the start of the warning, never the removal itself.
const waves=[[180,3300],[180,2140,4030]];
function specialLine(b:Board,path:LinkPath,revealed:number){
  if(revealed>=4)return 'lift';
  if(!path.turns&&path.length>=3)return 'beam';
  if(path.turns===2&&path.points.some(p=>p.row<0||p.row>=b.rows||p.col<0||p.col>=b.cols))return 'arc';
}
function helpPair(board:Board,level:LevelDefinition,cat:CatId,selected:number|null,focus:CatId|undefined,reserved:number[],keepNext:boolean,preference?:Habit|Style){
  if(tileCount(board)<=(level.number===1?4:6))return;
  const {witness,goal,bellCat}=level.stages[0];
  const protectedIds=new Set(board.puzzle?.groups.flat());
  for(const id of goal?.tiles??[])protectedIds.add(id);
  if(bellCat!==undefined)board.cells.forEach((cat,id)=>{if(cat===bellCat)protectedIds.add(id)});
  const pairs=legalPairs(board);
  if(pairs.length<2)return;
  const habit=typeof preference==='string'?preference:undefined;
  const style=typeof preference==='number'?preference:undefined;
  const free=({a,b}:{a:number;b:number})=>
    (selected===null||board.cells[selected]!==board.cells[a])&&
    !protectedIds.has(a)&&!protectedIds.has(b)&&!reserved.includes(a)&&!reserved.includes(b);
  // After the first pounce, leave a follow-up while the player holds a tile.
  // Several links of the same kind can all disappear in a single strike.
  if(keepNext){
    const other=pairs.find(free);
    if(!other||!pairs.some(p=>board.cells[p.a]!==board.cells[other.a]&&free(p)))return;
  }
  // Prefer a pair from the original solution, keeping the rest of that route intact.
  const intact=witness.every(([a,b])=>board.cells[a]===board.cells[b]);
  const safe=assistCheck(board,intact);
  // A fully exposed kind has no buried partner that might need this face.
  const covered=coveredTiles(board);
  const buried=new Set(covered.map(i=>board.cells[i]));
  const radius=(i:number)=>{
    const {x,y}=board.layout![i];
    return Math.hypot(x+.5-board.cols/2,y+.5-board.rows/2);
  };
  const counts=Array(8).fill(0);
  if(cat===7)for(const {a} of pairs)counts[board.cells[a]!]++;
  const rank=({a,b,path}:LegalPair)=>{
    const u=board.layout![a],v=board.layout![b];
    switch(cat){
      case 1:return Math.max(radius(a),radius(b));
      case 2:return -path.turns;
      case 3:return -Math.abs(u.x-v.x)*2-Math.abs(u.y-v.y);
      case 4:return 20*path.turns-Math.abs(u.x-v.x)-Math.abs(u.y-v.y);
      case 5:return -Math.max(u.y,v.y)*2-Math.abs(u.y-v.y);
      case 6:return -u.z-v.z;
      case 7:return board.cells[a]===focus?-1000:-counts[board.cells[a]!];
      default:return Number(buried.has(board.cells[a]))*3+path.turns;
    }
  };
  pairs.sort((a,b)=>rank(a)-rank(b));
  const candidates:{a:number;b:number}[]=pairs.slice();
  const exposed=cat===2||(style&&cat)?board.cells.flatMap((v,i)=>v!==null&&isExposed(board,i)?[i]:[]):[];
  if(cat===2){
    // Shadow can cross obstacles, but not pry up a buried or locked tile.
    for(const a of exposed)for(const b of exposed){
      if(a<b&&board.cells[a]===board.cells[b]&&!pairs.some(p=>p.a===a&&p.b===b))candidates.unshift({a,b});
    }
  }
  if(style&&cat){
    const prefer=styleScore(board,cat,style,exposed);
    candidates.sort((p,q)=>prefer(q.a,q.b)-prefer(p.a,p.b));
  }
  let best,bestPeel=-1;
  for(const pair of candidates){
    const {a,b}=pair;
    if(!free(pair))continue;
    if(intact&&!witness.some(([x,y])=>x===a&&y===b||x===b&&y===a))continue;
    const after={...board,cells:board.cells.slice()};
    removePair(after,a,b);
    // Leave big peels and puzzle openings to the player.
    const revealed:number[]=[];
    let opensTarget=false;
    for(const i of covered){
      if(isExposed(after,i)){
        if(protectedIds.has(i)){opensTarget=true;break}
        revealed.push(i);
        if(revealed.length>=3)break;
      }
    }
    if(opensTarget||revealed.length>=3)continue;
    // Change only the order of safe ordinary hits. Big peels stay manual.
    const relay=habit==='relay';
    const score=relay?Number(!!revealed.length&&hasLinkFrom(after,revealed)):revealed.length;
    if(score>bestPeel&&safe(after,a)){
      if(style||!habit&&cat!==6||score===(relay?1:2))return pair;
      best=pair;bestPeel=score;
    }
  }
  return best;
}

function clone(state: RunState): RunState {
  return { ...state, ...(state.spark?{spark:{...state.spark}}:{}), board: copyBoard(state.board), hintsUsed: [...state.hintsUsed],
    ...(state.precision?{precision:{...state.precision}}:{}),
    ...(state.relay?{relay:{...state.relay,tiles:[...state.relay.tiles]}}:{}),
    ...(state.tail?{tail:[...state.tail]}:{}),
    ...(state.leaves?{leaves:[...state.leaves]}:{}),
    ...(state.craft?{craft:{...state.craft,...(state.craft.dew?{dew:state.craft.dew.slice()}:{}),
      ...(state.craft.tea?{tea:state.craft.tea.slice()}:{})}}:{}),
    ...(state.rush?{rush:{...state.rush}}:{}) };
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
  const scheduled=n>140?n%4===3:n>=73&&n<=140&&level.id==='journey-'+(n-72)?(run.toolSchedule?cycle.includes((n-73)%12):(n-73)%3===0):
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
  const covered = coveredTiles(board);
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
  const covered=coveredTiles(board);
  const {bellCat:target,goal}=level.stages[state.stageIndex];
  const k=craftFor(level,state),marks=state.craft?.marks??0;
  const targets=puzzleTargets(board);
  const outside=!state.paw&&pawTask(level)==='edge';
  const pending=target!==undefined?board.cells.flatMap((cat,i)=>cat===target?[i]:[]):
    goal?.tiles.filter((_,i)=>!((state.goalMask??0)&(1<<i)))??[];
  const goalWeight=(i:number)=>pending.reduce((sum,id)=>{
    if(id===i)return sum+10;
    const top=board.layout?.[i],lower=board.layout?.[id];
    return sum+Number(!!top&&!!lower&&top.z>lower.z&&Math.abs(top.x-lower.x)<1&&Math.abs(top.y-lower.y)<1);
  },0);
  const ranked=pairs.map(pair=>{
    const {a,b,path}=pair;
    const {next,revealed}=previewPair(board,pair,covered);
    const safe=!remaining(next)||hasLegalPair(next);
    const teaches=teachesRoute(path,board,level.tutorial);
    const hintCraft=k&&!completed(k,marks)&&safe
      ?nextCraft(k,state.craft,next,{...pair,cat:board.cells[a]!,revealed}):undefined;
    const progress=!hintCraft?0:completed(k,hintCraft.marks)?4:hintCraft.marks>marks?3:
      hintCraft.tea?.length||Number(!!hintCraft.dew?.length);
    // Uncovering a new route to a seal matters too. For example, on the
    // windowsill one cover can be removed directly, another revealed in a peel.
    const advance=Number(targets.has(a))+Number(targets.has(b))+goalWeight(a)+goalWeight(b)+
      revealed.reduce((sum,i)=>sum+(pending.includes(i)?4:goalWeight(i)),0)+
      Number(outside&&teachesRoute(path,board,'outside'));
    const selected=state.selected===a||state.selected===b;
    return {pair,safe,selected,bell:board.cells[a]===target,teaches,advance,progress,hintCraft,revealed:revealed.length};
  });
  ranked.sort((a,b)=>Number(b.safe)-Number(a.safe)||Number(b.selected)-Number(a.selected)||Number(b.bell)-Number(a.bell)||
    Number(b.teaches)-Number(a.teaches)||b.advance-a.advance||b.progress-a.progress||b.revealed-a.revealed);
  // Check ranked candidates lazily. Prefer an actual solution in the last five pairs.
  if(board.layout&&ranked.length>1){
    const endgame=tileCount(board)<=10;
    for(const move of ranked){
      if(!move.safe)break;
      const {pair}=move;
      const after={...board,cells:board.cells.slice()};
      removePair(after,pair.a,pair.b);
      if(endgame?solve(after,24).status==='solved':canUnstack(after))return move;
    }
  }
  return ranked[0];
}

/** Snapshots have already been validated at the platform storage boundary. */
export function createGame(level: LevelDefinition, runId: string, snapshot?: RunState): LinkGame {
  const state: RunState = snapshot ? clone(snapshot) : {
    version: 1, levelId: level.id, runId, stageIndex: 0, board: copyBoard(level.stages[0].board),
    phase: 'playing', remainingMs: level.timeLimitMs, elapsedMs: 0, score: 0, combo: 0,
    lastMatchAt: null, hintsUsed: level.stages.map(() => false), continued: false,
    shuffleCount: 0, selected: null, matchCount: 0, transitionRemainingMs: 0, revision: 0,
  };
  if(!snapshot&&level.tripPace)state.tripPace=level.tripPace;
  if(!snapshot&&level.number>=73)state.toolSchedule=1;
  if(!snapshot&&rated(level)){
    state.flair=0;
    if(sealTarget(level.number))state.precision={row:0,peak:0};
    if(level.number%100===0)state.motif=level.number/100-1;
    if(shortEvenings.includes(level.number))state.shortVisit=true;
  }
  const evening=eveningAt(level.number,state);
  if(!snapshot&&state.flair!==undefined&&evening<0)state.cuts=0;
  if(state.bestReveal)state.peakReveal??=state.bestReveal;
  if(state.combo)state.peakCombo??=state.combo;
  const toolsAvailable=toolsInRun(level,state);
  const craft=craftFor(level,snapshot);
  const route=postalRoute(level.number);
  if(!snapshot&&level.number>140&&craft)state.stampKind=craft;
  const rules=rushRules(level);
  const rush=level.stages.length===1&&state.board.layout&&!state.board.hidden
    ?state.rush??{charge:0,until:0,cap:0,steps:0,assists:0}:undefined;
  if(rush&&rush.total===undefined)rush.total=Math.min(rules.limit,rush.assists);
  // Older saves used a 15 s extension cap and a different step counter.
  if(rush&&rush.rounds===undefined&&rush.cap){
    rush.cap=rush.until=Math.min(rush.until,state.elapsedMs+RUSH_START_MS);
    rush.rounds=1;
    rush.steps=0;
  }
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
  let blockedAnchor:number|null=null;
  const changed = () => { state.revision++;blockedAnchor=null; };
  const clearCombo = () => { state.combo = 0; state.lastMatchAt = null; delete state.relay; delete state.tail; };
  // A missed wave and its late finisher share one guard. Never change the timer or the deal.
  function settleGuard(){
    if(rush?.guard==='waiting'&&state.elapsedMs>=rush.until&&!lastChance(state))rush.guard='ready';
  }
  function remainingAssists(){
    const used=rush?.total??0;
    // A rescue can end with a half-full board. Cap against actual hand matches too.
    const limit=goal?.theme==='rescue'?Math.min(rules.limit,Math.floor((state.matchCount-used)/3)):rules.limit;
    return limit-used;
  }
  function waveBudget(){
    const reserve=rush?.rounds===1&&rules.power===3?Math.floor(rules.limit/2):0;
    return Math.min(remainingAssists(),rules.limit-reserve-(rush?.total??0));
  }
  function reshuffleIfNeeded(): boolean {
    if (!remaining(state.board) || hasLegalPair(state.board)) return false;
    state.shuffleCount++;
    delete state.spark;
    delete state.relay;
    state.board = shuffleBoard(state.board, runSeed(state.runId, state.stageIndex, state.shuffleCount),
      level.stages[state.stageIndex].board, level.stages[state.stageIndex].witness).board;
    recordGoal();
    state.selected = null;
    state.phase = 'reshuffling';
    state.transitionRemainingMs = RESHUFFLE_MS;
    return true;
  }
  // 结算统计最终显示的揭牌，金爪章仍按 settleRemoval 原判定。
  function recordReveal(tiles?:number[]){
    if(tiles&&tiles.length>(state.peakReveal??0))state.peakReveal=tiles.length;
  }
  function settleRemoval(covered: number[],path?:LinkPath,chain?:number) {
    const priorGoal = state.goalMask;
    // A fallback shuffle can repopulate a slot that was just cleared.
    recordGoal();
    let shuffled = false;
    if(goal?.theme==='rescue'&&state.goalMask===(1<<goal.tiles.length)-1){
      state.phase='won';delete state.relay;delete state.spark;changed();
      return {shuffled,goalAdvanced:true as const};
    }
    if (!remaining(state.board)) {
      if (state.stageIndex === level.stages.length - 1) state.phase = 'won';
      else { state.phase = 'transition'; state.transitionRemainingMs = STAGE_TRANSITION_MS; }
    }
    let revealed=covered.filter(id=>isExposed(state.board,id));
    // A playable relay is also proof that this board is live. Only test the
    // group, never identify which of the new faces has a route to a partner.
    if(chain!==undefined&&revealed.length&&hasLinkFrom(state.board,revealed)){
      state.relay={tiles:[...revealed],chain};
    }else if(reshuffleIfNeeded()){
      shuffled=true;
      revealed=[];
    }
    if (revealed.length > (state.bestReveal ?? 0)) state.bestReveal = revealed.length;
    changed();
    trackPaw(level,state,path);
    if(!path)recordReveal(revealed);
    return { shuffled, ...(revealed.length ? { revealed } : {}),
      ...(state.goalMask !== priorGoal ? { goalAdvanced: true as const } : {}) };
  }
  // The spark is earned by hand. Reserve it for a hand match, including
  // during a rush. Never fire a second auto attack on a finishing move.
  function reserved(){
    const tiles=protectedCraftTiles(state);
    if(evening>=0)return [...tiles,...protectEvening(evening,state),...(state.spark?[state.spark.tile]:[])];
    return state.spark?[...tiles,state.spark.tile]:tiles;
  }
  function lineReward(result:ActionResult,hot:boolean){
    // Goal boards already have a dedicated seal, hint and protected route.
    if(!rush||state.ignited||level.number<8||level.stages[0].goal||level.stages[0].bellCat!==undefined||state.phase!=='playing'||result.shuffled)return;
    const b=state.board,lit=state.spark,fresh=result.revealed??[];
    const kind=specialLine(b,result.path!,fresh.length);
    if(lit){
      if(lit.tile!==result.a&&lit.tile!==result.b)return;
      delete state.spark;
      state.ignited=true;
      const burst:NonNullable<ActionResult['burst']>={kind:lit.kind,from:lit.tile,combo:kind};
      result.burst=burst;
      state.score+=kind?400:200;
      if(hot||waveBudget()<1||tileCount(b)<20)return;
      // Don't take the freshly revealed follow-up or leave a lone blocked pair.
      // The second special route directs the strike: span, rim or upper layers.
      const shape=kind??lit.kind;
      const pair=helpPair(b,level,shape==='beam'?3:shape==='arc'?1:6,null,undefined,[...reserved(),...fresh],false);
      if(!pair)return;
      const {a,b:end}=pair;
      if(state.relay){
        const after=copyBoard(b);
        removePair(after,a,end);
        if(!hasLinkFrom(after,state.relay.tiles))return;
      }
      const under=coveredTiles(b);
      burst.hit={a,b:end,cat:b.cells[a]!};
      removePair(b,a,end);
      state.matchCount++;rush.total=(rush.total??0)+1;
      result.revealed=[...fresh,...under.filter(i=>isExposed(b,i))];
      return;
    }
    if(!kind||hot||tileCount(b)<24)return;
    const avoid=new Set([...reserved(),...b.puzzle?.groups.flat()??[]]);
    const options=legalPairs(b).flatMap(p=>[p.a,p.b]).filter(i=>!avoid.has(i));
    const tile=options.find(i=>fresh.includes(i))??options[0];
    if(tile!==undefined){state.spark={tile,kind};result.lit=kind;}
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
  let retryAt=0;
  let aim:{a:number;b:number;at:number;cat:CatId}|undefined;
  function catchPair(pair:{a:number;b:number},companion:CatId){
    const board=state.board;
    if(!rush)return;
    const {a,b}=pair,cat=board.cells[a]!,under=coveredTiles(board);
    removePair(board,a,b);
    state.matchCount++;state.score+=100;
    if(companion===7)rush.focus=cat;
    rush.assists++;
    delete rush.guard;
    rush.total=(rush.total??0)+1;
    return {assist:{a,b,cat},revealed:under.filter(i=>isExposed(board,i))};
  }
  // Recompute on impact. Hold back every copy of a selected or hinted cat,
  // including copies the first strike would uncover for the next.
  function finishWave(companion:CatId,full:boolean,cap:number,mastered:boolean,evolved:boolean,way?:Style,protect?:number){
    const board=state.board,under=coveredTiles(board),skip=reserved();
    if(protect!==undefined)board.cells.forEach((kind,i)=>{if(kind===board.cells[protect])skip.push(i);});
    const batch=finishPairs(board,level,companion,Math.min(waveBudget(),cap),rush!.rounds===2&&companion>=6,skip,mastered&&full,evolved&&full,way);
    if(batch.length){
      delete rush!.guard;
      state.matchCount+=batch.length;state.score+=100*batch.length;
      state.finalPairs=(state.finalPairs??0)+batch.length;
      if(full&&state.companionAtStart===companion){
        state.fullHit=true;
        if(companion===0)state.orangeFull=true;
      }
      rush!.total=(rush!.total??0)+batch.length;
    }
    return {finishes:batch,revealed:under.filter(i=>board.cells[i]!==null&&isExposed(board,i))};
  }
  return {
    get state() { return state; },
    rush,
    get aim(){return aim},
    cancelAim(){aim=undefined;},
    assist(companion=state.companionAtStart??0,suggested?:number,habit?:Habit|Style,mastered=false,evolved=false){
      const now=state.elapsedMs;
      if(!rush||state.phase!=='playing'||now>=rush.until){aim=undefined;return}
      if(rush.primed&&rush.steps<(rush.need??5)&&now>=rush.until-RUSH_START_MS+SOLO_AT_MS&&waveBudget()>0){
        aim=undefined;
        if(now<retryAt)return;
        if(legalPairs(state.board).length<2){retryAt=now+200;return}
        const hit=finishWave(companion,true,2,mastered,evolved,typeof habit==='number'?habit:undefined,state.selected??suggested);
        if(!hit.finishes.length){retryAt=now+240;return}
        rush.steps=rush.need??5;
        state.score+=300;
        recordReveal(hit.revealed);changed();
        return {...hit,full:true};
      }
      if(now<retryAt||aim&&now<aim.at+320)return;
      // During a chain, give the next tap priority. A held selection
      // already reserves its entire kind, so other pairs can still fire.
      if(aim&&state.selected===null&&state.lastMatchAt!==null&&now-state.lastMatchAt<380)return;
      const left=remainingAssists();
      // Save the second ordinary strike for the comet / constellation burst.
      if(rush.rounds===2&&companion>=6&&rush.assists>=1){aim=undefined;return}
      // With ten pairs, reserve the second catch for the player's first finisher.
      const power=level.number===2?1:rush.rounds===2?2:rules.power;
      const need=rush.need??5;
      if(left<=0||rush.steps>=need||rush.assists>=power){aim=undefined;return;}
      // Save two catches for the charged volley, including the first round's quota.
      if(rush.primed&&(waveBudget()<=1||rush.assists&&waveBudget()<=2)){aim=undefined;return}
      // After the first dozen revisits, hold the second pounce for a hand
      // link in round two. On voyages both rounds wait, never the finisher.
      const waitForLink=level.number>140||level.number>84&&rush.rounds===2;
      if(waitForLink&&rush.primed&&rush.assists&&rush.steps===0){aim=undefined;return}
      // A slow first link saves the final wave for the player's finishing move.
      if(rush.steps===1&&rush.assists>=2){aim=undefined;return}
      // Leave room for the remaining touches, at least one impact and the last three.
      if(rush.assists&&tileCount(state.board)/2<=4+need-rush.steps){aim=undefined;return}
      const due=power===1?180:waves[power-2][rush.assists];
      if(now<rush.until-RUSH_START_MS+due)return;
      const keepNext=rush.assists>0&&state.selected!==null;
      const pair=helpPair(state.board,level,companion,state.selected??suggested??null,rush.focus,reserved(),keepNext,companion===0||typeof habit==='number'?habit:undefined);
      if(!pair){aim=undefined;retryAt=now+160;return}
      const {a,b}=pair,cat=state.board.cells[a]!;
      if(!aim||aim.a!==a||aim.b!==b||aim.cat!==cat){
        aim={a,b,cat,at:now};
        return;
      }
      aim=undefined;
      retryAt=now+360;
      const hit=catchPair(pair,companion);
      recordReveal(hit?.revealed);
      changed();
      return hit;
    },
    select(index: number,withRush=false,companion=state.companionAtStart??0,mastered=false,lines=false,evolved=false,way?:Style): ActionResult {
      if (state.phase !== 'playing') return { kind: 'ignored' };
      const held=relayHeld(state);
      if (index < 0 || index >= state.board.cells.length || state.board.cells[index] === null) {
        if(held)clearCombo();
        if (state.selected === null) return { kind: 'ignored' };
        state.selected = null; changed(); return { kind: 'deselected' };
      }
      if (!isExposed(state.board, index)) return { kind: 'ignored' };
      const cat = state.board.cells[index]!;
      if(aim?.cat===cat)aim=undefined;
      if(held&&(state.selected===index||state.board.cells[state.selected!]!==cat))clearCombo();
      if (state.selected === index) {
        state.selected = null; changed(); return { kind: 'deselected' };
      }
      if (state.selected === null || state.board.cells[state.selected] !== cat) {
        state.selected = index; changed(); return { kind: 'selected', a: index };
      }
      const a = state.selected, path = findPath(state.board, a, index);
      if (!path) {
        aim=undefined;
        if(held)clearCombo();
        if(state.precision)state.precision.blocked=true;
        // Keep the first choice for a retry. A second blocked attempt starts
        // a new pair at the last tap, even if all four faces are identical.
        if(blockedAnchor===a){
          state.selected=index;changed();
          return {kind:'selected',a:index,switchedAfterBlock:true};
        }
        blockedAnchor=a;
        return {kind:'blocked',a,b:index};
      }
      const board = state.board;
      const covered = coveredTiles(board);
      const bellFound = level.stages[state.stageIndex].bellCat === cat;
      removePair(board, a, index);
      state.selected = null;
      const hot=withRush&&rush&&rush.until>state.elapsedMs;
      const guarded=rush?.guard==='ready';
      if(guarded){state.score+=GUARD_SCORE;delete rush.guard;}
      if(held)delete state.tail;
      state.combo = state.lastMatchAt !== null && (hot||guarded||state.elapsedMs - state.lastMatchAt <= COMBO_WINDOW_MS)
        ? state.combo + 1 : 1;
      state.peakCombo=Math.max(state.peakCombo??0,state.combo);
      state.lastMatchAt = state.elapsedMs;
      state.score += (hot?200:100) * state.combo;
      state.matchCount++;
      // Score the previous face IDs before a deadlock can refill their slots.
      const prior=state.relay;
      const relay=withRush&&prior&&(held||state.combo>1)&&(prior.tiles.includes(a)||prior.tiles.includes(index))?prior.chain+1:0;
      delete state.relay;
      const late=lastChance(state);
      const canRelay=withRush&&rush&&level.number>=4&&!hot&&!late;
      const settled=settleRemoval(covered,path,canRelay?(held?0:relay):undefined);
      const result:ActionResult={kind:'matched',a,b:index,cat,path,...settled,...(bellFound?{bellFound:true}:{})};
      if(guarded)result.guarded=true;
      if(state.flair!==undefined&&((relay&&!held)||(result.revealed?.length??0)>=3))state.flair++;
      if(state.cuts!==undefined&&board.layout&&(result.revealed?.length??0)>=2&&board.layout[a].z!==board.layout[index].z)
        state.cuts=(state.cuts??0)+1;
      if(state.precision)recordLift(state,result.revealed?.length??0);
      if(state.motif!==undefined)weave(state,result);
      if(evening>=0)eveningHand(evening,state,result);
      if(craft)playCraft(craft,state,result);
      if(route)carryLetter(route,state,a,index);
      if(level.number>140){
        visitLandmark(level.number,state,result);
        playWaypoint(level.number,state,result);
        playOuting(level.number,state,result);
      }
      // Only live touches build energy. Solvers and replay witnesses stay manual.
      if(!withRush||!rush||goal?.theme==='rescue'&&state.goalMask===(1<<goal.tiles.length)-1){recordReveal(result.revealed);return result}
      state.rush=rush;
      if(relay){
        const bonus=relayBonus(relay);
        state.score+=bonus;
        state.relayPoints=(state.relayPoints??0)+bonus;
        result.relay=relay;
      }
      if(lines)noteTalent(state,result,companion);
      if(level.number>1&&tileCount(board)<6)(state.tail??=[]).push(cat);
      const now=state.elapsedMs;
      if(late)rush.need=2;
      const need=rush.need??5;
      if((hot||late)&&rules.power>1&&rush.steps<need&&++rush.steps===need){
        result.blast=true;
        if(hot&&(rush.primed||need===5))result.full=true;
        state.score+=500;
        aim=undefined;
        if(!settled.shuffled&&state.phase==='playing'){
          const surge=rush.rounds===2&&companion>=6;
          let cap=need===2?1:2;
          if(result.full){
            if(surge)cap=Math.min(3,4-rush.assists);
            else if(need===5)cap=4;
            else cap=rules.limit<=3||rush.assists>=2?2:3;
          }
          const hit=finishWave(companion,!!result.full,cap,mastered,evolved,way);
          result.finishes=hit.finishes;
          result.revealed=[...(result.revealed??[]),...hit.revealed].filter(i=>board.cells[i]!==null);
        }
      }
      // Replay tools opt in separately so a recorded rush route can be compared unchanged.
      if(lines||state.spark)lineReward(result,!!hot||late||!!guarded);
      if(state.phase!=='playing')delete state.spark;
      if(late)settleGuard();
      recordReveal(result.revealed);
      if(settled.shuffled||!remaining(board)||rules.limit>0&&(rush.total??0)>=rules.limit)return result;
      if(!hot&&!late){
        // Leave room for a protected goal to delay the first assist by a move.
        if((rush.rounds??0)>=RUSH_ROUNDS||tileCount(board)<=rules.finish)return result;
        // Keep the five-paw threshold (including saves at four). A peel in
        // the second lesson now leaves room for a pounce and a finisher.
        const peel=(settled.revealed?.length??0)>=3;
        rush.charge+=rules.perMatch+Number(peel);
        const {skill,charge,peels}=rushRules(level,rush.rounds);
        // A steady opening can prime the first cast without chasing green corners.
        // Later casts still reward planning a route through the exposed cards.
        const steady=level.number>=5&&!rush.rounds&&state.combo%3===0;
        if(goal?.kind==='dismantle'&&(goal.tiles.includes(a)||goal.tiles.includes(index))&&(rush.skill??0)<skill)result.starCharge=true;
        let gain=!!relay||path.turns===2||peel||steady||!!result.starCharge;
        // Small, deliberate peels can bridge a broken combo. Never change the combo,
        // paw timer, or earn twice for the same hand. The second cast gets at most one pip.
        const small=settled.revealed?.length??0;
        if(!gain&&small&&(!rush.rounds||rush.petals||small>=2&&state.combo<3)&&(rush.skill??0)<skill&&(rush.petals??0)<peels){
          rush.petals=(rush.petals??0)+1;
          gain=rush.petals%2===0;
        }
        if(skill&&gain)rush.skill=Math.min(skill,(rush.skill??0)+1);
        const opening=!rush.rounds&&level.number>=4&&level.number<=6&&tileCount(board)<=18;
        if(opening||rush.charge>=charge){
          rush.charge=rush.steps=rush.assists=0;
          rush.need=level.number===4?3:Math.max(2,Math.min(5,tileCount(board)/2-7));
          if(skill&&rush.skill===skill)rush.primed=true;
          delete rush.skill;delete rush.petals;
          aim=undefined;retryAt=0;
          delete rush.focus;
          rush.rounds=(rush.rounds??0)+1;
          if(rules.power>1)rush.guard='waiting';
          rush.cap=rush.until=now+RUSH_START_MS;result.frenzy=true;
          if(lines&&companion===7)noteTalent(state,result,companion);
          delete state.relay;
        }
      }
      return result;
    },
    toolTargets,
    useTool(tool: ToolKind, index: number): ActionResult {
      aim=undefined;
      const removed = toolTargets(tool, index);
      if (!removed.length) return { kind: 'ignored' };
      const { board } = state;
      const cat = board.cells[index]!;
      const covered = coveredTiles(board);
      for (const id of removed) board.cells[id] = null;
      if(state.spark&&removed.includes(state.spark.tile))delete state.spark;
      state.toolUsed = true;
      if(relayHeld(state))clearCombo();
      delete state.relay;
      delete state.tail;
      state.selected = null;
      state.matchCount += removed.length / 2;
      state.score += removed.length * 50;
      const settled=settleRemoval(covered);
      if(state.craft){
        if(state.craft.dew)state.craft.dew=settled.shuffled?[]:state.craft.dew.filter(i=>!removed.includes(i));
        if(state.craft.tea)delete state.craft.tea;
      }
      return { kind: 'tool', a: index, cat, removed, ...settled };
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
      const frozen=Math.min(deltaMs,Math.max(0,(rush?.until??0)-state.elapsedMs));
      const elapsed = state.remainingMs === null ? deltaMs : Math.min(state.remainingMs+frozen, deltaMs);
      state.elapsedMs += elapsed;
      if(rush?.primed&&state.elapsedMs>=rush.until)delete rush.primed;
      if(rush&&rush.until>state.elapsedMs&&rush.steps<(rush.need??5)){
        const left=rush.until-state.elapsedMs;
        if(left<=(rush.primed?3200:2600)&&rush.steps<2)rush.need=2;
        else if(left<=3200&&rush.steps<3)rush.need=Math.min(3,rush.need??5);
        else if(left<=1500&&rush.steps===3)rush.need=Math.min(4,rush.need??5);
      }
      settleGuard();
      if(!rush?.guard&&state.elapsedMs>=(rush?.until??0)&&state.lastMatchAt!==null&&state.elapsedMs-state.lastMatchAt>COMBO_WINDOW_MS&&!relayHeld(state))clearCombo();
      if (state.remainingMs !== null) {
        state.remainingMs = Math.max(0, state.remainingMs - (elapsed-frozen));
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
      const {pair,hintCraft,selected}=preferredHint(level,state,pairs);
      // The hint hides any old warning. Require a fresh one before striking.
      aim=undefined;
      state.hintsUsed[state.stageIndex] = true;
      if(!selected){
        if(relayHeld(state))clearCombo();
        state.selected = null;
      }
      changed();
      return {kind:'hint',...pair,...(hintCraft?{hintCraft}:{})};
    },
    pause(): void {
      aim=undefined;
      if (state.phase !== 'playing' && state.phase !== 'transition' && state.phase !== 'reshuffling') return;
      state.pausedFrom = state.phase;
      state.phase = 'paused'; state.selected = null;
      if(!rush?.guard&&(rush?.until??0)<=state.elapsedMs)clearCombo();
      changed();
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
  if (level.timeLimitMs === null || (state.remainingMs ?? 0) >= level.timeLimitMs * 0.2&&skilled(level,state)||cutStar(level,state)) return 3;
  return 2;
}

