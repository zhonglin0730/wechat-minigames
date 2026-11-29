// 《喵村来信 · 商业验证版》核心游戏引擎（纯 TS，零平台引用）
import { donateSpecimen, MEALS, mealKinds, newFieldwork, recordSpecimen, touchSecret } from './fieldwork.ts';
import {
  ALL_PHOTOS,
  BENTO_CATALOG,
  CAT_BOND_INSTANCES,
  CAT_PROFILES,
  CHARM_CATALOG,
  CONTENT_VERSION,
  DECOR_CATALOG,
  FRIENDS_CATALOG,
  FULL_CAT_ROSTER,
  ILLUSTRATIONS,
  PROLOGUE_PHOTO,
  RIVERBEND_PHOTOS,
  TOWN_PHOTOS_BY_ID,
} from '../content/catalog.ts';
import {
  BAG_UPGRADE_TIERS,
  EXPEDITION_STORIES_CATALOG,
  ITEMS_CATALOG,
  MAIN_QUEST_STAGES,
  OPEN_TOWNS_CONFIG,
  SIDE_QUESTS_CATALOG,
  TOOLS_CATALOG,
  matchCookingRecipe,
  type ToolId,
  type WeightedDrop,
} from '../content/open-world.ts';
import {
  ALL_NPC_IDS,
  NPC_RESIDENTS_CATALOG,
  TOWN_NPCS_BY_ID,
  type NpcId,
} from '../content/npcs.ts';
import {
  FRIEND_DIALOGUES,
  MEMORY_DIALOGUES,
  OBSERVE_DIALOGUES,
  OTTER_DIALOGUES,
  PROLOGUE_SCRIPTS,
  TOWN_DAILY_LETTERS,
  getMainlineChapterScripts,
  type ReplyOption,
} from '../content/letters.ts';
import {
  MISTSONG_MEMORY_PUZZLES,
  RIVERBEND_BOAT_PUZZLES,
  STARHILL_OBSERVE_PUZZLES,
} from '../content/puzzles.ts';
import { findHintForAttempt, isPlacementValid, isWinningPlacement, solvePlacementPuzzle } from './solver.ts';
import { claimRoamGift } from './roaming.ts';
import { ISLANDS, ISLAND_TICKET_PRICE, beginIslandVisit, islandForecast, newIslandState, type IslandFind } from './islands.ts';
import {
  buildHangzhouFallbackWeather,
  buildWeatherPeriodNpcGreeting,
  getBeijingClockParts,
  getWeatherEcoBonuses,
  periodToLegacyMood,
  resolveRealTimePeriod,
  type BeijingClockParts,
  type RealTimePeriod,
  type WeatherEcoBonuses,
  type WeatherSnapshot,
} from './weather.ts';
import {
  toBeijingDayKey,
  type AdSlot,
  type AttemptState,
  type BentoId,
  type BoatHeading,
  type CatBondState,
  type CatId,
  type CatStoryState,
  type CharmId,
  type ClockPort,
  type DailyCommissionState,
  type DestinationTownId,
  type ExpeditionReport,
  type FriendId,
  type FriendState,
  type MemoryAttemptState,
  type MemoryPuzzle,
  type NpcBondRecord,
  type ObserveAttemptState,
  type ObservationPuzzle,
  type OpenWorldState,
  type PlacedPiece,
  type PlacementPuzzle,
  type SaveState,
  type TimeMood,
  type TripDurationHours,
  type TripRecord,
} from './types.ts';

export const SCHEMA_VERSION = 4;
export const DAILY_MINIGAME_PAPER_CAP = 20;
export const WIN_MINIGAME_PAPER = 10;
export const AD_EXTRA_PAPER = 35;
export const AD_ONBOARDING_GUARD_MS = 15 * 60 * 1000;
export const AD_COOLDOWN_MS = 90 * 1000;
export const AD_DAILY_TOTAL_CAP = 6;
export const BOND_COMPLETE_PAPER = 25;
export const DECOR_POLISH_COST = 60;
export const COMMISSION_REWARD_PAPER = 25;

const DURATION_PAPER: Record<TripDurationHours, number> = {
  0.025: 20, // 村口 90 秒序章试走（一次性教学 20 彩纸）
  0.05: 20,  // 3 分钟快船漫步
  0.5: 45,   // 30 分钟邻镇慢逛
  2: 20,
  3: 80,     // 3 小时远镇采风
  6: 60,
  10: 100,
};

function pickMarketHotTown(dayKey: string): DestinationTownId {
  const towns: DestinationTownId[] = ['riverbend', 'wheatfield', 'bambooshade', 'mistsong', 'breezeport', 'starhill'];
  let h = 7;
  for (let i = 0; i < dayKey.length; i++) {
    h = (h * 33 + dayKey.charCodeAt(i)) >>> 0;
  }
  return towns[h % towns.length];
}

function pickDailyVisitingNpcId(dayKey: string): NpcId {
  let h = 19;
  for (let i = 0; i < dayKey.length; i++) {
    h = (h * 37 + dayKey.charCodeAt(i)) >>> 0;
  }
  return ALL_NPC_IDS[h % ALL_NPC_IDS.length];
}

function makeFreshNpcBondRecord(): NpcBondRecord {
  return {
    affinity: 0,
    talkedDayKey: '',
    giftedDayKey: '',
    giftedCountToday: 0,
    chatCursor: 0,
    claimedLv2: false,
    claimedLv3: false,
    lastReaction: null,
  };
}

export function createInitialOpenWorldState(dayKey: string): OpenWorldState {
  const npcs: Record<string, NpcBondRecord> = {};
  for (const nid of ALL_NPC_IDS) {
    npcs[nid] = makeFreshNpcBondRecord();
  }
  return {
    fieldwork: newFieldwork(),
    coins: 60,
    stamina: 10,
    maxStamina: 10,
    bagCapacity: 8,
    rodLevel: 1,
    bridgeRepaired: false,
    ownedTools: ['fishing_rod', 'umbrella'],
    inventory: {
      wheat_flour: 2,
      river_scallion: 2,
    },
    discoveredRecipes: [],
    exploredSecrets: [],
    townExploreCounts: {
      riverbend: 0,
      wheatfield: 0,
      bambooshade: 0,
      mistsong: 0,
      breezeport: 0,
      starhill: 0,
    },
    completedSideQuests: [],
    claimedMainQuests: [],
    stallSlots: [
      { itemId: null, soldCoins: 0, buyerName: null },
      { itemId: null, soldCoins: 0, buyerName: null },
      { itemId: null, soldCoins: 0, buyerName: null },
      { itemId: null, soldCoins: 0, buyerName: null },
    ],
    stallPendingCoins: 0,
    totalStallSoldCount: 0,
    totalDishesCooked: 0,
    totalExpeditions: 0,
    discoveredStories: [],
    lastExpedition: null,
    npcs,
    visitingCourtyardNpcId: pickDailyVisitingNpcId(dayKey),
    courtyardVisitorGiftClaimedDayKey: '',
    marketHotDayKey: dayKey,
    marketHotTownId: pickMarketHotTown(dayKey),
    aliFreeGatherDayKey: dayKey,
    aliFreeGatherUsed: 0,
    fishingBuffCharges: 0,
    doubleCookCharge: false,
  };
}

const TOWN_TO_FRIEND: Record<DestinationTownId, FriendId> = {
  riverbend: 'otter',
  mistsong: 'fox',
  wheatfield: 'rabbit',
  bambooshade: 'bamboorat',
  breezeport: 'raccoon',
  starhill: 'deer',
};

const TOWN_NAMES: Record<DestinationTownId, string> = {
  riverbend: '河湾镇',
  mistsong: '雾松镇',
  wheatfield: '麦穗镇',
  bambooshade: '竹影镇',
  breezeport: '晚风港',
  starhill: '星坡镇',
};

export interface ActionResult {
  ok: boolean;
  reason?: string;
  message?: string;
}

function makeFreshFriendState(): FriendState {
  return {
    visitedTripIds: [],
    completedAttempts: 0,
    hasWon: false,
    firstGiftClaimed: false,
    familiarUnlocked: false,
    firstVisitCompleted: false,
    chosenHeading: null,
    hostCatId: null,
    visitDateStr: null,
  };
}

export function createDailyCommission(dayKey: string): DailyCommissionState {
  const specs: Array<{ townId: DestinationTownId; theme: 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star' }> = [
    { townId: 'riverbend', theme: 'riverbend_boat' },
    { townId: 'mistsong', theme: 'mistsong_lantern' },
    { townId: 'starhill', theme: 'starhill_star' },
  ];
  let hash = 0;
  for (let i = 0; i < dayKey.length; i++) {
    hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  }
  const picked = specs[hash % specs.length];
  return {
    dayKey,
    townId: picked.townId,
    theme: picked.theme,
    completed: false,
    claimed: false,
    bonusPaper: COMMISSION_REWARD_PAPER,
  };
}

export function createFreshSaveState(nowMs: number, accountId = 'local_guest'): SaveState {
  const dayKey = toBeijingDayKey(nowMs);
  const otter = makeFreshFriendState();
  const friends: Record<FriendId, FriendState> = {
    otter,
    rabbit: makeFreshFriendState(),
    bamboorat: makeFreshFriendState(),
    fox: makeFreshFriendState(),
    raccoon: makeFreshFriendState(),
    deer: makeFreshFriendState(),
  };

  const cats: Record<CatId, CatStoryState> = {
    xiaoju: { catId: 'xiaoju', introDone: false, chapter: 1, chapterStep: 0, endingClaimed: false, replies: {}, bookmarkText: '去村口闻闻饭香从哪来', metOtter: false, metFriends: {} },
    huahua: { catId: 'huahua', introDone: false, chapter: 1, chapterStep: 0, endingClaimed: false, replies: {}, bookmarkText: '去麦穗镇画画风车近路草图', metOtter: false, metFriends: {} },
    momo: { catId: 'momo', introDone: false, chapter: 1, chapterStep: 0, endingClaimed: false, replies: {}, bookmarkText: '带上旧照片去河湾比对栏杆', metOtter: false, metFriends: {} },
    ali: { catId: 'ali', introDone: false, chapter: 1, chapterStep: 0, endingClaimed: false, replies: {}, bookmarkText: '去竹影镇试一试竹哨纸鸢风向', metOtter: false, metFriends: {} },
    tuantuan: { catId: 'tuantuan', introDone: false, chapter: 1, chapterStep: 0, endingClaimed: false, replies: {}, bookmarkText: '去晚风港挑一块不凉肚皮的软垫', metOtter: false, metFriends: {} },
    diandian: { catId: 'diandian', introDone: false, chapter: 1, chapterStep: 0, endingClaimed: false, replies: {}, bookmarkText: '带铅笔去雾松镇采写早班谈话', metOtter: false, metFriends: {} },
    yindou: { catId: 'yindou', introDone: false, chapter: 1, chapterStep: 0, endingClaimed: false, replies: {}, bookmarkText: '捧着旧木盒去麦穗镇核对麦穗印', metOtter: false, metFriends: {} },
    nuonuo: { catId: 'nuonuo', introDone: false, chapter: 1, chapterStep: 0, endingClaimed: false, replies: {}, bookmarkText: '带着围巾去星坡镇试睡一晚', metOtter: false, metFriends: {} },
  };

  const bondQuests: Record<CatId, CatBondState> = {
    xiaoju: { catId: 'xiaoju', status: 'recruited', chosenAct1OptionId: null },
    huahua: { catId: 'huahua', status: 'locked', chosenAct1OptionId: null },
    momo: { catId: 'momo', status: 'locked', chosenAct1OptionId: null },
    ali: { catId: 'ali', status: 'locked', chosenAct1OptionId: null },
    tuantuan: { catId: 'tuantuan', status: 'locked', chosenAct1OptionId: null },
    diandian: { catId: 'diandian', status: 'locked', chosenAct1OptionId: null },
    yindou: { catId: 'yindou', status: 'locked', chosenAct1OptionId: null },
    nuonuo: { catId: 'nuonuo', status: 'locked', chosenAct1OptionId: null },
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    contentVersion: CONTENT_VERSION,
    accountId,
    accountCreatedAtMs: nowMs,
    activeCatId: 'xiaoju',
    recruitedCatIds: ['xiaoju'],
    bondQuests,
    paperBalance: 60, // DESIGN.md §10: 初始材料 60 彩纸
    tutorialDone: false,
    dailySerial: 0,
    nextSeq: 1,
    lastBag: {
      bentoId: 'nori_riceball',
      charmId: 'umbrella',
      townId: 'riverbend',
      durationHours: 2,
    },
    activeTrip: null,
    historyTrips: [],
    cats,
    otter,
    friends,
    activeAttempt: null,
    activeMemoryAttempt: null,
    activeObserveAttempt: null,
    activeVisit: null,
    dailyMinigame: {
      dayKey,
      winPaperEarned: 0,
    },
    dailyCommission: createDailyCommission(dayKey),
    postmanStamps: 0,
    world: createInitialOpenWorldState(dayKey),
    ownedDecorIds: [],
    polishedDecorIds: [],
    equippedDecor: {},
    deskPhotoId: null,
    ownedPhotoIds: [],
    ownedIllustrations: [],
    claims: {},
    pendingAdRecovery: [],
    ads: {
      dayKey,
      totalShownToday: 0,
      speedupShownToday: 0,
      assistShownToday: 0,
      brothShownToday: 0,
      photoShownToday: 0,
      paperShownToday: 0,
      lastShownAtMs: 0,
      nextTripBrothPrepared: false,
      tripExtraPhotoClaimed: {},
    },
    telemetryQueue: [],
    settings: {
      muted: false,
      bgmMuted: false,
      reducedMotion: false,
      mood: 'day',
    },
  };
}

export interface RenderedLetterView {
  tripId: string;
  catId: CatId;
  title: string;
  body: string;
  bentoNote: string;
  charmPostscript: string | null;
  extraItemNote: string | null;
  photoId: string;
  illustrationId: string | null;
  replyOptions: [ReplyOption, ReplyOption] | null;
  selectedReplyId: string | null;
  encounterAvailable: boolean;
  encounterTheme: 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star' | null;
}

import { neighbors, passNeighborMessage } from './neighbors.ts';

export class MeowVillageEngine {
  public meteorPreview = false;
  public state: SaveState;
  private clock: ClockPort;
  private weather: WeatherSnapshot;
  private debugHourOverride: number | null = null;
  private forecastChanged = false;
  private islandAdOffer: {id: string; dayKey: string; slot: 'island_ticket' | 'island_speedboat'} | null = null;

  constructor(clock: ClockPort, initial?: SaveState) {
    this.clock = clock;
    this.state = initial ?? createFreshSaveState(clock.nowMs());
    if (this.state.friends && this.state.otter) {
      this.state.friends.otter = this.state.otter;
    }
    this.weather = buildHangzhouFallbackWeather(this.clock.nowMs());
    this.rolloverDailyCountersIfNeeded();
  }

  public setDebugHourOverride(hour: number | null): void {
    if (hour === null || !Number.isFinite(hour)) {
      this.debugHourOverride = null;
    } else {
      this.debugHourOverride = ((Math.floor(hour) % 24) + 24) % 24;
    }
    this.syncMoodToRealTime();
  }

  public getDebugHourOverride(): number | null {
    return this.debugHourOverride;
  }

  public getEffectiveClockParts(nowMs?: number): BeijingClockParts {
    const parts = getBeijingClockParts(nowMs ?? this.clock.nowMs());
    if (this.debugHourOverride === null) return parts;
    const hStr = String(this.debugHourOverride).padStart(2, '0');
    const mStr = String(parts.minute).padStart(2, '0');
    return {
      ...parts,
      hour: this.debugHourOverride,
      timeText: `${hStr}:${mStr}`,
    };
  }

  public getCurrentTimePeriod(nowMs?: number): RealTimePeriod {
    const parts = this.getEffectiveClockParts(nowMs);
    return resolveRealTimePeriod(parts.hour);
  }

  public syncMoodToRealTime(nowMs?: number): RealTimePeriod {
    const period = this.getCurrentTimePeriod(nowMs);
    this.state.settings.mood = periodToLegacyMood(period);
    return period;
  }

  public getWeatherSnapshot(): WeatherSnapshot {
    return this.weather;
  }

  public setWeatherSnapshot(snap: WeatherSnapshot): void {
    this.weather = snap;
  }

  public getWeatherEcoBonuses(nowMs?: number): WeatherEcoBonuses {
    const period = this.getCurrentTimePeriod(nowMs);
    return getWeatherEcoBonuses(period, this.weather.kind, this.hasTool('umbrella'));
  }

  private emit(event: string, props: Record<string, string | number | boolean> = {}): void {
    const now = this.clock.nowMs();
    this.state.telemetryQueue.push({
      event,
      props: { ...props, accountId: this.state.accountId, serverDate: toBeijingDayKey(now) },
      ts: now,
    });
    if (this.state.telemetryQueue.length > 120) {
      this.state.telemetryQueue.shift();
    }
  }

  private allocId(prefix: string): string {
    const seq = this.state.nextSeq++;
    return `${prefix}_${seq}`;
  }

  private rolloverDailyCountersIfNeeded(): void {
    const today = toBeijingDayKey(this.clock.nowMs());
    if (this.state.dailyMinigame.dayKey !== today) {
      this.state.dailyMinigame.dayKey = today;
      this.state.dailyMinigame.winPaperEarned = 0;
    }
    if (this.state.ads.dayKey !== today) {
      this.state.ads.dayKey = today;
      this.state.ads.totalShownToday = 0;
      this.state.ads.speedupShownToday = 0;
      this.state.ads.assistShownToday = 0;
      this.state.ads.brothShownToday = 0;
      this.state.ads.photoShownToday = 0;
      this.state.ads.paperShownToday = 0;
    }
    if (!this.state.dailyCommission || this.state.dailyCommission.dayKey !== today) {
      this.state.dailyCommission = createDailyCommission(today);
    }
    if (!this.state.world) {
      this.state.world = createInitialOpenWorldState(today);
    }
    this.state.world.fieldwork ??= newFieldwork();
    if (this.state.world.marketHotDayKey !== today) {
      this.state.world.marketHotDayKey = today;
      this.state.world.marketHotTownId = pickMarketHotTown(today);
      this.state.world.visitingCourtyardNpcId = pickDailyVisitingNpcId(today);
      this.state.world.courtyardVisitorGiftClaimedDayKey = '';
    }
    if (this.state.world.aliFreeGatherDayKey !== today) {
      this.state.world.aliFreeGatherDayKey = today;
      this.state.world.aliFreeGatherUsed = 0;
    }
  }

