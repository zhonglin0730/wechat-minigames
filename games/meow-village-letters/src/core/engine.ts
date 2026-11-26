// 《喵村来信 · 河湾体验小样》核心游戏引擎（纯 TS，零平台引用）
import {
  ALL_PHOTOS,
  BENTO_CATALOG,
  CAT_PROFILES,
  CHARM_CATALOG,
  CONTENT_VERSION,
  DECOR_CATALOG,
  ILLUSTRATIONS,
  MISTSONG_PHOTOS,
  PROLOGUE_PHOTO,
  RIVERBEND_PHOTOS,
} from '../content/catalog.ts';
import {
  MISTSONG_DAILY_LETTERS,
  OTTER_DIALOGUES,
  PROLOGUE_SCRIPTS,
  RIVERBEND_DAILY_LETTERS,
  RIVERBEND_MAINLINE,
  type ReplyOption,
} from '../content/letters.ts';
import { RIVERBEND_BOAT_PUZZLES } from '../content/puzzles.ts';
import { findHintForAttempt, isPlacementValid, isWinningPlacement } from './solver.ts';
import {
  toBeijingDayKey,
  type AttemptState,
  type BentoId,
  type BoatHeading,
  type CatId,
  type CharmId,
  type ClockPort,
  type DecorSlot,
  type DestinationTownId,
  type PlacedPiece,
  type PlacementPuzzle,
  type SaveState,
  type TimeMood,
  type TripDurationHours,
  type TripRecord,
} from './types.ts';

export const SCHEMA_VERSION = 1;
export const DAILY_MINIGAME_PAPER_CAP = 20;
export const WIN_MINIGAME_PAPER = 10;
export const AD_EXTRA_PAPER = 30;
export const AD_COOLDOWN_MS = 120 * 1000;
export const AD_DAILY_TOTAL_CAP = 3;

const DURATION_PAPER: Record<TripDurationHours, number> = {
  0.025: 20, // 村口 90 秒序章试走（一次性教学 20 彩纸）
  2: 20,
  6: 60,
  10: 100,
};

export interface ActionResult {
  ok: boolean;
  reason?: string;
  message?: string;
}

