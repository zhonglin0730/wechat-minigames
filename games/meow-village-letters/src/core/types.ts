// 《喵村来信 · 商业验证版》核心领域类型定义
// 严格与 DOM / Canvas / 微信 API 解耦

export type CatId =
  | 'xiaoju'
  | 'huahua'
  | 'momo'
  | 'ali'
  | 'tuantuan'
  | 'diandian'
  | 'yindou'
  | 'nuonuo';

export type DestinationTownId =
  | 'riverbend'
  | 'mistsong'
  | 'wheatfield'
  | 'bambooshade'
  | 'breezeport'
  | 'starhill';

export type TownId = 'courtyard_edge' | DestinationTownId;
export type FriendId = 'otter' | 'rabbit' | 'bamboorat' | 'fox' | 'raccoon' | 'deer';
export type MinigameTheme = 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star';
export type TimeMood = 'dawn' | 'day' | 'night';
export type {
  BeijingClockParts,
  HourlyWeatherPoint,
  PeriodMeta,
  RealTimePeriod,
  WeatherEcoBonusItem,
  WeatherEcoBonuses,
  WeatherKind,
  WeatherSnapshot,
} from './weather.ts';
export type BentoId = 'sesame_riceball' | 'nori_riceball';
export type CharmId = 'umbrella' | 'notebook' | 'kite';
export type TripDurationHours = 0.025 | 0.05 | 0.5 | 2 | 3 | 6 | 10;
export type DecorSlot = 'desk' | 'casement' | 'corner' | 'gate' | 'wall' | 'keepsake';
export type BoatHeading = 'casement' | 'door';
export type AdSlot =
  | 'trip_speedup'
  | 'puzzle_assist'
  | 'bag_broth'
  | 'extra_photo'
  | 'extra_paper'
  | 'stall_bell'
  | 'fishing_bait'
  | 'pot_double'
  | 'island_ticket'
  | 'island_speedboat'
  | 'stamina_tea';
export type BondQuestStatus = 'locked' | 'clue_found' | 'act1_done' | 'act2_cleared' | 'recruited';

export interface StallSlotState {
  itemId: string | null;
  soldCoins: number;
  buyerName: string | null;
}

export interface ExpeditionReport {
  id: string;
  storyId: string;
  townId: DestinationTownId;
  townName: string;
  catId: CatId;
  title: string;
  moodTag: string;
  storyText: string;
  toolBonusLine?: string;
  staminaSpent: number;
  loot: Array<{ itemId: string; qty: number }>;
  coinsGained: number;
  paperGained: number;
  isNewStory: boolean;
  discoveredBondCatId?: CatId;
  ts: number;
}

export interface NpcBondRecord {
  affinity: number;
  talkedDayKey: string;
  giftedDayKey: string;
  giftedCountToday: number;
  chatCursor: number;
  claimedLv2: boolean;
  claimedLv3: boolean;
  lastReaction: string | null;
}

export interface OpenWorldState {
  islands?: import('./islands.ts').IslandState;
  fieldwork: import('./fieldwork.ts').FieldworkState;
  neighbors?: import('./neighbors.ts').NeighborLife;
  coins: number;
  stamina: number;
  maxStamina: number;
  bagCapacity: number;
  rodLevel: 1 | 2;
  bridgeRepaired: boolean;
  ownedTools: Array<'fishing_rod' | 'umbrella' | 'lantern' | 'kite' | 'notebook'>;
  inventory: Record<string, number>;
  discoveredRecipes: string[];
  exploredSecrets: string[];
  townExploreCounts: Record<DestinationTownId, number>;
  completedSideQuests: string[];
  claimedMainQuests: string[];
  stallSlots: [StallSlotState, StallSlotState, StallSlotState, StallSlotState];
  stallPendingCoins: number;
  totalStallSoldCount: number;
  totalDishesCooked: number;
  totalExpeditions: number;
  discoveredStories: string[];
  storyDiscoverers?: Record<string,CatId>;
  lastExpedition: ExpeditionReport | null;
  npcs: Record<string, NpcBondRecord>;
  visitingCourtyardNpcId: string;
  courtyardVisitorGiftClaimedDayKey: string;
  marketHotDayKey: string;
  marketHotTownId: DestinationTownId;
  aliFreeGatherDayKey: string;
  aliFreeGatherUsed: number;
  fishingBuffCharges: number;
  doubleCookCharge: boolean;
}