  public getNextMainlineTarget(catId: CatId): {
    townId: DestinationTownId;
    chapter: 1 | 2 | 3 | 4 | 5;
    step: 1 | 2 | 3;
  } | null {
    const roster = FULL_CAT_ROSTER.find((r) => r.id === catId);
    const catStory = this.state.cats[catId];
    if (!roster || !catStory) return null;

    if (catStory.chapterStep < 3) {
      const ch = catStory.chapter;
      const townId = roster.chapterTowns[ch - 1];
      if (!townId) return null;
      return {
        townId,
        chapter: ch,
        step: (catStory.chapterStep + 1) as 1 | 2 | 3,
      };
    }

    if (catStory.chapter < roster.maxChapters) {
      const nextCh = (catStory.chapter + 1) as 1 | 2 | 3 | 4 | 5;
      const townId = roster.chapterTowns[nextCh - 1];
      if (!townId) return null;
      return {
        townId,
        chapter: nextCh,
        step: 1,
      };
    }

    return null;
  }

  public getTripPhase(): 'idle' | 'traveling' | 'returned_pending' {
    const t = this.state.activeTrip;
    if (!t) return 'idle';
    return this.clock.nowMs() >= t.returnAtMs ? 'returned_pending' : 'traveling';
  }

  public isMidpointReached(): boolean {
    const t = this.state.activeTrip;
    if (!t) return false;
    return this.clock.nowMs() >= t.midpointAtMs;
  }

  public isCatRecruited(catId: CatId): boolean {
    return this.state.recruitedCatIds.includes(catId);
  }

  public getBondQuestState(catId: CatId): CatBondState {
    return this.state.bondQuests[catId];
  }

  public selectOrSwitchCat(catId: CatId, opts?: { requireRecruited?: boolean }): ActionResult {
    if (!CAT_PROFILES[catId]) return { ok: false, reason: 'invalid_cat' };
    if (opts?.requireRecruited && !this.isCatRecruited(catId)) {
      return {
        ok: false,
        reason: 'cat_not_recruited',
        message: `去外镇偶遇并打通${CAT_PROFILES[catId].name}的结缘副本后就能带它回家啦`,
      };
    }
    if (this.state.activeTrip && !this.state.activeTrip.settled) {
      return { ok: false, reason: 'trip_active', message: '它还在路上或待拆信，归家结算后再换伙伴吧' };
    }
    if (this.state.activeVisit && !this.state.activeVisit.isReplay && !this.state.activeVisit.completed) {
      return { ok: false, reason: 'visit_active', message: '院里正在接待客人，先招呼完再换猫吧' };
    }
    if (!this.state.recruitedCatIds.includes(catId)) {
      this.state.recruitedCatIds.push(catId);
    }
    if (this.state.bondQuests[catId]) {
      this.state.bondQuests[catId].status = 'recruited';
    }
    this.state.activeCatId = catId;
    this.emit('cat_select', { catId });
    return { ok: true, message: `今天陪${CAT_PROFILES[catId].name}在院里` };
  }

  private pickTownPhoto(townId: DestinationTownId): string {
    const pool = TOWN_PHOTOS_BY_ID[townId];
    const unowned = pool.filter((p) => !this.state.ownedPhotoIds.includes(p.id));
    const source = unowned.length > 0 ? unowned : pool;
    const idx = (this.state.historyTrips.length + this.state.nextSeq) % source.length;
    return source[idx].id;
  }

  public startTrip(opts?: {
    solo?: boolean;
    bentoId?: BentoId;
    charmId?: CharmId | null;
    townId?: DestinationTownId;
    durationHours?: 2 | 6 | 10;
  }): ActionResult {
    const catId = this.state.activeCatId;
    if (!catId) return { ok: false, reason: 'no_cat', message: '先选一只陪伴你的猫吧' };
    if (catId === 'xiaoju' && this.state.roaming?.active) {
      return {ok: false, reason: 'cat_away', message: '小橘已经出门啦，院里有它留下的纸条。'};
    }
    if (this.state.activeTrip) {
      return { ok: false, reason: 'trip_active', message: '当前还有一趟旅行未领取结算' };
    }
    if (this.state.activeVisit && !this.state.activeVisit.isReplay && !this.state.activeVisit.completed) {
      return { ok: false, reason: 'visit_active', message: '先结束院里的做客场景再安排出发吧' };
    }

    const bentoId = opts?.bentoId ?? this.state.lastBag.bentoId;
    const charmId = opts?.charmId !== undefined ? opts.charmId : this.state.lastBag.charmId;
    const now = this.clock.nowMs();

    // 首次账户未完成村口教学时，执行 90 秒村口试走序章（DESIGN.md §4.3）
    if (!this.state.tutorialDone && !opts?.solo) {
      const durationHours: TripDurationHours = 0.025;
      const durMs = 90 * 1000;
      const tripId = this.allocId('trip');
      const trip: TripRecord = {
        tripId,
        catId,
        townId: 'courtyard_edge',
        bentoId,
        charmId,
        durationHours,
        basePaperReward: DURATION_PAPER[durationHours],
        startAtMs: now,
        midpointAtMs: now + Math.floor(durMs / 2),
        returnAtMs: now + durMs,
        storyKind: 'prologue',
        chapterStep: 0,
        dailyIndex: 0,
        photoId: PROLOGUE_PHOTO.id,
        illustrationId: null,
        endingKeepsakeId: null,
        midpointNote: PROLOGUE_SCRIPTS[catId].midpointNote,
        midpointRead: false,
        encounterOffered: false,
        settled: false,
        replyChoiceId: null,
        contentVersion: CONTENT_VERSION,
      };
      this.state.activeTrip = trip;
      this.emit('tutorial_step', { step: 'prologue_trip_start' });
      this.emit('trip_start', { tripId, catId, townId: 'courtyard_edge', duration: 90 });
      return { ok: true, message: `${CAT_PROFILES[catId].name}提着饭团去村口试走了（约90秒）` };
    }

    const catChoosesTown = opts?.solo === true && !opts.townId;
    const towns = Object.keys(TOWN_NAMES) as DestinationTownId[];
    const townId = opts?.townId ?? (catChoosesTown
      ? towns[Math.floor(Math.random() * towns.length)]
      : this.state.lastBag.townId);
    const regularDuration = opts?.durationHours ?? this.state.lastBag.durationHours;
    const durationHours = this.state.tutorialDone ? regularDuration : 0.025;
    this.state.lastBag = { bentoId, charmId, townId, durationHours: regularDuration };

    const durMs = durationHours * 3600 * 1000;
    const tripId = this.allocId('trip');
    const nextMainline = this.getNextMainlineTarget(catId);

    let storyKind: 'mainline' | 'daily' = 'daily';
    let chapterNumber: 1 | 2 | 3 | 4 | 5 | undefined = undefined;
    let nextStep: 0 | 1 | 2 | 3 = this.state.cats[catId].chapterStep;
    let midpointNote = '';
    let illustrationId: string | null = null;
    let endingKeepsakeId: string | null = null;
    let dailyIndex = 0;

    if (nextMainline && nextMainline.townId === townId) {
      const chScripts = getMainlineChapterScripts(catId, nextMainline.chapter);
      if (chScripts) {
        storyKind = 'mainline';
        chapterNumber = nextMainline.chapter;
        nextStep = nextMainline.step;
        const script = chScripts[nextStep - 1];
        midpointNote = script.midpointNote;
        illustrationId = script.chapterEndIllustrationId ?? null;
        endingKeepsakeId = script.endingKeepsakeId ?? null;
      }
    }

    if (storyKind === 'daily') {
      const dailyList = TOWN_DAILY_LETTERS[townId];
      dailyIndex = this.state.dailySerial++ % dailyList.length;
      midpointNote = dailyList[dailyIndex].midpoint;
    }

    const friendId = TOWN_TO_FRIEND[townId];
    const hasMinigame = Boolean(FRIENDS_CATALOG[friendId].minigameTheme);
    const basePaperReward = DURATION_PAPER[durationHours];
    const brothPrepared = this.state.ads.nextTripBrothPrepared;
    const brothBonusPaper = brothPrepared ? Math.max(30, Math.round(basePaperReward * 0.5)) : 0;
    if (brothPrepared) {
      this.state.ads.nextTripBrothPrepared = false;
    }

    const trip: TripRecord = {
      tripId,
      catId,
      townId,
      bentoId,
      charmId,
      durationHours,
      basePaperReward,
      brothBonusPaper,
      speedupUsedCount: 0,
      startAtMs: now,
      midpointAtMs: now + Math.floor(durMs / 2),
      returnAtMs: now + durMs,
      storyKind,
      chapterNumber,
      chapterStep: nextStep,
      dailyIndex,
      photoId: this.pickTownPhoto(townId),
      illustrationId,
      endingKeepsakeId,
      midpointNote,
      midpointRead: false,
      encounterOffered: hasMinigame || brothPrepared,
      settled: false,
      replyChoiceId: null,
      contentVersion: CONTENT_VERSION,
    };

    this.state.activeTrip = trip;
    this.emit('trip_start', { tripId, catId, townId, duration: durationHours, broth: brothPrepared });
    return {
      ok: true,
      message: catChoosesTown
        ? `${CAT_PROFILES[catId].name}背着饭兜出门了，等它捎信回来吧。`
        : `${CAT_PROFILES[catId].name}背好行囊出发去${TOWN_NAMES[townId]}了${brothPrepared ? '（带着热鲜鱼暖汤）' : ''}`,
    };
  }

  public readMidpointNote(): {
    ok: boolean;
    note?: string;
    canMeetOtter?: boolean;
    encounterTheme?: 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star' | null;
    greetText?: string;
  } {
    const t = this.state.activeTrip;
    if (!t || !this.isMidpointReached()) return { ok: false };
    t.midpointRead = true;
    const catStory = this.state.cats[t.catId];
    if (t.townId === 'courtyard_edge') {
      return { ok: true, note: t.midpointNote, canMeetOtter: false, encounterTheme: null };
    }
    const friendId = TOWN_TO_FRIEND[t.townId];
    const fMeta = FRIENDS_CATALOG[friendId];
    const metBefore = Boolean(catStory.metFriends?.[friendId] || (friendId === 'otter' && catStory.metOtter));
    const dlg = FRIEND_DIALOGUES[friendId];
    const greetText = metBefore ? dlg.repeatMeet : dlg.firstMeet;

    if (fMeta.minigameTheme) {
      this.emit('minigame_offer_shown', { tripId: t.tripId, friendId, theme: fMeta.minigameTheme });
    }
    return {
      ok: true,
      note: t.midpointNote,
      canMeetOtter: t.townId === 'riverbend',
      encounterTheme: fMeta.minigameTheme,
      greetText,
    };
  }

  /**
   * 归家权威结算（幂等：同一 tripId 重复调用直接返回，不重复发奖或推进主线）
   */
  public settleActiveTrip(): {
    ok: boolean;
    reason?: string;
    trip?: TripRecord;
    firstPhotoHint?: string;
    discoveredBondCatId?: CatId;
  } {
    this.rolloverDailyCountersIfNeeded();
    const t = this.state.activeTrip;
    if (!t) return { ok: false, reason: 'no_active_trip' };
    if (this.clock.nowMs() < t.returnAtMs) {
      return { ok: false, reason: 'not_returned_yet' };
    }

    const claimKey = `settle:${t.tripId}`;
    if (this.state.claims[claimKey]) {
      return { ok: true, trip: t };
    }

    this.state.claims[claimKey] = true;
    t.settled = true;

    if (t.durationHours === 0.025) {
      if (!this.state.claims['tutorial_20_paper']) {
        this.state.claims['tutorial_20_paper'] = true;
        this.state.paperBalance += t.basePaperReward;
      }
      this.state.tutorialDone = true;
      this.state.cats[t.catId].introDone = true;
      this.state.cats[t.catId].bookmarkText = PROLOGUE_SCRIPTS[t.catId].nextBookmark;
    } else {
      this.state.paperBalance += t.basePaperReward + (t.brothBonusPaper ?? 0);
    }

    // 照片与插画入册
    let firstPhotoHint: string | undefined;
    const wasOwned = this.state.ownedPhotoIds.includes(t.photoId);
    if (!wasOwned) {
      if (t.townId !== 'courtyard_edge') {
        const pool = TOWN_PHOTOS_BY_ID[t.townId];
        const countBefore = pool.filter((p) => this.state.ownedPhotoIds.includes(p.id)).length;
        const tName = TOWN_NAMES[t.townId].replace('镇', '').replace('港', '');
        if (countBefore === 0) firstPhotoHint = `${tName}的第一张照片`;
        else if (countBefore + 1 === pool.length) firstPhotoHint = `${tName}的八张照片都在这儿了`;
      }
      this.state.ownedPhotoIds.push(t.photoId);
      if (!this.state.deskPhotoId) this.state.deskPhotoId = t.photoId;
    } else {
      const pSpec = ALL_PHOTOS[t.photoId];
      if (pSpec) firstPhotoHint = `这趟也拍到了《${pSpec.title}》`;
    }

    if (t.illustrationId && !this.state.ownedIllustrations.includes(t.illustrationId)) {
      this.state.ownedIllustrations.push(t.illustrationId);
    }

    // 推进该猫个人主线进度 + 结局纪念物
    const catStory = this.state.cats[t.catId];
    if (t.storyKind === 'mainline') {
      const ch = t.chapterNumber ?? catStory.chapter;
      catStory.chapter = ch;
      catStory.chapterStep = t.chapterStep;
      const chScripts = getMainlineChapterScripts(t.catId, ch);
      const script = chScripts?.[t.chapterStep - 1];
      if (script?.chapterEndBookmark) {
        catStory.bookmarkText = script.chapterEndBookmark;
      }
      if (t.endingKeepsakeId && !this.state.claims[`ending:${t.catId}`]) {
        this.state.claims[`ending:${t.catId}`] = true;
        catStory.endingClaimed = true;
        if (!this.state.ownedDecorIds.includes(t.endingKeepsakeId)) {
          this.state.ownedDecorIds.push(t.endingKeepsakeId);
        }
        this.state.equippedDecor.keepsake = t.endingKeepsakeId;
      }
    }

    // 外镇朋友真实到访计数（按不同 tripId 去重，村口试走不计入）
    if (t.townId !== 'courtyard_edge') {
      const friendId = TOWN_TO_FRIEND[t.townId];
      if (friendId === 'otter') catStory.metOtter = true;
      catStory.metFriends[friendId] = true;
      const fState = this.state.friends[friendId];
      if (!fState.visitedTripIds.includes(t.tripId)) {
        fState.visitedTripIds.push(t.tripId);
      }

      // 对于非小游戏主题的三位朋友（兔子/竹鼠/浣熊），首次真实到访赠初会礼；三趟到访直接解锁做客
      const fMeta = FRIENDS_CATALOG[friendId];
      if (!fMeta.minigameTheme) {
        const giftKey = `gift:first:${friendId}`;
        if (!this.state.claims[giftKey]) {
          this.state.claims[giftKey] = true;
          fState.firstGiftClaimed = true;
          if (!this.state.ownedDecorIds.includes(fMeta.firstGiftId)) {
            this.state.ownedDecorIds.push(fMeta.firstGiftId);
            if (!this.state.equippedDecor.wall) {
              this.state.equippedDecor.wall = fMeta.firstGiftId;
            }
          }
        }
      }
      this.checkAndUnlockFriendFamiliar(friendId);
      if (t.townId === this.state.dailyCommission.townId) {
        this.state.dailyCommission.completed = true;
      }
    }

    // 外镇偶遇七猫：携喜好小物当趟必出线索，或达到保底趟数触发（每趟最多新解锁 1 位结缘线索）
    let discoveredBondCatId: CatId | undefined;
    if (t.townId !== 'courtyard_edge') {
      const friendId = TOWN_TO_FRIEND[t.townId];
      const townVisits = this.state.friends[friendId].visitedTripIds.length;
      const orderedCandidates: Array<Exclude<CatId, 'xiaoju'>> = [
        'momo',
        'huahua',
        'diandian',
        'ali',
        'yindou',
        'tuantuan',
        'nuonuo',
      ];
      for (const cid of orderedCandidates) {
        const spec = CAT_BOND_INSTANCES[cid];
        const bState = this.state.bondQuests[cid];
        if (!spec || !bState || bState.status !== 'locked') continue;
        if (spec.encounterTownId !== t.townId) continue;
        if (t.charmId === spec.preferredCharmId || townVisits >= spec.guaranteedTownVisits) {
          bState.status = 'clue_found';
          discoveredBondCatId = cid;
          this.emit('bond_clue_found', { catId: cid, townId: t.townId, tripId: t.tripId });
          break;
        }
      }
    }

    this.state.historyTrips.unshift(t);
    this.state.activeTrip = null;
    this.emit('trip_settle', {
      tripId: t.tripId,
      catId: t.catId,
      townId: t.townId,
      duration: t.durationHours,
      contentVersion: t.contentVersion,
    });

    return { ok: true, trip: t, firstPhotoHint, discoveredBondCatId };
  }

