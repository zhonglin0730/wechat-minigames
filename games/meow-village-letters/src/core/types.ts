// 《喵村来信 · 河湾体验小样》核心领域类型定义
// 严格与 DOM / Canvas / 微信 API 解耦

export type CatId = 'xiaoju' | 'momo';
export type TownId = 'courtyard_edge' | 'riverbend' | 'mistsong';
export type DestinationTownId = 'riverbend' | 'mistsong';
export type TimeMood = 'dawn' | 'day' | 'night';
export type BentoId = 'sesame_riceball' | 'nori_riceball';
export type CharmId = 'umbrella' | 'notebook' | 'kite';
export type TripDurationHours = 0.025 | 2 | 6 | 10;
export type DecorSlot = 'desk' | 'casement' | 'corner' | 'gate' | 'wall' | 'keepsake';
export type BoatHeading = 'casement' | 'door';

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
  tier: 'T1';
  contentVersion: number;
  targetRegion: Cell[];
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
  placements: PlacedPiece[];
  history: PlacedPiece[][];
  moveCount: number;
  usedHint: boolean;
  hintPlacement: PlacedPiece | null;
  submitted: boolean;
  won: boolean;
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
  startAtMs: number;
  midpointAtMs: number;
  returnAtMs: number;
  storyKind: 'prologue' | 'mainline' | 'daily';
  chapterStep: 0 | 1 | 2 | 3;
  dailyIndex: number;
  photoId: string;
  illustrationId: string | null;
  midpointNote: string;
  midpointRead: boolean;
  encounterOffered: boolean;
  settled: boolean;
  replyChoiceId: string | null;
  contentVersion: number;
}

export interface CatStoryState {
  catId: CatId;
  introDone: boolean;
  chapterStep: 0 | 1 | 2 | 3;
  replies: Record<number, string>;
  bookmarkText: string;
  metOtter: boolean;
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
  visitId: string;
  hostCatId: CatId;
  isReplay: boolean;
  heading: BoatHeading | null;
  completed: boolean;
}

export interface AdLedger {
  dayKey: string;
  totalShownToday: number;
  photoShownToday: number;
  paperShownToday: number;
  lastShownAtMs: number;
  tripExtraPhotoClaimed: Record<string, boolean>;
}

export interface SaveState {
  schemaVersion: number;
  contentVersion: number;
  accountId: string;
  accountCreatedAtMs: number;
  activeCatId: CatId | null;
  paperBalance: number;
  tutorialDone: boolean;
  dailySerial: number;
  nextSeq: number;
  lastBag: {
    bentoId: BentoId;
    charmId: CharmId | null;
    townId: DestinationTownId;
    durationHours: 2 | 6 | 10;
  };
  activeTrip: TripRecord | null;
  historyTrips: TripRecord[];
  cats: Record<CatId, CatStoryState>;
  otter: FriendState;
  activeAttempt: AttemptState | null;
  activeVisit: ActiveVisitSession | null;
  dailyMinigame: {
    dayKey: string;
    winPaperEarned: number;
  };
  ownedDecorIds: string[];
  equippedDecor: Partial<Record<DecorSlot, string>>;
  deskPhotoId: string | null;
  ownedPhotoIds: string[];
  ownedIllustrations: string[];
  claims: Record<string, boolean>;
  pendingAdRecovery: Array<{ adEventId: string; slot: 'extra_photo' | 'extra_paper'; tripId?: string }>;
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