export interface Cell {
  r: number;
  c: number;
}

export interface PuzzlePieceSpec {
  id: string;
  name: string;
  colorHex: string;
  edgeHex: string;
  craftIconIndex?: number;
  baseShape: Cell[];
  canRotate: boolean;
}

export interface PlacementPuzzle {
  id: string;
  title: string;
  tier: 'T1' | 'T2';
  contentVersion: number;
  targetRegion: Cell[];
  blocked?: Cell[];
  pieces: [PuzzlePieceSpec, PuzzlePieceSpec, PuzzlePieceSpec];
}

export interface PlacedPiece {
  pieceId: string;
  rotation: 0 | 1 | 2 | 3;
  anchor: Cell;
}

export interface AttemptState {
  attemptId: string;
  puzzleId: string;
  catId: CatId;
  isReplay: boolean;
  tripId: string | null;
  bondCatId?: CatId | null;
  placements: PlacedPiece[];
  history: PlacedPiece[][];
  moveCount: number;
  usedHint: boolean;
  usedAdAssist?: boolean;
  hintPlacement: PlacedPiece | null;
  submitted: boolean;
  won: boolean;
  feedbackText: string;
}

export interface LanternDesignSpec {
  id: string;
  name: string;
  shape: 'round' | 'tall' | 'gourd' | 'hex' | 'lotus' | 'diamond';
  pattern: 'stripe' | 'plum' | 'wave' | 'star' | 'check' | 'leaf';
  bodyHex: string;
  accentHex: string;
}

export interface MemoryPuzzle {
  id: string;
  title: string;
  theme: 'mistsong_lantern';
  tier: 'T1' | 'T2';
  contentVersion: number;
  targetItemIds: string[];
  positions: number[];
  options: [string, string, string, string, string, string];
  displayMs: number;
  replayBudget: number;
}

export interface MemoryAttemptState {
  attemptId: string;
  puzzleId: string;
  catId: CatId;
  isReplay: boolean;
  tripId: string | null;
  bondCatId?: CatId | null;
  revealedRemainingMs: number;
  masked: boolean;
  replaysRemaining: number;
  usedAdAssist?: boolean;
  slots: Array<string | null>;
  selectedOptionId: string | null;
  submitted: boolean;
  won: boolean;
  feedbackText: string;
}

export interface StarGraphSpec {
  nodes: Array<{ x: number; y: number }>;
  edges: Array<[number, number]>;
}

export interface ObservationRound {
  target: StarGraphSpec;
  options: [StarGraphSpec, StarGraphSpec, StarGraphSpec, StarGraphSpec, StarGraphSpec, StarGraphSpec];
  correctIndex: number;
}

export interface ObservationPuzzle {
  id: string;
  title: string;
  theme: 'starhill_star';
  tier: 'T1' | 'T2';
  contentVersion: number;
  rounds: [ObservationRound, ObservationRound, ObservationRound];
}

export interface ObserveAttemptState {
  attemptId: string;
  puzzleId: string;
  catId: CatId;
  isReplay: boolean;
  tripId: string | null;
  bondCatId?: CatId | null;
  roundIndex: 0 | 1 | 2;
  chosenOptionIndices: [number | null, number | null, number | null];
  usedAdAssist?: boolean;
  assistedRoundIndices?: number[];
  submitted: boolean;
  won: boolean;
  correctCount: number;
  feedbackText: string;
}

export interface TripRecord {
  tripId: string;
  catId: CatId;
  townId: TownId;
  bentoId: BentoId;
  charmId: CharmId | null;
  durationHours: TripDurationHours;
  basePaperReward: number;
  brothBonusPaper?: number;
  speedupUsedCount?: number;
  startAtMs: number;
  midpointAtMs: number;
  returnAtMs: number;
  storyKind: 'prologue' | 'mainline' | 'daily';
  chapterNumber?: 1 | 2 | 3 | 4 | 5;
  chapterStep: 0 | 1 | 2 | 3;
  dailyIndex: number;
  photoId: string;
  illustrationId: string | null;
  endingKeepsakeId?: string | null;
  midpointNote: string;
  midpointRead: boolean;
  encounterOffered: boolean;
  settled: boolean;
  replyChoiceId: string | null;
  contentVersion: number;
}