  public getLetterView(tripId: string): RenderedLetterView | null {
    const t =
      this.state.activeTrip?.tripId === tripId
        ? this.state.activeTrip
        : this.state.historyTrips.find((h) => h.tripId === tripId);
    if (!t) return null;

    const bento = BENTO_CATALOG[t.bentoId];
    const charm = t.charmId ? CHARM_CATALOG[t.charmId] : null;
    const catStory = this.state.cats[t.catId];

    if (t.storyKind === 'prologue') {
      const p = PROLOGUE_SCRIPTS[t.catId];
      return {
        tripId: t.tripId,
        catId: t.catId,
        title: p.title,
        body: p.body,
        bentoNote: bento.letterDetail[t.catId],
        charmPostscript: charm ? charm.postscript[t.catId] : null,
        extraItemNote: null,
        photoId: t.photoId,
        illustrationId: null,
        replyOptions: null,
        selectedReplyId: null,
        encounterAvailable: false,
        encounterTheme: null,
      };
    }

    const townId = t.townId as DestinationTownId;
    const fMeta = FRIENDS_CATALOG[TOWN_TO_FRIEND[townId]];

    if (t.storyKind === 'mainline') {
      const ch = t.chapterNumber ?? 1;
      const chScripts = getMainlineChapterScripts(t.catId, ch);
      if (chScripts) {
        const script = chScripts[t.chapterStep - 1];
        const prevReply =
          t.chapterStep >= 2 ? catStory.replies[`${ch}_${t.chapterStep - 1}`] ?? catStory.replies[String(t.chapterStep - 1)] ?? 'default' : 'default';
        const body = script.bodyByPrevChoice[prevReply] ?? script.bodyByPrevChoice.default;
        const illust =
          ch === 1 && t.chapterStep === 1 && (t.catId === 'xiaoju' || t.catId === 'momo')
            ? t.catId === 'xiaoju'
              ? 'illust_xiaoju_ch1'
              : 'illust_momo_ch1'
            : t.illustrationId;
        return {
          tripId: t.tripId,
          catId: t.catId,
          title: script.title,
          body,
          bentoNote: bento.letterDetail[t.catId],
          charmPostscript: charm ? charm.postscript[t.catId] : null,
          extraItemNote: script.extraItemNote ?? null,
          photoId: t.photoId,
          illustrationId: illust,
          replyOptions: script.replyOptions ?? null,
          selectedReplyId: t.replyChoiceId,
          encounterAvailable: Boolean(fMeta.minigameTheme),
          encounterTheme: fMeta.minigameTheme,
        };
      }
    }

    const list = TOWN_DAILY_LETTERS[townId];
    const item = list[t.dailyIndex % list.length];
    return {
      tripId: t.tripId,
      catId: t.catId,
      title: item.title,
      body: item.body,
      bentoNote: bento.letterDetail[t.catId],
      charmPostscript: charm ? charm.postscript[t.catId] : null,
      extraItemNote: null,
      photoId: t.photoId,
      illustrationId: null,
      replyOptions: null,
      selectedReplyId: null,
      encounterAvailable: Boolean(fMeta.minigameTheme),
      encounterTheme: fMeta.minigameTheme,
    };
  }

  public replyToLetter(tripId: string, choiceId: string): ActionResult {
    const t = this.state.historyTrips.find((h) => h.tripId === tripId);
    if (!t || t.storyKind !== 'mainline') return { ok: false, reason: 'trip_not_found' };
    const ch = t.chapterNumber ?? 1;
    const chScripts = getMainlineChapterScripts(t.catId, ch);
    if (!chScripts) return { ok: false, reason: 'no_script' };
    const script = chScripts[t.chapterStep - 1];
    if (!script.replyOptions) return { ok: false, reason: 'no_reply_options' };
    const opt = script.replyOptions.find((o) => o.id === choiceId);
    if (!opt) return { ok: false, reason: 'invalid_choice' };

    t.replyChoiceId = opt.id;
    const catStory = this.state.cats[t.catId];
    catStory.replies[`${ch}_${t.chapterStep}`] = opt.id;
    if (ch === 1) {
      catStory.replies[String(t.chapterStep)] = opt.id;
    }
    if (catStory.chapter === ch && catStory.chapterStep === t.chapterStep) {
      catStory.bookmarkText = opt.nextBookmark;
    }
    this.emit('letter_reply', { tripId, storyNodeId: `ch${ch}_${t.catId}_${t.chapterStep}`, choiceId });
    return { ok: true, message: `已回信：「${opt.label}」` };
  }

  // ==================== 1. 水獭装船 4×4 摆放小游戏（24 题 T1+T2） ====================

  public getPuzzleById(puzzleId: string): PlacementPuzzle {
    return RIVERBEND_BOAT_PUZZLES.find((p) => p.id === puzzleId) ?? RIVERBEND_BOAT_PUZZLES[0];
  }

  private getUnlockedPlacementPool(): PlacementPuzzle[] {
    const totalAttempts =
      this.state.otter.completedAttempts +
      this.state.friends.fox.completedAttempts +
      this.state.friends.deer.completedAttempts;
    return totalAttempts >= 5
      ? RIVERBEND_BOAT_PUZZLES
      : RIVERBEND_BOAT_PUZZLES.filter((p) => p.tier === 'T1');
  }

  public openOrResumeBoatGame(opts?: {
    isReplay?: boolean;
    forceNew?: boolean;
    puzzleIndex?: number;
    bondCatId?: CatId | null;
  }): AttemptState {
    this.rolloverDailyCountersIfNeeded();
    if (this.state.activeAttempt && !this.state.activeAttempt.submitted && !opts?.forceNew) {
      return this.state.activeAttempt;
    }

    const isReplay = Boolean(opts?.isReplay);
    const catId =
      opts?.bondCatId ||
      (!isReplay && this.state.activeTrip?.catId) ||
      this.state.historyTrips.find((h) => h.townId === 'riverbend')?.catId ||
      this.state.activeCatId ||
      'xiaoju';
    const tripId = !isReplay && this.state.activeTrip?.townId === 'riverbend' ? this.state.activeTrip.tripId : null;

    const pool = opts?.puzzleIndex !== undefined ? RIVERBEND_BOAT_PUZZLES : this.getUnlockedPlacementPool();
    const pIdx =
      opts?.puzzleIndex !== undefined
        ? opts.puzzleIndex % RIVERBEND_BOAT_PUZZLES.length
        : this.state.otter.completedAttempts % pool.length;
    const puzzle = opts?.puzzleIndex !== undefined ? RIVERBEND_BOAT_PUZZLES[pIdx] : pool[pIdx];
    const attemptId = this.allocId('att');
    const capReached = this.state.dailyMinigame.winPaperEarned >= DAILY_MINIGAME_PAPER_CAP;

    const attempt: AttemptState = {
      attemptId,
      puzzleId: puzzle.id,
      catId,
      isReplay,
      tripId,
      bondCatId: opts?.bondCatId ?? null,
      placements: [],
      history: [],
      moveCount: 0,
      usedHint: false,
      usedAdAssist: false,
      hintPlacement: null,
      submitted: false,
      won: false,
      feedbackText: capReached ? OTTER_DIALOGUES.dailyCapNotice : OTTER_DIALOGUES.boardStart,
    };
    this.state.activeAttempt = attempt;
    this.state.cats[catId].metOtter = true;
    this.state.cats[catId].metFriends.otter = true;
    this.emit('minigame_start', { attemptId, puzzleId: puzzle.id, tier: puzzle.tier });
    return attempt;
  }

  public retryCurrentBoatPuzzle(): AttemptState | null {
    const prev = this.state.activeAttempt;
    if (!prev) return null;
    const pIdx = RIVERBEND_BOAT_PUZZLES.findIndex((p) => p.id === prev.puzzleId);
    const next = this.openOrResumeBoatGame({
      isReplay: prev.isReplay,
      forceNew: true,
      puzzleIndex: pIdx >= 0 ? pIdx : 0,
      bondCatId: prev.bondCatId ?? null,
    });
    this.emit('minigame_retry', { attemptId: next.attemptId, puzzleId: next.puzzleId });
    return next;
  }

  public placeBoatPiece(pieceId: string, rotation: 0 | 1 | 2 | 3, anchor: { r: number; c: number }): ActionResult {
    const att = this.state.activeAttempt;
    if (!att || att.submitted) return { ok: false, reason: 'no_active_attempt' };
    const puzzle = this.getPuzzleById(att.puzzleId);
    const candidate: PlacedPiece = { pieceId, rotation, anchor: { ...anchor } };
    const valid = isPlacementValid(puzzle, candidate, att.placements);
    if (!valid.ok) {
      att.feedbackText = OTTER_DIALOGUES.invalidPlace;
      return { ok: false, reason: valid.reason, message: OTTER_DIALOGUES.invalidPlace };
    }

    att.history.push(att.placements.map((p) => ({ ...p, anchor: { ...p.anchor } })));
    att.placements = att.placements.filter((p) => p.pieceId !== pieceId);
    att.placements.push(candidate);
    att.moveCount += 1;
    att.hintPlacement = null;
    att.feedbackText =
      att.placements.length === puzzle.pieces.length
        ? '三件行李都放进垫子了，点「开船提交」试试吧！'
        : '放稳了一件，接着摆下一件吧。';
    return { ok: true };
  }

  public removeBoatPiece(pieceId: string): ActionResult {
    const att = this.state.activeAttempt;
    if (!att || att.submitted) return { ok: false, reason: 'no_active_attempt' };
    if (!att.placements.some((p) => p.pieceId === pieceId)) return { ok: false, reason: 'not_placed' };
    att.history.push(att.placements.map((p) => ({ ...p, anchor: { ...p.anchor } })));
    att.placements = att.placements.filter((p) => p.pieceId !== pieceId);
    att.feedbackText = '已拿回手边，换个位置或转向试试。';
    return { ok: true };
  }

  public undoBoatMove(): ActionResult {
    const att = this.state.activeAttempt;
    if (!att || att.submitted || att.history.length === 0) return { ok: false, reason: 'nothing_to_undo' };
    att.placements = att.history.pop()!;
    att.hintPlacement = null;
    att.feedbackText = '已撤回上一步。';
    return { ok: true };
  }

  public resetBoatBoard(): ActionResult {
    const att = this.state.activeAttempt;
    if (!att || att.submitted) return { ok: false, reason: 'no_active_attempt' };
    if (att.placements.length > 0) {
      att.history.push(att.placements.map((p) => ({ ...p, anchor: { ...p.anchor } })));
      att.placements = [];
    }
    att.hintPlacement = null;
    att.feedbackText = '行李已全部拿回岸边，重新摆摆看。';
    return { ok: true };
  }

  public requestBoatHint(): PlacedPiece | null {
    const att = this.state.activeAttempt;
    if (!att || att.submitted) return null;
    const puzzle = this.getPuzzleById(att.puzzleId);
    const hint = findHintForAttempt(puzzle, att.placements);
    att.usedHint = true;
    att.hintPlacement = hint;
    if (hint) {
      const pName = puzzle.pieces.find((p) => p.id === hint.pieceId)?.name ?? '这件行李';
      att.feedbackText = `船主指了指船舱虚线处：「把${pName}这样放进去正合适。」`;
    }
    return hint;
  }

  private awardMinigameVictoryAndFirstGift(
    friendId: FriendId,
    won: boolean,
    legacyGiftClaimKey?: string
  ): { paperEarned: number; receivedFirstGift: boolean } {
    const fState = this.state.friends[friendId];
    fState.completedAttempts += 1;
    if (won) fState.hasWon = true;

    let paperEarned = 0;
    if (won && this.state.dailyMinigame.winPaperEarned < DAILY_MINIGAME_PAPER_CAP) {
      paperEarned = Math.min(
        WIN_MINIGAME_PAPER,
        DAILY_MINIGAME_PAPER_CAP - this.state.dailyMinigame.winPaperEarned
      );
      this.state.dailyMinigame.winPaperEarned += paperEarned;
      this.state.paperBalance += paperEarned;
    }

    const claimKey = legacyGiftClaimKey ?? `gift:first:${friendId}`;
    const meta = FRIENDS_CATALOG[friendId];
    let receivedFirstGift = false;
    if (!this.state.claims[claimKey] && (won || fState.completedAttempts >= 3)) {
      this.state.claims[claimKey] = true;
      fState.firstGiftClaimed = true;
      if (!this.state.ownedDecorIds.includes(meta.firstGiftId)) {
        this.state.ownedDecorIds.push(meta.firstGiftId);
        if (!this.state.equippedDecor.wall) {
          this.state.equippedDecor.wall = meta.firstGiftId;
        }
      }
      receivedFirstGift = true;
    }

    this.checkAndUnlockFriendFamiliar(friendId);
    return { paperEarned, receivedFirstGift };
  }

  public submitBoatAttempt(): {
    ok: boolean;
    won: boolean;
    paperEarned: number;
    receivedPaddle: boolean;
    message: string;
  } {
    this.rolloverDailyCountersIfNeeded();
    const att = this.state.activeAttempt;
    if (!att) return { ok: false, won: false, paperEarned: 0, receivedPaddle: false, message: '' };

    const submitKey = `attempt_submit:${att.attemptId}`;
    if (this.state.claims[submitKey]) {
      return {
        ok: true,
        won: att.won,
        paperEarned: 0,
        receivedPaddle: false,
        message: att.feedbackText,
      };
    }

    const puzzle = this.getPuzzleById(att.puzzleId);
    const won = isWinningPlacement(puzzle, att.placements);
    this.state.claims[submitKey] = true;
    att.submitted = true;
    att.won = won;

    const { paperEarned, receivedFirstGift } = this.awardMinigameVictoryAndFirstGift(
      'otter',
      won,
      'gift:otter_first_paddle'
    );

    if (won && att.bondCatId && this.state.bondQuests[att.bondCatId]?.status === 'act1_done') {
      this.state.bondQuests[att.bondCatId].status = 'act2_cleared';
    }
    if (won && this.state.dailyCommission.theme === 'riverbend_boat') {
      this.state.dailyCommission.completed = true;
    }

    const message = won
      ? receivedFirstGift
        ? OTTER_DIALOGUES.firstGiftWin
        : OTTER_DIALOGUES.repeatWin
      : receivedFirstGift
        ? OTTER_DIALOGUES.firstGiftThreeTries
        : OTTER_DIALOGUES.incompleteSubmit;
    att.feedbackText = message;

    this.emit('minigame_complete', {
      attemptId: att.attemptId,
      puzzleId: att.puzzleId,
      tier: puzzle.tier,
      result: won ? 'win' : 'incomplete',
    });

    return { ok: true, won, paperEarned, receivedPaddle: receivedFirstGift, message };
  }

  public closeBoatGame(): void {
    if (this.state.activeAttempt?.submitted) {
      this.state.activeAttempt = null;
    }
  }

  // ==================== 2. 雾松 · 灯笼挂在哪 记忆小游戏（24 题 T1+T2） ====================

  public getMemoryPuzzleById(puzzleId: string): MemoryPuzzle {
    return MISTSONG_MEMORY_PUZZLES.find((p) => p.id === puzzleId) ?? MISTSONG_MEMORY_PUZZLES[0];
  }

  public openOrResumeMemoryGame(opts?: {
    isReplay?: boolean;
    forceNew?: boolean;
    puzzleIndex?: number;
    bondCatId?: CatId | null;
  }): MemoryAttemptState {
    this.rolloverDailyCountersIfNeeded();
    if (this.state.activeMemoryAttempt && !this.state.activeMemoryAttempt.submitted && !opts?.forceNew) {
      return this.state.activeMemoryAttempt;
    }

    const isReplay = Boolean(opts?.isReplay);
    const catId =
      opts?.bondCatId ||
      (!isReplay && this.state.activeTrip?.catId) ||
      this.state.historyTrips.find((h) => h.townId === 'mistsong')?.catId ||
      this.state.activeCatId ||
      'momo';
    const tripId = !isReplay && this.state.activeTrip?.townId === 'mistsong' ? this.state.activeTrip.tripId : null;

    const totalAttempts =
      this.state.otter.completedAttempts +
      this.state.friends.fox.completedAttempts +
      this.state.friends.deer.completedAttempts;
    const pool =
      opts?.puzzleIndex !== undefined || totalAttempts >= 5
        ? MISTSONG_MEMORY_PUZZLES
        : MISTSONG_MEMORY_PUZZLES.filter((p) => p.tier === 'T1');
    const idx =
      opts?.puzzleIndex !== undefined
        ? opts.puzzleIndex % MISTSONG_MEMORY_PUZZLES.length
        : this.state.friends.fox.completedAttempts % pool.length;
    const puzzle = opts?.puzzleIndex !== undefined ? MISTSONG_MEMORY_PUZZLES[idx] : pool[idx];
    const attemptId = this.allocId('mem');
    const capReached = this.state.dailyMinigame.winPaperEarned >= DAILY_MINIGAME_PAPER_CAP;

    const attempt: MemoryAttemptState = {
      attemptId,
      puzzleId: puzzle.id,
      catId,
      isReplay,
      tripId,
      bondCatId: opts?.bondCatId ?? null,
      revealedRemainingMs: puzzle.displayMs,
      masked: false,
      replaysRemaining: puzzle.replayBudget,
      usedAdAssist: false,
      slots: Array(puzzle.positions.length).fill(null),
      selectedOptionId: puzzle.options[0],
      submitted: false,
      won: false,
      feedbackText: capReached ? MEMORY_DIALOGUES.dailyCapNotice : MEMORY_DIALOGUES.boardStart,
    };
    this.state.activeMemoryAttempt = attempt;
    this.state.cats[catId].metFriends.fox = true;
    this.emit('minigame_start', { attemptId, puzzleId: puzzle.id, tier: puzzle.tier });
    return attempt;
  }

  public tickMemoryReveal(dtMs: number): void {
    const att = this.state.activeMemoryAttempt;
    if (!att || att.submitted || att.masked) return;
    att.revealedRemainingMs = Math.max(0, att.revealedRemainingMs - Math.max(0, dtMs));
    if (att.revealedRemainingMs === 0) {
      att.masked = true;
      att.feedbackText = MEMORY_DIALOGUES.maskedHint;
    }
  }

  public repeekMemoryPuzzle(): ActionResult {
    const att = this.state.activeMemoryAttempt;
    if (!att || att.submitted) return { ok: false, reason: 'no_active_attempt' };
    if (att.replaysRemaining <= 0) {
      return { ok: false, reason: 'no_repeek_budget', message: '本局免费重看次数已用完啦' };
    }
    const puzzle = this.getMemoryPuzzleById(att.puzzleId);
    att.replaysRemaining -= 1;
    att.masked = false;
    att.revealedRemainingMs = puzzle.displayMs;
    att.feedbackText = MEMORY_DIALOGUES.repeekUsed;
    return { ok: true };
  }

