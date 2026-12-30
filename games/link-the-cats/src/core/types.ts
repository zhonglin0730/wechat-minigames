export type CatId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type ToolKind = 'bomb' | 'cat-clear';
export interface Point { row: number; col: number }
export interface TilePlacement { x: number; y: number; z: number }
export interface Puzzle {
  kind:'yarn'|'bag'|'sleep'|'relay';
  /** The first slot is affected. The rest are the removable fasteners or neighbours. */
  groups:number[][];
}
export interface Board {
  puzzle?:Puzzle;
  cols: number; rows: number; cells: (CatId | null)[];
  /** One hidden stack per cell, ordered bottom to top; the next tile is pop(). */
  hidden?: CatId[][];
  /** Fixed tile IDs, bottom layer first. Coordinates are cell-sized top-left positions. */
  layout?: TilePlacement[];
}
export interface LinkPath { points: Point[]; turns: number; length: number }
export interface LegalPair { a: number; b: number; path: LinkPath }
export interface StageGoal {
  kind: 'reveal' | 'collect' | 'dismantle';
  /** Visual identity only; progression follows kind. */
  theme?: 'lamp' | 'nap' | 'rescue';
  tiles: number[];
  /** Tile IDs in the original goal, used to resume runs saved before revision 1. */
  previousTiles?: number[];
}
export interface StageDefinition {
  id: string; board: Board; witness: [number, number][];
  label?: string;
  /** A cat kind that appears exactly twice in this stage. */
  bellCat?: CatId;
  goal?: StageGoal;
}
export interface LevelDefinition {
  tripPace?:1;
  id: string; number: number; label: string; chapter: number;
  timeLimitMs: number | null; stages: StageDefinition[];
  tutorial?: 'straight' | 'bend' | 'outside';
}
export type Phase = 'playing' | 'paused' | 'transition' | 'reshuffling' | 'timeout' | 'won';
export interface RunState {
  tripPace?:1;
  /** Hand-made pairs on different layers exposing at least two faces. */
  cuts?:number;
  /** Only direct lifts count toward the optional seal. */
  precision?:{row:number;peak:number;blocked?:true};
  /** Ten chapter tableaux, or the current route on a post-campaign replay. */
  motif?:number;
  thread?:number;
  version: 1; levelId: string; runId: string; stageIndex: number; board: Board;
  phase: Phase; pausedFrom?: 'playing' | 'transition' | 'reshuffling';
  remainingMs: number | null; elapsedMs: number; score: number; combo: number;
  lastMatchAt: number | null; hintsUsed: boolean[]; continued: boolean;
  shuffleCount: number; selected: number | null; matchCount: number;
  transitionRemainingMs: number; revision: number;
  rush?: Rush;
  /** Only faces exposed by the previous hand, never a promise that a route exists. */
  relay?: { tiles:number[]; chain:number };
  relayPoints?: number;
  /** Consecutive hand matches in the last three pairs, in play order. */
  tail?: CatId[];
  /** Absent on the original single-theme travel boards. */
  stampKind?:number;
  /** Manual postal steps. The outward leg is safe after step three. */
  post?:number;
  /** Only manual matches count for a station's keepsake. */
  landmark?:number;
  /** Station catch order, advanced by hand only (5, 10 and 15). */
  waypoint?:number;
  /** Optional station outing. Primitive fields keep snapshots isolated. */
  outing?:number;
  /** Manual relays or reveals of three or more. Absent on pre-rating saves. */
  flair?:number;
  /** Evening route step, or guest mask at the homecoming. */
  shortVisit?:true;
  evening?:number;
  leaves?:number[];
  outingCat?:CatId;
  outingTime?:number;
  hideTries?:number;
  craft?: {marks:number; dew?:number[]; tea?:CatId[]};
  /** Largest number of tiles unlocked by a single move in this run. */
  bestReveal?: number;
  peakReveal?: number;
  peakCombo?: number;
  finalPairs?: number;
  orangeFull?: true;
  talent?:true;
  fullHit?:true;
  spark?: {tile:number; kind:LineKind};
  ignited?: true;
  /** Achieved targets, one bit per position in the current stage goal. */
  goalMask?: number;
  goalRevision?: 1;
  /** The shared board-tool charge has been spent in this run. */
  toolUsed?: true;
  toolSchedule?:1;
  paw?:true;
  edges?:number;
  /** Opened through Today's Review after completing the main campaign. */
  dailyReview?: true;
  /** Companion captured when starting; absent in older runs. */
  companionAtStart?: CatId;
  /** The platform chooses the matching historical flat level for this run. */
  originalClock?: true;
  legacyFlat?: true;
  /** The platform supplies the historical same-cell stack level for this run. */
  legacyPile?: true;
  /** The platform supplies the historical level 12 without a bell pair. */
  legacyBell?: true;
  /** The platform supplies the historical level 8. */
  legacyRhythm?: true;
  /** Resume using the offset catalog shipped before the difficulty rollout. */
  legacyOffset?: true;
  /** Resume using the balanced multi-stage catalog shipped before the single-board pilots. */
  legacyBalanced?: true;
}
export type LineKind='beam'|'arc'|'lift';
export interface ActionResult {
  lit?:LineKind;
  burst?:{from:number;kind:LineKind;combo?:LineKind;hit?:{a:number;b:number;cat:CatId}};
  kind: 'selected' | 'deselected' | 'blocked' | 'matched' | 'hint' | 'tool' | 'ignored';
  switchedAfterBlock?: true;
  a?: number; b?: number; cat?: CatId; path?: LinkPath; shuffled?: boolean;
  revealed?: number[];
  relay?: number;
  removed?: number[];
  bellFound?: boolean;
  goalAdvanced?: true;
  assist?: {a:number;b:number;cat:CatId};
  blast?: boolean;
  full?: true;
  finishes?: {a:number;b:number;cat:CatId}[];
  frenzy?: boolean;
  starCharge?: true;
  guarded?: true;
  craftStep?: true;
  hintCraft?: RunState['craft'];
  crafted?: true;
}
export interface Rush {
  charge:number; until:number; cap:number; steps:number; need?:number; assists:number;
  total?:number; rounds?:number; focus?:CatId; guard?:'waiting'|'ready';
  /** A charged companion can finish independently if the player is still searching. */
  skill?:number; primed?:true;
  /** Small reveals that didn't already earn a charge, limited to the first rush. */
  petals?:number;
}
export interface LinkGame {
  readonly state: RunState;
  readonly rush?: Rush;
  readonly aim?: {a:number;b:number;at:number;cat:CatId};
  select(index: number, withRush?:boolean, companion?:CatId,mastered?:boolean,lines?:boolean,evolved?:boolean,way?:import('./friends.ts').Style): ActionResult;
  assist(companion?:CatId, suggested?:number,habit?:import('./orange.ts').Habit|import('./friends.ts').Style,mastered?:boolean,evolved?:boolean): Pick<ActionResult,'assist'|'revealed'|'finishes'|'full'>|undefined;
  cancelAim(): void;
  toolTargets(tool: ToolKind, index: number): number[];
  useTool(tool: ToolKind, index: number): ActionResult;
  advance(deltaMs: number): void;
  hint(): ActionResult;
  pause(): void;
  resume(): void;
  continueOnce(): boolean;
  snapshot(): RunState;
}