export function createFreshSaveState(nowMs: number, accountId = 'local_guest'): SaveState {
  const dayKey = toBeijingDayKey(nowMs);
  return {
    schemaVersion: SCHEMA_VERSION,
    contentVersion: CONTENT_VERSION,
    accountId,
    accountCreatedAtMs: nowMs,
    activeCatId: null,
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
    cats: {
      xiaoju: {
        catId: 'xiaoju',
        introDone: false,
        chapterStep: 0,
        replies: {},
        bookmarkText: '去村口闻闻饭香从哪来',
        metOtter: false,
      },
      momo: {
        catId: 'momo',
        introDone: false,
        chapterStep: 0,
        replies: {},
        bookmarkText: '带上旧照片去村口比对栏杆',
        metOtter: false,
      },
    },
    otter: {
      visitedTripIds: [],
      completedAttempts: 0,
      hasWon: false,
      firstGiftClaimed: false,
      familiarUnlocked: false,
      firstVisitCompleted: false,
      chosenHeading: null,
      hostCatId: null,
      visitDateStr: null,
    },
    activeAttempt: null,
    activeVisit: null,
    dailyMinigame: {
      dayKey,
      winPaperEarned: 0,
    },
    ownedDecorIds: [],
    equippedDecor: {},
    deskPhotoId: null,
    ownedPhotoIds: [],
    ownedIllustrations: [],
    claims: {},
    pendingAdRecovery: [],
    ads: {
      dayKey,
      totalShownToday: 0,
      photoShownToday: 0,
      paperShownToday: 0,
      lastShownAtMs: 0,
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
}

export class MeowVillageEngine {
  public state: SaveState;
  private clock: ClockPort;

  constructor(clock: ClockPort, initial?: SaveState) {
    this.clock = clock;
    this.state = initial ?? createFreshSaveState(clock.nowMs());
    this.rolloverDailyCountersIfNeeded();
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
      this.state.ads.photoShownToday = 0;
      this.state.ads.paperShownToday = 0;
    }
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

  public selectOrSwitchCat(catId: CatId): ActionResult {
    if (!CAT_PROFILES[catId]) return { ok: false, reason: 'invalid_cat' };
    if (this.state.activeTrip && !this.state.activeTrip.settled) {
      return { ok: false, reason: 'trip_active', message: '它还在路上或待拆信，归家结算后再换伙伴吧' };
    }
    if (this.state.activeVisit && !this.state.activeVisit.isReplay && !this.state.activeVisit.completed) {
      return { ok: false, reason: 'visit_active', message: '院里正在接待客人，先招呼完再换猫吧' };
    }
    this.state.activeCatId = catId;
    this.emit('cat_select', { catId });
    return { ok: true, message: `今天陪${CAT_PROFILES[catId].name}在院里` };
  }

  private pickTownPhoto(townId: 'riverbend' | 'mistsong'): string {
    const pool = townId === 'riverbend' ? RIVERBEND_PHOTOS : MISTSONG_PHOTOS;
    const unowned = pool.filter((p) => !this.state.ownedPhotoIds.includes(p.id));
    const source = unowned.length > 0 ? unowned : pool;
    const idx = (this.state.historyTrips.length + this.state.nextSeq) % source.length;
    return source[idx].id;
  }

  public startTrip(opts?: {
    bentoId?: BentoId;
    charmId?: CharmId | null;
    townId?: DestinationTownId;
    durationHours?: 2 | 6 | 10;
  }): ActionResult {
    const catId = this.state.activeCatId;
    if (!catId) return { ok: false, reason: 'no_cat', message: '先选一只陪伴你的猫吧' };
    if (this.state.activeTrip) {
      return { ok: false, reason: 'trip_active', message: '当前还有一趟旅行未领取结算' };
    }
    if (this.state.activeVisit && !this.state.activeVisit.isReplay && !this.state.activeVisit.completed) {
      return { ok: false, reason: 'visit_active', message: '先结束院里的做客场景再安排出发吧' };
    }

    const bentoId = opts?.bentoId ?? this.state.lastBag.bentoId;
    const charmId = opts?.charmId !== undefined ? opts.charmId : this.state.lastBag.charmId;
    const now = this.clock.nowMs();
    const catStory = this.state.cats[catId];

    // 首次账户未完成村口教学时，执行 90 秒村口试走序章（DESIGN.md §4.3）
    if (!this.state.tutorialDone) {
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

    const townId = opts?.townId ?? this.state.lastBag.townId;
    const durationHours = opts?.durationHours ?? this.state.lastBag.durationHours;
    this.state.lastBag = { bentoId, charmId, townId, durationHours };

    const durMs = durationHours * 3600 * 1000;
    const tripId = this.allocId('trip');

    let storyKind: 'mainline' | 'daily' = 'daily';
    let nextStep: 0 | 1 | 2 | 3 = catStory.chapterStep;
    let midpointNote = '';
    let illustrationId: string | null = null;
    let dailyIndex = 0;

    if (townId === 'riverbend' && catStory.chapterStep < 3) {
      storyKind = 'mainline';
      nextStep = (catStory.chapterStep + 1) as 1 | 2 | 3;
      const script = RIVERBEND_MAINLINE[catId][nextStep - 1];
      midpointNote = script.midpointNote;
      illustrationId = script.chapterEndIllustrationId ?? null;
    } else if (townId === 'riverbend') {
      dailyIndex = this.state.dailySerial++ % RIVERBEND_DAILY_LETTERS.length;
      midpointNote = RIVERBEND_DAILY_LETTERS[dailyIndex].midpoint;
    } else {
      dailyIndex = this.state.dailySerial++ % MISTSONG_DAILY_LETTERS.length;
      midpointNote = MISTSONG_DAILY_LETTERS[dailyIndex].midpoint;
    }

    const trip: TripRecord = {
      tripId,
      catId,
      townId,
      bentoId,
      charmId,
      durationHours,
      basePaperReward: DURATION_PAPER[durationHours],
      startAtMs: now,
      midpointAtMs: now + Math.floor(durMs / 2),
      returnAtMs: now + durMs,
      storyKind,
      chapterStep: nextStep,
      dailyIndex,
      photoId: this.pickTownPhoto(townId),
      illustrationId,
      midpointNote,
      midpointRead: false,
      encounterOffered: townId === 'riverbend',
      settled: false,
      replyChoiceId: null,
      contentVersion: CONTENT_VERSION,
    };

    this.state.activeTrip = trip;
    this.emit('trip_start', { tripId, catId, townId, duration: durationHours });
    return { ok: true, message: `${CAT_PROFILES[catId].name}背好行囊出发去${townId === 'riverbend' ? '河湾镇' : '雾松镇'}了` };
  }

  public readMidpointNote(): { ok: boolean; note?: string; canMeetOtter?: boolean; greetText?: string } {
    const t = this.state.activeTrip;
    if (!t || !this.isMidpointReached()) return { ok: false };
    t.midpointRead = true;
    const catStory = this.state.cats[t.catId];
    const canMeetOtter = t.townId === 'riverbend';
    const greetText = canMeetOtter
      ? catStory.metOtter
        ? OTTER_DIALOGUES.repeatMeet
        : OTTER_DIALOGUES.firstMeet
      : undefined;
    if (canMeetOtter) {
      this.emit('minigame_offer_shown', { tripId: t.tripId, friendId: 'otter', theme: 'riverbend_boat' });
    }
    return { ok: true, note: t.midpointNote, canMeetOtter, greetText };
  }

  /**
   * 归家权威结算（幂等：同一 tripId 重复调用直接返回已结算的信件视图，绝不重复加彩纸或推进章节）
   */
  public settleActiveTrip(): { ok: boolean; reason?: string; trip?: TripRecord; firstPhotoHint?: string } {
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

    // 1. 发放基础彩纸（村口教学 20 彩纸全账户只发一次）
    if (t.storyKind === 'prologue') {
      if (!this.state.claims['tutorial_20_paper']) {
        this.state.claims['tutorial_20_paper'] = true;
        this.state.paperBalance += t.basePaperReward;
      }
      this.state.tutorialDone = true;
      this.state.cats[t.catId].introDone = true;
      this.state.cats[t.catId].bookmarkText = PROLOGUE_SCRIPTS[t.catId].nextBookmark;
    } else {
      this.state.paperBalance += t.basePaperReward;
    }

    // 2. 照片与章末插画入册
    let firstPhotoHint: string | undefined;
    const wasOwned = this.state.ownedPhotoIds.includes(t.photoId);
    if (!wasOwned) {
      if (t.townId === 'riverbend') {
        const rbCountBefore = this.state.ownedPhotoIds.filter((id) => id.startsWith('rb_photo_')).length;
        if (rbCountBefore === 0) firstPhotoHint = '河湾的第一张照片';
        else if (rbCountBefore + 1 === RIVERBEND_PHOTOS.length) firstPhotoHint = '河湾的八张照片都在这儿了';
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

    // 3. 推进该猫主线进度
    const catStory = this.state.cats[t.catId];
    if (t.storyKind === 'mainline') {
      catStory.chapterStep = t.chapterStep;
      const script = RIVERBEND_MAINLINE[t.catId][t.chapterStep - 1];
      if (script.chapterEndBookmark) {
        catStory.bookmarkText = script.chapterEndBookmark;
      }
    }

    // 4. 河湾真实到访计数（按不同 tripId 去重，村口试走不计入）
    if (t.townId === 'riverbend') {
      catStory.metOtter = true;
      if (!this.state.otter.visitedTripIds.includes(t.tripId)) {
        this.state.otter.visitedTripIds.push(t.tripId);
      }
      this.checkAndUnlockOtterFamiliar();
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

    return { ok: true, trip: t, firstPhotoHint };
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
      };
    }

    if (t.storyKind === 'mainline') {
      const script = RIVERBEND_MAINLINE[t.catId][t.chapterStep - 1];
      const prevReply = t.chapterStep === 2 ? catStory.replies[1] ?? 'default' : 'default';
      const body = script.bodyByPrevChoice[prevReply] ?? script.bodyByPrevChoice.default;
      const illust =
        t.chapterStep === 1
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
        encounterAvailable: t.townId === 'riverbend',
      };
    }

    const list = t.townId === 'riverbend' ? RIVERBEND_DAILY_LETTERS : MISTSONG_DAILY_LETTERS;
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
      encounterAvailable: t.townId === 'riverbend',
    };
  }

  public replyToLetter(tripId: string, choiceId: string): ActionResult {
    const t = this.state.historyTrips.find((h) => h.tripId === tripId);
    if (!t || t.storyKind !== 'mainline') return { ok: false, reason: 'trip_not_found' };
    const script = RIVERBEND_MAINLINE[t.catId][t.chapterStep - 1];
    if (!script.replyOptions) return { ok: false, reason: 'no_reply_options' };
    const opt = script.replyOptions.find((o) => o.id === choiceId);
    if (!opt) return { ok: false, reason: 'invalid_choice' };

    t.replyChoiceId = opt.id;
    const catStory = this.state.cats[t.catId];
    catStory.replies[t.chapterStep] = opt.id;
    if (catStory.chapterStep === t.chapterStep) {
      catStory.bookmarkText = opt.nextBookmark;
    }
    this.emit('letter_reply', { tripId, storyNodeId: `rb_${t.catId}_${t.chapterStep}`, choiceId });
    return { ok: true, message: `已回信：「${opt.label}」` };
  }

  // ==================== 水獭装船 4×4 小游戏 ====================

  public getPuzzleById(puzzleId: string): PlacementPuzzle {
    return RIVERBEND_BOAT_PUZZLES.find((p) => p.id === puzzleId) ?? RIVERBEND_BOAT_PUZZLES[0];
  }

  public openOrResumeBoatGame(opts?: { isReplay?: boolean; forceNew?: boolean; puzzleIndex?: number }): AttemptState {
    this.rolloverDailyCountersIfNeeded();
    // 若存在未提交的进行中残局且未要求重开，直接恢复该作答（不增加参与数）
    if (this.state.activeAttempt && !this.state.activeAttempt.submitted && !opts?.forceNew) {
      return this.state.activeAttempt;
    }

    const isReplay = Boolean(opts?.isReplay);
    const catId =
      (!isReplay && this.state.activeTrip?.catId) ||
      this.state.historyTrips.find((h) => h.townId === 'riverbend')?.catId ||
      this.state.activeCatId ||
      'xiaoju';
    const tripId = !isReplay && this.state.activeTrip?.townId === 'riverbend' ? this.state.activeTrip.tripId : null;

    const pIdx =
      opts?.puzzleIndex !== undefined
        ? opts.puzzleIndex % RIVERBEND_BOAT_PUZZLES.length
        : this.state.otter.completedAttempts % RIVERBEND_BOAT_PUZZLES.length;
    const puzzle = RIVERBEND_BOAT_PUZZLES[pIdx];
    const attemptId = this.allocId('att');
    const capReached = this.state.dailyMinigame.winPaperEarned >= DAILY_MINIGAME_PAPER_CAP;

    const attempt: AttemptState = {
      attemptId,
      puzzleId: puzzle.id,
      catId,
      isReplay,
      tripId,
      placements: [],
      history: [],
      moveCount: 0,
      usedHint: false,
      hintPlacement: null,
      submitted: false,
      won: false,
      feedbackText: capReached ? OTTER_DIALOGUES.dailyCapNotice : OTTER_DIALOGUES.boardStart,
    };
    this.state.activeAttempt = attempt;
    this.state.cats[catId].metOtter = true;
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

  /**
   * 提交装船结果（幂等：同一 attemptId 只记一次参与和奖励；主动离开 closeBoatGame 不调用此方法故不计完整参与）
   */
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

    // 计一次完整参与
    this.state.otter.completedAttempts += 1;
    if (won) this.state.otter.hasWon = true;

    let paperEarned = 0;
    if (won && this.state.dailyMinigame.winPaperEarned < DAILY_MINIGAME_PAPER_CAP) {
      paperEarned = Math.min(
        WIN_MINIGAME_PAPER,
        DAILY_MINIGAME_PAPER_CAP - this.state.dailyMinigame.winPaperEarned
      );
      this.state.dailyMinigame.winPaperEarned += paperEarned;
      this.state.paperBalance += paperEarned;
    }

    // 初会纪念品「小木桨挂件」：首次获胜 或 累计 3 次完整参与，共用唯一凭证
    let receivedPaddle = false;
    if (
      !this.state.claims['gift:otter_first_paddle'] &&
      (won || this.state.otter.completedAttempts >= 3)
    ) {
      this.state.claims['gift:otter_first_paddle'] = true;
      this.state.otter.firstGiftClaimed = true;
      if (!this.state.ownedDecorIds.includes('gift_otter_paddle')) {
        this.state.ownedDecorIds.push('gift_otter_paddle');
        if (!this.state.equippedDecor.wall) {
          this.state.equippedDecor.wall = 'gift_otter_paddle';
        }
      }
      receivedPaddle = true;
    }

    this.checkAndUnlockOtterFamiliar();

    let message = '';
    if (won) {
      if (receivedPaddle) message = OTTER_DIALOGUES.firstGiftWin;
      else message = OTTER_DIALOGUES.repeatWin;
    } else {
      if (receivedPaddle) message = OTTER_DIALOGUES.firstGiftThreeTries;
      else message = OTTER_DIALOGUES.incompleteSubmit;
    }
    att.feedbackText = message;

    this.emit('minigame_complete', {
      attemptId: att.attemptId,
      puzzleId: att.puzzleId,
      tier: puzzle.tier,
      result: won ? 'win' : 'incomplete',
    });

    return { ok: true, won, paperEarned, receivedPaddle, message };
  }

  public closeBoatGame(): void {
    // 若已提交，清除当前局；若未提交直接先上岸，保留未完局或安全收起（不增加 completedAttempts）
    if (this.state.activeAttempt?.submitted) {
      this.state.activeAttempt = null;
    }
  }

  private checkAndUnlockOtterFamiliar(): void {
    if (
      !this.state.otter.familiarUnlocked &&
      this.state.otter.visitedTripIds.length >= 3 &&
      this.state.otter.completedAttempts >= 1
    ) {
      this.state.otter.familiarUnlocked = true;
    }
  }

  // ==================== 水獭首次来访与回忆 ====================

  public startOtterVisit(replay = false): ActionResult {
    if (!this.state.otter.familiarUnlocked) {
      return { ok: false, reason: 'not_familiar', message: '去过河湾三趟并陪船主摆过一局行李后解锁邀请' };
    }
    if (replay) {
      if (!this.state.otter.firstVisitCompleted || !this.state.otter.hostCatId) {
        return { ok: false, reason: 'not_completed_yet' };
      }
      this.state.activeVisit = {
        visitId: this.allocId('visit_replay'),
        hostCatId: this.state.otter.hostCatId,
        isReplay: true,
        heading: this.state.otter.chosenHeading,
        completed: true,
      };
      return { ok: true };
    }

    if (this.state.otter.firstVisitCompleted) {
      return this.startOtterVisit(true);
    }

    if (!this.state.activeCatId || this.state.activeTrip) {
      return { ok: false, reason: 'cat_away', message: '等猫回家结算完，再请船主来院里坐坐吧' };
    }

    const visitId = this.allocId('visit');
    this.state.activeVisit = {
      visitId,
      hostCatId: this.state.activeCatId,
      isReplay: false,
      heading: null,
      completed: false,
    };
    this.emit('friend_visit_start', { friendId: 'otter', catId: this.state.activeCatId, visitId });
    return { ok: true };
  }

  public chooseVisitBoatHeading(heading: BoatHeading): {
    ok: boolean;
    replyText?: string;
    receivedBoat?: boolean;
  } {
    const v = this.state.activeVisit;
    if (!v) return { ok: false };
    v.heading = heading;
    const replyText = OTTER_DIALOGUES.visitHeadingReply[heading];

    if (v.isReplay) {
      return { ok: true, replyText, receivedBoat: false };
    }

    v.completed = true;
    let receivedBoat = false;
    if (!this.state.claims['gift:otter_familiar_boat']) {
      this.state.claims['gift:otter_familiar_boat'] = true;
      this.state.otter.firstVisitCompleted = true;
      this.state.otter.chosenHeading = heading;
      this.state.otter.hostCatId = v.hostCatId;
      this.state.otter.visitDateStr = toBeijingDayKey(this.clock.nowMs());

      if (!this.state.ownedDecorIds.includes('gift_otter_boat')) {
        this.state.ownedDecorIds.push('gift_otter_boat');
      }
      this.state.equippedDecor.keepsake = 'gift_otter_boat';
      if (!this.state.ownedIllustrations.includes('illust_otter_visit')) {
        this.state.ownedIllustrations.push('illust_otter_visit');
      }
      receivedBoat = true;
      this.emit('friend_visit_complete', { friendId: 'otter', catId: v.hostCatId, visitId: v.visitId });
    }
    return { ok: true, replyText, receivedBoat };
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
        return { ok: false, reason: 'milestone_only', message: '这件礼物通过外镇朋友相遇或做客获得' };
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

    // 已拥有：切换摆放 / 收起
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

  // ==================== 模拟激励视频与频控恢复（DESIGN.md §11） ====================

  public canOfferAd(slot: 'extra_photo' | 'extra_paper', tripId?: string): {
    available: boolean;
    reason?: string;
  } {
    this.rolloverDailyCountersIfNeeded();
    const now = this.clock.nowMs();
    if (
      !this.state.settings.bypassFirstDayAdGuard &&
      now - this.state.accountCreatedAtMs < 24 * 3600 * 1000
    ) {
      return { available: false, reason: 'first_24h_protection' };
    }

    if (slot === 'extra_photo') {
      const unownedRb = RIVERBEND_PHOTOS.filter((p) => !this.state.ownedPhotoIds.includes(p.id));
      if (unownedRb.length === 0) return { available: false, reason: 'photo_pool_completed' };
      const targetTripId = tripId ?? this.state.historyTrips.find((h) => h.townId === 'riverbend')?.tripId;
      if (!targetTripId) return { available: false, reason: 'no_riverbend_trip' };
      if (this.state.ads.tripExtraPhotoClaimed[targetTripId]) {
        return { available: false, reason: 'trip_quota_used' };
      }
      if (this.state.ads.photoShownToday >= 2) return { available: false, reason: 'slot_daily_cap' };
    } else {
      const uncraftedRegular = DECOR_CATALOG.filter(
        (d) => d.kind === 'regular' && !this.state.ownedDecorIds.includes(d.id)
      );
      if (uncraftedRegular.length === 0) return { available: false, reason: 'decor_catalog_completed' };
      if (this.state.ads.paperShownToday >= 1) return { available: false, reason: 'slot_daily_cap' };
    }

    if (this.state.ads.totalShownToday >= AD_DAILY_TOTAL_CAP) {
      return { available: false, reason: 'daily_total_cap' };
    }
    if (this.state.ads.lastShownAtMs > 0 && now - this.state.ads.lastShownAtMs < AD_COOLDOWN_MS) {
      return { available: false, reason: 'cooldown_120s' };
    }

    return { available: true };
  }

  public performSimulatedAd(
    slot: 'extra_photo' | 'extra_paper',
    outcome: 'completed' | 'cancelled' | 'load_failed',
    opts?: { tripId?: string; adEventId?: string; simulateWriteFailure?: boolean }
  ): ActionResult & { grantedPhotoId?: string; grantedPaper?: number } {
    const adEventId = opts?.adEventId ?? this.allocId('sim_ad');
    const claimKey = `ad:${adEventId}`;
    if (this.state.claims[claimKey]) {
      return { ok: true, message: '该次礼券奖励已领取过' };
    }

    const check = this.canOfferAd(slot, opts?.tripId);
    if (!check.available) {
      return { ok: false, reason: check.reason, message: '当前暂未开放加赠礼券，日常游玩不受影响' };
    }

    if (outcome === 'load_failed') {
      // 加载失败不计展示次数
      return { ok: false, reason: 'load_failed', message: '小院驿站信片暂未就绪，日常游玩照常继续' };
    }

    // 自真实展示开始记次（取消也计展示次数）
    const now = this.clock.nowMs();
    this.state.ads.totalShownToday += 1;
    this.state.ads.lastShownAtMs = now;
    if (slot === 'extra_photo') this.state.ads.photoShownToday += 1;
    else this.state.ads.paperShownToday += 1;
    this.emit('ad_show', { adSlot: slot, adEventId });

    if (outcome === 'cancelled') {
      return { ok: false, reason: 'cancelled', message: '已收起小剧场，原旅行与装船不受影响' };
    }

    this.emit('ad_complete', { adSlot: slot, adEventId });

    const targetTripId =
      opts?.tripId ?? this.state.historyTrips.find((h) => h.townId === 'riverbend')?.tripId;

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
    slot: 'extra_photo' | 'extra_paper',
    tripId?: string
  ): ActionResult & { grantedPhotoId?: string; grantedPaper?: number } {
    const claimKey = `ad:${adEventId}`;
    if (this.state.claims[claimKey]) return { ok: true };
    this.state.claims[claimKey] = true;

    if (slot === 'extra_photo') {
      const unowned = RIVERBEND_PHOTOS.filter((p) => !this.state.ownedPhotoIds.includes(p.id));
      if (unowned.length === 0) return { ok: false, reason: 'photo_pool_completed' };
      const chosen = unowned[0];
      this.state.ownedPhotoIds.push(chosen.id);
      if (tripId) this.state.ads.tripExtraPhotoClaimed[tripId] = true;
      this.emit('ad_reward_claim', { adSlot: slot, adEventId });
      return { ok: true, grantedPhotoId: chosen.id, message: `多洗出一张《${chosen.title}》` };
    }

    this.state.paperBalance += AD_EXTRA_PAPER;
    this.emit('ad_reward_claim', { adSlot: slot, adEventId });
    return { ok: true, grantedPaper: AD_EXTRA_PAPER, message: `收到了 ${AD_EXTRA_PAPER} 张温润彩纸` };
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