  public selectMemoryLantern(lanternId: string): ActionResult {
    const att = this.state.activeMemoryAttempt;
    if (!att || att.submitted) return { ok: false, reason: 'no_active_attempt' };
    att.selectedOptionId = lanternId;
    return { ok: true };
  }

  public placeMemorySlot(slotIdx: number, lanternId?: string): ActionResult {
    const att = this.state.activeMemoryAttempt;
    if (!att || att.submitted) return { ok: false, reason: 'no_active_attempt' };
    if (slotIdx < 0 || slotIdx >= att.slots.length) return { ok: false, reason: 'bad_slot' };
    if (!att.masked) {
      // 玩家提前开始摆灯时立刻收起示范帘子并作答
      att.masked = true;
      att.revealedRemainingMs = 0;
    }
    const chosen = lanternId ?? att.selectedOptionId;
    if (!chosen) return { ok: false, reason: 'no_option_selected' };
    att.slots[slotIdx] = chosen;
    return { ok: true };
  }

  public clearMemorySlot(slotIdx: number): ActionResult {
    const att = this.state.activeMemoryAttempt;
    if (!att || att.submitted) return { ok: false, reason: 'no_active_attempt' };
    if (slotIdx < 0 || slotIdx >= att.slots.length) return { ok: false, reason: 'bad_slot' };
    att.slots[slotIdx] = null;
    return { ok: true };
  }

  public submitMemoryAttempt(): {
    ok: boolean;
    won: boolean;
    paperEarned: number;
    receivedGift: boolean;
    message: string;
  } {
    this.rolloverDailyCountersIfNeeded();
    const att = this.state.activeMemoryAttempt;
    if (!att) return { ok: false, won: false, paperEarned: 0, receivedGift: false, message: '' };

    const submitKey = `attempt_submit:${att.attemptId}`;
    if (this.state.claims[submitKey]) {
      return { ok: true, won: att.won, paperEarned: 0, receivedGift: false, message: att.feedbackText };
    }

    const puzzle = this.getMemoryPuzzleById(att.puzzleId);
    const won =
      att.slots.length === puzzle.targetItemIds.length &&
      att.slots.every((id, i) => id === puzzle.targetItemIds[i]);

    this.state.claims[submitKey] = true;
    att.submitted = true;
    att.won = won;
    att.masked = true;

    const { paperEarned, receivedFirstGift } = this.awardMinigameVictoryAndFirstGift('fox', won);
    if (won && att.bondCatId && this.state.bondQuests[att.bondCatId]?.status === 'act1_done') {
      this.state.bondQuests[att.bondCatId].status = 'act2_cleared';
    }
    if (won && this.state.dailyCommission.theme === 'mistsong_lantern') {
      this.state.dailyCommission.completed = true;
    }
    const message = won ? MEMORY_DIALOGUES.win : MEMORY_DIALOGUES.incomplete;
    att.feedbackText = message;

    this.emit('minigame_complete', {
      attemptId: att.attemptId,
      puzzleId: att.puzzleId,
      tier: puzzle.tier,
      result: won ? 'win' : 'incomplete',
    });

    return { ok: true, won, paperEarned, receivedGift: receivedFirstGift, message };
  }

  public retryCurrentMemoryPuzzle(): MemoryAttemptState | null {
    const prev = this.state.activeMemoryAttempt;
    if (!prev) return null;
    const pIdx = MISTSONG_MEMORY_PUZZLES.findIndex((p) => p.id === prev.puzzleId);
    const next = this.openOrResumeMemoryGame({
      isReplay: prev.isReplay,
      forceNew: true,
      puzzleIndex: pIdx >= 0 ? pIdx : 0,
      bondCatId: prev.bondCatId ?? null,
    });
    this.emit('minigame_retry', { attemptId: next.attemptId, puzzleId: next.puzzleId });
    return next;
  }

  public closeMemoryGame(): void {
    if (this.state.activeMemoryAttempt?.submitted) {
      this.state.activeMemoryAttempt = null;
    }
  }

  // ==================== 3. 星坡 · 星图对一对 观察小游戏（24 局 / 72 轮） ====================

  public getObservePuzzleById(puzzleId: string): ObservationPuzzle {
    return STARHILL_OBSERVE_PUZZLES.find((p) => p.id === puzzleId) ?? STARHILL_OBSERVE_PUZZLES[0];
  }

  public openOrResumeObserveGame(opts?: {
    isReplay?: boolean;
    forceNew?: boolean;
    puzzleIndex?: number;
    bondCatId?: CatId | null;
  }): ObserveAttemptState {
    this.rolloverDailyCountersIfNeeded();
    if (this.state.activeObserveAttempt && !this.state.activeObserveAttempt.submitted && !opts?.forceNew) {
      return this.state.activeObserveAttempt;
    }

    const isReplay = Boolean(opts?.isReplay);
    const catId =
      opts?.bondCatId ||
      (!isReplay && this.state.activeTrip?.catId) ||
      this.state.historyTrips.find((h) => h.townId === 'starhill')?.catId ||
      this.state.activeCatId ||
      'nuonuo';
    const tripId = !isReplay && this.state.activeTrip?.townId === 'starhill' ? this.state.activeTrip.tripId : null;

    const totalAttempts =
      this.state.otter.completedAttempts +
      this.state.friends.fox.completedAttempts +
      this.state.friends.deer.completedAttempts;
    const pool =
      opts?.puzzleIndex !== undefined || totalAttempts >= 5
        ? STARHILL_OBSERVE_PUZZLES
        : STARHILL_OBSERVE_PUZZLES.filter((p) => p.tier === 'T1');
    const idx =
      opts?.puzzleIndex !== undefined
        ? opts.puzzleIndex % STARHILL_OBSERVE_PUZZLES.length
        : this.state.friends.deer.completedAttempts % pool.length;
    const puzzle = opts?.puzzleIndex !== undefined ? STARHILL_OBSERVE_PUZZLES[idx] : pool[idx];
    const attemptId = this.allocId('obs');
    const capReached = this.state.dailyMinigame.winPaperEarned >= DAILY_MINIGAME_PAPER_CAP;

    const attempt: ObserveAttemptState = {
      attemptId,
      puzzleId: puzzle.id,
      catId,
      isReplay,
      tripId,
      bondCatId: opts?.bondCatId ?? null,
      roundIndex: 0,
      chosenOptionIndices: [null, null, null],
      usedAdAssist: false,
      assistedRoundIndices: [],
      submitted: false,
      won: false,
      correctCount: 0,
      feedbackText: capReached ? OBSERVE_DIALOGUES.dailyCapNotice : OBSERVE_DIALOGUES.boardStart,
    };
    this.state.activeObserveAttempt = attempt;
    this.state.cats[catId].metFriends.deer = true;
    this.emit('minigame_start', { attemptId, puzzleId: puzzle.id, tier: puzzle.tier });
    return attempt;
  }

  public chooseObserveOption(optionIdx: number): {
    ok: boolean;
    finishedRound: boolean;
    allPicked: boolean;
  } {
    const att = this.state.activeObserveAttempt;
    if (!att || att.submitted) return { ok: false, finishedRound: false, allPicked: false };
    if (optionIdx < 0 || optionIdx > 5) return { ok: false, finishedRound: false, allPicked: false };

    att.chosenOptionIndices[att.roundIndex] = optionIdx;
    if (att.roundIndex < 2) {
      att.roundIndex = (att.roundIndex + 1) as 0 | 1 | 2;
      att.feedbackText = OBSERVE_DIALOGUES.roundNext;
      return { ok: true, finishedRound: true, allPicked: false };
    }
    return { ok: true, finishedRound: true, allPicked: true };
  }

  public submitObserveAttempt(): {
    ok: boolean;
    won: boolean;
    correctCount: number;
    paperEarned: number;
    receivedGift: boolean;
    message: string;
  } {
    this.rolloverDailyCountersIfNeeded();
    const att = this.state.activeObserveAttempt;
    if (!att) {
      return { ok: false, won: false, correctCount: 0, paperEarned: 0, receivedGift: false, message: '' };
    }

    const submitKey = `attempt_submit:${att.attemptId}`;
    if (this.state.claims[submitKey]) {
      return {
        ok: true,
        won: att.won,
        correctCount: att.correctCount,
        paperEarned: 0,
        receivedGift: false,
        message: att.feedbackText,
      };
    }

    const puzzle = this.getObservePuzzleById(att.puzzleId);
    let correctCount = 0;
    for (let i = 0; i < 3; i++) {
      if (att.chosenOptionIndices[i] === puzzle.rounds[i].correctIndex) {
        correctCount += 1;
      }
    }
    const won = correctCount >= 2;
    this.state.claims[submitKey] = true;
    att.submitted = true;
    att.won = won;
    att.correctCount = correctCount;

    const { paperEarned, receivedFirstGift } = this.awardMinigameVictoryAndFirstGift('deer', won);
    if (won && att.bondCatId && this.state.bondQuests[att.bondCatId]?.status === 'act1_done') {
      this.state.bondQuests[att.bondCatId].status = 'act2_cleared';
    }
    if (won && this.state.dailyCommission.theme === 'starhill_star') {
      this.state.dailyCommission.completed = true;
    }
    const message = won ? OBSERVE_DIALOGUES.win : OBSERVE_DIALOGUES.incomplete;
    att.feedbackText = message;

    this.emit('minigame_complete', {
      attemptId: att.attemptId,
      puzzleId: att.puzzleId,
      tier: puzzle.tier,
      result: won ? 'win' : 'incomplete',
    });

    return { ok: true, won, correctCount, paperEarned, receivedGift: receivedFirstGift, message };
  }

  public retryCurrentObservePuzzle(): ObserveAttemptState | null {
    const prev = this.state.activeObserveAttempt;
    if (!prev) return null;
    const pIdx = STARHILL_OBSERVE_PUZZLES.findIndex((p) => p.id === prev.puzzleId);
    const next = this.openOrResumeObserveGame({
      isReplay: prev.isReplay,
      forceNew: true,
      puzzleIndex: pIdx >= 0 ? pIdx : 0,
      bondCatId: prev.bondCatId ?? null,
    });
    this.emit('minigame_retry', { attemptId: next.attemptId, puzzleId: next.puzzleId });
    return next;
  }

  public closeObserveGame(): void {
    if (this.state.activeObserveAttempt?.submitted) {
      this.state.activeObserveAttempt = null;
    }
  }

  // ==================== 六位外镇朋友熟识解锁与做客场景 ====================

  private checkAndUnlockFriendFamiliar(friendId: FriendId): void {
    const fState = this.state.friends[friendId];
    const meta = FRIENDS_CATALOG[friendId];
    const meetsGame = meta.minigameTheme ? fState.completedAttempts >= 1 : true;
    if (!fState.familiarUnlocked && fState.visitedTripIds.length >= 3 && meetsGame) {
      fState.familiarUnlocked = true;
    }
  }

  public startFriendVisit(friendId: FriendId, replay = false): ActionResult {
    const fState = this.state.friends[friendId];
    const meta = FRIENDS_CATALOG[friendId];
    if (!fState.familiarUnlocked) {
      const needGame = meta.minigameTheme ? '并陪他玩过一局' : '';
      return {
        ok: false,
        reason: 'not_familiar',
        message: `去过${meta.townName}三趟${needGame}后解锁邀请`,
      };
    }

    if (replay) {
      if (!fState.firstVisitCompleted || !fState.hostCatId) {
        return { ok: false, reason: 'not_completed_yet' };
      }
      this.state.activeVisit = {
        friendId,
        visitId: this.allocId('visit_replay'),
        hostCatId: fState.hostCatId,
        isReplay: true,
        heading: fState.chosenHeading,
        completed: true,
      };
      return { ok: true };
    }

    if (fState.firstVisitCompleted) {
      return this.startFriendVisit(friendId, true);
    }

    if (!this.state.activeCatId || this.state.activeTrip) {
      return { ok: false, reason: 'cat_away', message: '等猫回家结算完，再请朋友来院里坐坐吧' };
    }

    const visitId = this.allocId('visit');
    this.state.activeVisit = {
      friendId,
      visitId,
      hostCatId: this.state.activeCatId,
      isReplay: false,
      heading: null,
      completed: false,
    };
    this.emit('friend_visit_start', { friendId, catId: this.state.activeCatId, visitId });
    return { ok: true };
  }

  public startOtterVisit(replay = false): ActionResult {
    return this.startFriendVisit('otter', replay);
  }

  public chooseFriendVisitChoice(heading: BoatHeading): {
    ok: boolean;
    replyText?: string;
    receivedGift?: boolean;
    giftName?: string;
  } {
    const v = this.state.activeVisit;
    if (!v) return { ok: false };
    v.heading = heading;
    const dlg = FRIEND_DIALOGUES[v.friendId];
    const chosenOpt = dlg.visitChoices.find((c) => c.id === heading) ?? dlg.visitChoices[0];
    const replyText = chosenOpt.replyText;

    if (v.isReplay) {
      return { ok: true, replyText, receivedGift: false };
    }

    v.completed = true;
    const fState = this.state.friends[v.friendId];
    const meta = FRIENDS_CATALOG[v.friendId];
    const claimKey =
      v.friendId === 'otter' ? 'gift:otter_familiar_boat' : `gift:familiar:${v.friendId}`;

    let receivedGift = false;
    if (!this.state.claims[claimKey]) {
      this.state.claims[claimKey] = true;
      fState.firstVisitCompleted = true;
      fState.chosenHeading = heading;
      fState.hostCatId = v.hostCatId;
      fState.visitDateStr = toBeijingDayKey(this.clock.nowMs());

      if (!this.state.ownedDecorIds.includes(meta.familiarGiftId)) {
        this.state.ownedDecorIds.push(meta.familiarGiftId);
      }
      this.state.equippedDecor.keepsake = meta.familiarGiftId;

      const visitIllustId = `illust_${v.friendId}_visit`;
      if (ILLUSTRATIONS[visitIllustId] && !this.state.ownedIllustrations.includes(visitIllustId)) {
        this.state.ownedIllustrations.push(visitIllustId);
      }
      receivedGift = true;
      this.emit('friend_visit_complete', { friendId: v.friendId, catId: v.hostCatId, visitId: v.visitId });
    }
    return { ok: true, replyText, receivedGift, giftName: meta.familiarGiftName };
  }

  public chooseVisitBoatHeading(heading: BoatHeading): {
    ok: boolean;
    replyText?: string;
    receivedBoat?: boolean;
  } {
    const res = this.chooseFriendVisitChoice(heading);
    return {
      ok: res.ok,
      replyText: res.replyText,
      receivedBoat: res.receivedGift,
    };
  }

  public closeVisitScene(): void {
    this.state.activeVisit = null;
  }

  // ==================== 小院常规装饰与照片夹 ====================

  public craftOrToggleDecor(decorId: string): ActionResult {
    const spec = DECOR_CATALOG.find((d) => d.id === decorId);
    if (!spec) return { ok: false, reason: 'unknown_decor' };

    if (!this.state.ownedDecorIds.includes(decorId)) {
      if (spec.kind !== 'regular') {
        return { ok: false, reason: 'milestone_only', message: '这件礼物通过外镇朋友相遇、做客或故事结局获得' };
      }
      if (this.state.paperBalance < spec.costPaper) {
        return { ok: false, reason: 'insufficient_paper', message: `彩纸还差 ${spec.costPaper - this.state.paperBalance} 张` };
      }
      const claimKey = `craft:${decorId}`;
      if (!this.state.claims[claimKey]) {
        this.state.claims[claimKey] = true;
        this.state.paperBalance -= spec.costPaper;
        this.state.ownedDecorIds.push(decorId);
      }
      this.state.equippedDecor[spec.slot] = decorId;
      this.emit('decor_craft', { decorId, cost: spec.costPaper });
      return { ok: true, message: `已做好并摆上「${spec.name}」` };
    }

    if (this.state.equippedDecor[spec.slot] === decorId) {
      delete this.state.equippedDecor[spec.slot];
      return { ok: true, message: `已把「${spec.name}」收进柜子` };
    }
    this.state.equippedDecor[spec.slot] = decorId;
    return { ok: true, message: `已把「${spec.name}」摆进小院` };
  }

  public setDeskClipPhoto(photoId: string): ActionResult {
    if (!this.state.ownedPhotoIds.includes(photoId)) return { ok: false, reason: 'not_owned' };
    this.state.deskPhotoId = photoId;
    return { ok: true, message: `木夹底座已换上《${ALL_PHOTOS[photoId]?.title ?? '风景照'}》` };
  }

  // ==================== 七猫结缘副本、家具精装焕新与每日委托 ====================

  public chooseBondAct1(catId: Exclude<CatId, 'xiaoju'>, choiceId: string): ActionResult {
    const spec = CAT_BOND_INSTANCES[catId];
    const bState = this.state.bondQuests[catId];
    if (!spec || !bState) return { ok: false, reason: 'invalid_cat' };
    if (bState.status === 'locked') {
      return { ok: false, reason: 'bond_locked', message: '先去对应小镇打探传闻线索再来结缘吧' };
    }
    if (bState.status === 'recruited') {
      return { ok: true, message: `${CAT_PROFILES[catId].name}早已入住小院啦` };
    }
    const chosen = spec.act1Choices.find((c) => c.id === choiceId);
    if (!chosen) return { ok: false, reason: 'invalid_choice' };
    bState.chosenAct1OptionId = chosen.id;
    if (bState.status === 'clue_found') {
      bState.status = 'act1_done';
    }
    this.emit('bond_act1_done', { catId, choiceId: chosen.id });
    return { ok: true, message: chosen.reply };
  }