export interface CatBondState {
  catId: CatId;
  status: BondQuestStatus;
  chosenAct1OptionId: string | null;
}

export interface DailyCommissionState {
  dayKey: string;
  townId: DestinationTownId;
  theme: MinigameTheme;
  completed: boolean;
  claimed: boolean;
  bonusPaper: number;
}

export interface CatStoryState {
  catId: CatId;
  introDone: boolean;
  chapter: 1 | 2 | 3 | 4 | 5;
  chapterStep: 0 | 1 | 2 | 3;
  endingClaimed: boolean;
  replies: Record<string, string>;
  bookmarkText: string;
  metOtter: boolean;
  metFriends: Partial<Record<FriendId, boolean>>;
}

export interface FriendState {
  visitedTripIds: string[];
  completedAttempts: number;
  hasWon: boolean;
  firstGiftClaimed: boolean;
  familiarUnlocked: boolean;
  firstVisitCompleted: boolean;
  chosenHeading: BoatHeading | null;
  hostCatId: CatId | null;
  visitDateStr: string | null;
}

export interface ActiveVisitSession {
  friendId: FriendId;
  visitId: string;
  hostCatId: CatId;
  isReplay: boolean;
  heading: BoatHeading | null;
  completed: boolean;
}

export interface AdLedger {
  dayKey: string;
  totalShownToday: number;
  speedupShownToday: number;
  assistShownToday: number;
  brothShownToday: number;
  photoShownToday: number;
  paperShownToday: number;
  lastShownAtMs: number;
  nextTripBrothPrepared: boolean;
  tripExtraPhotoClaimed: Record<string, boolean>;
}

export interface SaveState {
  roaming?: import('./roaming.ts').RoamingState;
  schemaVersion: number;
  contentVersion: number;
  accountId: string;
  accountCreatedAtMs: number;
  activeCatId: CatId | null;
  recruitedCatIds: CatId[];
  bondQuests: Record<CatId, CatBondState>;
  paperBalance: number;
  tutorialDone: boolean;
  dailySerial: number;
  nextSeq: number;
  lastBag: {
    bentoId: BentoId;
    charmId: CharmId | null;
    townId: DestinationTownId;
    durationHours: 0.05 | 0.5 | 2 | 3 | 6 | 10;
  };
  activeTrip: TripRecord | null;
  historyTrips: TripRecord[];
  cats: Record<CatId, CatStoryState>;
  otter: FriendState;
  friends: Record<FriendId, FriendState>;
  activeAttempt: AttemptState | null;
  activeMemoryAttempt: MemoryAttemptState | null;
  activeObserveAttempt: ObserveAttemptState | null;
  activeVisit: ActiveVisitSession | null;
  dailyMinigame: {
    dayKey: string;
    winPaperEarned: number;
  };
  dailyCommission: DailyCommissionState;
  postmanStamps: number;
  world: OpenWorldState;
  ownedDecorIds: string[];
  polishedDecorIds: string[];
  equippedDecor: Partial<Record<DecorSlot, string>>;
  deskPhotoId: string | null;
  ownedPhotoIds: string[];
  ownedIllustrations: string[];
  claims: Record<string, boolean>;
  pendingAdRecovery: Array<{ adEventId: string; slot: AdSlot; tripId?: string }>;
  ads: AdLedger;
  telemetryQueue: Array<{ event: string; props: Record<string, string | number | boolean>; ts: number }>;
  settings: {
    muted: boolean;
    bgmMuted: boolean;
    reducedMotion: boolean;
    mood: TimeMood;
    bypassFirstDayAdGuard?: boolean;
  };
}

export interface ClockPort {
  nowMs(): number;
}

export function toBeijingDayKey(epochMs: number): string {
  // 服务器北京时间 (UTC+8) 自然日
  const bjt = new Date(epochMs + 8 * 3600 * 1000);
  const y = bjt.getUTCFullYear();
  const m = String(bjt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(bjt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