  public startBondPuzzle(catId: Exclude<CatId, 'xiaoju'>): {
    ok: boolean;
    theme?: 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star';
    reason?: string;
  } {
    const spec = CAT_BOND_INSTANCES[catId];
    const bState = this.state.bondQuests[catId];
    if (!spec || !bState) return { ok: false, reason: 'invalid_cat' };
    if (bState.status === 'locked' || bState.status === 'clue_found') {
      return { ok: false, reason: 'need_act1_first' };
    }
    if (spec.puzzleTheme === 'riverbend_boat') {
      this.openOrResumeBoatGame({ isReplay: true, forceNew: true, puzzleIndex: spec.puzzleIndex, bondCatId: catId });
    } else if (spec.puzzleTheme === 'mistsong_lantern') {
      this.openOrResumeMemoryGame({ isReplay: true, forceNew: true, puzzleIndex: spec.puzzleIndex, bondCatId: catId });
    } else {
      this.openOrResumeObserveGame({ isReplay: true, forceNew: true, puzzleIndex: spec.puzzleIndex, bondCatId: catId });
    }
    return { ok: true, theme: spec.puzzleTheme };
  }

  public completeBondQuest(catId: Exclude<CatId, 'xiaoju'>): ActionResult & { bonusPaper?: number } {
    const bState = this.state.bondQuests[catId];
    if (!bState) return { ok: false, reason: 'invalid_cat' };
    if (bState.status === 'recruited') {
      return { ok: true, bonusPaper: 0, message: `${CAT_PROFILES[catId].name}已经住在旅人小院里啦` };
    }
    if (bState.status !== 'act2_cleared') {
      return { ok: false, reason: 'act2_not_cleared', message: '先替新伙伴解决第二幕里的小麻烦吧' };
    }

    const claimKey = `bond_recruit:${catId}`;
    let bonusPaper = 0;
    if (!this.state.claims[claimKey]) {
      this.state.claims[claimKey] = true;
      bonusPaper = BOND_COMPLETE_PAPER;
      this.state.paperBalance += BOND_COMPLETE_PAPER;
    }
    bState.status = 'recruited';
    if (!this.state.recruitedCatIds.includes(catId)) {
      this.state.recruitedCatIds.push(catId);
    }
    if (!this.state.activeTrip) {
      this.state.activeCatId = catId;
    }
    this.emit('bond_recruited', { catId, bonusPaper });
    return {
      ok: true,
      bonusPaper,
      message: `${CAT_PROFILES[catId].name}正式住进旅人小院！获赠 ${bonusPaper} 彩纸并解锁专属主线`,
    };
  }

  public polishDecor(decorId: string): ActionResult {
    const spec = DECOR_CATALOG.find((d) => d.id === decorId);
    if (!spec || spec.kind !== 'regular') {
      return { ok: false, reason: 'not_regular_decor' };
    }
    if (!this.state.ownedDecorIds.includes(decorId)) {
      return { ok: false, reason: 'not_owned', message: '需要先制作这件家具才能精装焕新' };
    }
    if (this.state.polishedDecorIds.includes(decorId)) {
      return { ok: false, reason: 'already_polished', message: '这件家具已经精装焕新过啦' };
    }
    if (this.state.paperBalance < DECOR_POLISH_COST) {
      return {
        ok: false,
        reason: 'insufficient_paper',
        message: `精装焕新需要 ${DECOR_POLISH_COST} 彩纸，还差 ${DECOR_POLISH_COST - this.state.paperBalance} 张`,
      };
    }
    const claimKey = `polish:${decorId}`;
    if (!this.state.claims[claimKey]) {
      this.state.claims[claimKey] = true;
      this.state.paperBalance -= DECOR_POLISH_COST;
      this.state.polishedDecorIds.push(decorId);
    }
    this.state.equippedDecor[spec.slot] = decorId;
    this.emit('decor_polish', { decorId, cost: DECOR_POLISH_COST });
    return { ok: true, message: `已替「${spec.name}」精装焕新并摆上小院` };
  }

  public claimDailyCommission(): ActionResult & { bonusPaper?: number } {
    this.rolloverDailyCountersIfNeeded();
    const dc = this.state.dailyCommission;
    if (!dc.completed) {
      return { ok: false, reason: 'not_completed', message: '先完成今日邮差委托再领赏吧' };
    }
    if (dc.claimed) {
      return { ok: true, bonusPaper: 0, message: '今日委托奖励已经领过啦' };
    }
    const claimKey = `commission:${dc.dayKey}`;
    if (!this.state.claims[claimKey]) {
      this.state.claims[claimKey] = true;
      dc.claimed = true;
      this.state.paperBalance += dc.bonusPaper;
      this.state.postmanStamps += 1;
      this.emit('commission_claim', { dayKey: dc.dayKey, bonusPaper: dc.bonusPaper });
    }
    return {
      ok: true,
      bonusPaper: dc.bonusPaper,
      message: `完成今日邮差委托！获赠 ${dc.bonusPaper} 彩纸（邮差火漆章 ${this.state.postmanStamps} 枚）`,
    };
  }

  // ==================== 四层温控激励视频状态机（4 大循环点位） ====================

  private getCurrentUnfinishedPuzzleKind(): 'boat' | 'memory' | 'observe' | null {
    if (this.state.activeAttempt && !this.state.activeAttempt.submitted) return 'boat';
    if (this.state.activeMemoryAttempt && !this.state.activeMemoryAttempt.submitted) return 'memory';
    if (this.state.activeObserveAttempt && !this.state.activeObserveAttempt.submitted) return 'observe';
    return null;
  }

  private pickUnownedPhotoForTrip(trip: TripRecord): string | null {
    if (trip.townId === 'courtyard_edge') return null;
    const pool = TOWN_PHOTOS_BY_ID[trip.townId];
    const unowned = pool.filter((p) => !this.state.ownedPhotoIds.includes(p.id));
    return unowned[0]?.id ?? null;
  }

  public canOfferAd(
    slot: AdSlot,
    tripId?: string
  ): {
    available: boolean;
    reason?: string;
  } {
    this.rolloverDailyCountersIfNeeded();
    const now = this.clock.nowMs();
    if (
      !this.state.settings.bypassFirstDayAdGuard &&
      (!this.state.tutorialDone || now - this.state.accountCreatedAtMs < AD_ONBOARDING_GUARD_MS)
    ) {
      return { available: false, reason: 'onboarding_protection' };
    }

    if (this.state.ads.totalShownToday >= AD_DAILY_TOTAL_CAP) {
      return { available: false, reason: 'daily_total_cap' };
    }
    if (this.state.ads.lastShownAtMs > 0 && now - this.state.ads.lastShownAtMs < AD_COOLDOWN_MS) {
      return { available: false, reason: 'cooldown_90s' };
    }

    if (slot === 'island_speedboat' || slot === 'island_ticket') {
      const port = this.getIslandForecast();
      if (port.active || this.islandState.reserved) return {available: false, reason: 'already_at_sea'};
      if (!port.visitsLeft) return {available: false, reason: 'island_daily_cap'};
      if (slot === 'island_speedboat' && !port.speedboatAvailable) return {available: false, reason: 'speedboat_unavailable'};
      return {available: true};
    }

    if (slot === 'trip_speedup') {
      const t = this.state.activeTrip;
      if (!t || t.townId === 'courtyard_edge' || t.durationHours < 0.5 || now >= t.returnAtMs) {
        return { available: false, reason: 'no_active_outer_trip' };
      }
      const perTripCap = t.durationHours >= 6 ? 2 : 1;
      if ((t.speedupUsedCount ?? 0) >= perTripCap) {
        return { available: false, reason: 'trip_speedup_cap' };
      }
      if (this.state.ads.speedupShownToday >= 3) {
        return { available: false, reason: 'slot_daily_cap' };
      }
      return { available: true };
    }

    if (slot === 'stall_bell') {
      const hasGoods = this.state.world.stallSlots.some((s) => Boolean(s.itemId));
      return hasGoods ? { available: true } : { available: false, reason: 'stall_empty' };
    }

    if (slot === 'fishing_bait') {
      return this.state.world.fishingBuffCharges > 0
        ? { available: false, reason: 'bait_active' }
        : { available: true };
    }

    if (slot === 'pot_double') {
      return this.state.world.doubleCookCharge
        ? { available: false, reason: 'double_cook_active' }
        : { available: true };
    }

    if (slot === 'stamina_tea') {
      return this.state.world.stamina >= this.getMaxStamina()
        ? { available: false, reason: 'stamina_full' }
        : { available: true };
    }

    if (slot === 'puzzle_assist') {
      const kind = this.getCurrentUnfinishedPuzzleKind();
      if (!kind) return { available: false, reason: 'no_active_puzzle' };
      const alreadyUsed =
        (kind === 'boat' && Boolean(this.state.activeAttempt?.usedAdAssist)) ||
        (kind === 'memory' && Boolean(this.state.activeMemoryAttempt?.usedAdAssist)) ||
        (kind === 'observe' && Boolean(this.state.activeObserveAttempt?.usedAdAssist));
      if (alreadyUsed) return { available: false, reason: 'puzzle_assist_used' };
      if (this.state.ads.assistShownToday >= 2) return { available: false, reason: 'slot_daily_cap' };
      return { available: true };
    }

    if (slot === 'bag_broth') {
      if (!this.state.tutorialDone || this.state.activeTrip) {
        return { available: false, reason: 'trip_not_idle' };
      }
      if (this.state.ads.nextTripBrothPrepared) {
        return { available: false, reason: 'broth_already_prepared' };
      }
      if (this.state.ads.brothShownToday >= 2) return { available: false, reason: 'slot_daily_cap' };
      return { available: true };
    }

    if (slot === 'extra_photo') {
      const targetTrip = tripId
        ? this.state.historyTrips.find((h) => h.tripId === tripId && h.townId !== 'courtyard_edge')
        : this.state.historyTrips.find((h) => h.townId !== 'courtyard_edge');
      if (!targetTrip) return { available: false, reason: 'no_outer_trip' };
      const pool = TOWN_PHOTOS_BY_ID[targetTrip.townId as DestinationTownId];
      const unowned = pool.filter((p) => !this.state.ownedPhotoIds.includes(p.id));
      if (unowned.length === 0) return { available: false, reason: 'photo_pool_completed' };
      if (this.state.ads.tripExtraPhotoClaimed[targetTrip.tripId]) {
        return { available: false, reason: 'trip_quota_used' };
      }
      if (this.state.ads.photoShownToday >= 2) return { available: false, reason: 'slot_daily_cap' };
      return { available: true };
    }

    // slot === 'extra_paper'：当常规家具未买满 或 仍有常规家具未精装焕新时保持开放
    const hasDecorNeed = DECOR_CATALOG.some(
      (d) =>
        d.kind === 'regular' &&
        (!this.state.ownedDecorIds.includes(d.id) || !this.state.polishedDecorIds.includes(d.id))
    );
    if (!hasDecorNeed) return { available: false, reason: 'decor_catalog_completed' };
    if (this.state.ads.paperShownToday >= 2) return { available: false, reason: 'slot_daily_cap' };
    return { available: true };
  }

  public performSimulatedAd(
    slot: AdSlot,
    outcome: 'completed' | 'cancelled' | 'load_failed',
    opts?: { tripId?: string; adEventId?: string; simulateWriteFailure?: boolean }
  ): ActionResult & { grantedPhotoId?: string; grantedPaper?: number } {
    const adEventId = opts?.adEventId ?? this.allocId('sim_ad');
    const claimKey = `ad:${adEventId}`;
    if (this.state.claims[claimKey]) {
      return { ok: true, message: '该次礼券奖励已领取过' };
    }
    if (this.state.pendingAdRecovery.some(item => item.adEventId === adEventId)) {
      return {ok: false, reason: 'awaiting_recovery', message: '这份奖励已经留在待领取记录里。'};
    }
    const ferryAd = slot === 'island_ticket' || slot === 'island_speedboat';
    const offer = ferryAd && this.islandAdOffer?.id === adEventId && this.islandAdOffer.slot === slot
      ? this.islandAdOffer : null;
    if (offer) this.islandAdOffer = null;
    if (ferryAd && this.state.claims['closed:' + adEventId]) {
      return {ok: false, reason: 'ad_already_closed', message: '这场小剧场已经结束。'};
    }

    const check = this.canOfferAd(slot, opts?.tripId);
    if (!check.available && !offer) {
      return { ok: false, reason: check.reason, message: '当前暂未开放加赠小剧场，日常游玩不受影响' };
    }

    if (outcome === 'load_failed') {
      if (ferryAd) this.state.claims['closed:' + adEventId] = true;
      return { ok: false, reason: 'load_failed', message: '小院驿站信片暂未就绪，日常游玩照常继续' };
    }

    const now = this.clock.nowMs();
    this.state.ads.totalShownToday += 1;
    this.state.ads.lastShownAtMs = now;
    if (slot === 'trip_speedup') this.state.ads.speedupShownToday += 1;
    else if (slot === 'puzzle_assist') this.state.ads.assistShownToday += 1;
    else if (slot === 'bag_broth') this.state.ads.brothShownToday += 1;
    else if (slot === 'extra_photo') this.state.ads.photoShownToday += 1;
    else if (slot !== 'island_ticket' && slot !== 'island_speedboat') this.state.ads.paperShownToday += 1;
    this.emit('ad_show', { adSlot: slot, adEventId });

    if (outcome === 'cancelled') {
      if (ferryAd) this.state.claims['closed:' + adEventId] = true;
      return { ok: false, reason: 'cancelled', message: '已收起小剧场，原旅行与小游戏不受影响' };
    }

    this.emit('ad_complete', { adSlot: slot, adEventId });
    if (slot === 'island_speedboat') {
      const port = this.getIslandForecast();
      const islands = this.islandState;
      // 播放中开潮仍兑现快艇；错过原出海日期或船位已被用掉时，保留一张不限日期的顺风票。
      if ((offer && offer.dayKey !== port.dayKey) || !port.visitsLeft || port.active || islands.reserved || islands.day!.usedSpeedboat) {
        slot = 'island_ticket';
      } else {
        islands.reserved = beginIslandVisit(islands, true);
      }
    }

    const targetTripId =
      opts?.tripId ??
      this.state.activeTrip?.tripId ??
      this.state.historyTrips.find((h) => h.townId !== 'courtyard_edge')?.tripId;

    if (opts?.simulateWriteFailure) {
      this.state.pendingAdRecovery.push({ adEventId, slot, tripId: targetTripId });
      return { ok: false, reason: 'write_failed_saved_recovery', message: '存档繁忙，已保留待恢复奖励记录' };
    }

    return this.grantConfirmedAdReward(adEventId, slot, targetTripId);
  }

  public recoverPendingAdRewards(): number {
    const list = [...this.state.pendingAdRecovery];
    this.state.pendingAdRecovery = [];
    let count = 0;
    for (const item of list) {
      const res = this.grantConfirmedAdReward(item.adEventId, item.slot, item.tripId);
      if (res.ok) count += 1;
    }
    return count;
  }

  private grantConfirmedAdReward(
    adEventId: string,
    slot: AdSlot,
    tripId?: string
  ): ActionResult & { grantedPhotoId?: string; grantedPaper?: number } {
    const claimKey = `ad:${adEventId}`;
    if (this.state.claims[claimKey]) return { ok: true };
    this.state.claims[claimKey] = true;

    if (slot === 'island_ticket') {
      this.islandState.tickets++;
      this.emit('ad_reward_claim', {adSlot: slot, adEventId});
      return {ok: true, message: '阿噗夹了一张顺风船票在你的船票册里，开潮时拿来乘船吧。'};
    }
    if (slot === 'island_speedboat') {
      const islands = this.islandState;
      if (!islands.reserved) return {ok: false, reason: 'no_reserved_crossing'};
      islands.active = islands.reserved;
      islands.reserved = null;
      this.emit('ad_reward_claim', {adSlot: slot, adEventId});
      return {ok: true, message: '阿噗的小艇已经靠上' + ISLANDS[islands.active.islandId].name + '。'};
    }

    if (slot === 'trip_speedup') {
      const t = this.state.activeTrip;
      if (!t || t.townId === 'courtyard_edge') return { ok: false, reason: 'no_active_trip' };
      const twoHoursMs = 2 * 3600 * 1000;
      t.startAtMs -= twoHoursMs;
      t.midpointAtMs -= twoHoursMs;
      t.returnAtMs -= twoHoursMs;
      t.speedupUsedCount = (t.speedupUsedCount ?? 0) + 1;
      this.emit('ad_reward_claim', { adSlot: slot, adEventId });
      const arrived = this.clock.nowMs() >= t.returnAtMs;
      return {
        ok: true,
        message: arrived ? '邮差顺风捎回一程，小猫已经到院门口啦！' : '邮差顺风捎了一程，剩余路程立减 2 小时！',
      };
    }

    if (slot === 'puzzle_assist') {
      const kind = this.getCurrentUnfinishedPuzzleKind();
      if (kind === 'boat' && this.state.activeAttempt) {
        const att = this.state.activeAttempt;
        const puzzle = this.getPuzzleById(att.puzzleId);
        const solved = solvePlacementPuzzle(puzzle).solutions[0];
        if (solved) {
          const nextPiece =
            solved.find((sp) => !att.placements.some((p) => p.pieceId === sp.pieceId)) ?? solved[0];
          att.placements = att.placements.filter((p) => p.pieceId !== nextPiece.pieceId);
          att.placements.push({ ...nextPiece, anchor: { ...nextPiece.anchor } });
          att.hintPlacement = null;
          att.usedAdAssist = true;
          att.feedbackText = '「行家锦囊已替你稳稳摆妥一件行李！」';
        }
        this.emit('ad_reward_claim', { adSlot: slot, adEventId });
        return { ok: true, message: '行家锦囊已替你摆妥一件核心行李！' };
      }
      if (kind === 'memory' && this.state.activeMemoryAttempt) {
        const att = this.state.activeMemoryAttempt;
        const puzzle = this.getMemoryPuzzleById(att.puzzleId);
        att.masked = false;
        att.revealedRemainingMs = 8000;
        if (puzzle.targetItemIds[0]) {
          att.slots[0] = puzzle.targetItemIds[0];
        }
        att.usedAdAssist = true;
        att.feedbackText = '「行家锦囊重新点亮灯檐 8 秒，还顺手挂稳了第一盏！」';
        this.emit('ad_reward_claim', { adSlot: slot, adEventId });
        return { ok: true, message: '行家锦囊延长亮灯 8 秒并挂好首盏花灯！' };
      }
      if (kind === 'observe' && this.state.activeObserveAttempt) {
        const att = this.state.activeObserveAttempt;
        const puzzle = this.getObservePuzzleById(att.puzzleId);
        const curRound = att.roundIndex;
        const correctIdx = puzzle.rounds[curRound].correctIndex;
        att.usedAdAssist = true;
        att.assistedRoundIndices = [...(att.assistedRoundIndices ?? []), curRound];
        att.chosenOptionIndices[curRound] = correctIdx;
        if (curRound < 2) {
          att.roundIndex = (curRound + 1) as 0 | 1 | 2;
        }
        att.feedbackText = `「行家锦囊替你圈定第 ${curRound + 1} 轮真星图（选第 ${correctIdx + 1} 幅）！」`;
        this.emit('ad_reward_claim', { adSlot: slot, adEventId });
        return { ok: true, message: `行家锦囊已圈定第 ${curRound + 1} 轮正确星图！` };
      }
      return { ok: false, reason: 'no_active_puzzle' };
    }

    if (slot === 'bag_broth') {
      this.state.ads.nextTripBrothPrepared = true;
      this.emit('ad_reward_claim', { adSlot: slot, adEventId });
      return { ok: true, message: '已备好鲜鱼暖汤！下趟归来额外加赠彩纸并必遇伙伴' };
    }

    if (slot === 'stall_bell') {
      this.emit('ad_reward_claim', { adSlot: slot, adEventId });
      return this.callStallBuyersNow(1.5);
    }

    if (slot === 'fishing_bait') {
      this.state.world.fishingBuffCharges += 2;
      this.emit('ad_reward_claim', { adSlot: slot, adEventId });
      return { ok: true, message: '装好【特制鲜虾金饵】！接下来 2 竿必出稀有大货或沉水奇物' };
    }

    if (slot === 'pot_double') {
      this.state.world.doubleCookCharge = true;
      this.emit('ad_reward_claim', { adSlot: slot, adEventId });
      return { ok: true, message: '已架旺灶火！下次铁锅烹饪直接双份出锅' };
    }

    if (slot === 'stamina_tea') {
      const maxS = this.getMaxStamina();
      this.state.world.stamina = Math.min(maxS, this.state.world.stamina + 8);
      this.emit('ad_reward_claim', { adSlot: slot, adEventId });
      return { ok: true, message: `喝下邮差递来的热草茶，体力回复至 ${this.state.world.stamina}/${maxS}` };
    }

    if (slot === 'extra_photo') {
      const targetTrip = tripId
        ? this.state.historyTrips.find((h) => h.tripId === tripId && h.townId !== 'courtyard_edge')
        : this.state.historyTrips.find((h) => h.townId !== 'courtyard_edge');
      const unownedId = targetTrip ? this.pickUnownedPhotoForTrip(targetTrip) : RIVERBEND_PHOTOS.find((p) => !this.state.ownedPhotoIds.includes(p.id))?.id ?? null;
      if (!unownedId) return { ok: false, reason: 'photo_pool_completed' };
      this.state.ownedPhotoIds.push(unownedId);
      if (targetTrip) this.state.ads.tripExtraPhotoClaimed[targetTrip.tripId] = true;
      this.emit('ad_reward_claim', { adSlot: slot, adEventId });
      const title = ALL_PHOTOS[unownedId]?.title ?? '风景照';
      return { ok: true, grantedPhotoId: unownedId, message: `多洗出一张《${title}》` };
    }

    this.state.paperBalance += AD_EXTRA_PAPER;
    this.emit('ad_reward_claim', { adSlot: slot, adEventId });
    return { ok: true, grantedPaper: AD_EXTRA_PAPER, message: `收到了 ${AD_EXTRA_PAPER} 张温润彩纸` };
  }

  // ==================== 开放箱庭世界系统（钓鱼/采集/秘境/烹饪/摆摊/跑商/支线/主线） ====================

  private nextWorldSeed(): number {
    const seq = this.state.nextSeq++;
    const t = this.clock.nowMs() >>> 0;
    return ((seq * 1103515245 + t + 12345) >>> 0) % 100000;
  }

  public discoverScenicSecret(town: DestinationTownId, index: number) {
    const result = touchSecret(this.state.world.fieldwork, town, index, this.weather.kind, this.getCurrentTimePeriod());
    this.state.paperBalance += result.paper;
    return result;
  }

  public donateToMuseum(itemId: string) {
    const result = donateSpecimen(this.state.world, itemId);
    this.state.paperBalance += result.paper;
    return result;
  }

  private get islandState() {
    const world = this.state.world;
    return world.islands ??= newIslandState(world.completedSideQuests);
  }

  public getIslandForecast() {
    const islands = this.islandState;
    const previous = islands.day;
    const report = islandForecast(islands, this.getEffectiveClockParts(), this.weather);
    if (previous !== islands.day) this.forecastChanged = true;
    return report;
  }

  public takeIslandForecastChange(): boolean {
    const changed = this.forecastChanged;
    this.forecastChanged = false;
    return changed;
  }

  public prepareIslandAd(slot: 'island_ticket' | 'island_speedboat') {
    if (this.islandAdOffer || !this.canOfferAd(slot).available) return null;
    const adEventId = this.allocId('ferry_ad');
    this.islandAdOffer = {id: adEventId, dayKey: this.getIslandForecast().dayKey, slot};
    return {adEventId};
  }

  public buyIslandTicket(): ActionResult {
    const world = this.state.world;
    if (world.coins < ISLAND_TICKET_PRICE) return {ok: false, reason: 'not_enough_coins', message: '还差一点喵币，也可以帮街坊完成一桩支线委托领票。'};
    world.coins -= ISLAND_TICKET_PRICE;
    this.islandState.tickets++;
    return {ok: true, message: '收好一张离岛船票，留到哪天用都行。'};
  }

  public boardIsland(): ActionResult {
    const port = this.getIslandForecast();
    if (port.active) return {ok: true, message: '回到上次停留的岛上。'};
    if (this.islandState.reserved) return {ok: false, reason: 'reserved_crossing', message: '阿噗已经留好了船位。'};
    if (!port.visitsLeft) return {ok: false, reason: 'island_daily_cap', message: '今天的两次出海都记入了船簿。明天再来吧。'};
    if (!port.open) return {ok: false, reason: 'closed_tide', message: '下班潮汐船：' + port.nextDeparture};
    if (!port.tickets) return {ok: false, reason: 'missing_ticket', message: '带一张离岛船票或顺风船票来吧。'};
    this.islandState.active = beginIslandVisit(this.islandState, false);
    return {ok: true, message: '抵达' + port.islandName + '，等你逛够了就返航。'};
  }

  public stampOnsenStory(): boolean {
    return this.stampIslandStory('island_onsen', 'onsenPawStamp');
  }

  public stampLotusStory(): boolean {
    return this.stampIslandStory('island_lotus', 'lotusChorusStamp');
  }

  public stampCoralStory(): boolean {
    return this.stampIslandStory('island_coral', 'coralClawStamp');
  }

  private stampIslandStory(islandId: keyof typeof ISLANDS, stamp: 'onsenPawStamp' | 'lotusChorusStamp' | 'coralClawStamp'): boolean {
    const islands = this.islandState;
    if (islands.active?.islandId !== islandId || islands[stamp]) return false;
    if (!islands.active.story) this.collectIslandFind('story');
    islands[stamp] = true;
    return true;
  }

  public collectIslandFind(kind: IslandFind): ActionResult {
    const islands = this.islandState;
    const visit = islands.active;
    if (!visit) return {ok: false, reason: 'not_on_island', message: '需要先从晚风港登船。'};
    if (visit[kind]) return {ok: false, reason: 'already_found', message: '这一趟已经收好啦。'};
    const island = ISLANDS[visit.islandId];
    visit[kind] = true;
    if (kind === 'story') {
      if (!islands.stories.includes(visit.islandId)) islands.stories.push(visit.islandId);
      return {ok: true, message: '离岛见闻《' + island.storyTitle + '》已收录。'};
    }
    const id = kind === 'fish' ? island.fishId : island.specialtyId;
    const slot = this.addItemToBag(id, 1);
    if (!slot.added) islands.parcel[id] = (islands.parcel[id] ?? 0) + 1;
    const record = this.measureHarvest(id, 1, true);
    return {ok: true, message: ITEMS_CATALOG[id].name + ' ×1 · ' + record + (slot.added ? '' : '（已寄存在晚风港）')};
  }

  public collectIslandParcel(): ActionResult {
    const parcel = this.islandState.parcel;
    let total = 0;
    for (const [id, qty] of Object.entries(parcel)) {
      const {added} = this.addItemToBag(id, qty);
      total += added;
      parcel[id] -= added;
      if (!parcel[id]) delete parcel[id];
    }
    return total ? {ok: true, message: '从码头寄存取回 ' + total + ' 件岛上物产。'} :
      {ok: false, reason: 'nothing_collected', message: Object.keys(parcel).length ? '背包满了，码头会继续替你保管。' : '寄存架上已经取空。'};
  }

  public leaveIsland(): ActionResult {
    const visit = this.islandState.active;
    if (!visit) return {ok: false, reason: 'not_on_island', message: '已经在港口了。'};
    for (const kind of ['specialty', 'fish', 'story'] as const) if (!visit[kind]) this.collectIslandFind(kind);
    this.islandState.active = null;
    return {ok: true, message: '船靠晚风港，特产、鱼获和岛上见闻都带回来了。'};
  }

  private measureHarvest(itemId: string, qty: number, allCatches = false): string {
    if (!allCatches && ITEMS_CATALOG[itemId]?.category !== 'rare') return '';
    const field = this.state.world.fieldwork;
    let best: ReturnType<typeof recordSpecimen> = null;
    for (let i = 0; i < qty; i++) {
      const sample = recordSpecimen(field, itemId, this.nextWorldSeed());
      if (sample && (!best || sample.value > best.value)) best = sample;
    }
    return best ? (best.improved ? '✦ 新纪录！' : '') + best.label : '';
  }

  private pickWeightedDrop(drops: WeightedDrop[], rareBonusPct = 0): WeightedDrop {
    const weighted = drops.map((d) => {
      const spec = ITEMS_CATALOG[d.itemId];
      const isRare = spec?.category === 'rare' || spec?.category === 'quest';
      return {
        drop: d,
        w: Math.max(1, Math.round(d.weight * (isRare ? 1 + rareBonusPct / 100 : 1))),
      };
    });
    const total = weighted.reduce((acc, x) => acc + x.w, 0);
    let roll = this.nextWorldSeed() % total;
    for (const x of weighted) {
      roll -= x.w;
      if (roll < 0) return x.drop;
    }
    return weighted[0].drop;
  }

  public getMaxStamina(): number {
    return this.state.world.maxStamina + (this.isCatRecruited('nuonuo') ? 2 : 0);
  }

  public getMaxBagSlots(): number {
    return this.state.world.bagCapacity + (this.isCatRecruited('yindou') ? 2 : 0);
  }

  public getUsedBagSlots(): number {
    return Object.values(this.state.world.inventory).reduce((acc, n) => acc + Math.max(0, n), 0);
  }

  public collectRoamGift(id: string, npc: NpcId): string {
    this.getNpcBond(npc);
    return claimRoamGift(this.state, id, npc, (item, qty) => this.addItemToBag(item, qty).added);
  }

  public getItemQty(itemId: string): number {
    return Math.max(0, this.state.world.inventory[itemId] ?? 0);
  }

  public hasTool(toolId: ToolId): boolean {
    return this.state.world.ownedTools.includes(toolId);
  }

  private addItemToBag(itemId: string, qty: number): { added: number; full: boolean } {
    const avail = Math.max(0, this.getMaxBagSlots() - this.getUsedBagSlots());
    const added = Math.min(avail, Math.max(0, qty));
    if (added > 0) {
      this.state.world.inventory[itemId] = (this.state.world.inventory[itemId] ?? 0) + added;
    }
    return { added, full: added < qty };
  }

  private removeItemFromBag(itemId: string, qty: number): boolean {
    const cur = this.getItemQty(itemId);
    if (cur < qty) return false;
    const next = cur - qty;
    if (next <= 0) delete this.state.world.inventory[itemId];
    else this.state.world.inventory[itemId] = next;
    return true;
  }

  private consumeExploreStamina(allowAliPassive: boolean): ActionResult {
    this.rolloverDailyCountersIfNeeded();
    if (allowAliPassive && this.isCatRecruited('ali') && this.state.world.aliFreeGatherUsed < 3) {
      this.state.world.aliFreeGatherUsed += 1;
      return { ok: true, message: '阿狸的元气让你这趟没累着（免体力）' };
    }
    if (this.state.world.stamina <= 0) {
      return {
        ok: false,
        reason: 'no_stamina',
        message: '体力见底啦！吃口料理补体力，或回小院喝口茶休息满血',
      };
    }
    this.state.world.stamina -= 1;
    return { ok: true };
  }

  private onTownExploreAction(
    townId: DestinationTownId,
    usedToolInSecret: boolean
  ): { discoveredBondCatId?: CatId; unlockedPhotoId?: string; stallSoldNote?: string } {
    const w = this.state.world;
    w.townExploreCounts[townId] = (w.townExploreCounts[townId] ?? 0) + 1;
    const count = w.townExploreCounts[townId];

    // 每探索 3 次自动带回 1 张该镇未拥有风景照
    let unlockedPhotoId: string | undefined;
    if (count % 3 === 1) {
      const pool = TOWN_PHOTOS_BY_ID[townId];
      const unowned = pool.find((p) => !this.state.ownedPhotoIds.includes(p.id));
      if (unowned) {
        this.state.ownedPhotoIds.push(unowned.id);
        if (!this.state.deskPhotoId) this.state.deskPhotoId = unowned.id;
        unlockedPhotoId = unowned.id;
      }
    }

    // 每日委托匹配标记
    if (townId === this.state.dailyCommission.townId) {
      this.state.dailyCommission.completed = true;
    }

    // 探索偶遇七猫结缘副本线索（秘境开锁或带对应工具/累计探索 2 次必遇）
    let discoveredBondCatId: CatId | undefined;
    const ordered: Array<Exclude<CatId, 'xiaoju'>> = [
      'momo',
      'huahua',
      'diandian',
      'ali',
      'yindou',
      'tuantuan',
      'nuonuo',
    ];
    for (const cid of ordered) {
      const spec = CAT_BOND_INSTANCES[cid];
      const bState = this.state.bondQuests[cid];
      if (!spec || !bState || bState.status !== 'locked') continue;
      if (spec.encounterTownId !== townId) continue;
      const toolUnlocked = this.hasTool(spec.preferredCharmId === 'notebook' ? 'notebook' : spec.preferredCharmId === 'kite' ? 'kite' : 'umbrella');
      if (usedToolInSecret || (toolUnlocked && count >= 1) || count >= spec.guaranteedTownVisits) {
        bState.status = 'clue_found';
        discoveredBondCatId = cid;
        this.emit('bond_clue_found', { catId: cid, townId });
        break;
      }
    }

    // 院前食摊自然食客光顾：每行动 2 次自动成交 1 个已摆上的货架
    let stallSoldNote: string | undefined;
    const stallGain = this.processSingleStallBuyer();
    if (stallGain) {
      stallSoldNote = `${stallGain.buyerName}买走了院摊上的《${stallGain.itemName}》（+${stallGain.coins}🪙）`;
    }

    return { discoveredBondCatId, unlockedPhotoId, stallSoldNote };
  }

  public castFishing(
    townId: DestinationTownId,
    grade: 'good' | 'perfect' = 'good'
  ): ActionResult & { itemId?: string; qty?: number; discoveredBondCatId?: CatId } {
    if (this.getUsedBagSlots() >= this.getMaxBagSlots()) {
      return { ok: false, reason: 'bag_full', message: '帆布包满啦！回院煮进锅里、摆上摊子或买扩容吧' };
    }
    const costRes = this.consumeExploreStamina(false);
    if (!costRes.ok) return costRes;

    const cfg = OPEN_TOWNS_CONFIG[townId];
    const eco = this.getWeatherEcoBonuses();
    let rareBonus = this.isCatRecruited('momo') ? 35 : 0;
    if (this.state.world.rodLevel >= 2) rareBonus += 30;
    if (grade === 'perfect') rareBonus += 35;
    if (eco.fishingRareBonusPct > 0) rareBonus += eco.fishingRareBonusPct;
    if (this.state.world.fishingBuffCharges > 0) {
      this.state.world.fishingBuffCharges -= 1;
      rareBonus += 120;
    }

    const drop = this.pickWeightedDrop(cfg.fishingPool, rareBonus);
    const qty = grade === 'perfect' && ITEMS_CATALOG[drop.itemId]?.category !== 'quest' ? 2 : 1;
    const put = this.addItemToBag(drop.itemId, qty);
    const measured = this.measureHarvest(drop.itemId, put.added, true);
    const buffs = this.state.world.fieldwork.buffs;
    if (buffs.fishing > 0) buffs.fishing--;
    const exploreMeta = this.onTownExploreAction(townId, false);
    const itemName = ITEMS_CATALOG[drop.itemId]?.name ?? '鲜货';
    const rainTip = eco.fishingRareBonusPct > 0 ? ' · 细雨垂钓稀货率↑' : '';

    this.emit('world_fish', { townId, itemId: drop.itemId, added: put.added });
    return {
      ok: true,
      itemId: drop.itemId,
      qty: put.added,
      discoveredBondCatId: exploreMeta.discoveredBondCatId,
      message: `${measured} · ${grade === 'perfect' ? '完美起竿！' : ''}收获【${itemName}】×${put.added}${put.full ? '（包满仅装下部分）' : ''}${rainTip}`,
    };
  }

  public gatherInTown(
    townId: DestinationTownId
  ): ActionResult & { itemId?: string; qty?: number; discoveredBondCatId?: CatId; nightBonusItemId?: string } {
    if (this.getUsedBagSlots() >= this.getMaxBagSlots()) {
      return { ok: false, reason: 'bag_full', message: '帆布包塞满啦，先回院做菜或卖掉一些吧' };
    }
    const costRes = this.consumeExploreStamina(true);
    if (!costRes.ok) return costRes;

    const cfg = OPEN_TOWNS_CONFIG[townId];
    const eco = this.getWeatherEcoBonuses();
    const rareBonus = (this.isCatRecruited('huahua') ? 30 : 0) + eco.nightRareBonusPct;
    const drop = this.pickWeightedDrop(cfg.gatherPool, rareBonus);
    let qty = drop.maxQty && drop.minQty && drop.maxQty > drop.minQty ? 1 + (this.nextWorldSeed() % 2) : drop.minQty ?? 1;
    if (this.isCatRecruited('huahua') && this.nextWorldSeed() % 100 < 35) {
      qty += 1;
    }
    if (townId === 'bambooshade' && this.state.world.bridgeRepaired) {
      qty += 1;
    }

    const put = this.addItemToBag(drop.itemId, qty);
    let nightBonusItemId: string | undefined;
    let nightNote = this.measureHarvest(drop.itemId, put.added);
    if (eco.nightForageBonusChancePct > 0 && this.nextWorldSeed() % 100 < eco.nightForageBonusChancePct) {
      const candidateId = this.nextWorldSeed() % 2 === 0 ? 'night_matsutake' : 'wild_honey';
      const nightPut = this.addItemToBag(candidateId, 1);
      if (nightPut.added > 0) {
        nightBonusItemId = candidateId;
        const nightItemName = ITEMS_CATALOG[candidateId]?.name ?? '夜色风物';
        nightNote += `；夜色微光里偶遇【${nightItemName}】×1！` + this.measureHarvest(candidateId, nightPut.added);
      }
    }

    const exploreMeta = this.onTownExploreAction(townId, false);
    const itemName = ITEMS_CATALOG[drop.itemId]?.name ?? '食材';

    return {
      ok: true,
      itemId: drop.itemId,
      qty: put.added,
      discoveredBondCatId: exploreMeta.discoveredBondCatId,
      nightBonusItemId,
      message: `搜寻到【${itemName}】×${put.added}${put.full ? '（包容量已满）' : ''}${nightNote}`,
    };
  }

  public exploreTownSecret(
    townId: DestinationTownId
  ): ActionResult & { itemId?: string; qty?: number; discoveredBondCatId?: CatId } {
    const sec = OPEN_TOWNS_CONFIG[townId].secretSpot;
    if (!this.hasTool(sec.requiredTool)) {
      return { ok: false, reason: 'missing_tool', message: sec.missingToolTip };
    }
    if (this.getUsedBagSlots() >= this.getMaxBagSlots()) {
      return { ok: false, reason: 'bag_full', message: '帆布包已满，清理出空位再来探索秘境吧' };
    }
    const costRes = this.consumeExploreStamina(true);
    if (!costRes.ok) return costRes;

    const drop = this.pickWeightedDrop(sec.drops, 30);
    const qty = drop.minQty ?? 1;
    const put = this.addItemToBag(drop.itemId, qty);
    if (!this.state.world.exploredSecrets.includes(sec.id)) {
      this.state.world.exploredSecrets.push(sec.id);
    }
    const exploreMeta = this.onTownExploreAction(townId, true);
    const itemName = ITEMS_CATALOG[drop.itemId]?.name ?? '奇物';

    return {
      ok: true,
      itemId: drop.itemId,
      qty: put.added,
      discoveredBondCatId: exploreMeta.discoveredBondCatId,
      message: this.measureHarvest(drop.itemId, put.added) + `${sec.exploreText}（获得【${itemName}】×${put.added}）`,
    };
  }

  public cookIngredients(ingredientIds: string[]): ActionResult & {
    dishId?: string;
    qty?: number;
    newlyDiscovered?: boolean;
  } {
    if (ingredientIds.length < 2 || ingredientIds.length > 3) {
      return { ok: false, reason: 'bad_count', message: '往铁锅里投入 2 到 3 样食材再点火吧' };
    }
    const needed: Record<string, number> = {};
    for (const id of ingredientIds) {
      needed[id] = (needed[id] ?? 0) + 1;
    }
    for (const [id, need] of Object.entries(needed)) {
      if (this.getItemQty(id) < need) {
        return { ok: false, reason: 'missing_ingredient', message: `缺少食材【${ITEMS_CATALOG[id]?.name ?? id}】` };
      }
    }

    const matched = matchCookingRecipe(ingredientIds);
    for (const [id, need] of Object.entries(needed)) {
      this.removeItemFromBag(id, need);
    }

    let qty = 1;
    if (this.state.world.doubleCookCharge) {
      this.state.world.doubleCookCharge = false;
      qty += 1;
    } else if (this.isCatRecruited('xiaoju') && this.nextWorldSeed() % 4 === 0) {
      qty += 1;
    }

    let newlyDiscovered = false;
    if (matched.recipeId && !this.state.world.discoveredRecipes.includes(matched.recipeId)) {
      this.state.world.discoveredRecipes.push(matched.recipeId);
      newlyDiscovered = true;
    }
    this.state.world.totalDishesCooked += qty;
    const cooked = neighbors(this.state).dishes;
    if (!cooked.includes(matched.dishId)) cooked.push(matched.dishId);

    // 做完料理腾出了食材格，直接入包；若仍超限只按格装入
    const put = this.addItemToBag(matched.dishId, qty);
    const dishName = ITEMS_CATALOG[matched.dishId]?.name ?? '热乎料理';
    this.emit('world_cook', { dishId: matched.dishId, isFormal: matched.isFormal, qty: put.added });

    const msg =
      matched.dishId === 'dish_mystery_ball'
        ? `咕嘟冒出彩烟！锅里做出了【${dishName}】×${put.added}（吃下可能暴增体力，也可能扣体力哦）`
        : `${newlyDiscovered ? '✨ 解锁新食谱！' : ''}出锅了【${dishName}】×${put.added}`;

    return {
      ok: true,
      dishId: matched.dishId,
      qty: put.added,
      newlyDiscovered,
      message: msg,
    };
  }

  public eatFood(
    itemId: string,
    forcedOutcome?: 'gain' | 'lose'
  ): ActionResult & { restored?: number; deltaStamina?: number } {
    const spec = ITEMS_CATALOG[itemId];
    if (!spec || spec.staminaRestore <= 0) {
      return { ok: false, reason: 'not_edible', message: '这件物品不能吃，留着做菜或交任务吧' };
    }
    if (!this.removeItemFromBag(itemId, 1)) {
      return { ok: false, reason: 'missing_item' };
    }
    const maxS = this.getMaxStamina();
    const before = this.state.world.stamina;

    // 不知名奇味料理盲盒：随机增体力 (+4..+7，可临时溢出上限 +2) 或倒扣体力 (-2..-4)
    if (itemId === 'dish_mystery_ball') {
      const roll = this.nextWorldSeed();
      const isPositive = forcedOutcome ? forcedOutcome === 'gain' : roll % 100 < 55;
      if (isPositive) {
        const gain = 4 + (roll % 4);
        this.state.world.stamina = Math.min(maxS + 2, before + gain);
        const delta = this.state.world.stamina - before;
        return {
          ok: true,
          restored: delta,
          deltaStamina: delta,
          message: `✨ 哇！那股怪味居然鲜美爆汁，体力猛增 +${gain}⚡（当前 ${this.state.world.stamina}/${maxS}）`,
        };
      } else {
        const loss = 2 + (roll % 3);
        this.state.world.stamina = Math.max(0, before - loss);
        const delta = this.state.world.stamina - before;
        return {
          ok: true,
          restored: delta,
          deltaStamina: delta,
          message: `😵 哎呀又麻又酸！肚子咕噜直叫，体力倒扣 -${loss}⚡（当前 ${this.state.world.stamina}/${maxS}）`,
        };
      }
    }

    const bonus = spec.category === 'dish' && this.isCatRecruited('nuonuo') ? 2 : 0;
    const gain = spec.staminaRestore + bonus;
    const meal = mealKinds.find((kind) => MEALS[kind].item === itemId);
    if (meal) this.state.world.fieldwork.buffs[meal] = 3;
    this.state.world.stamina = Math.min(maxS, before + gain);
    const delta = this.state.world.stamina - before;
    return {
      ok: true,
      restored: delta,
      deltaStamina: delta,
      message: meal ? MEALS[meal].name + ' · ' + MEALS[meal].effect : `吃下一份【${spec.name}】，体力恢复至 ${this.state.world.stamina}/${maxS}`,
    };
  }

  public getExpeditionStaminaCost():number {
    const discounted=this.isCatRecruited('ali') && this.state.world.aliFreeGatherUsed<3;
    return Math.max(1,(discounted?2:4)-(this.state.world.fieldwork.buffs.breeze>0?2:0));
  }

  public goTownExpedition(townId: DestinationTownId): ActionResult & { report?: ExpeditionReport } {
    this.rolloverDailyCountersIfNeeded();
    const aliDiscount = this.isCatRecruited('ali') && this.state.world.aliFreeGatherUsed < 3;
    const buffs = this.state.world.fieldwork.buffs;
    const staminaCost = this.getExpeditionStaminaCost();
    if (this.state.world.stamina < staminaCost) {
      return {
        ok: false,
        reason: 'no_stamina',
        message: `出发探险需要 ${staminaCost}⚡ 体力！先吃口料理、喝茶回满或用回神茶吧`,
      };
    }

    this.state.world.stamina -= staminaCost;
    if (buffs.breeze > 0) buffs.breeze--;
    const lanternBoost = buffs.lantern > 0;
    if (lanternBoost) buffs.lantern--;
    if (aliDiscount) this.state.world.aliFreeGatherUsed += 1;

    const w = this.state.world;
    const cfg = OPEN_TOWNS_CONFIG[townId];
    const catId = this.state.activeCatId ?? 'xiaoju';
    const catName = CAT_PROFILES[catId].name;
    const townSpec = TOWN_NAMES[townId];

    // 优先挑选该镇尚未收录过的见闻故事，集齐后再随机重温并伴随新掉落
    const poolStories = EXPEDITION_STORIES_CATALOG.filter((s) => s.townId === townId);
    const unownedStories = poolStories.filter((s) => !w.discoveredStories.includes(s.id));
    const candidates = unownedStories.length > 0 ? unownedStories : poolStories;
    const story = candidates[this.nextWorldSeed() % candidates.length] ?? EXPEDITION_STORIES_CATALOG[0];
    const isNewStory = !w.discoveredStories.includes(story.id);
    if (isNewStory) {
      w.discoveredStories.push(story.id);
      (w.storyDiscoverers ??= {})[story.id] = catId;
    }

    // 随机带回 1..3 样当地风物/鱼产/山珍，超背包格折算为喵币
    const eco = this.getWeatherEcoBonuses();
    const combinedPool = [...cfg.fishingPool, ...cfg.gatherPool];
    if (lanternBoost && !combinedPool.some((d) => ITEMS_CATALOG[d.itemId]?.category === 'rare')) {
      combinedPool.push({ itemId: 'wild_honey', weight: 12 });
    }
    const lootMap: Record<string, number> = {};
    const rollCount = 2 + (this.nextWorldSeed() % 2);
    let coinsGained = 10 + (this.nextWorldSeed() % 15);
    for (let i = 0; i < rollCount; i++) {
      const drop = this.pickWeightedDrop(combinedPool, (i === 0 ? 25 : 0) + eco.nightRareBonusPct + (lanternBoost ? 200 : 0));
      const put = this.addItemToBag(drop.itemId, 1);
      if (put.added > 0) {
        lootMap[drop.itemId] = (lootMap[drop.itemId] ?? 0) + put.added;
      } else {
        coinsGained += Math.max(8, ITEMS_CATALOG[drop.itemId]?.sellPrice ?? 12);
      }
    }

    const extraBonusLines: string[] = [];
    if (story.toolBonusId && story.toolBonusItemId && this.hasTool(story.toolBonusId)) {
      extraBonusLines.push(story.toolBonusLine);
      const bonusPut = this.addItemToBag(story.toolBonusItemId, 1);
      if (bonusPut.added > 0) {
        lootMap[story.toolBonusItemId] = (lootMap[story.toolBonusItemId] ?? 0) + bonusPut.added;
      } else {
        coinsGained += 20;
      }
    }

    // 生态联动 1：下雨天携带《油布小伞》触发「伞下暖心彩蛋」（额外 +4 彩纸与雨中专属旁白）
    let paperGained = isNewStory ? story.bonusPaper : 4;
    if (eco.umbrellaRainPaperBonus > 0) {
      paperGained += eco.umbrellaRainPaperBonus;
      extraBonusLines.push(
        `☂ 伞下暖心彩蛋：细雨淅沥，${catName}撑起《油布小伞》在檐下躲雨时，收下了街坊塞来的 +${eco.umbrellaRainPaperBonus} 张干爽彩纸。`
      );
    }

    // 生态联动 2：黄昏/晚上/凌晨探险偶遇夜光/星露风物
    if (eco.nightForageBonusChancePct > 0 && this.nextWorldSeed() % 100 < eco.nightForageBonusChancePct) {
      const nightItemId = this.nextWorldSeed() % 2 === 0 ? 'night_matsutake' : 'wild_honey';
      const nightPut = this.addItemToBag(nightItemId, 1);
      const nightItemName = ITEMS_CATALOG[nightItemId]?.name ?? '夜色风物';
      if (nightPut.added > 0) {
        lootMap[nightItemId] = (lootMap[nightItemId] ?? 0) + nightPut.added;
      } else {
        coinsGained += Math.max(16, ITEMS_CATALOG[nightItemId]?.sellPrice ?? 24);
      }
      extraBonusLines.push(`✨ 夜色漫游：微光引路，顺手寻回一份【${nightItemName}】！`);
    }

    for (const [id, qty] of Object.entries(lootMap)) {
      const note = this.measureHarvest(id, qty);
      if (note) extraBonusLines.push(ITEMS_CATALOG[id].name + ' · ' + note);
    }
    const toolBonusLine = extraBonusLines.length > 0 ? extraBonusLines.join(' ') : undefined;

    w.coins += coinsGained;
    this.state.paperBalance += paperGained;
    w.totalExpeditions += 1;

    const exploreMeta = this.onTownExploreAction(townId, false);
    const loot = Object.entries(lootMap).map(([itemId, qty]) => ({ itemId, qty }));
    const report: ExpeditionReport = {
      id: `exp_${w.totalExpeditions}_${this.clock.nowMs()}`,
      storyId: story.id,
      townId,
      townName: townSpec,
      catId,
      title: story.title,
      moodTag: story.moodTag,
      storyText: story.body.replace(/\{cat\}/g, catName),
      toolBonusLine,
      staminaSpent: staminaCost,
      loot,
      coinsGained,
      paperGained,
      isNewStory,
      discoveredBondCatId: exploreMeta.discoveredBondCatId,
      ts: this.clock.nowMs(),
    };
    w.lastExpedition = report;
    this.emit('world_expedition', { townId, storyId: story.id, isNewStory, staminaSpent: staminaCost });

    const lootSummary = loot.map((l) => `${ITEMS_CATALOG[l.itemId]?.name ?? l.itemId}×${l.qty}`).join('、');
    return {
      ok: true,
      report,
      message: `探险归来！寻回 ${lootSummary || '一路见闻'}（-${staminaCost}⚡ · +${coinsGained}🪙 · +${paperGained}彩纸）`,
    };
  }

  public restInCourtyard(): ActionResult {
    const maxS = this.getMaxStamina();
    this.state.world.stamina = maxS;
    const sold = this.processSingleStallBuyer();
    return {
      ok: true,
      message: sold
        ? `在廊下喝完热米茶体力回满！顺便卖出了【${sold.itemName}】(+${sold.coins}🪙)`
        : `在廊下打了个盹儿、喝完暖茶，体力回满啦（${maxS}/${maxS}）`,
    };
  }

  public buyTool(toolId: ToolId): ActionResult {
    const spec = TOOLS_CATALOG[toolId];
    if (!spec) return { ok: false, reason: 'unknown_tool' };
    if (this.hasTool(toolId)) return { ok: false, reason: 'already_owned', message: `已经拥有【${spec.name}】啦` };
    if (this.state.world.coins < spec.priceCoins) {
      return { ok: false, reason: 'insufficient_coins', message: `喵币还差 ${spec.priceCoins - this.state.world.coins}` };
    }
    this.state.world.coins -= spec.priceCoins;
    this.state.world.ownedTools.push(toolId);
    this.emit('world_buy_tool', { toolId, price: spec.priceCoins });
    return { ok: true, message: `买下了【${spec.name}】！快去探索对应小镇秘境吧` };
  }

  public upgradeBagTier(): ActionResult {
    const nextTier = BAG_UPGRADE_TIERS.find((t) => t.capacity > this.state.world.bagCapacity);
    if (!nextTier) return { ok: false, reason: 'max_bag', message: '帆布包已经是最大规格啦' };
    if (this.state.world.coins < nextTier.priceCoins) {
      return { ok: false, reason: 'insufficient_coins', message: `扩容需要 ${nextTier.priceCoins} 喵币` };
    }
    this.state.world.coins -= nextTier.priceCoins;
    this.state.world.bagCapacity = nextTier.capacity;
    return { ok: true, message: `帆布包已缝扩至 ${this.getMaxBagSlots()} 格！` };
  }

  public buyShopIngredient(itemId: string): ActionResult {
    const spec = ITEMS_CATALOG[itemId];
    if (!spec || spec.buyPrice <= 0) return { ok: false, reason: 'not_for_sale' };
    if (this.getUsedBagSlots() >= this.getMaxBagSlots()) {
      return { ok: false, reason: 'bag_full', message: '帆布包已满，先清理后再进货' };
    }
    if (this.state.world.coins < spec.buyPrice) {
      return { ok: false, reason: 'insufficient_coins', message: `喵币不足（需要 ${spec.buyPrice}🪙）` };
    }
    this.state.world.coins -= spec.buyPrice;
    this.addItemToBag(itemId, 1);
    return { ok: true, message: `购入【${spec.name}】×1` };
  }

  public getMarketSellPrice(townId: DestinationTownId, itemId: string): {
    price: number;
    isDemand: boolean;
    isHotTown: boolean;
  } {
    const spec = ITEMS_CATALOG[itemId];
    if (!spec || spec.sellPrice <= 0) return { price: 0, isDemand: false, isHotTown: false };
    const cfg = OPEN_TOWNS_CONFIG[townId];
    const isDemand = cfg.highDemandItemIds.includes(itemId) || cfg.highDemandCategories.includes(spec.category);
    const isHotTown = this.state.world.marketHotTownId === townId;
    let mult = isDemand ? 1.45 : 1.0;
    if (isHotTown) mult *= 1.35;
    if (this.isCatRecruited('diandian')) mult *= 1.15;
    // 若与该镇任一常驻动物街坊成为知己（好感 >= 60），享有 +12% 老友收购加价
    const townNpcs = TOWN_NPCS_BY_ID[townId];
    if (townNpcs.some((n) => this.getNpcBond(n.id).affinity >= 60)) {
      mult *= 1.12;
    }
    return {
      price: Math.max(spec.sellPrice, Math.round(spec.sellPrice * mult)),
      isDemand,
      isHotTown,
    };
  }

  public sellItemToMarket(townId: DestinationTownId, itemId: string, qty = 1): ActionResult & { coinsEarned?: number } {
    const quote = this.getMarketSellPrice(townId, itemId);
    if (quote.price <= 0) {
      return { ok: false, reason: 'cannot_sell', message: '支线奇物先留着交给需要它的小动物吧' };
    }
    if (!this.removeItemFromBag(itemId, qty)) {
      return { ok: false, reason: 'missing_item' };
    }
    const earned = quote.price * qty;
    this.state.world.coins += earned;
    const itemName = ITEMS_CATALOG[itemId]?.name ?? '货物';
    return {
      ok: true,
      coinsEarned: earned,
      message: `卖出【${itemName}】×${qty} 赚得 ${earned} 🪙${quote.isDemand || quote.isHotTown ? '（高价收购！）' : ''}`,
    };
  }

  public placeOnStall(slotIdx: number, itemId: string): ActionResult {
    if (slotIdx < 0 || slotIdx >= 4) return { ok: false, reason: 'bad_slot' };
    const slot = this.state.world.stallSlots[slotIdx];
    if (slot.itemId) return { ok: false, reason: 'slot_occupied', message: '这个摊位已经有东西在卖了' };
    const spec = ITEMS_CATALOG[itemId];
    if (!spec || spec.sellPrice <= 0) {
      return { ok: false, reason: 'cannot_sell', message: '支线关键信物不能拿去摆摊哦' };
    }
    if (!this.removeItemFromBag(itemId, 1)) return { ok: false, reason: 'missing_item' };
    slot.itemId = itemId;
    slot.soldCoins = 0;
    slot.buyerName = null;
    return { ok: true, message: `已把【${spec.name}】摆上院前木货摊` };
  }

  private processSingleStallBuyer(multiplier = 1): { itemName: string; coins: number; buyerName: string } | null {
    const slots = this.state.world.stallSlots;
    const filledIdx = slots.findIndex((s) => Boolean(s.itemId));
    if (filledIdx < 0) return null;
    const slot = slots[filledIdx];
    const spec = ITEMS_CATALOG[slot.itemId!]!;
    const tuanBonus = this.isCatRecruited('tuantuan') ? 1.2 : 1.0;
    const buffs = this.state.world.fieldwork.buffs;
    const fortuneBonus = buffs.fortune > 0 ? 1.2 : 1;
    if (buffs.fortune > 0) buffs.fortune--;
    const earned = Math.round(spec.sellPrice * 1.25 * tuanBonus * multiplier * fortuneBonus);
    const buyers = ['水獭船主', '兔子面包师', '竹鼠纸匠', '路过旅猫', '浣熊杂货主', '松坡邮差'];
    const buyerName = buyers[this.nextWorldSeed() % buyers.length];

    slot.itemId = null;
    slot.soldCoins = 0;
    slot.buyerName = buyerName;
    this.state.world.stallPendingCoins += earned;
    this.state.world.totalStallSoldCount += 1;
    return { itemName: spec.name, coins: earned, buyerName };
  }

  public inviteStallBuyers(multiplier = 1): number {
    let soldCount = 0;
    while (multiplier !== 1 || soldCount < 2) {
      if (!this.processSingleStallBuyer(multiplier)) break;
      soldCount++;
    }
    return soldCount;
  }

  public callStallBuyersNow(multiplier = 1): ActionResult & { coinsEarned?: number } {
    const soldCount = this.inviteStallBuyers(multiplier);
    if (soldCount === 0 && this.state.world.stallPendingCoins === 0) {
      return { ok: false, reason: 'no_goods', message: '先往木货摊上摆几样拿手菜或鲜鱼吧' };
    }
    const claimed = this.collectStallCoins();
    return {
      ...claimed,
      message: soldCount ? `来了 ${soldCount} 位街坊光顾木摊，共收银 ${claimed.coinsEarned} 🪙！` : claimed.message,
    };
  }

  public collectStallCoins(): ActionResult & { coinsEarned?: number } {
    const coins = this.state.world.stallPendingCoins;
    if (coins <= 0) return { ok: false, reason: 'nothing_to_collect' };
    this.state.world.stallPendingCoins = 0;
    this.state.world.coins += coins;
    this.state.paperBalance += 5;
    return { ok: true, coinsEarned: coins, message: `收拢货摊营收 ${coins} 🪙（并获 5 彩纸街坊好评）` };
  }

  public deliverSideQuest(questId: string): ActionResult {
    const q = SIDE_QUESTS_CATALOG.find((s) => s.id === questId);
    if (!q) return { ok: false, reason: 'unknown_quest' };
    if (this.state.world.completedSideQuests.includes(questId)) {
      return { ok: true, message: '这桩委托已经办妥啦' };
    }
    for (const req of q.requires) {
      if (this.getItemQty(req.itemId) < req.qty) {
        const name = ITEMS_CATALOG[req.itemId]?.name ?? req.itemId;
        return { ok: false, reason: 'missing_req', message: `还需要【${name}】×${req.qty - this.getItemQty(req.itemId)}` };
      }
    }
    for (const req of q.requires) {
      this.removeItemFromBag(req.itemId, req.qty);
    }

    this.islandState.tickets++;
    this.state.world.completedSideQuests.push(questId);
    this.state.world.coins += q.rewardCoins;
    this.state.paperBalance += q.rewardPaper;
    if (q.rewardSpecial === 'upgrade_rod') this.state.world.rodLevel = 2;
    else if (q.rewardSpecial === 'repair_bridge') this.state.world.bridgeRepaired = true;
    else if (q.rewardSpecial === 'bag_plus_2') this.state.world.bagCapacity += 2;

    // 自动增加发布该委托动物街坊的好感度 +22
    const hostNpc = ALL_NPC_IDS.map((nid) => NPC_RESIDENTS_CATALOG[nid]).find((n) =>
      n.linkedSideQuestIds.includes(questId)
    );
    if (hostNpc) {
      const rec = this.getNpcBond(hostNpc.id);
      rec.affinity = Math.min(100, rec.affinity + 22);
      rec.lastReaction = q.completeReply;
    }

    this.emit('side_quest_complete', { questId, coins: q.rewardCoins, paper: q.rewardPaper });
    return {
      ok: true,
      message: `${q.completeReply}（+${q.rewardCoins}🪙 · +${q.rewardPaper}彩纸 · 离岛船票×1）`,
    };
  }

  public isMainQuestSatisfied(stageId: string): boolean {
    const w = this.state.world;
    switch (stageId) {
      case 'mq_1':
        return w.discoveredRecipes.includes('rec_01') || this.getItemQty('dish_scallion_fish_soup') > 0;
      case 'mq_2':
        return w.totalStallSoldCount >= 1;
      case 'mq_3':
        return w.ownedTools.length >= 3 && w.exploredSecrets.length >= 1;
      case 'mq_4':
        return w.completedSideQuests.length >= 3;
      case 'mq_5':
        return this.state.recruitedCatIds.length >= 3;
      case 'mq_6':
        return w.discoveredRecipes.length >= 8;
      case 'mq_7':
        return this.state.recruitedCatIds.length >= 8;
      case 'mq_8':
        return w.discoveredRecipes.includes('rec_18');
      default:
        return false;
    }
  }

  public claimMainQuest(stageId: string): ActionResult {
    const spec = MAIN_QUEST_STAGES.find((m) => m.id === stageId);
    if (!spec) return { ok: false, reason: 'unknown_stage' };
    if (this.state.world.claimedMainQuests.includes(stageId)) {
      return { ok: true, message: '该阶段赏礼已领过啦' };
    }
    if (!this.isMainQuestSatisfied(stageId)) {
      return { ok: false, reason: 'not_satisfied', message: spec.objectiveText };
    }
    this.state.world.claimedMainQuests.push(stageId);
    this.state.world.coins += spec.rewardCoins;
    this.state.paperBalance += spec.rewardPaper;
    this.emit('main_quest_claim', { stageId });
    return {
      ok: true,
      message: `完成【${spec.title}】！获赏 ${spec.rewardCoins} 🪙 与 ${spec.rewardPaper} 彩纸`,
    };
  }

  // ==================== 十二动物街坊 NPC 闲聊、投喂、好感礼与串门 ====================

  public getNpcBond(npcId: string): NpcBondRecord {
    if (!this.state.world.npcs) this.state.world.npcs = {};
    if (!this.state.world.npcs[npcId]) {
      this.state.world.npcs[npcId] = makeFreshNpcBondRecord();
    }
    return this.state.world.npcs[npcId];
  }

  public getNpcTierLabel(affinity: number): '初识' | '熟络' | '知己' {
    if (affinity >= 60) return '知己';
    if (affinity >= 25) return '熟络';
    return '初识';
  }

  public talkToNpc(npcId: NpcId): ActionResult & { line: string; bonusPaper?: number } {
    const spec = NPC_RESIDENTS_CATALOG[npcId];
    if (!spec) return { ok: false, reason: 'unknown_npc', line: '好像还没见过这位街坊呢。' };
    this.rolloverDailyCountersIfNeeded();
    const today = toBeijingDayKey(this.clock.nowMs());
    const rec = this.getNpcBond(npcId);
    const catId = this.state.activeCatId ?? 'xiaoju';
    const period = this.getCurrentTimePeriod();
    const mood = periodToLegacyMood(period);
    const weatherGreeting = buildWeatherPeriodNpcGreeting(period, this.weather.kind, spec.name);

    const pool: string[] = [
      weatherGreeting,
      spec.moodGreetings[mood],
      ...(spec.catGreetings[catId] ? [spec.catGreetings[catId]!] : []),
      ...spec.chatRumors,
    ];
    const line = passNeighborMessage(this.state, npcId, rec.chatCursor % 4 === 1) ?? pool[rec.chatCursor % pool.length];
    rec.chatCursor += 1;
    rec.lastReaction = line;

    let bonusPaper = 0;
    if (rec.talkedDayKey !== today) {
      rec.talkedDayKey = today;
      rec.affinity = Math.min(100, rec.affinity + 6);
      bonusPaper = 4;
      this.state.paperBalance += bonusPaper;
    }

    this.emit('npc_talk', { npcId, affinity: rec.affinity, bonusPaper });
    return {
      ok: true,
      line,
      bonusPaper,
      message: bonusPaper > 0 ? `与${spec.name}聊得很开心！好感+6 · +${bonusPaper}彩纸` : line,
    };
  }

  public giftToNpc(
    npcId: NpcId,
    itemId: string,
    forcedMysteryOutcome?: 'gain' | 'lose'
  ): ActionResult & { affinityGain?: number; coinsGain?: number; reaction?: string } {
    const spec = NPC_RESIDENTS_CATALOG[npcId];
    const itemSpec = ITEMS_CATALOG[itemId];
    if (!spec || !itemSpec) return { ok: false, reason: 'invalid_target' };
    if (itemSpec.category === 'quest') {
      return { ok: false, reason: 'quest_item', message: '支线关键信物请切到「委托」页交付给街坊哦' };
    }
    this.rolloverDailyCountersIfNeeded();
    const today = toBeijingDayKey(this.clock.nowMs());
    const rec = this.getNpcBond(npcId);
    if (rec.giftedDayKey !== today) {
      rec.giftedDayKey = today;
      rec.giftedCountToday = 0;
    }
    if (rec.giftedCountToday >= 3) {
      return { ok: false, reason: 'daily_gift_cap', message: `今天已送过${spec.name} 3 次心意啦，明天再来串门吧` };
    }
    if (!this.removeItemFromBag(itemId, 1)) {
      return { ok: false, reason: 'missing_item' };
    }

    rec.giftedCountToday += 1;
    let affinityGain = 10;
    let coinsGain = 12;
    let reaction = spec.normalGiftReply;

    if (itemId === 'dish_mystery_ball') {
      const positive = forcedMysteryOutcome ? forcedMysteryOutcome === 'gain' : this.nextWorldSeed() % 2 === 0;
      if (positive) {
        affinityGain = 16;
        coinsGain = 22;
        reaction = spec.mysteryGainReply;
      } else {
        affinityGain = 6;
        coinsGain = 6;
        reaction = spec.mysteryLoseReply;
      }
    } else if (spec.favoriteItems.includes(itemId)) {
      affinityGain = 20;
      coinsGain = 28;
      this.state.paperBalance += 8;
      reaction = spec.favoriteReply;
    }

    rec.affinity = Math.min(100, rec.affinity + affinityGain);
    rec.lastReaction = reaction;
    this.state.world.coins += coinsGain;
    this.emit('npc_gift', { npcId, itemId, affinityGain, affinity: rec.affinity });
    return {
      ok: true,
      affinityGain,
      coinsGain,
      reaction,
      message: `${spec.name}收下了【${itemSpec.name}】！好感 +${affinityGain} · 回礼 +${coinsGain}🪙`,
    };
  }

  public claimNpcMilestone(npcId: NpcId): ActionResult {
    const spec = NPC_RESIDENTS_CATALOG[npcId];
    if (!spec) return { ok: false, reason: 'unknown_npc' };
    const rec = this.getNpcBond(npcId);
    const gift = rec.affinity >= 25 && !rec.claimedLv2 ? spec.lv2Item :
      rec.affinity >= 60 && !rec.claimedLv3 ? spec.lv3Item : undefined;
    if (gift && this.getMaxBagSlots() - this.getUsedBagSlots() < gift.qty) {
      return { ok: false, reason: 'bag_full', message: '回礼先放在这里。袋里腾出 '+gift.qty+' 格再来拿吧。' };
    }
    if (rec.affinity >= 25 && !rec.claimedLv2) {
      rec.claimedLv2 = true;
      this.state.world.coins += spec.lv2Coins;
      this.state.paperBalance += spec.lv2Paper;
      if (spec.lv2Item) {
        this.addItemToBag(spec.lv2Item.itemId, spec.lv2Item.qty);
      }
      const itemTip = spec.lv2Item ? ` + 【${ITEMS_CATALOG[spec.lv2Item.itemId]?.name}】×${spec.lv2Item.qty}` : '';
      return {
        ok: true,
        message: `与${spec.name}升为「熟络」！获赠【${spec.lv2Title}】：+${spec.lv2Coins}🪙 +${spec.lv2Paper}彩纸${itemTip}`,
      };
    }
    if (rec.affinity >= 60 && !rec.claimedLv3) {
      rec.claimedLv3 = true;
      this.state.world.coins += spec.lv3Coins;
      this.state.paperBalance += spec.lv3Paper;
      if (spec.lv3Item) {
        this.addItemToBag(spec.lv3Item.itemId, spec.lv3Item.qty);
      }
      const itemTip = spec.lv3Item ? ` + 【${ITEMS_CATALOG[spec.lv3Item.itemId]?.name}】×${spec.lv3Item.qty}` : '';
      return {
        ok: true,
        message: `与${spec.name}结成「知己」！本镇卖货永涨 12%，并赠【${spec.lv3Title}】：+${spec.lv3Coins}🪙 +${spec.lv3Paper}彩纸${itemTip}`,
      };
    }
    return { ok: false, reason: 'not_ready', message: '目前暂无未领好感里程碑回礼' };
  }

  public claimCourtyardVisitorGift(): ActionResult {
    this.rolloverDailyCountersIfNeeded();
    const today = toBeijingDayKey(this.clock.nowMs());
    const nid = (this.state.world.visitingCourtyardNpcId || ALL_NPC_IDS[0]) as NpcId;
    const spec = NPC_RESIDENTS_CATALOG[nid] ?? NPC_RESIDENTS_CATALOG.npc_otter;
    if (this.state.world.courtyardVisitorGiftClaimedDayKey === today) {
      return { ok: false, reason: 'already_claimed', message: `今天已收过【${spec.name}】带来的伴手礼啦，明天再等下位街坊串门吧` };
    }
    this.state.world.courtyardVisitorGiftClaimedDayKey = today;
    const rec = this.getNpcBond(spec.id);
    rec.affinity = Math.min(100, rec.affinity + 8);
    this.state.world.coins += 18;
    this.state.paperBalance += 8;
    const giftItemId = spec.lv2Item?.itemId ?? 'wheat_flour';
    this.addItemToBag(giftItemId, 1);
    const giftName = ITEMS_CATALOG[giftItemId]?.name ?? '鲜货';
    rec.lastReaction = `「顺道来旅人小院坐坐，顺手拎了些【${giftName}】摆在石茶桌上！」`;
    return {
      ok: true,
      message: `${spec.name}串门送上伴手礼【${giftName}】×1（+18🪙 · +8彩纸 · 好感+8）`,
    };
  }

  public setMood(mood: TimeMood): void {
    this.state.settings.mood = mood;
  }

  public setBgmMuted(muted: boolean): void {
    this.state.settings.bgmMuted = muted;
  }

  public resetToFreshAccount(): void {
    this.state = createFreshSaveState(this.clock.nowMs(), this.state.accountId);
  }
}
