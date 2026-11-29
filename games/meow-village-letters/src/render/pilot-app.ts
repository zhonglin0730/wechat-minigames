import { drawRiverSoupSteam } from './river-soup.ts';
import { renderHillTelescope } from './hill-telescope.ts';
import { renderKiln } from './pine-kiln.ts';
import { renderPaperRack } from './paper-rack.ts';
import { drawHarborFerry } from './harbor-ferry.ts';
import { drawPaperStone } from './walk-note.ts';
import { paintVillagePress } from './village-press.ts';
import { paintHarborMat } from './harbor-mat.ts';
import { paintKite } from './bamboo-kite.ts';
import { paintRouteSketch } from './route-sketch.ts';
import { paintScarf } from './wool-scarf.ts';
import { paintBellBox } from './bell-box.ts';
import { drawObservatorySky } from './observatory-sky.ts';
import { drawLitEaves } from './lantern-eaves.ts';
import type { ReceivedGift } from './neighbor-gift.ts';
// 《喵村来信》正式全流程交互舞台与手作缝线界面控制器
import {
  ALL_PHOTOS,
  BENTO_CATALOG,
  CAT_BOND_INSTANCES,
  CAT_PROFILES,
  CHARM_CATALOG,
  DECOR_CATALOG,
  FRIENDS_CATALOG,
  ILLUSTRATIONS,
  TOWN_PHOTOS_BY_ID,
  WORLD_TOWNS_MAP,
} from '../content/catalog.ts';
import { FRIEND_DIALOGUES, OTTER_DIALOGUES, PROLOGUE_SCRIPTS } from '../content/letters.ts';
import {
  ITEMS_CATALOG,
  MAIN_QUEST_STAGES,
  OPEN_TOWNS_CONFIG,
  SIDE_QUESTS_CATALOG,
  TOOLS_CATALOG,
} from '../content/open-world.ts';
import {
  NPC_RESIDENTS_CATALOG,
  TOWN_NPCS_BY_ID,
  type NpcId,
} from '../content/npcs.ts';
import { LANTERN_CATALOG } from '../content/puzzles.ts';
import { mealStatus, renderFieldSecrets } from './fieldwork.ts';
import { islandArt, renderIslandLog, renderIslandShore, renderPier } from './islands.ts';
import { createOrangeFloat, launchOrangeFloat, nudgeOrange, resetOrangeFloat, stepOrangeFloat, turnOrangeWood } from '../core/orange-float.ts';
import { orangeFloatPoolRect, renderOrangeFloat } from './orange-float.ts';
import { createFrogChorus, startFrogChorus, advanceFrogChorus, tapFrogBeat } from '../core/frog-chorus.ts';
import { renderFrogChorus } from './frog-chorus.ts';
import { advanceMelonKnock, createMelonKnock, hearMelonGuide, knockMelon, nextMelonBasket, pickMelon, type MelonTone } from '../core/melon-knock.ts';
import { renderMelonKnock } from './melon-knock.ts';
import { paintDoorstep, lightDoorstep } from './doorstep.ts';
import { renderBentoDoorstep, SENDOFF_SECONDS } from './bento-doorstep.ts';
import { WorldMapCamera } from './world-map-camera.ts';
import { DAILY_MINIGAME_PAPER_CAP, DECOR_POLISH_COST, MeowVillageEngine } from '../core/engine.ts';
import { ROAM_TOWNS, updateRoaming } from '../core/roaming.ts';
import { renderRoamMail, renderRoamPromise, type RoamFavor } from './roaming.ts';
import {
  ALL_TOWN_SCENIC_SPECS,
  hitRect,
  sanitizeViewport,
  type Rect,
  type SoundCue,
  type ValidViewport,
} from '../core/slice.ts';
import { cellKey, getOccupiedCells } from '../core/solver.ts';
import {
  toBeijingDayKey,
  type AdSlot,
  type BentoId,
  type CatId,
  type CharmId,
  type DestinationTownId,
  type FriendId,
  type MinigameTheme,
  type RealTimePeriod,
  type TimeMood,
  type WeatherKind,
  type WeatherSnapshot,
} from '../core/types.ts';
import type { SliceAssets } from '../platform/assets.ts';
import {
  renderCatRoster,
  renderSettingsModal,
  renderTitleHome,
  renderVillageNotesModal,
  renderWorldMap,
  type HomeHostContext,
} from './screens-home.ts';
import {
  renderBackpackModal,
  renderCookingModal,
  renderExpeditionModal,
  renderFishingModal,
  renderNpcDirectoryModal,
  renderNpcModal,
  renderQuestModal,
  renderStallModal,
  renderTownShopModal,
  renderWeatherModal,
  type WorldHostContext,
} from './screens-world.ts';
import {
  CraftUiBrush,
  MOOD_VISUALS,
  PERIOD_VISUALS,
  placeScenicMarker,
  drawWeatherOverlay,
  getWeatherIcon,
  paintText,
  wrapChineseLines,
  type SurfaceMaker,
} from './ui-primitives.ts';

import { renderKitchenStove, type StoveState } from './kitchen-stove.ts';
import { renderBakeryCounter, type BakeryCounter } from './bakery-counter.ts';
import { renderOtterPorch } from './visitor-porch.ts';
import { courtyardObjects, renderExhibitPreview } from './neighborhood.ts';
import { neighbors, visitorReview } from '../core/neighbors.ts';

export type UiScreen =
  | 'title_home'
  | 'cat_roster'
  | 'bond_quest'
  | 'courtyard'
  | 'world_map'
  | 'town_scenic'
  | 'bag_modal'
  | 'collection_modal'
  | 'midpoint_letter'
  | 'roam_mail'
  | 'roam_promise'
  | 'letter_modal'
  | 'boat_game'
  | 'memory_game'
  | 'observe_game'
  | 'album_modal'
  | 'decor_modal'
  | 'visit_modal'
  | 'settings_modal'
  | 'village_notes'
  | 'weather_modal'
  | 'island_pier'
  | 'island_shore'
  | 'orange_float'
  | 'frog_chorus'
  | 'melon_knock'
  | 'backpack_modal'
  | 'cooking_modal'
  | 'stall_modal'
  | 'quest_modal'
  | 'town_shop_modal'
  | 'fishing_modal'
  | 'expedition_modal'
  | 'npc_modal'
  | 'npc_directory_modal';

export interface UiButton {
  id: string;
  label: string;
  rect: Rect;
  activateOnPress?: boolean;
  run: () => SoundCue | null;
}

const COURTYARD_LAMPS: Array<{ id: string; x: number; y: number; r: number }> = [
  { id: 'cy_left', x: 0.492, y: 0.168, r: 72 },
  { id: 'cy_mid', x: 0.728, y: 0.212, r: 78 },
  { id: 'cy_win', x: 0.66, y: 0.20, r: 80 },
  { id: 'cy_gate', x: 0.862, y: 0.562, r: 72 },
];

export class PilotAppRenderer {
  private mapWindLetter: string | null = null;
  private mapCamera = new WorldMapCamera();
  private pierLogPage: number | null = null;
  private pierLogReturn: 'island_pier' | 'backpack_modal' = 'island_pier';
  private islandStoryOpen = false;
  private orange = createOrangeFloat();
  private chorus = createFrogChorus();
  private melons = createMelonKnock(0);
  private orangeTouch: {x:number; y:number; dx:number; dy:number; movingAt:number | null} | null = null;
  private islandAdPending = false;
  private ferryAdsSupported: boolean;
  public screen: UiScreen = 'title_home';
  public engine: MeowVillageEngine;
  public brush: CraftUiBrush;
  private lastValidVp: ValidViewport = { width: 390, height: 844 };
  private pressedId: string | null = null;
  private toastText: string | null = null;
  private toastScreen: UiScreen = 'title_home';
  private toastAge = 0;
  private catBounce = 0;
  private catPoseIndex = 0;
  private prevCatPoseIndex = 0;
  private catPoseBlend = 1;
  private catPetCount = 0;
  private catIdlePoseTimer = 0;
  private rosterPosePreview = 0;
  private stampAnim = 0;
  private topInset = 0;
  private choosingDeparture = false;
  private welcomeDismissedCats = new Set<CatId>();
  private pentatonicStep = 0;

  // 开放世界沙盒界面临时交互状态
  private backpackPage = 0;
  private bagInspect:string|null=null;
  private museumOpen = false;
  private museumPage = 0;
  private museumSpecimen: string | null = null;
  private cookTab: 'free' | 'recipes' | 'ration' = 'free';
  private roamMailBack = false;
  private roamCardId: string | null = null;
  private roamFavor: RoamFavor = {playing: false, choice: null};
  private roamTickAt: number | null = null;
  private fishingSlip = {title:'', detail:''};
  private stove: StoveState = {};
  private cookPotSlots: string[] = [];
  private cookPage = 0;
  private stallSelectedSlot = 0;
  private stallPickPage = 0;
  private questTab: 'main' | 'side' | 'stories' = 'side';
  private questPage = 0;
  private shopTab: 'buy' | 'sell' | 'tea' = 'buy';
  private displaySlot: 'wall' | 'table' = 'table';
  private frameCandidate: string | null = null;
  private frameFromAlbum = false;
  private exhibitAnchors: Record<'wall'|'table',Rect|null> = {wall:null,table:null};
  private frameLayoutW = 0;
  private frameLayoutH = 0;

  private shopPage = 0;
  private bakeryCounter:BakeryCounter|null=null;
  private activeNpcId: NpcId = 'npc_otter';
  private npcModalTab: 'chat' | 'gift' | 'quest' | 'lv2' | 'lv3' = 'chat';
  private receivedGift: ReceivedGift | null = null;
  private keepsakeOpenedAt = 0;
  private npcQuestPage = 0;
  private npcGiftPage = 0;
  private expeditionPage = 0;
  private npcDirPage = 0;
  private worldModalReturnScreen: UiScreen = 'courtyard';

  // 子界面临时交互状态
  private rosterFocusId = 'xiaoju';
  private activeBondCatId: Exclude<CatId, 'xiaoju'> = 'momo';
  private mapSelectedTownId = 'riverbend';
  private mapCardBack=false;
  private confirmResetPending = false;
  private draftBento: BentoId = 'nori_riceball';
  private draftCharm: CharmId | null = 'umbrella';
  private soloTown: DestinationTownId | undefined;
  private riceballPacked = false;
  private bagTagOpen = false;
  private riceLift = 0;
  private departingTime: number | null = null;
  private draftDuration: 2 | 6 | 10 = 2;
  private letterPage = -1;
  private viewingTripId: string | null = null;
  private albumTab: 'photos' | 'stories' | 'boat_memory' = 'stories';
  private albumTripIndex = 0;
  private letterFromAlbum = false;
  private albumTownId: DestinationTownId = 'riverbend';
  private focusedPhotoId: string | null = null;
  private decorPage = 0;
  private decorTrial: (typeof DECOR_CATALOG)[number] | null = null;
  private otterBoatInHand: string | null = null;
  private otterPhotoOpen: string | null = null;
  private otterTouchTime = 0;
  private otterSceneId: string | null = null;
  private visitFriendId: FriendId = 'otter';
  private selectedPieceId: string | null = null;
  private encounterOrigin: 'courtyard' | 'town_scenic' | 'npc_modal' = 'courtyard';
  private encounterFinish:{id:string;time:number;paper:number;gift:boolean}|null=null;
  private boatLaunch: {id:string; time:number; paper:number} | null = null;
  private selectedPieceRot: 0 | 1 | 2 | 3 = 0;
  private lookingThroughScope = false;
  private kilnStokedAt:number|null=null;
  private rackLifted = false;
  private rackTurnedAt = -1;
  private scenicFocusedSpotId: string | null = null;
  private scenicTownOverride: DestinationTownId | null = null;
  private courtyardLanternBright = true;
  private weatherForecastOpen=false;
  private weatherReturnScreen: UiScreen = 'title_home';
  private homeSheetOrigin: 'title_home' | 'courtyard' = 'courtyard';
  private currentPeriod: RealTimePeriod = 'noon';
  private lastSyncedWeatherKind: WeatherKind | null = null;

  private buttons: UiButton[] = [];
  private advanceClockFn?: (deltaMs: number) => void;
  private resetClockFn?: () => void;
  private persistFn?: () => void;
  private syncAudioFn?: () => void;
  private onCatchOrange?: () => void;
  private onFrogVoice?: (voice: 1 | 2 | 3) => void;
  private onListeningScene?: (open: boolean) => void;
  private onMelonKnock?: (tone: MelonTone) => void;
  private refreshWeatherFn?: (
    onDone?: (res: { ok: boolean; message: string; snapshot: WeatherSnapshot }) => void
  ) => void;
  private requestRewardedAdFn?: (
    slot: AdSlot,
    opts: { tripId?: string; adEventId?: string } | undefined,
    onDone: (res: { ok: boolean; message?: string }) => void
  ) => void;

  constructor(
    engine: MeowVillageEngine,
    makeSurface: SurfaceMaker,
    opts?: {
      startScreen?: UiScreen;
      ferryAdsSupported?: boolean;
      topInset?: number;
      onAdvanceClock?: (deltaMs: number) => void;
      onResetClock?: () => void;
      onPersist?: () => void;
      onSyncAudio?: () => void;
      onCatchOrange?: () => void;
      onFrogVoice?: (voice: 1 | 2 | 3) => void;
      onListeningScene?: (open: boolean) => void;
      onMelonKnock?: (tone: MelonTone) => void;
      onRefreshWeather?: (
        onDone?: (res: { ok: boolean; message: string; snapshot: WeatherSnapshot }) => void
      ) => void;
      onRequestRewardedAd?: (
        slot: AdSlot,
        opts: { tripId?: string; adEventId?: string } | undefined,
        onDone: (res: { ok: boolean; message?: string }) => void
      ) => void;
    }
  ) {
    this.engine = engine;
    this.brush = new CraftUiBrush(makeSurface);
    this.topInset = Math.max(0, Math.round(opts?.topInset ?? 0));
    this.advanceClockFn = opts?.onAdvanceClock;
    this.resetClockFn = opts?.onResetClock;
    this.persistFn = opts?.onPersist;
    this.syncAudioFn = opts?.onSyncAudio;
    this.onCatchOrange = opts?.onCatchOrange;
    this.onFrogVoice = opts?.onFrogVoice;
    this.onListeningScene = opts?.onListeningScene;
    this.onMelonKnock = opts?.onMelonKnock;
    this.refreshWeatherFn = opts?.onRefreshWeather;
    this.requestRewardedAdFn = opts?.onRequestRewardedAd;
    this.ferryAdsSupported = opts?.ferryAdsSupported ?? true;

    if (engine.state.world.islands?.active) {
      this.scenicTownOverride = 'breezeport';
      this.screen = 'island_shore';
    } else if (opts?.startScreen) {
      this.screen = opts.startScreen;
    } else {
      this.screen = 'title_home';
    }
    this.rosterFocusId = engine.state.activeCatId ?? 'xiaoju';
    this.syncBagDraft();
  }

  private triggerRewardedAd(slot: AdSlot, opts?: { tripId?: string }, onCompleted?: () => void): void {
    const isFerryAd = slot === 'island_ticket' || slot === 'island_speedboat';
    let grantOptions: { tripId?: string; adEventId?: string } | undefined = opts;
    if (isFerryAd) {
      if (this.islandAdPending || !this.ferryAdsSupported) return;
      const ticket = this.engine.prepareIslandAd(slot);
      if (!ticket) {
        this.showToast('暂时无法使用这班顺风服务');
        return;
      }
      grantOptions = { ...opts, adEventId: ticket.adEventId };
      this.save();
      this.islandAdPending = true;
    }
    const finish = (res: { ok: boolean; message?: string }) => {
      if (isFerryAd) this.islandAdPending = false;
      this.save();
      if (res.message) this.showToast(res.message);
      if (res.ok) onCompleted?.();
    };
    if (this.requestRewardedAdFn) {
      this.requestRewardedAdFn(slot, grantOptions, finish);
    } else {
      const res = this.engine.performSimulatedAd(slot, 'completed', grantOptions);
      finish(res);
    }
  }

  public setAssets(assets: SliceAssets): void {
    this.brush.setAssets(assets);
  }

  public setTopInset(px: number): void {
    this.topInset = Math.max(0, Math.round(px));
  }

  public setPressedId(id: string | null): void {
    this.pressedId = id;
  }

  public getButtons(): UiButton[] {
    return this.buttons;
  }

  public openIslandLogPreview():void {
    this.screen='island_pier';
    this.pierLogPage=0;
    this.pierLogReturn='island_pier';
  }

  public openQuestBookPreview(tab:'stories'|'main'):void {
    this.questTab=tab;
    this.screen='quest_modal';
  }

  public openMarketPreview(tab:'tea'|'buy'):void {
    this.scenicTownOverride=tab==='tea' ? 'bambooshade' : 'riverbend';
    this.shopTab=tab;
    this.screen='town_shop_modal';
  }

  public openCompanionBondPreview(cat:'diandian'|'yindou'|'nuonuo'|'huahua'|'ali'|'tuantuan'):void {
    this.activeBondCatId=cat;this.screen='bond_quest';
  }

  public openTownEncounterPreview(town:'riverbend'|'mistsong'|'starhill'|'breezeport'|'bambooshade'):void {
    this.scenicTownOverride=town;
    this.screen='town_scenic';
  }

  public openWheatfieldPreview():void {
    this.scenicTownOverride='wheatfield';
    this.screen='town_scenic';
  }

  public openWorldMapPreview(): void {
    this.screen = 'world_map';
  }

  public mapPointerDown(id: number, x: number, y: number): boolean {
    if (this.screen !== 'world_map' || this.mapWindLetter) return false;
    return this.mapCamera.down(id, { x, y }, this.findButtonAt(x, y)?.id ?? null);
  }

  public mapPointerMove(id: number, x: number, y: number): boolean {
    return this.mapCamera.move(id, { x, y });
  }

  public mapPointerUp(id: number, x: number, y: number, activate: (button: UiButton) => void): boolean {
    const release = this.mapCamera.up(id, { x, y });
    if (!release) return false;
    if (release.tap && this.screen === 'world_map' && !this.mapWindLetter) {
      const hit = this.findButtonAt(x, y);
      if (hit?.id === release.tap) activate(hit);
    }
    return true;
  }

  public cancelMapGesture(): void {
    this.mapCamera.cancel();
  }

  public mapWheel(x: number, y: number, deltaPixels: number): boolean {
    if (this.screen !== 'world_map' || this.mapWindLetter || !hitRect(this.mapCamera.area, x, y)) return false;
    this.mapCamera.zoomAt({ x, y }, this.mapCamera.view.scale * Math.exp(-deltaPixels * .002));
    return true;
  }

  public openOrangeFloat(): void {
    if (this.engine.state.world.islands?.active?.islandId !== 'island_onsen') return;
    this.orange = createOrangeFloat();
    this.orangeTouch = null;
    this.screen = 'orange_float';
  }

  public openFrogChorus(): void {
    if (this.engine.state.world.islands?.active?.islandId !== 'island_lotus') return;
    this.chorus = createFrogChorus();
    this.screen = 'frog_chorus';
    this.onListeningScene?.(true);
  }

  public openMelonKnock(): void {
    if (this.engine.state.world.islands?.active?.islandId !== 'island_coral') return;
    this.melons = createMelonKnock(Math.floor(Math.random() * 6));
    this.screen = 'melon_knock';
    this.onListeningScene?.(true);
  }

  private leaveListeningGame(): void {
    this.onListeningScene?.(false);
    this.screen = 'island_shore';
  }

  public frogChorusSnapshot() {
    if (this.screen !== 'frog_chorus') return null;
    return {...this.chorus, phraseResults: [...this.chorus.phraseResults]};
  }

  private playFrogBeat(): void {
    if (!tapFrogBeat(this.chorus)) return;
    this.onFrogVoice?.(3);
    if (this.chorus.phraseResults.length === 3 && this.engine.stampLotusStory()) this.save();
  }

  public orangeFloatSnapshot() {
    if (this.screen !== 'orange_float') return null;
    const {phase,x,y,vx,vy,destination,woods} = this.orange;
    return {phase,x,y,vx,vy,destination,woods:[...woods],pool:orangeFloatPoolRect(this.lastValidVp.width,this.lastValidVp.height,this.topInset)};
  }

  public beginOrangeTouch(x: number, y: number): boolean {
    if (this.screen !== 'orange_float' || this.findButtonAt(x,y) ||
        (this.orange.phase !== 'ready' && this.orange.phase !== 'drifting' && this.orange.phase !== 'whirlpool')) return false;
    const pool = orangeFloatPoolRect(this.lastValidVp.width,this.lastValidVp.height,this.topInset);
    if (!hitRect(pool,x,y)) return false;
    this.orangeTouch = {x,y,dx:0,dy:0,movingAt:null};
    return true;
  }

  public moveOrangeTouch(x: number, y: number, timeMs: number): void {
    if (!this.orangeTouch) return;
    const pool = orangeFloatPoolRect(this.lastValidVp.width,this.lastValidVp.height,this.topInset);
    this.orangeTouch.dx = (x - this.orangeTouch.x) / pool.w;
    this.orangeTouch.dy = (y - this.orangeTouch.y) / pool.h;
    if (Math.hypot(x-this.orangeTouch.x,y-this.orangeTouch.y) > 2) this.orangeTouch.movingAt ??= timeMs;
  }

  public endOrangeTouch(x: number, y: number, timeMs: number): boolean {
    if (!this.orangeTouch) return false;
    this.moveOrangeTouch(x,y,timeMs);
    const touch = this.orangeTouch;
    this.orangeTouch = null;
    // 同样一段距离，缓缓推水和快速拨水给予不同的初速。
    const duration = timeMs - (touch.movingAt ?? timeMs);
    const strength = Math.min(1.25,Math.max(.60,180 / Math.max(1,duration)));
    const dx = touch.dx * strength, dy = touch.dy * strength;
    if (this.orange.phase === 'ready') launchOrangeFloat(this.orange,dx,dy);
    else if (this.orange.phase === 'drifting' || this.orange.phase === 'whirlpool') {
      if (Math.hypot(dx,dy) < .008) return false;
      nudgeOrange(this.orange,dx,dy);
      if (this.orange.phase === 'whirlpool') return false;
    }
    else return false;
    return true;
  }

  public cancelOrangeTouch(): void {
    this.orangeTouch = null;
  }

  public resumeRoaming(): void {
    this.roamTickAt = null;
  }

  public nextToneStep(): number {
    const s = this.pentatonicStep;
    this.pentatonicStep = (s + 1) % 6;
    return s;
  }

  public showToast(msg: string): void {
    this.toastText = msg;
    this.toastScreen = this.screen;
    this.toastAge = 0;
  }

  private save(): void {
    this.persistFn?.();
  }

  public openRoamMail(id: string | null): void {
    this.roamMailBack = false;
    this.roamCardId = id;
    this.screen = 'roam_mail';
  }

  public collectReturnLetter(): void {
    const res = this.engine.settleActiveTrip();
    if (!res.ok || !res.trip) return;
    this.letterPage = -1;
    this.letterFromAlbum = false;
    this.viewingTripId = res.trip.tripId;
    this.screen = 'letter_modal';
    this.save();
    if (res.discoveredBondCatId) this.showToast(`✦ 打听到【${CAT_PROFILES[res.discoveredBondCatId].name}】的下落啦！`);
    else if (res.firstPhotoHint) this.showToast(res.firstPhotoHint);
  }

  public openRiverbendPackingPreview(): void {
    this.syncBagDraft();
    this.soloTown = 'riverbend';
    this.screen = 'bag_modal';
  }

  private syncBagDraft(): void {
    this.bagTagOpen = false;
    this.departingTime = null;
    this.riceLift = 0;
    const b = this.engine.state.lastBag;
    this.draftBento = b.bentoId;
    this.draftCharm = b.charmId;
    this.soloTown = undefined;
    this.riceballPacked = false;
    this.draftDuration = b.durationHours === 6 || b.durationHours === 10 ? b.durationHours : 2;
  }

  private getPoseForMood(slotIndex: number, mood: TimeMood, period?: RealTimePeriod): number {
    if (period === 'midnight') {
      // 凌晨时段主角猫默认偏爱蜷睡/打盹神态
      const midnightCycle = [3, 3, 0];
      return midnightCycle[((slotIndex % 3) + 3) % 3];
    }
    if (period === 'evening' || mood === 'night') {
      const nightCycle = [3, 0, 2];
      return nightCycle[((slotIndex % 3) + 3) % 3];
    }
    return ((slotIndex % 3) + 3) % 3;
  }

  private getPrevPoseInfoForMood(
    mood: TimeMood,
    period?: RealTimePeriod
  ): { poseIndex: number; blend: number } | undefined {
    if (this.catPoseBlend >= 1) return undefined;
    return { poseIndex: this.getPoseForMood(this.prevCatPoseIndex, mood, period), blend: this.catPoseBlend };
  }

  private resetCatGestureState(): void {
    this.catPetCount = 0;
    this.catIdlePoseTimer = 0;
    this.prevCatPoseIndex = this.catPoseIndex;
    this.catPoseBlend = 1;
  }

  private stepCatPoseCrossfade(): void {
    this.prevCatPoseIndex = this.catPoseIndex;
    this.catPoseIndex = (this.catPoseIndex + 1) % 3;
    this.catPoseBlend = 0;
  }

  private triggerSmoothPet(): void {
    this.catBounce = 1;
    this.catPetCount += 1;
    this.catIdlePoseTimer = 0;
    // 任何界面前 3 次轻抚绝不突兀切换姿势，仅贴地咕噜、浮出爱心；每第 4 次轻抚才触发双离屏叠化转身
    if (this.catPetCount % 4 === 0) {
      this.stepCatPoseCrossfade();
    }
  }

  public step(dtSec: number): boolean {
    const dt = Math.max(0, Math.min(0.1, dtSec));
    let active = false;
    if (this.screen === 'bag_modal') {
      if (this.riceLift > 0) {
        this.riceLift = Math.max(0, this.riceLift - dt * 4);
        active = true;
      }
      if (this.departingTime !== null) {
        this.departingTime += dt;
        active = true;
        const still = this.engine.state.settings.reducedMotion || this.engine.state.activeCatId !== 'xiaoju';
        if (this.departingTime >= (still ? .55 : SENDOFF_SECONDS)) {
          this.departingTime = null;
          this.screen = 'courtyard';
        }
      }
    }
    if (this.screen === 'fishing_modal') active = true;
    if (this.screen === 'melon_knock') {
      advanceMelonKnock(this.melons,dt);
      active = this.melons.lastSource !== null && this.melons.knockAge < 1;
    }
    if (this.screen === 'frog_chorus') {
      const cue = this.chorus.cueSerial;
      advanceFrogChorus(this.chorus,dt);
      if (this.chorus.cueSerial !== cue && this.chorus.lastCall) this.onFrogVoice?.(this.chorus.lastCall);
      active = this.chorus.phase === 'playing' || this.chorus.phase === 'feedback';
    }
    if (this.screen === 'orange_float') {
      const before = this.orange.phase;
      stepOrangeFloat(this.orange,dt);
      if (before !== 'returning' && this.orange.phase === 'returning') {
        this.onCatchOrange?.();
        if (this.engine.stampOnsenStory()) this.save();
      }
      active = this.orange.phase !== 'ready' && this.orange.phase !== 'caught';
    }
    if (this.catBounce > 0) {
      this.catBounce = Math.max(0, this.catBounce - dt * 2.1);
      active = true;
    }
    if (this.catPoseBlend < 1) {
      // ~0.88 秒缓慢等功率渐隐叠化，肉眼清晰柔和
      this.catPoseBlend = Math.min(1, this.catPoseBlend + dt * 1.14);
      active = true;
    }
    if (this.screen === 'title_home' || this.screen === 'courtyard' || this.screen === 'town_scenic') {
      this.catIdlePoseTimer += dt;
      if (this.catIdlePoseTimer >= 14) {
        this.catIdlePoseTimer = 0;
        this.stepCatPoseCrossfade();
        active = true;
      }
    }
    if (this.stampAnim > 0) {
      this.stampAnim = Math.max(0, this.stampAnim - dt * 2.2);
      active = true;
    }
    if (
      this.screen === 'memory_game' &&
      this.engine.state.activeMemoryAttempt &&
      !this.engine.state.activeMemoryAttempt.masked &&
      !this.engine.state.activeMemoryAttempt.submitted
    ) {
      this.engine.tickMemoryReveal(dt * 1000);
      active = true;
    }
    if (this.toastText) {
      this.toastAge += dt;
      if (this.toastAge >= 3.0) {
        this.toastText = null;
        this.toastAge = 0;
      } else {
        active = true;
      }
    }
    return active;
  }

  public findButtonAt(x: number, y: number): UiButton | undefined {
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      if (hitRect(this.buttons[i].rect, x, y)) return this.buttons[i];
    }
    return undefined;
  }

  private drawDioramaCover(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    img: HTMLImageElement | undefined,
    mood: TimeMood,
    lamps: Array<{ x: number; y: number; r: number }>,
    clockSec: number,
    reducedMotion: boolean,
    period?: RealTimePeriod
  ): { drawX: number; drawY: number; drawW: number; drawH: number } {
    const activePeriod = period ?? this.currentPeriod;
    const cfg = period ? PERIOD_VISUALS[period] : MOOD_VISUALS[mood];
    const iw = img ? img.width : 720;
    const ih = img ? img.height : 1080;
    const breath = reducedMotion ? 0 : Math.sin(clockSec * 0.5) * 0.006;
    const sc = Math.max(w / iw, h / ih) * (1 + breath);
    const dw = iw * sc;
    const dh = ih * sc;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;

    if (img) {
      c.save();
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(img, dx, dy, dw, dh);
      c.restore();
    } else {
      c.fillStyle = '#e7dfd0';
      c.fillRect(0, 0, w, h);
    }

    if (cfg.multiplyHex && cfg.multiplyAlpha > 0.01) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = cfg.multiplyAlpha;
      c.fillStyle = cfg.multiplyHex;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
    if (cfg.dawnMistAlpha > 0.01) {
      const mist = c.createLinearGradient(0, 0, 0, h * 0.65);
      if (activePeriod === 'dusk') {
        mist.addColorStop(0, `rgba(248, 168, 118, ${(cfg.dawnMistAlpha * 0.85).toFixed(3)})`);
        mist.addColorStop(1, 'rgba(242, 186, 138, 0)');
      } else if (activePeriod === 'early_morning') {
        mist.addColorStop(0, `rgba(252, 232, 224, ${(cfg.dawnMistAlpha * 0.88).toFixed(3)})`);
        mist.addColorStop(1, 'rgba(245, 236, 228, 0)');
      } else if (activePeriod === 'midnight') {
        mist.addColorStop(0, `rgba(42, 62, 98, ${(cfg.dawnMistAlpha * 0.8).toFixed(3)})`);
        mist.addColorStop(1, 'rgba(42, 62, 98, 0)');
      } else {
        mist.addColorStop(0, `rgba(244, 240, 246, ${(cfg.dawnMistAlpha * 0.85).toFixed(3)})`);
        mist.addColorStop(1, 'rgba(232, 238, 240, 0)');
      }
      c.fillStyle = mist;
      c.fillRect(0, 0, w, h * 0.65);
    }
    if (cfg.sunBeamAlpha > 0.01) {
      c.save();
      c.globalCompositeOperation = 'screen';
      const sun = c.createRadialGradient(w * 0.85, h * 0.08, 12, w * 0.85, h * 0.12, w * 0.9);
      sun.addColorStop(0, `rgba(255, 242, 206, ${cfg.sunBeamAlpha.toFixed(3)})`);
      sun.addColorStop(1, 'rgba(255, 242, 206, 0)');
      c.fillStyle = sun;
      c.fillRect(0, 0, w, h);
      c.restore();
    }

    if (cfg.glowStrength > 0.2 && this.courtyardLanternBright) {
      c.save();
      c.globalCompositeOperation = 'screen';
      for (const l of lamps) {
        const lx = dx + l.x * dw;
        const ly = dy + l.y * dh;
        const flick = reducedMotion ? 1 : 0.94 + Math.sin(clockSec * 2.8 + lx * 0.1) * 0.06;
        const g = c.createRadialGradient(lx, ly, l.r * 0.06, lx, ly, l.r);
        g.addColorStop(0, `rgba(255, 222, 142, ${(0.68 * cfg.glowStrength * flick).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(244, 162, 74, ${(0.28 * cfg.glowStrength * flick).toFixed(3)})`);
        g.addColorStop(1, 'rgba(244, 162, 74, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(lx, ly, l.r, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    const topShade = c.createLinearGradient(0, 0, 0, 118);
    topShade.addColorStop(0, 'rgba(18, 24, 28, 0.42)');
    topShade.addColorStop(0.7, 'rgba(18, 24, 28, 0.12)');
    topShade.addColorStop(1, 'rgba(18, 24, 28, 0)');
    c.fillStyle = topShade;
    c.fillRect(0, 0, w, 118);

    const botShade = c.createLinearGradient(0, h - 128, 0, h);
    botShade.addColorStop(0, 'rgba(16, 20, 22, 0)');
    botShade.addColorStop(0.55, 'rgba(16, 20, 22, 0.34)');
    botShade.addColorStop(1, 'rgba(16, 20, 22, 0.58)');
    c.fillStyle = botShade;
    c.fillRect(0, h - 128, w, 128);

    return { drawX: dx, drawY: dy, drawW: dw, drawH: dh };
  }

  private registerBtn(btn: UiButton): void {
    this.buttons.push(btn);
  }

  private drawBtn(
    c: CanvasRenderingContext2D,
    id: string,
    label: string,
    rect: Rect,
    variant: 'primary' | 'secondary' | 'accent_green' | 'ghost',
    mood: TimeMood,
    run: () => SoundCue | null,
    fontSize = 13,
    activateOnPress = false
  ): void {
    const cfg = PERIOD_VISUALS[this.currentPeriod] ?? MOOD_VISUALS[mood];
    const isNightHud = mood === 'night' || this.currentPeriod === 'evening' || this.currentPeriod === 'midnight';
    const pressed = this.pressedId === id;
    if (variant === 'primary') {
      this.brush.drawBadge(c, rect, {
        materialIdx: 0,
        tint: '#c84b31',
        tintAlpha: 0.80,
        edgeHex: '#8d2f1b',
        stitchHex: 'rgba(255, 240, 218, 0.5)',
        radius: Math.min(22, rect.h / 2),
        pressed,
      });
      paintText(c, label, rect.x + rect.w / 2, rect.y + rect.h / 2, fontSize, '#fffaf0', 'center', 700);
    } else if (variant === 'accent_green') {
      this.brush.drawBadge(c, rect, {
        materialIdx: 2,
        tint: '#1e503e',
        tintAlpha: 0.84,
        edgeHex: '#123326',
        stitchHex: 'rgba(240, 232, 214, 0.45)',
        radius: Math.min(22, rect.h / 2),
        pressed,
      });
      paintText(c, label, rect.x + rect.w / 2, rect.y + rect.h / 2, fontSize, '#fff7e5', 'center', 700);
    } else if (variant === 'ghost') {
      this.brush.drawBadge(c, rect, {
        materialIdx: 4,
        tint: '#eadec9',
        tintAlpha: 0.84,
        edgeHex: '#bda887',
        stitchHex: 'rgba(136, 118, 92, 0.38)',
        radius: Math.min(22, rect.h / 2),
        pressed,
        shadow: false,
      });
      paintText(c, label, rect.x + rect.w / 2, rect.y + rect.h / 2, fontSize, '#3a3830', 'center', 600);
    } else {
      const useDarkHud = mood === 'night' || (mood !== 'day' && isNightHud);
      const secCfg = mood === 'day' ? MOOD_VISUALS.day : cfg;
      this.brush.drawBadge(c, rect, {
        materialIdx: useDarkHud ? 3 : 6,
        tint: secCfg.hudBaseHex,
        tintAlpha: secCfg.hudAlpha,
        edgeHex: secCfg.hudEdgeHex,
        stitchHex: secCfg.stitchHex,
        radius: Math.min(22, rect.h / 2),
        pressed,
      });
      paintText(c, label, rect.x + rect.w / 2, rect.y + rect.h / 2, fontSize, secCfg.hudInk, 'center', 600);
    }
    this.registerBtn({ id, label, rect, run, activateOnPress });
  }

  private createHomeHost(): HomeHostContext {
    return {
      engine: this.engine,
      brush: this.brush,
      rosterFocusId: this.rosterFocusId,
      mapSelectedTownId: this.mapSelectedTownId,
      mapCardBack:this.mapCardBack,
      flipMapCard:()=>{this.mapCardBack=!this.mapCardBack;},
      confirmResetPending: this.confirmResetPending,
      setRosterFocusId: (id) => {
        this.rosterFocusId = id;
        this.rosterPosePreview = 0;
      },
      setMapSelectedTownId: (id) => {
        this.mapCardBack=false;
        this.mapSelectedTownId = id;
      },
      mapWindLetter: this.mapWindLetter,
      setMapWindLetter: (id) => { this.mapWindLetter = id; },
      setConfirmResetPending: (v) => {
        this.confirmResetPending = v;
      },
      stepCatPosePreview: () => {
        this.rosterPosePreview = (this.rosterPosePreview + 1) % 4;
      },
      getCatPosePreview: () => this.rosterPosePreview,
      getCatBounce: () => this.catBounce,
      getMainCatPose: (mood, period) => this.getPoseForMood(this.catPoseIndex, mood, period),
      getMainCatPrevPoseInfo: (mood, period) => this.getPrevPoseInfoForMood(mood, period),
      getTopInset: () => this.topInset,
      triggerCatBounce: () => {
        this.triggerSmoothPet();
      },
      openBondQuest: (cid) => {
        this.activeBondCatId = cid;
        this.screen = 'bond_quest';
      },
      openRoamArchive: id => this.openRoamMail(id),
      townArt: id=>this.getTownDioramaImg(id),
      openScenicTown: (townId) => {
        this.scenicTownOverride = townId;
        this.scenicFocusedSpotId = null;
        this.resetCatGestureState();
        this.screen = 'town_scenic';
      },
      drawDioramaCover: (c, w, h, img, mood, lamps, clockSec, reducedMotion, period) =>
        this.drawDioramaCover(c, w, h, img, mood, lamps, clockSec, reducedMotion, period),
      drawBtn: (c, id, label, rect, variant, mood, run, fontSize) =>
        this.drawBtn(c, id, label, rect, variant, mood, run, fontSize),
      registerBtn: (btn) => this.registerBtn(btn),
      drawModalSheet: (c, w, h, desiredH, title, closeId, onClose) =>
        this.drawModalSheet(c, w, h, desiredH, title, closeId, onClose),
      closeHomeSheet: () => { this.screen = this.homeSheetOrigin; },
      openScreen: (next, presetTown) => {
        if (next === 'settings_modal' || next === 'village_notes') {
          this.homeSheetOrigin = this.screen === 'title_home' ? 'title_home' : 'courtyard';
        }
        if (next === 'weather_modal') {
          this.weatherReturnScreen = this.screen === 'weather_modal' ? this.weatherReturnScreen : this.screen;
        }
        if (presetTown) {
          this.syncBagDraft();
          this.soloTown = presetTown;
        }
        if (next === 'bag_modal' && !presetTown) {
          this.syncBagDraft();
        }
        if (next === 'courtyard' || next === 'title_home') {
          this.resetCatGestureState();
        }
        this.screen = next;
      },
      showToast: (msg) => this.showToast(msg),
      save: () => this.save(),
      resetClockOffset: () => {
        this.welcomeDismissedCats.clear();
        this.resetClockFn?.();
      },
      syncAudioSettings: () => this.syncAudioFn?.(),
    };
  }

  private createWorldHost(clockSec: number): WorldHostContext {
    const trip = this.engine.state.activeTrip;
    const scenicTownId: DestinationTownId =
      this.scenicTownOverride ??
      (trip && trip.townId !== 'courtyard_edge' ? trip.townId : 'riverbend');
    return {
      engine: this.engine,
      brush: this.brush,
      scenicTownId,
      backpackPage: this.backpackPage,
      bagInspect:this.bagInspect,
      inspectBag:id=>{this.bagInspect=id;},
      museumOpen: this.museumOpen,
      ferryAdsSupported: this.ferryAdsSupported,
      openIslandLog: () => {
        this.pierLogReturn = 'backpack_modal';
        this.pierLogPage = 0;
        this.screen = 'island_pier';
      },
      museumPage: this.museumPage,
      museumSpecimen: this.museumSpecimen,
      selectMuseumSpecimen: id => { this.museumSpecimen = id; },
      setMuseumOpen: (open) => { this.museumOpen = open; this.museumSpecimen = null; },
      setMuseumPage: (page) => { this.museumPage = page; },
      setBackpackPage: (p) => {
        this.backpackPage = p;
      },
      cookTab: this.cookTab,
      setCookTab: (t) => {
        this.cookTab = t;
      },
      cookPotSlots: this.cookPotSlots,
      setCookPotSlots: (slots) => {
        this.cookPotSlots = slots;
      },
      cookPage: this.cookPage,
      setCookPage: (p) => {
        this.cookPage = p;
      },
      stallSelectedSlot: this.stallSelectedSlot,
      setStallSelectedSlot: (i) => {
        this.stallSelectedSlot = i;
      },
      stallPickPage: this.stallPickPage,
      setStallPickPage: (p) => {
        this.stallPickPage = p;
      },
      questTab: this.questTab,
      setQuestTab: (t) => {
        this.questTab = t;
      },
      questPage: this.questPage,
      setQuestPage: (p) => {
        this.questPage = p;
      },
      shopTab: this.shopTab,
      setShopTab: (t) => {
        this.shopTab = t;
      },
      shopPage: this.shopPage,
      setShopPage: (p) => {
        this.shopPage = p;
      },
      fishingPhase: 0.5 + Math.sin(clockSec * 2.9) * 0.45,
      activeNpcId: this.activeNpcId,
      setActiveNpcId: (id) => {
        this.activeNpcId = id;
      },
      npcModalTab: this.npcModalTab,
      setNpcModalTab: (t) => {
        this.receivedGift = null;
        this.npcModalTab = t;
      },
      keepsakeOpenedAt: this.keepsakeOpenedAt,
      markKeepsakeOpened: () => { this.keepsakeOpenedAt = clockSec; },
      sceneClock: clockSec,
      receivedGift: this.receivedGift,
      receiveGift: item => { this.receivedGift = {item, at: clockSec}; },
      npcQuestPage: this.npcQuestPage,
      setNpcQuestPage: p => { this.npcQuestPage = p; },
      npcGiftPage: this.npcGiftPage,
      setNpcGiftPage: (p) => {
        this.npcGiftPage = p;
      },
      townArt: id=>this.getTownDioramaImg(id),
      expeditionPage:this.expeditionPage,
      setExpeditionPage:p=>{this.expeditionPage=p;},
      npcDirPage: this.npcDirPage,
      setNpcDirPage: (p) => {
        this.npcDirPage = p;
      },
      closeToCourtyard: () => {
        if (this.worldModalReturnScreen !== 'town_scenic') {
          this.resetCatGestureState();
        }
        this.screen = this.worldModalReturnScreen === 'town_scenic' ? 'town_scenic' : 'courtyard';
      },
      closeToScenicTown: (townId) => {
        if (townId) this.scenicTownOverride = townId;
        this.resetCatGestureState();
        this.screen = 'town_scenic';
      },
      closeWeatherModal: () => {
        this.weatherForecastOpen=false;
        this.screen = this.weatherReturnScreen === 'weather_modal' ? 'courtyard' : this.weatherReturnScreen;
      },
      refreshWeather: () => {
        if (this.refreshWeatherFn) {
          this.refreshWeatherFn((res) => {
            this.lastSyncedWeatherKind = res.snapshot.kind;
            this.syncAudioFn?.();
            this.showToast(res.message);
          });
        } else {
          const snap = this.engine.getWeatherSnapshot();
          this.showToast(`当前杭州天气：${snap.conditionLabel} ${Math.round(snap.tempC)}°C`);
        }
      },
      openExpeditionModal: () => {
        this.screen = 'expedition_modal';
      },
      previousRoamPromise: () => {
        if (this.worldModalReturnScreen !== 'town_scenic') return;
        const town = NPC_RESIDENTS_CATALOG[this.activeNpcId].townId;
        if (town !== this.scenicTownOverride || ROAM_TOWNS[town].host !== this.activeNpcId) return;
        return this.engine.state.roaming?.cards.find(card => card.townId === town && card.claimed)?.id;
      },
      revisitRoamPromise: id => {
        this.roamCardId = id;
        this.roamFavor = {playing: false, choice: null};
        this.screen = 'roam_promise';
      },
      openNpcModal: (npcId) => {
        this.worldModalReturnScreen='town_scenic';
        this.bakeryCounter=npcId==='npc_rabbit'?{picking:false,page:0}:null;
        this.activeNpcId = npcId;
        this.npcQuestPage = 0;
        this.npcModalTab = 'chat';
        this.npcGiftPage = 0;
        this.screen = 'npc_modal';
      },
      openNpcDirectory: () => {
        this.npcDirPage = WORLD_TOWNS_MAP.findIndex(t=>t.id===NPC_RESIDENTS_CATALOG[this.activeNpcId].townId);
        this.screen = 'npc_directory_modal';
      },
      openMinigameFromNpc: (theme: MinigameTheme) => {
        this.openEncounterByTheme(theme, false);
      },
      openWorldMap: () => {
        this.screen = 'world_map';
      },
      triggerRewardedAd: (slot, onCompleted) => this.triggerRewardedAd(slot, undefined, onCompleted),
      drawBtn: (c, id, label, rect, variant, mood, run, fontSize, activateOnPress) =>
        this.drawBtn(c, id, label, rect, variant, mood, run, fontSize, activateOnPress),
      registerBtn: (btn) => this.registerBtn(btn),
      drawModalSheet: (c, w, h, desiredH, title, closeId, onClose) =>
        this.drawModalSheet(c, w, h, desiredH, title, closeId, onClose),
      showToast: (msg) => this.showToast(msg),
      save: () => this.save(),
    };
  }

  public render(
    c: CanvasRenderingContext2D,
    rawW: number,
    rawH: number,
    clockSec: number,
    nowMs: number
  ): ValidViewport {
    const vp = sanitizeViewport(rawW, rawH, this.lastValidVp);
    this.lastValidVp = vp;
    const { width: w, height: h } = vp;
    this.buttons = [];
    c.clearRect(0, 0, w, h);

    // 每帧同步现实 6 时段天色与雨声环境音
    const period = this.engine.syncMoodToRealTime(nowMs);
    this.currentPeriod = period;
    const curWeather = this.engine.getWeatherSnapshot();
    if (this.roamTickAt === null || Math.abs(nowMs - this.roamTickAt) >= 1_000) {
      const resumed = this.roamTickAt === null || nowMs - this.roamTickAt >= 60_000;
      this.roamTickAt = nowMs;
      if (updateRoaming(this.engine.state, nowMs, curWeather.kind, resumed)) this.save();
    }
    if (this.lastSyncedWeatherKind !== curWeather.kind) {
      this.lastSyncedWeatherKind = curWeather.kind;
      this.syncAudioFn?.();
    }

    if (this.screen === 'title_home') {
      renderTitleHome(this.createHomeHost(), c, w, h, clockSec);
    } else if (this.screen === 'cat_roster') {
      renderCatRoster(this.createHomeHost(), c, w, h, clockSec);
    } else if (this.screen === 'bond_quest') {
      this.renderBondQuestScreen(c, w, h, clockSec);
    } else if (this.screen === 'world_map') {
      renderWorldMap(this.createHomeHost(), c, w, h, clockSec, this.mapCamera);
    } else if (this.screen === 'town_scenic') {
      this.renderScenicTown(c, w, h, clockSec, nowMs);
    } else if (this.screen === 'melon_knock') {
      renderMelonKnock(this.createWorldHost(clockSec),c,w,h,this.topInset,this.melons,{
        back: () => this.leaveListeningGame(),
        guide: () => {
          const tone = hearMelonGuide(this.melons);
          if (tone) this.onMelonKnock?.(tone);
        },
        knock: index => {
          const tone = knockMelon(this.melons,index);
          if (tone) this.onMelonKnock?.(tone);
        },
        pick: () => {
          if (pickMelon(this.melons) === 'won' && this.engine.stampCoralStory()) this.save();
        },
        again: () => { nextMelonBasket(this.melons); },
      });
    } else if (this.screen === 'frog_chorus') {
      const start = () => startFrogChorus(this.chorus);
      renderFrogChorus(this.createWorldHost(clockSec),c,w,h,this.topInset,this.chorus,
        () => this.leaveListeningGame(),start,() => this.playFrogBeat(),() => {
        this.chorus = createFrogChorus();
        startFrogChorus(this.chorus);
      });
    } else if (this.screen === 'orange_float') {
      const st = this.engine.state;
      this.drawDioramaCover(c,w,h,this.brush.getAssets().islandOnsenDiorama,st.settings.mood,[],
        clockSec,st.settings.reducedMotion,period);
      renderOrangeFloat(this.createWorldHost(clockSec),c,w,h,this.topInset,this.orange,clockSec,{
        turn: index => { turnOrangeWood(this.orange,index); },
        launch: () => { launchOrangeFloat(this.orange); },
        reset: () => { this.cancelOrangeTouch(); resetOrangeFloat(this.orange); },
        back: () => { this.cancelOrangeTouch(); this.screen = 'island_shore'; },
      },this.orangeTouch ? {x:this.orangeTouch.dx,y:this.orangeTouch.dy} : null);
    } else if (this.screen === 'island_pier' || this.screen === 'island_shore') {
      const settings = this.engine.state.settings;
      const visit = this.engine.state.world.islands?.active;
      const shore = this.screen === 'island_shore' && visit;
      const img = shore ? this.brush.getAssets()[islandArt[shore.islandId].asset] : this.getTownDioramaImg('breezeport');
      const stage = this.drawDioramaCover(c, w, h, img, settings.mood, [], clockSec, settings.reducedMotion, period);
      drawWeatherOverlay(c, w, h, curWeather.kind, period, clockSec, settings.reducedMotion);
      const host = this.createWorldHost(clockSec);
      const backToPort = () => {
        this.scenicTownOverride = 'breezeport';
        this.scenicFocusedSpotId = null;
        this.islandStoryOpen = false;
        this.screen = 'town_scenic';
      };
      if (shore) {
        renderIslandShore(host,c,w,h,this.topInset,stage,this.islandStoryOpen,
          (open) => { this.islandStoryOpen = open; },backToPort,() => {
            if (shore.islandId === 'island_lotus') this.openFrogChorus();
            else if (shore.islandId === 'island_coral') this.openMelonKnock();
            else this.openOrangeFloat();
          });
      } else if (this.pierLogPage !== null) {
        renderIslandLog(host,c,w,h,this.pierLogPage,(page) => { this.pierLogPage = page; },
          () => { this.pierLogPage = null; this.screen = this.pierLogReturn; });
      } else {
        renderPier(host,c,w,h,backToPort,() => { this.islandStoryOpen = false; this.screen = 'island_shore'; },
          () => { this.pierLogReturn = 'island_pier'; this.pierLogPage = 0; });
      }
    } else if (this.screen === 'boat_game') {
      this.renderBoatGameScreen(c, w, h, clockSec);
    } else if (this.screen === 'memory_game') {
      this.renderMemoryGameScreen(c, w, h, clockSec);
    } else if (this.screen === 'observe_game') {
      this.renderObserveGameScreen(c, w, h, clockSec);
    } else if (this.screen === 'weather_modal') {
      // 保留来源场景无按钮底图 + 天气粒子层，零穿透覆盖简洁手账气象卡
      const st = this.engine.state;
      if (this.weatherReturnScreen === 'title_home') {
        const coverAssets = this.brush.getAssets();
        this.drawDioramaCover(
          c,
          w,
          h,
          coverAssets.titleCoverDiorama ?? coverAssets.worldMap,
          st.settings.mood,
          [],
          clockSec,
          st.settings.reducedMotion,
          period
        );
        drawWeatherOverlay(c, w, h, curWeather.kind, period, clockSec, st.settings.reducedMotion);
      } else if (this.weatherReturnScreen === 'town_scenic') {
        const trip = st.activeTrip;
        const townId: DestinationTownId =
          this.scenicTownOverride ??
          (trip && trip.townId !== 'courtyard_edge' ? trip.townId : 'riverbend');
        const town = ALL_TOWN_SCENIC_SPECS[townId];
        const lamps = town.lanterns.map((l) => ({ x: l.pos.x, y: l.pos.y, r: l.radius }));
        this.drawDioramaCover(
          c,
          w,
          h,
          this.getTownDioramaImg(townId),
          st.settings.mood,
          lamps,
          clockSec,
          st.settings.reducedMotion,
          period
        );
        drawWeatherOverlay(c, w, h, curWeather.kind, period, clockSec, st.settings.reducedMotion);
      } else {
        this.renderCourtyardBase(c, w, h, clockSec, nowMs, false);
      }
      renderWeatherModal(this.createWorldHost(clockSec), c, w, h, nowMs,this.weatherForecastOpen,()=>{this.weatherForecastOpen=!this.weatherForecastOpen;});
    } else {
      // 严禁底层文字或按钮穿透：仅当在 courtyard 本身时才画小院 HUD 与底部按钮
      const isBaseCourtyard = this.screen === 'courtyard';
      if (this.screen==='collection_modal' &&
        (this.frameLayoutW!==w || this.frameLayoutH!==h)) {
        // 从旅行册直达时也按小院的实际按钮避让位置试挂。只在进入或旋转屏幕时计算。
        this.renderCourtyardBase(c,w,h,clockSec,nowMs,true);
        this.exhibitAnchors=courtyardObjects(this.createWorldHost(clockSec),c,w,h,clockSec,this.buttons.map(b=>b.rect),()=>{});
        this.frameLayoutW=w; this.frameLayoutH=h;
        this.buttons=[];
      }
      if (this.screen === 'roam_promise' || this.screen === 'expedition_modal' || this.screen === 'town_shop_modal') {
        const town = (this.screen==='expedition_modal' ? this.engine.state.world.lastExpedition?.townId : null) ?? this.scenicTownOverride ?? 'riverbend';
        const lamps = ALL_TOWN_SCENIC_SPECS[town].lanterns.map(l => ({ x: l.pos.x, y: l.pos.y, r: l.radius }));
        const settings = this.engine.state.settings;
        this.drawDioramaCover(c,w,h,this.getTownDioramaImg(town),settings.mood,lamps,clockSec,settings.reducedMotion,period);
        drawWeatherOverlay(c,w,h,curWeather.kind,period,clockSec,settings.reducedMotion);
      } else if (this.screen !== 'letter_modal' && this.screen !== 'bag_modal') this.renderCourtyardBase(c, w, h, clockSec, nowMs, isBaseCourtyard);
      if (this.screen === 'collection_modal') {
        const anchor=this.exhibitAnchors[this.displaySlot];
        if(anchor) renderExhibitPreview(this.createWorldHost(clockSec),c,w,h,this.topInset,this.displaySlot,anchor,this.frameCandidate,
          id=>{this.frameCandidate=id;},saved=>{this.screen=!saved && this.frameFromAlbum?'album_modal':'courtyard';});
        else this.screen='courtyard';
      }
      else if (this.screen === 'bag_modal') this.renderBagModal(c, w, h, clockSec);
      else if (this.screen === 'midpoint_letter') this.renderMidpointLetter(c, w, h);
      else if (this.screen === 'roam_mail') {
        const card = this.engine.state.roaming?.cards.find(card => card.id === this.roamCardId);
        renderRoamMail(this.createWorldHost(clockSec), c, w, h, card, this.roamMailBack, () => {
          this.roamMailBack = !this.roamMailBack;
          if (this.roamMailBack && card && !card.read) { card.read = true; this.save(); }
        }, id => this.openRoamMail(id),
          () => { this.screen = 'courtyard'; });
      } else if (this.screen === 'roam_promise') {
        const card = this.engine.state.roaming?.cards.find(card => card.id === this.roamCardId);
        if (card) renderRoamPromise(this.createWorldHost(clockSec), c, w, h, card, this.roamFavor,
          () => { this.screen = 'town_scenic'; }, () => { this.screen = 'npc_modal'; });
        else this.screen = 'town_scenic';
      }
      else if (this.screen === 'letter_modal') this.renderLetterModal(c, w, h, clockSec);
      else if (this.screen === 'album_modal') this.renderAlbumModal(c, w, h);
      else if (this.screen === 'decor_modal') this.renderDecorModal(c, w, h);
      else if (this.screen === 'visit_modal') this.renderVisitModal(c, w, h, clockSec);
      else if (this.screen === 'settings_modal') renderSettingsModal(this.createHomeHost(), c, w, h);
      else if (this.screen === 'village_notes') renderVillageNotesModal(this.createHomeHost(), c, w, h);
      else if (this.screen === 'backpack_modal') renderBackpackModal(this.createWorldHost(clockSec), c, w, h);
      else if (this.screen === 'cooking_modal') {
        const kitchen = this.createWorldHost(clockSec), art = this.brush.getAssets();
        if (this.cookTab === 'free' && art.kitchenStove && art.kitchenFood) {
          renderKitchenStove(kitchen, c, w, h, this.stove, art.kitchenStove, art.kitchenFood, clockSec, this.topInset);
        } else renderCookingModal(kitchen,c,w,h);
      }
      else if (this.screen === 'stall_modal') renderStallModal(this.createWorldHost(clockSec), c, w, h, this.topInset);
      else if (this.screen === 'quest_modal') renderQuestModal(this.createWorldHost(clockSec), c, w, h);
      else if (this.screen === 'town_shop_modal') renderTownShopModal(this.createWorldHost(clockSec), c, w, h);
      else if (this.screen === 'fishing_modal') renderFishingModal(this.createWorldHost(clockSec), c, w, h, this.topInset, this.fishingSlip);
      else if (this.screen === 'expedition_modal') renderExpeditionModal(this.createWorldHost(clockSec), c, w, h);
      else if (this.screen === 'npc_modal') {
        const art=this.brush.getAssets().maidoBakery;
        if(this.activeNpcId==='npc_rabbit' && this.worldModalReturnScreen==='town_scenic' && this.bakeryCounter && art){
          renderBakeryCounter(this.createWorldHost(clockSec),c,w,h,art,clockSec,this.topInset,this.bakeryCounter,()=>{this.bakeryCounter=null;});
        }else renderNpcModal(this.createWorldHost(clockSec), c, w, h, nowMs);
      }
      else if (this.screen === 'npc_directory_modal') renderNpcDirectoryModal(this.createWorldHost(clockSec), c, w, h);
    }

    // 全局轻反馈 Toast（自动贴合视口宽度不裁切，严禁跨屏残留）
    if (this.screen === 'courtyard') {
      this.exhibitAnchors=courtyardObjects(this.createWorldHost(clockSec), c, w, h, clockSec, this.buttons.map(b => b.rect), slot => {
        this.frameFromAlbum=false;
        this.frameCandidate=neighbors(this.engine.state)[slot]?.id??null;
        this.displaySlot = slot;
        this.screen = 'collection_modal';
      });
      this.frameLayoutW=w; this.frameLayoutH=h;
    }
    if (this.toastText && (this.toastScreen === this.screen || this.screen === 'courtyard')) {
      c.font = '500 12px "PingFang SC","Microsoft YaHei",sans-serif';
      const maxTw = w - 24;
      let displayToast = this.toastText;
      while (displayToast.length > 6 && c.measureText(displayToast).width + 28 > maxTw) {
        displayToast = displayToast.slice(0, -2) + '…';
      }
      const tw = Math.min(maxTw, Math.round(c.measureText(displayToast).width + 28));
      const toastY =
        this.screen === 'courtyard' || this.screen === 'town_scenic' || this.screen === 'world_map'
          ? Math.max(84, this.topInset + 72)
          : this.screen === 'title_home'
            ? Math.max(144, this.topInset + 122)
            : h - 114;
      const tr: Rect = { x: Math.round((w - tw) / 2), y: toastY, w: tw, h: 32 };
      this.brush.drawBadge(c, tr, {
        materialIdx: 2,
        tint: displayToast.includes('新纪录') ? '#89591c' : '#1e4235',
        tintAlpha: 0.94,
        edgeHex: '#122b22',
        stitchHex: 'rgba(235, 222, 194, 0.45)',
        radius: 16,
      });
      paintText(c, displayToast, tr.x + tr.w / 2, tr.y + tr.h / 2, 12, '#fbf6eb', 'center', 500);
    }

    if (this.engine.takeIslandForecastChange()) this.save();
    return vp;
  }

  // ==================== 1. 旅人小院 Hub 主舞台 ====================

  private renderCourtyardBase(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    clockSec: number,
    nowMs: number,
    interactive: boolean
  ): void {
    const st = this.engine.state;
    const mood = st.settings.mood;
    const period = this.currentPeriod;
    const weather = this.engine.getWeatherSnapshot();
    const cfg = PERIOD_VISUALS[period];
    const lampLit = period === 'dusk' || period === 'evening' || period === 'midnight' || period === 'early_morning';
    const lamps = [...COURTYARD_LAMPS];
    const trial = this.screen === 'decor_modal' ? this.decorTrial : null;
    const corner = trial?.slot === 'corner' ? trial.id : st.equippedDecor.corner;
    if (corner === 'decor_moss_lantern') {
      lamps.push({ id: 'cy_moss', x: 0.30, y: 0.61, r: 68 });
    }
    const stage = this.drawDioramaCover(
      c,
      w,
      h,
      this.brush.getAssets().courtyardDiorama,
      mood,
      lamps,
      clockSec,
      st.settings.reducedMotion,
      period
    );

    // 绘制已摆放在小院里的立体陈设
    for (const spec of DECOR_CATALOG) {
      const visible = trial?.slot === spec.slot ? trial.id : st.equippedDecor[spec.slot];
      if (visible !== spec.id) continue;
      const px = stage.drawX + spec.courtyardPos.x * stage.drawW;
      const py = stage.drawY + spec.courtyardPos.y * stage.drawH;
      const flip = spec.id === 'gift_otter_boat' && st.otter.chosenHeading === 'casement';
      const polished = st.polishedDecorIds.includes(spec.id);
      this.brush.drawCourtyardProp(
        c,
        spec.propAtlasIndex,
        px,
        py,
        Math.round(stage.drawW * 0.145),
        flip,
        spec.id === 'decor_photo_clip' ? st.deskPhotoId : null,
        spec.tintHex,
        polished,
        spec.id
      );
    }

    const phase = this.engine.getTripPhase();
    const catId = st.activeCatId ?? 'xiaoju';

    // 小院留守已结缘猫咪同框陪伴（最多展示 2 只侧翼小憩，营造小院越来越热闹的成就感）
    const walk = st.roaming?.active;
    const companions = st.recruitedCatIds.filter((id) => id !== catId && !(walk && id === 'xiaoju')).slice(0, 2);
    const companionAnchors = [
      { x: 0.24, y: 0.56, pose: 1 },
      { x: 0.80, y: 0.55, pose: 2 },
    ];
    companions.forEach((compId, idx) => {
      const anch = companionAnchors[idx];
      if (!anch) return;
      if (idx === 0 && (companions.length > 1 || phase === 'idle') && Math.floor(clockSec / 7) % 3 === 1) {
        const visitor = NPC_RESIDENTS_CATALOG[st.world.visitingCourtyardNpcId as NpcId];
        paintText(c, visitor ? `听说${visitor.name}今天来喝茶…` : '悄悄给你留个座。', stage.drawX + anch.x * stage.drawW,
          stage.drawY + anch.y * stage.drawH - stage.drawW * 0.12, 10, '#fff7df', 'center', 600, true);
      }
      this.brush.drawRelitCat(
        c,
        compId,
        mood === 'night' ? 3 : anch.pose,
        stage.drawX + anch.x * stage.drawW,
        stage.drawY + anch.y * stage.drawH,
        Math.round(stage.drawW * 0.125),
        0,
        clockSec + idx * 1.4,
        st.settings.reducedMotion,
        cfg,
        { dx: 0.2, dy: -0.9, hasLit: mood !== 'day' }
      );
    });

    const firstDeparture = !st.tutorialDone && !st.roaming?.serial && !this.welcomeDismissedCats.has(catId);
    const showWelcomeCard = interactive && !walk && phase === 'idle' && (this.choosingDeparture || firstDeparture);
    const fx = stage.drawX + 0.53 * stage.drawW;
    const fy = stage.drawY + (showWelcomeCard ? 0.42 : 0.515) * stage.drawH;
    const pose = this.getPoseForMood(this.catPoseIndex, mood, period);
    const hit = phase === 'traveling' || (walk && catId === 'xiaoju') ? null : this.brush.drawRelitCat(
      c,
      catId,
      pose,
      fx,
      fy,
      Math.round(stage.drawW * 0.18),
      this.catBounce,
      clockSec,
      st.settings.reducedMotion,
      cfg,
      { dx: 0.15, dy: -0.95, hasLit: lampLit },
      false,
      this.getPrevPoseInfoForMood(mood, period)
    );
    const otter = st.friends.otter;
    const otterAtGate = interactive && !showWelcomeCard && phase === 'idle' && st.activeCatId &&
      otter.familiarUnlocked && !otter.firstVisitCompleted && !st.activeVisit;
    if (otterAtGate) {
      const height = Math.min(116, h * .16);
      const sprite = this.brush.getAssets().otterAtGate;
      const width = sprite ? height * sprite.width / sprite.height : height * .75;
      const x = Math.min(w - width / 2 - 6, stage.drawX + stage.drawW * .73);
      const feet = Math.min(h - 134, stage.drawY + stage.drawH * .71);
      if (sprite) {
        c.save();
        c.translate(x, feet);
        c.scale(-1, 1);
        c.drawImage(sprite, -width / 2, -height, width, height);
        c.restore();
      } else {
        this.brush.drawNpcHead(c, 'npc_otter', x, feet - height / 2, height * .8);
      }
      const label = { x: x - 34, y: feet - 1, w: 68, h: 21 };
      this.brush.drawBadge(c, label, {materialIdx:6,tint:'#fff0d7',tintAlpha:.95,edgeHex:'#ad8965',radius:7,shadow:true});
      paintText(c, '迎阿噗进门', x, label.y + 10, 12, '#503a29', 'center', 600);
      const hitW = Math.max(width, label.w);
      this.registerBtn({id:'welcome_otter_gate',label:'迎阿噗进门',
        rect:{x:x-hitW/2,y:feet-height,w:hitW,h:height+20},run:()=>{
          const result = this.engine.startFriendVisit('otter', false);
          if (!result.ok) { if (result.message) this.showToast(result.message); return 'paperTap'; }
          this.visitFriendId = 'otter';
          this.screen = 'visit_modal';
          this.save();
          return 'lanternChime';
        }});
    }
    drawWeatherOverlay(c, w, h, weather.kind, period, clockSec, st.settings.reducedMotion);

    if (walk && interactive) {
      const name = ROAM_TOWNS[walk.card.townId].town;
      const x = catId === 'xiaoju' ? fx : w * 0.26;
      const paper = { x: Math.max(8, Math.min(w - 144, x - 68)), y: Math.min(h - 184, Math.max(144, fy - 12)), w: 136, h: 46 };
      this.brush.drawBadge(c, paper, { materialIdx: 6, tint: '#fff4d6', tintAlpha: 0.96, edgeHex: '#b9a27a', radius: 5, cutCorner: true });
      drawPaperStone(c,paper.x+12,paper.y+8,23);
      paintText(c, `我去${name}啦`, paper.x + 68, paper.y + 15, 12, '#65482f', 'center', 700);
      paintText(c, '——小橘', paper.x + 95, paper.y + 33, 10, '#776041', 'center');
      this.registerBtn({id: 'roam_paper_note', label: '拾起小橘的去向纸条', rect: paper,
        run: () => { this.openRoamMail(null); return 'paperTap'; }});
    }

    if (interactive && hit && phase === 'idle') {
      this.registerBtn({
        id: 'pet_home_cat',
        label: `摸摸在家的${CAT_PROFILES[catId].name}`,
        rect: hit,
        run: () => {
          this.triggerSmoothPet();
          const msgs = [
            `${CAT_PROFILES[catId].name}蹭了蹭你的掌心，喉咙里发出轻柔的咕噜声`,
            `${CAT_PROFILES[catId].name}舒舒服服地眯起眼睛，贴在暖石板上打了个滚`,
            `${CAT_PROFILES[catId].name}摇了摇尾巴尖，把脑袋往你手边靠了靠`,
          ];
          this.showToast(msgs[this.catPetCount % msgs.length]);
          return 'ripple';
        },
      });

      // 小院无功利微互动：廊下铜灯开关
      const lanternX = Math.max(12, Math.min(w - 58, Math.round(stage.drawX + 0.728 * stage.drawW - 23)));
      const lanternY = Math.max(82, Math.min(h - 160, Math.round(stage.drawY + 0.212 * stage.drawH - 22)));
      if (lanternY < hit.y - 48) {
        this.registerBtn({
          id: 'courtyard_toggle_lantern',
          label: '轻触廊下暖灯',
          rect: { x: lanternX, y: lanternY, w: 46, h: 44 },
          run: () => {
            this.courtyardLanternBright = !this.courtyardLanternBright;
            this.showToast(this.courtyardLanternBright ? '廊下铜灯微微晃了晃，泛起暖光' : '轻轻吹歇了廊下风灯');
            return 'lanternChime';
          },
        });
      }
    }

    if (phase === 'idle' && interactive && showWelcomeCard) {
      // 初入小院剧情衔接引导信笺（自然衔接八猫名册里的出门缘由到自由世界）
      const prol = PROLOGUE_SCRIPTS[catId];
      const cw = Math.min(w - 24, 344);
      const greeting: Record<RealTimePeriod, string> = {
        early_morning: '晨露还挂在门闩上，河湾的第一班船快到了。',
        noon: '饭点到了，隔着院墙都能闻见葱花汤的香味。',
        afternoon: '树影爬过石板，渡口还有一班慢船。',
        dusk: '天边还有一点橘红，船主刚把码头的灯点起来。',
        evening: '河湾的灯亮了，晚船要靠岸了。',
        midnight: '院子静悄悄的。小橘醒了一会儿，把饭兜推到你手边。',
      };
      const wetGreeting = weather.kind==='rain' ? '雨点敲着门槛，小橘把饭兜往檐下拖了拖。'
        : weather.kind==='snow' ? '门外落了雪，小橘伸出一只爪子，又缩回饭兜旁。' : null;
      const intro = catId==='xiaoju' ? wetGreeting ?? greeting[period] : prol.welcomeIntro;
      const introLines=wrapChineseLines(c,intro,cw-32,15);
      const ch=119+introLines.length*22;
      const beneathCat=hit ? hit.y+hit.h+18 : fy+48;
      const wr={x:(w-cw)/2,y:Math.min(h-72-ch,Math.max(h*.51,beneathCat)),w:cw,h:ch};
      this.brush.drawBadge(c,wr,{materialIdx:6,tint:'#faf1dc',tintAlpha:.96,edgeHex:'#baa37c',radius:8,cutCorner:true});
      paintText(c,prol.welcomeTitle,wr.x+15,wr.y+20,17,'#284d39','left',700);
      introLines.forEach((line,i)=>paintText(c,line,wr.x+15,wr.y+47+i*22,15,'#4c4939','left',400));
      const half=(cw-30)/2, btnY=wr.y+ch-65;
      const cloth=this.brush.getAssets().wrapCloth, river=this.getTownDioramaImg('riverbend');
      const choices=[
        {id:'welcome_solo',label:'装个饭团',image:cloth,fill:'#e5decf'},
        {id:'welcome_together',label:'一起去河湾',image:river,fill:'#e3e8d5'},
      ];
      choices.forEach((choice,index)=>{
        const r={x:wr.x+11+index*(half+8),y:btnY,w:half,h:56};
        this.brush.drawBadge(c,r,{materialIdx:4,tint:choice.fill,tintAlpha:.95,edgeHex:'#aa9270',radius:7,cutCorner:false});
        const image=choice.image, side=Math.min(44,half*.31);
        if(image){
          c.save();c.translate(r.x+side/2+7,r.y+28);c.rotate(index?.04:-.06);
          if(index){
            const crop=Math.min(image.width,image.height);
            c.fillStyle='#fff9e9';c.fillRect(-side/2-2,-side/2-2,side+4,side+5);
            c.drawImage(image,(image.width-crop)/2,(image.height-crop)*.52,crop,crop,-side/2,-side/2,side,side);
          } else {
            const scale=Math.min(side/image.width,side/image.height);
            c.drawImage(image,-image.width*scale/2,-image.height*scale/2,image.width*scale,image.height*scale);
          }
          c.restore();
        }
        paintText(c,choice.label,r.x+(r.w+side+5)/2,r.y+28,14,'#314933','center',700);
        this.registerBtn({id:choice.id,label:choice.label,rect:r,run:()=>{
          this.welcomeDismissedCats.add(catId);
          this.choosingDeparture=false;
          if(index===0){this.syncBagDraft();this.screen='bag_modal';}
          else {this.scenicTownOverride='riverbend';this.scenicFocusedSpotId=null;this.screen='town_scenic';}
          return 'paperTap';
        }});
      });
    } else if (interactive && !walk) {
      // 门边的同一只柳筐：在家装饭，出门留行李签，归家放来信。
      const trip = st.activeTrip;
      const hasMail = phase === 'returned_pending' || (phase === 'traveling' && this.engine.isMidpointReached());
      const size = Math.min(100, w * .24, h * .145);
      const cx = Math.max(size / 2 + 8, Math.min(w * .33, (hit?.x ?? fx - stage.drawW * .08) - size/2 - 6));
      const cy = Math.min(h * .566, h - 128 - size * .70);
      const basket = this.brush.getAssets();
      this.brush.drawCraftIcon(c, 5, cx, cy, size);
      if (hasMail && basket.letterEnvelope) {
        c.save();
        c.translate(cx,cy - size*.08);
        c.rotate(-.16);
        c.drawImage(basket.letterEnvelope,-size*.34,-size*.22,size*.68,size*.44);
        c.restore();
      } else if (phase === 'idle' && basket.wrapCloth) {
        c.drawImage(basket.wrapCloth,cx-size*.29,cy-size*.21,size*.58,size*.36);
      }
      const town = WORLD_TOWNS_MAP.find(entry => entry.id === trip?.townId)?.name ?? '村口';
      const caption = phase === 'idle' ? '装饭兜' : phase === 'returned_pending' ? '它带回的信'
        : hasMail ? (trip?.midpointRead ? '再读途中信' : '途中来信') : '去了' + town;
      const tagW = Math.max(66,caption.length*15+16), tagY = cy + size*.28;
      this.brush.drawBadge(c,{x:cx-tagW/2,y:tagY,w:tagW,h:27},
        {materialIdx:6,tint:'#fff0cf',edgeHex:'#ac8861',radius:5,cutCorner:true,shadow:false});
      paintText(c,caption,cx,tagY+14,15,'#483727','center',600);
      if (phase === 'idle' || hasMail) {
        const id = phase === 'idle' ? 'courtyard_bento_basket' : phase === 'returned_pending'
          ? 'claim_returned_mailbox' : 'open_midpoint_letter';
        this.registerBtn({id,label:caption,rect:{x:cx-size/2,y:cy-size*.45,w:size,h:size*.73+27},run:()=>{
          if (phase === 'idle') { this.syncBagDraft(); this.screen = 'bag_modal'; }
          else if (phase === 'returned_pending') { this.collectReturnLetter(); return 'stampChord'; }
          else if (this.engine.readMidpointNote().ok) { this.screen='midpoint_letter'; this.save(); }
          return 'paperTap';
        }});
      }
    }

    // 若不是纯粹小院主舞台（例如弹窗打开中），不再绘制顶栏/底栏，彻底消除底层穿透与贴顶裁切！
    if (!interactive) return;

    // 顶部左侧暖棉纸状态名牌（适配微信胶囊安全区，距右按钮留足 150px，绝不越界不裁切）
    const padX = w < 350 ? 10 : 14;
    const topY = Math.max(12, this.topInset);
    const rightGroupW = 44 * 3 + 5 * 2;
    const plaqueW = Math.min(w - padX * 2 - rightGroupW - 8, 214);
    const plaqueRect: Rect = { x: padX, y: topY, w: plaqueW, h: 58 };
    this.brush.drawBadge(c, plaqueRect, {
      materialIdx: mood === 'night' ? 3 : 6,
      tint: cfg.hudBaseHex,
      tintAlpha: 0.90,
      edgeHex: cfg.hudEdgeHex,
      stitchHex: cfg.stitchHex,
      radius: 10,
      cutCorner: true,
    });

    const commReady = st.dailyCommission.completed && !st.dailyCommission.claimed;
    const maxSta = this.engine.getMaxStamina();
    const statusLine =
      w < 350
        ? `精${st.world.stamina}/${maxSta} · 钱${st.world.coins} · 纸${st.paperBalance}`
        : `精力 ${st.world.stamina}/${maxSta} · 钱币 ${st.world.coins} · 彩纸 ${st.paperBalance}`;
    paintText(
      c,
      statusLine,
      plaqueRect.x + 10,
      plaqueRect.y + 19,
      w < 350 ? 10 : 10.5,
      cfg.hudInk,
      'left',
      700
    );
    const pendingMain = MAIN_QUEST_STAGES.find((m) => !st.world.claimedMainQuests.includes(m.id));
    const cookingStatus = mealStatus(st.world.fieldwork);
    const unreadRoam = st.roaming?.cards.find(card => !card.read);
    const bm = unreadRoam ? '信箱里有小橘的明信片' : phase === 'traveling' ? `${CAT_PROFILES[catId].name}背着饭兜出门了` : commReady
      ? '今日委托已完成 · 点此领奖✦'
      : `${CAT_PROFILES[catId].name}(${st.recruitedCatIds.length}/8) · ${pendingMain ? pendingMain.title : '全主线达成'}`;
    const maxBmChars = w < 350 ? 13 : 16;
    paintText(
      c,
      cookingStatus || (bm.length > maxBmChars ? bm.slice(0, maxBmChars - 1) + '…' : bm),
      plaqueRect.x + 10,
      plaqueRect.y + 39,
      cookingStatus.length > 16 ? 8 : w < 350 ? 10 : 10.5,
      commReady ? '#c84b31' : mood === 'night' ? '#dfd3bc' : '#6c6252',
      'left',
      commReady ? 600 : 500
    );
    this.registerBtn({
      id: 'courtyard_open_notes',
      label: unreadRoam ? '打开信箱读小橘的明信片' : '打开旅人手记与今日邮差委托',
      rect: plaqueRect,
      run: () => {
        if (unreadRoam) this.openRoamMail(unreadRoam.id);
        else {
          this.homeSheetOrigin = 'courtyard';
          this.screen = 'village_notes';
        }
        return 'paperTap';
      },
    });

    // 右上角三枚 44×44 圆扣：伙伴（名册）、天色、设置
    const setRect: Rect = { x: w - padX - 44, y: topY, w: 44, h: 44 };
    const moodRect: Rect = { x: setRect.x - 5 - 44, y: topY, w: 44, h: 44 };
    const catRect: Rect = { x: moodRect.x - 5 - 44, y: topY, w: 44, h: 44 };

    this.brush.drawBadge(c, catRect, {
      materialIdx: mood === 'night' ? 3 : 6,
      tint: cfg.hudBaseHex,
      tintAlpha: cfg.hudAlpha,
      edgeHex: cfg.hudEdgeHex,
      stitchHex: cfg.stitchHex,
      radius: 22,
      pressed: this.pressedId === 'open_cat_modal',
    });
    this.brush.drawCatHead(c, catId, catRect.x + 22, catRect.y + 18, 24);
    paintText(c, '伙伴', catRect.x + 22, catRect.y + 36, 9, cfg.hudInk, 'center', 600);
    this.registerBtn({
      id: 'open_cat_modal',
      label: '打开喵村八猫名册',
      rect: catRect,
      run: () => {
        this.rosterFocusId = st.activeCatId ?? 'xiaoju';
        this.screen = 'cat_roster';
        return 'paperTap';
      },
    });

    this.brush.drawBadge(c, moodRect, {
      materialIdx: mood === 'night' ? 3 : 6,
      tint: cfg.hudBaseHex,
      tintAlpha: cfg.hudAlpha,
      edgeHex: cfg.hudEdgeHex,
      stitchHex: cfg.stitchHex,
      radius: 22,
      pressed: this.pressedId === 'open_weather_modal',
    });
    paintText(c, getWeatherIcon(weather.kind), moodRect.x + 22, moodRect.y + 16, 13, cfg.hudInk, 'center', 600);
    paintText(c, `${Math.round(weather.tempC)}°`, moodRect.x + 22, moodRect.y + 34, 9.5, cfg.hudInk, 'center', 700);
    this.registerBtn({
      id: 'open_weather_modal',
      label: '打开时间与杭州天气气象卡',
      rect: moodRect,
      run: () => {
        this.weatherReturnScreen = 'courtyard';
        this.screen = 'weather_modal';
        return 'paperTap';
      },
    });

    this.drawBtn(c, 'open_settings', '设', setRect, 'secondary', mood, () => {
      this.confirmResetPending = false;
      this.homeSheetOrigin = 'courtyard';
      this.screen = 'settings_modal';
      return 'paperTap';
    });

    // 小院快捷功能条（仅在无初入卡片挡路时渲染于底部 5 键上方，绝不遮挡猫咪）
    const readyBondCat = (Object.keys(CAT_BOND_INSTANCES) as Array<Exclude<CatId, 'xiaoju'>>).find(
      (cid) => {
        const s = st.bondQuests[cid]?.status;
        return s === 'clue_found' || s === 'act1_done' || s === 'act2_cleared';
      }
    );
    const pendingInviteFriend = (Object.keys(FRIENDS_CATALOG) as FriendId[]).find(
      (fid) => st.friends[fid].familiarUnlocked && !st.friends[fid].firstVisitCompleted
    );
    const canInvite = Boolean(pendingInviteFriend);
    const gap = w < 350 ? 5 : 6;
    const navY = h - 14 - 46;

    // 今日来小院茶桌串门的动物街坊徽章（左上石阶旁，无遮挡且有每日伴手礼提示）
    if (!showWelcomeCard && phase !== 'returned_pending') {
      const todayKey = toBeijingDayKey(nowMs);
      const vNpcId = (st.world.visitingCourtyardNpcId || 'npc_otter') as NpcId;
      const vNpc = NPC_RESIDENTS_CATALOG[vNpcId] ?? NPC_RESIDENTS_CATALOG.npc_otter;
      const giftUnclaimed = st.world.courtyardVisitorGiftClaimedDayKey !== todayKey;
      const vRect: Rect = { x: padX, y: topY + 66, w: w < 350 ? 116 : 128, h: 46 };
      if (vRect.y + vRect.h <= navY - 60 && !(otterAtGate && vNpc.id === 'npc_otter')) {
        this.brush.drawBadge(c, vRect, {
          materialIdx: 6,
          tint: giftUnclaimed ? '#fff3d6' : '#fbf4e4',
          tintAlpha: 0.94,
          edgeHex: giftUnclaimed ? '#c84b31' : '#bda581',
          stitchHex: 'rgba(154, 130, 96, 0.42)',
          radius: 14,
          pressed: this.pressedId === 'courtyard_visitor_npc',
        });
        this.brush.drawNpcHead(c, vNpc.id, vRect.x + 22, vRect.y + 23, 30);
        paintText(
          c,
          `${vNpc.name}的茶桌${giftUnclaimed ? '✦' : ''}`,
          vRect.x + 40,
          vRect.y + 17,
          w < 350 ? 10.5 : 11,
          giftUnclaimed ? '#b84227' : '#1e4637',
          'left',
          700
        );
        paintText(
          c,
          giftUnclaimed ? '有伴手礼' : '十二街坊',
          vRect.x + 40,
          vRect.y + 33,
          9.5,
          '#6d5d46',
          'left',
          500
        );
        this.registerBtn({
          id: 'courtyard_visitor_npc',
          label: `与串门小院的${vNpc.name}聊天`,
          rect: vRect,
          run: () => {
            const life = neighbors(st);
            const piece = life.table && life.wall ? (st.dailySerial % 2 ? life.wall : life.table) : life.table ?? life.wall;
            if (piece) this.engine.getNpcBond(vNpc.id).lastReaction = visitorReview(vNpc.id, piece);
            this.activeNpcId = vNpc.id;
            this.npcQuestPage = 0;
            this.npcModalTab = 'chat';
            this.npcGiftPage = 0;
            this.worldModalReturnScreen = 'courtyard';
            this.screen = 'npc_modal';
            return 'paperTap';
          },
        });
      }
    }

    if (!showWelcomeCard && phase !== 'returned_pending') {
      const quickY = navY - 8 - 44;
      const qGap = 6;
      const qW = Math.floor((w - padX * 2 - qGap * 3) / 4);
      const qFs = w < 350 ? 10.5 : 11.5;
      const pendingStallCoins = st.world.stallPendingCoins;
      if (readyBondCat) {
        this.drawBtn(c,'quick_open_bond','去见'+CAT_PROFILES[readyBondCat].name,
          {x:padX,y:quickY,w:qW,h:44},'accent_green',mood,()=>{
            this.activeBondCatId=readyBondCat;this.screen='bond_quest';return 'stampChord';
          },13);
      } else {
        this.drawBtn(
          c,
          'rest_courtyard_tea',
          '🍵 回精力',
          { x: padX, y: quickY, w: qW, h: 44 },
          st.world.stamina < maxSta ? 'accent_green' : 'secondary',
          mood,
          () => {
            const r = this.engine.restInCourtyard();
            this.save();
            this.showToast(r.message ?? '喝过小院清茶，精神饱满');
            return 'lanternChime';
          },
          qFs
        );
      }
      this.drawBtn(
        c,
        'open_album_shortcut',
        '旅行册',
        { x: padX + (qW + qGap), y: quickY, w: qW, h: 44 },
        'secondary',
        mood,
        () => {
          this.openTripAlbum();
          return 'paperTap';
        },
        qFs
      );
      this.drawBtn(
        c,
        'open_decor_shortcut',
        '🪑 布置',
        { x: padX + (qW + qGap) * 2, y: quickY, w: qW, h: 44 },
        'secondary',
        mood,
        () => {
          this.screen = 'decor_modal';
          return 'paperTap';
        },
        qFs
      );
      this.drawBtn(
        c,
        'open_visit_shortcut',
        canInvite ? '来访✦' : pendingStallCoins > 0 ? '💰 收摊' : '🦊 访客',
        { x: padX + (qW + qGap) * 3, y: quickY, w: qW, h: 44 },
        pendingStallCoins > 0 || canInvite ? 'accent_green' : 'secondary',
        mood,
        () => {
          if (pendingStallCoins > 0 && !canInvite) {
            this.screen = 'stall_modal';
            return 'stampChord';
          }
          if (pendingInviteFriend) this.visitFriendId = pendingInviteFriend;
          this.screen = 'visit_modal';
          return 'paperTap';
        },
        qFs
      );
    }

    // 底部 5 枚开放世界沙盒主导航按钮（320px 下每枚 55×46px >= 44px，零等待即点即玩）
    const btnW = Math.floor((w - padX * 2 - gap * 4) / 5);
    const fs = w < 350 ? 11.5 : 12.5;

    this.drawBtn(
      c,
      'nav_map',
      phase === 'returned_pending' ? '收信' : showWelcomeCard || phase === 'traveling' ? '逛六镇' : '出门',
      { x: padX, y: navY, w: btnW, h: 46 },
      'primary',
      mood,
      () => {
        if (phase === 'returned_pending') {
          this.collectReturnLetter();
          return 'stampChord';
        }
        if (phase === 'idle' && !walk && !showWelcomeCard) {
          this.choosingDeparture = true;
          return 'paperTap';
        }
        this.choosingDeparture = false;
        this.screen = 'world_map';
        return 'paperTap';
      },
      fs
    );

    this.drawBtn(
      c,
      'nav_backpack',
      '背包',
      { x: padX + (btnW + gap), y: navY, w: btnW, h: 46 },
      'secondary',
      mood,
      () => {
        this.worldModalReturnScreen = 'courtyard';
        this.screen = 'backpack_modal';
        return 'paperTap';
      },
      fs
    );

    this.drawBtn(
      c,
      'nav_cooking',
      '灶台',
      { x: padX + (btnW + gap) * 2, y: navY, w: btnW, h: 46 },
      'secondary',
      mood,
      () => {
        this.worldModalReturnScreen = 'courtyard';
        this.cookTab = 'free';
        this.stove = {};
        this.screen = 'cooking_modal';
        return 'paperTap';
      },
      fs
    );

    this.drawBtn(
      c,
      'nav_stall',
      '食摊',
      { x: padX + (btnW + gap) * 3, y: navY, w: btnW, h: 46 },
      'secondary',
      mood,
      () => {
        this.worldModalReturnScreen = 'courtyard';
        this.screen = 'stall_modal';
        return 'paperTap';
      },
      fs
    );

    const claimableSide = SIDE_QUESTS_CATALOG.some((sq) => {
      if (st.world.completedSideQuests.includes(sq.id)) return false;
      return sq.requires.every((req) => (st.world.inventory[req.itemId] ?? 0) >= req.qty);
    });
    this.drawBtn(
      c,
      'nav_quest',
      claimableSide ? '委托✦' : '委托',
      { x: padX + (btnW + gap) * 4, y: navY, w: btnW, h: 46 },
      claimableSide ? 'accent_green' : 'secondary',
      mood,
      () => {
        this.worldModalReturnScreen = 'courtyard';
        this.screen = 'quest_modal';
        return 'paperTap';
      },
      fs
    );
  }

  private getTownDioramaImg(townId: DestinationTownId): HTMLImageElement | undefined {
    const a = this.brush.getAssets();
    switch (townId) {
      case 'riverbend':
        return a.riverbendDiorama;
      case 'mistsong':
        return a.mistsongDiorama;
      case 'wheatfield':
        return a.wheatfieldDiorama;
      case 'bambooshade':
        return a.bambooshadeDiorama;
      case 'breezeport':
        return a.breezeportDiorama;
      case 'starhill':
        return a.starhillDiorama;
    }
  }

  private openEncounterByTheme(
    theme: 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star',
    isReplay: boolean
  ): void {
    this.encounterOrigin = this.screen==='npc_modal' || this.screen==='town_scenic' ? this.screen : 'courtyard';
    if (theme === 'riverbend_boat') {
      this.engine.openOrResumeBoatGame({ isReplay });
      this.selectedPieceId = null;
      this.selectedPieceRot = 0;
      this.screen = 'boat_game';
    } else if (theme === 'mistsong_lantern') {
      this.engine.openOrResumeMemoryGame({ isReplay });
      this.screen = 'memory_game';
    } else {
      this.engine.openOrResumeObserveGame({ isReplay });
      this.screen = 'observe_game';
    }
    this.save();
  }

  // ==================== 1B. 七猫三幕式「结缘副本」专属舞台 ====================

  private renderBondQuestScreen(c: CanvasRenderingContext2D, w: number, h: number, clockSec: number): void {
    const st = this.engine.state;
    const cid = this.activeBondCatId;
    const spec = CAT_BOND_INSTANCES[cid];
    const bState = st.bondQuests[cid];
    const profile = CAT_PROFILES[cid];
    const compact = h < 660;

    // 墨墨随身带着相纸，每一幕都是河湾栈道上的一张照片。
    if (cid === 'momo') {
      const act = bState.status === 'recruited' ? 4 : bState.status === 'act2_cleared' ? 3 : bState.status === 'act1_done' ? 2 : 1;
      const backTop = Math.max(10, this.topInset);
      const side = w < 350 ? 15 : 21;
      const paperW = w - side * 2;
      const buttonY = h - (act === 1 ? 111 : 60);
      const title = ['木栏下的小黑猫', '船主在等这几箱', '来小院洗相片吧', '墨墨住进了小院'][act - 1];
      const picked = bState.chosenAct1OptionId === 'dry_photo';
      const story = act === 1 ? '墨墨用爪尖按住一张老照片，抬头看了看木栏上的白漆，又低头看照片。'
        : act === 2 ? (picked ? '墨墨把相纸放上你的干手帕。' : '墨墨指了指照片角落的半截尾巴。') + '船主在一旁招手，几箱相机配件还等着装船。'
        : act === 3 ? '墨墨把照片揣进怀里。“你们小院有地方洗相片吗？”'
        : '墨墨收好了老相片，等着和你出门找下一条线索。';
      const fs = compact ? 16 : 18;
      const lineH = compact ? 23 : 28;
      const lines = wrapChineseLines(c, story, paperW - 30, fs);
      const textY = buttonY - 16 - lines.length * lineH + lineH / 2;
      const photoTop = backTop + 53;
      const photoBottom = textY - lineH / 2 - (compact ? 46 : 62);
      const photoH = photoBottom - photoTop;
      this.drawDioramaCover(c,w,h,this.brush.getAssets().riverbendDiorama,st.settings.mood,[],clockSec,true);
      c.fillStyle = 'rgba(36,29,21,0.31)';
      c.fillRect(0,0,w,h);
      this.brush.drawBadge(c, {x:side-3,y:photoTop+4,w:paperW+6,h:h-photoTop+10}, {
        materialIdx:6,tint:'#f1e4ca',tintAlpha:.94,edgeHex:'#ab9274',radius:4,shadow:true,cutCorner:true,
      });
      c.save();
      c.translate(w/2, photoTop + photoH/2);
      c.rotate((act === 2 ? 1 : -1)*.023);
      const frame: Rect = {x:-paperW/2,y:-photoH/2,w:paperW,h:photoH};
      this.brush.drawBadge(c, frame, {
        materialIdx:6,tint:'#f7eed9',tintAlpha:.95,edgeHex:'#b29c7c',radius:2,cutCorner:true,
      });
      const picture = {x:frame.x+7,y:frame.y+7,w:frame.w-14,h:frame.h-35};
      const art = this.brush.getAssets().storyMomoPrints;
      if (art) {
        const zoom = act >= 3 ? 1.16 : act === 2 ? 1.22 : 1;
        const scale = Math.max(picture.w/art.width,picture.h/art.height)*zoom;
        const sw = picture.w/scale, sh = picture.h/scale;
        // 留住右侧黑猫的脸；装船时向左带出拿缆绳的水獭。
        const sx = (art.width-sw)*(act === 2 ? .01 : .95);
        const sy = (art.height-sh)*(act === 2 ? 0 : .48);
        c.drawImage(art,sx,sy,sw,sh,
          picture.x,picture.y,picture.w,picture.h);
        if (act === 1) {
          const pawX = (art.width*.596-sx)*scale;
          const printW = Math.min(art.width*.22*scale, pawX-5);
          c.save();
          c.translate(picture.x+pawX, picture.y+(art.height*.662-sy)*scale);
          c.rotate(-.12);
          c.translate(-printW,0);
          drawMomoPrint(c,this.brush.getAssets().riverbendDiorama,printW);
          c.restore();
        }
      }
      paintText(c,'河湾渡口',frame.x+12,frame.y+frame.h-14,13,'#645440','left',600);
      paintText(c,act >= 3 ? '三 / 三' : act === 2 ? '二 / 三' : '一 / 三',frame.x+frame.w-13,
        frame.y+frame.h-14,12,'#675944','right',500);
      c.restore();
      paintText(c,title,side+15,photoBottom+(compact ? 24 : 34),compact ? 22 : 26,'#382e25','left',700);
      lines.forEach((line,i) => paintText(c,line,side+15,textY+i*lineH,fs,'#3e342b','left',500));
      this.drawBtn(c,'bond_back_roster','回名册',{x:side,y:backTop,w:80,h:44},'ghost','day',() => {
        this.rosterFocusId = cid;
        this.screen = 'cat_roster';
        return 'paperTap';
      },15);
      const actionRect = {x:side+7,y:buttonY,w:paperW-14,h:46};
      if (act === 1) {
        spec.act1Choices.forEach((choice,i) => this.drawBtn(c,`bond_act1_choice_${i}`,
          i === 0 ? '蹲下来，一起看木栏' : '递给它一块干手帕',
          {...actionRect,y:buttonY+i*51},i === 0 ? 'accent_green' : 'ghost','day',() => {
            const result = this.engine.chooseBondAct1(cid,choice.id);
            this.catBounce = 1;
            this.save();
            if (!result.ok && result.message) this.showToast(result.message);
            return 'stampChord';
          },16));
      } else if (act === 2) {
        this.drawBtn(c,'bond_start_puzzle','帮船主装箱',actionRect,'accent_green','day',() => {
          this.encounterOrigin='courtyard';
          const started = this.engine.startBondPuzzle(cid);
          if (started.ok) {
            this.selectedPieceId = null;
            this.selectedPieceRot = 0;
            this.screen = 'boat_game';
            this.save();
          }
          return 'woodKnock';
        },16);
      } else if (act === 3) {
        this.drawBtn(c,'bond_complete_recruit','分半颗饭团，带它回家',actionRect,'accent_green','day',() => {
          const result = this.engine.completeBondQuest(cid);
          this.save();
          if (result.message) this.showToast(result.message);
          if (result.ok) this.screen = 'courtyard';
          return 'stampChord';
        },16);
      } else {
        this.drawBtn(c,'bond_go_courtyard','陪墨墨回小院',actionRect,'accent_green','day',() => {
          this.engine.selectOrSwitchCat(cid,{requireRecruited:true});
          this.save();
          this.screen = 'courtyard';
          return 'paperTap';
        },16);
      }
      return;
    }

    this.drawDioramaCover(
      c,
      w,
      h,
      this.getTownDioramaImg(spec.encounterTownId),
      st.settings.mood,
      [],
      clockSec,
      true
    );
    c.fillStyle = 'rgba(22, 28, 26, 0.64)';
    c.fillRect(0, 0, w, h);

    const padX = w < 350 ? 10 : 14;
    const panelTop = Math.max(12, this.topInset);
    const panel: Rect = { x: padX, y: panelTop, w: w - padX * 2, h: h - panelTop - 12 };
    this.brush.drawBadge(c, panel, {
      materialIdx: 6,
      tint: '#faf3e4',
      tintAlpha: 0.94,
      edgeHex: '#bda580',
      stitchHex: 'rgba(148, 126, 92, 0.45)',
      radius: 14,
      cutCorner: true,
    });

    this.drawBtn(
      c,
      'bond_back_roster',
      '← 回名册',
      { x: panel.x + 10, y: panel.y + 10, w: 84, h: 44 },
      'ghost',
      'day',
      () => {
        this.rosterFocusId = cid;
        this.screen = 'cat_roster';
        return 'paperTap';
      },
      12
    );
    // 三幕步骤条
    const status = bState.status;
    const curAct =
      status === 'recruited'
        ? 4
        : status === 'act2_cleared'
          ? 3
          : status === 'act1_done'
            ? 2
            : 1;
    const sceneLabels = {
      diandian:{choices:['夹好采风纸','学一句窑工的口音'],help:'陪点点去灯铺',invite:'带上小报，一起回家'},
      tuantuan:{choices:['撑伞遮一遮光','拍平草垫的卷边'],help:'陪团团去认星',invite:'带上草垫，一起回家'},
      ali:{choices:['解开竹梢上的红绸','看看风往哪边吹'],help:'陪阿狸去灯铺',invite:'牵上线，一起回家'},
      yindou:{choices:['把伞撑到盒上','翻看盒底的刻痕'],help:'帮银豆把木盒装船',invite:'分半颗饭团，一起回家'},
      nuonuo:{choices:['替它掖好围巾','一起看坡上的灯'],help:'陪糯糯去认星',invite:'披上围巾，一起回家'},
      huahua:{choices:['用石子压住纸角','递给它一截炭枝'],help:'帮花花把画卷装船',invite:'带上地图，一起回家'}
    };
    const illustrated = sceneLabels[cid];
    let pages:Rect|null=null;
    let sketch:Rect|null=null;
    let tail:Rect|null=null;
    let mat:Rect|null=null;
    if(cid==='diandian'){
      paintText(c,'点点的采风簿',panel.x+panel.w-15,panel.y+33,18,'#334b38','right',700);
      pages=paintVillagePress(c,this.brush,panel,curAct,bState.chosenAct1OptionId==='sort_pages',st.settings.mood,clockSec,st.settings.reducedMotion);
    }else if(cid==='tuantuan'){
      paintText(c,'团团的午睡垫',panel.x+panel.w-15,panel.y+33,18,'#334b38','right',700);
      mat=paintHarborMat(c,this.brush,panel,curAct,bState.chosenAct1OptionId==='shade_sun',st.settings.mood,clockSec,st.settings.reducedMotion);
    }else if(cid==='ali'){
      paintText(c,'阿狸的纸鸢',panel.x+panel.w-15,panel.y+33,18,'#334b38','right',700);
      tail=paintKite(c,this.brush,panel,curAct,bState.chosenAct1OptionId==='untie_tail',st.settings.mood,clockSec,st.settings.reducedMotion);
    }else if(cid==='huahua'){
      paintText(c,'花花的近路图',panel.x+panel.w-15,panel.y+33,18,'#334b38','right',700);
      sketch=paintRouteSketch(c,this.brush,panel,curAct,bState.chosenAct1OptionId==='hold_paper',st.settings.mood,clockSec,st.settings.reducedMotion);
    }else if(cid==='nuonuo'){
      paintText(c,'糯糯的围巾',panel.x+panel.w-15,panel.y+33,18,'#334b38','right',700);
      paintScarf(c,this.brush,panel,curAct,bState.chosenAct1OptionId==='wrap_scarf',st.settings.mood,clockSec,st.settings.reducedMotion);
    } else if (cid==='yindou') {
      paintText(c,'银豆的木盒',panel.x+panel.w-15,panel.y+33,18,'#334b38','right',700);
      paintBellBox(c,this.brush,panel,curAct,bState.chosenAct1OptionId==='shield_box',st.settings.mood,clockSec,st.settings.reducedMotion);
    }

    // 底部行动按钮（每幕专属交互，绝不插广告）
    if (curAct === 1) {
      spec.act1Choices.forEach((choice, idx) => {
        const choose = () => {
            const res = this.engine.chooseBondAct1(cid, choice.id);
            this.catBounce = 1;
            this.save();
            if (res.message && !res.ok) this.showToast(res.message);
            return 'stampChord' as const;
          };
        if(pages && idx===0)this.registerBtn({id:'bond_clip_pages',label:'夹好采风纸',rect:pages,run:choose});
        if(mat && idx===1)this.registerBtn({id:'bond_pat_mat',label:'拍平卷起的草垫',rect:mat,run:choose});
        if(tail && idx===0)this.registerBtn({id:'bond_untie_tail',label:'理开纸鸢的红绸尾',rect:tail,run:choose});
        if(sketch && idx===0)this.registerBtn({id:'bond_hold_sketch',label:'按住近路图',rect:sketch,run:choose});
        const yBtn = panel.y + panel.h - 104 + idx * 50;
        this.drawBtn(
          c,
          `bond_act1_choice_${idx}`,
          illustrated.choices[idx],
          { x: panel.x + 12, y: yBtn, w: panel.w - 24, h: 44 },
          idx === 0 ? 'primary' : 'accent_green',
          'day',
          choose,
          16
        );
      });
    } else if (curAct === 2) {
      this.drawBtn(
        c,
        'bond_start_puzzle',
        illustrated.help,
        { x: panel.x + 12, y: panel.y + panel.h - 58, w: panel.w - 24, h: 46 },
        'primary',
        'day',
        () => {
          this.encounterOrigin='courtyard';
          const started = this.engine.startBondPuzzle(cid);
          if (started.ok && started.theme) {
            this.selectedPieceId = null;
            this.selectedPieceRot = 0;
            this.screen =
              started.theme === 'riverbend_boat'
                ? 'boat_game'
                : started.theme === 'mistsong_lantern'
                  ? 'memory_game'
                  : 'observe_game';
            this.save();
          }
          return 'woodKnock';
        },
        16
      );
    } else if (curAct === 3) {
      this.drawBtn(
        c,
        'bond_complete_recruit',
        illustrated.invite,
        { x: panel.x + 12, y: panel.y + panel.h - 58, w: panel.w - 24, h: 46 },
        'primary',
        'day',
        () => {
          const res = this.engine.completeBondQuest(cid);
          this.save();
          if (res.message) this.showToast(res.message);
          this.screen = 'courtyard';
          return 'stampChord';
        },
        16
      );
    } else {
      this.drawBtn(
        c,
        'bond_go_courtyard',
        `回旅人小院 · 陪${profile.name}启程主线`,
        { x: panel.x + 12, y: panel.y + panel.h - 58, w: panel.w - 24, h: 46 },
        'accent_green',
        'day',
        () => {
          this.engine.selectOrSwitchCat(cid, { requireRecruited: true });
          this.save();
          this.screen = 'courtyard';
          return 'stampChord';
        },
        13.5
      );
    }
  }

  private renderScenicTown(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    clockSec: number,
    nowMs: number
  ): void {
    const st = this.engine.state;
    const mood = st.settings.mood;
    const period = this.currentPeriod;
    const weather = this.engine.getWeatherSnapshot();
    const cfg = PERIOD_VISUALS[period];
    const lampLit = period === 'dusk' || period === 'evening' || period === 'midnight' || period === 'early_morning';
    const trip = st.activeTrip;
    const townId: DestinationTownId =
      this.scenicTownOverride ??
      (trip && trip.townId !== 'courtyard_edge' ? trip.townId : 'riverbend');
    const town = ALL_TOWN_SCENIC_SPECS[townId];
    const townCfg = OPEN_TOWNS_CONFIG[townId];
    const img = this.getTownDioramaImg(townId);

    const lamps = town.lanterns.map((l) => ({ x: l.pos.x, y: l.pos.y, r: l.radius }));
    const stage = this.drawDioramaCover(c, w, h, img, mood, lamps, clockSec, st.settings.reducedMotion, period);

    if (townId === 'riverbend') {
      drawRiverSoupSteam(c, stage.drawX, stage.drawY, stage.drawW, stage.drawH, clockSec, st.settings.reducedMotion);
    }
    if(townId==='starhill' && this.scenicFocusedSpotId==='sh_obs'){
      renderHillTelescope(this.createWorldHost(clockSec),c,w,h,this.lookingThroughScope,
        ()=>{this.lookingThroughScope=!this.lookingThroughScope;},
        ()=>{this.scenicFocusedSpotId=null;this.openEncounterByTheme('starhill_star',false);},
        ()=>{this.scenicFocusedSpotId=null;});
      return;
    }
    if(townId==='mistsong' && this.scenicFocusedSpotId==='kiln'){
      renderKiln(this.createWorldHost(clockSec),c,w,h,this.kilnStokedAt,()=>{this.kilnStokedAt=clockSec;},()=>{this.scenicFocusedSpotId=null;});
      return;
    }
    if(townId==='bambooshade' && this.scenicFocusedSpotId==='bs_rack'){
      renderPaperRack(this.createWorldHost(clockSec),c,w,h,this.rackLifted,this.rackTurnedAt,()=>{
        this.rackLifted=!this.rackLifted;this.rackTurnedAt=clockSec;
      },()=>{this.scenicFocusedSpotId=null;});
      return;
    }
    const ferry=townId==='breezeport'?this.engine.getIslandForecast():null;
    if(ferry)drawHarborFerry(c,this.brush.getAssets().visitorRowboat,stage,ferry.open,clockSec,st.settings.reducedMotion,lampLit);
    const walk = st.roaming?.active;
    const meetXiaoju = walk?.card.townId === townId;
    const preferredCat = st.activeCatId ?? 'xiaoju';
    const catId = meetXiaoju ? 'xiaoju' : walk && preferredCat === 'xiaoju'
      ? st.recruitedCatIds.find(id => id !== 'xiaoju') : preferredCat;
    const fx = stage.drawX + town.catAnchor.x * stage.drawW;
    const fy = Math.min(stage.drawY + town.catAnchor.y * stage.drawH, h - 232);
    if (catId && (!trip || meetXiaoju)) {
      const catHit = this.brush.drawRelitCat(
        c,
        catId,
        this.getPoseForMood(this.catPoseIndex, mood, period),
        fx,
        fy,
        Math.round(stage.drawW * 0.165),
        this.catBounce,
        clockSec,
        st.settings.reducedMotion,
        cfg,
        { dx: 0.4, dy: -0.9, hasLit: lampLit },
        false,
        this.getPrevPoseInfoForMood(mood, period)
      );
      this.registerBtn({
        id: meetXiaoju ? 'roam_meet_xiaoju' : 'scenic_pet_cat',
        label: meetXiaoju ? '咦，小橘也在这里' : `抚摸在${town.name}探险的${CAT_PROFILES[catId].name}`,
        rect: catHit,
        run: () => {
          this.triggerSmoothPet();
          if (meetXiaoju && walk) {
            walk.met = true;
            this.showToast(ROAM_TOWNS[townId].meeting);
            this.save();
          } else this.showToast(`${CAT_PROFILES[catId].name}蹭了蹭你的指尖，东张西望打量着${town.name}`);
          return 'ripple';
        },
      });
    }
    drawWeatherOverlay(c, w, h, weather.kind, period, clockSec, st.settings.reducedMotion);

    const titleY = Math.max(26, this.topInset > 0 ? this.topInset + 6 : 26);
    const npcPinY = titleY + 34 + 38;
    const npcPinHeight = 46;
    const safeTop = npcPinY + npcPinHeight + 4;
    const landmarkBounds = { x: 4, y: safeTop, w: w - 8, h: h - 216 - safeTop };
    for (const sp of town.spots) {
      let bx = Math.max(24, Math.min(w - 24, Math.round(stage.drawX + (sp.anchor.x + sp.pillOffset.x * 0.4) * stage.drawW)));
      let by = Math.max(158, Math.min(h - 240, Math.round(stage.drawY + (sp.anchor.y + sp.pillOffset.y * 0.5) * stage.drawH)));
      if(townId==='mistsong' && sp.id==='kiln'){
        bx=stage.drawX+stage.drawW*195/720;by=stage.drawY+stage.drawH*577/1080;
      }
      const basket=sp.id==='boat' && townId==='riverbend' && !st.otter.firstGiftClaimed;
      const width=basket?76:sp.id==='bp_pier'?86:sp.id==='bs_rack'?62:sp.id==='sh_obs'?52:44;
      const marker=placeScenicMarker(bx,by,width,landmarkBounds,this.buttons.map(b=>b.rect),basket?52:44);
      bx=marker.x+marker.w/2;
      by=marker.y+marker.h/2;
      if (ferry && sp.id === 'bp_pier') {
        const line=ferry.open?'班船在岸':'退潮歇航';
        const sub=ferry.open?ferry.islandName:ferry.nextDeparture.slice(-5)+' 开船';
        this.brush.drawBadge(c,marker,{
          materialIdx:4,tint:'#f4e6bf',tintAlpha:.94,edgeHex:'#705437',radius:4,shadow:true,
        });
        paintText(c,line,bx,by-8,14,'#385348','center',700);
        paintText(c,sub,bx,by+10,12,'#624c38','center',600);
        this.registerBtn({ id: 'scenic_spot_bp_pier', label: '潮汐码头 · '+line+' · '+sub, rect: marker, run: () => {
          this.pierLogPage = null;
          this.screen = 'island_pier';
          return 'woodKnock';
        }});
        continue;
      }
      if (basket) {
        // 竹篓放在渡船的岸边，留出底部操作区，在矮屏上也能摸到。
        const cx = bx;
        const cy = by;
        this.brush.drawNpcHead(c, 'npc_otter', cx - 14, cy - 3, 52);
        this.brush.drawCraftIcon(c, 5, cx + 15, cy + 10, 42);
        this.registerBtn({
          id: 'scenic_spot_boat',
          label: '抬起阿噗身边的竹篓，帮他装船',
          rect: { x: cx - 38, y: cy - 26, w: 76, h: 52 },
          run: () => {
            this.openEncounterByTheme('riverbend_boat', false);
            return 'woodKnock';
          },
        });
        continue;
      }
      if(townId==='mistsong' && sp.id==='kiln'){
        this.registerBtn({id:'scenic_spot_kiln',label:'去刺猬的窑口看火',rect:marker,run:()=>{
          this.kilnStokedAt=null;this.scenicFocusedSpotId='kiln';return 'woodKnock';
        }});
        continue;
      }
      if(sp.id==='sh_obs'){
        this.registerBtn({id:'scenic_spot_sh_obs',label:'走上坡顶观星台',rect:marker,run:()=>{
          this.lookingThroughScope=false;this.scenicFocusedSpotId='sh_obs';return 'lanternChime';
        }});
        this.brush.drawBadge(c,{x:bx-25,y:by-12,w:50,h:24},{materialIdx:4,tint:'#e9dfc4',tintAlpha:.93,edgeHex:'#88735a',radius:4,shadow:false});
        paintText(c,'观星台',bx,by,13,'#3e4d48','center',700);
        continue;
      }
      if(sp.id==='bs_rack'){
        this.registerBtn({id:'scenic_spot_bs_rack',label:'凑近看看晾着的竹纸',rect:marker,run:()=>{
          this.rackLifted=false;this.rackTurnedAt=-1;this.scenicFocusedSpotId='bs_rack';return 'paperTap';
        }});
        // 一只小木夹搭在纸面上，玩家也可以直接点整张纸。
        c.save();c.translate(bx,by-12);c.rotate(-.16);
        c.fillStyle='#8b6137';c.fillRect(-3,-5,7,17);c.fillStyle='#d8b380';c.fillRect(-3,-5,5,15);
        c.fillStyle='#696d57';c.fillRect(-3,2,7,2);c.restore();
        continue;
      }
      const focused = this.scenicFocusedSpotId === sp.id;
      c.save();
      c.fillStyle = focused ? '#c84b31' : 'rgba(255, 250, 238, 0.94)';
      c.beginPath();
      c.arc(bx, by, focused ? 7 : 5.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = focused ? '#fff8eb' : sp.dotColor;
      c.beginPath();
      c.arc(bx, by, 2.8, 0, Math.PI * 2);
      c.fill();
      c.restore();

      this.registerBtn({
        id: `scenic_spot_${sp.id}`,
        label: `查看地标${sp.trackLabel}`,
        rect: { x: bx - 22, y: by - 22, w: 44, h: 44 },
        run: () => {
          if (townId === 'breezeport') this.showToast(sp.note);
          else this.scenicFocusedSpotId = this.scenicFocusedSpotId === sp.id ? null : sp.id;
          return sp.sound;
        },
      });
    }

    const padX = w < 350 ? 10 : 14;
    const isHot = st.world.marketHotTownId === townId;
    paintText(c, `${town.name}${isHot ? ' · 今日热市×1.8' : ''}`, padX, titleY, 20, cfg.topInk, 'left', 700, true);
    paintText(c, mealStatus(st.world.fieldwork) || `${town.subtitles[mood]} · ${townCfg.gatherSpotName}`, padX, titleY + 23, 11.5, cfg.subInk, 'left', 500);

    // 顶部右侧胶囊：精力 / 钱币 / 帆布包，点精力不足可随时看激励茶叶回神
    const maxSta = this.engine.getMaxStamina();
    const usedBag = this.engine.getUsedBagSlots();
    const maxBag = this.engine.getMaxBagSlots();
    const hudPillW = Math.min(w - padX * 2, 336);
    const hudPill: Rect = { x: padX, y: titleY + 34, w: hudPillW, h: 30 };
    this.brush.drawBadge(c, hudPill, {
      materialIdx: 6,
      tint: cfg.hudBaseHex,
      tintAlpha: 0.88,
      edgeHex: cfg.hudEdgeHex,
      radius: 15,
    });
    paintText(
      c,
      `⚡精力 ${st.world.stamina}/${maxSta}   💰${st.world.coins}   🎒${usedBag}/${maxBag}`,
      hudPill.x + 12,
      hudPill.y + 15,
      11.5,
      cfg.hudInk,
      'left',
      600
    );

    // 本镇两位常驻动物街坊立牌（毛毡头像 + 名字头衔 + 未初聊/可交委托角标，点开即可聊天、套食谱、投喂、领礼）
    const townNpcs = TOWN_NPCS_BY_ID[townId];
    const npcPinGap = 8;
    const npcPinW = Math.floor((w - padX * 2 - npcPinGap) / 2);
    const todayKey = toBeijingDayKey(nowMs);
    townNpcs.forEach((npcSpec, idx) => {
      const nRec = this.engine.getNpcBond(npcSpec.id);
      const readyQuestIndex = npcSpec.linkedSideQuestIds.findIndex((qid) => {
        if (st.world.completedSideQuests.includes(qid)) return false;
        const sq = SIDE_QUESTS_CATALOG.find((s) => s.id === qid);
        return Boolean(sq && sq.requires.every((r) => this.engine.getItemQty(r.itemId) >= r.qty));
      });
      const hasReadyQuest = readyQuestIndex >= 0;
      const firstChatAvail = nRec.talkedDayKey !== todayKey;
      const promise = ROAM_TOWNS[townId].host === npcSpec.id
        ? st.roaming?.cards.find(card => card.townId === townId && (!card.claimed || card.parcelQty > 0)) : undefined;
      const highlight = hasReadyQuest || firstChatAvail || !!promise;
      const pr: Rect = {
        x: padX + idx * (npcPinW + npcPinGap),
        y: npcPinY,
        w: npcPinW,
        h: npcPinHeight,
      };
      this.brush.drawBadge(c, pr, {
        materialIdx: 6,
        tint: hasReadyQuest ? '#fff2d2' : '#fbf4e4',
        tintAlpha: 0.94,
        edgeHex: hasReadyQuest ? '#c84b31' : cfg.hudEdgeHex,
        stitchHex: 'rgba(154, 130, 96, 0.4)',
        radius: 14,
        pressed: this.pressedId === `town_npc_${npcSpec.id}`,
      });
      this.brush.drawNpcHead(c, npcSpec.id, pr.x + 22, pr.y + 23, 30);
      paintText(
        c,
        `${npcSpec.name}${highlight ? '✦' : ''}`,
        pr.x + 40,
        pr.y + 16,
        w < 350 ? 11 : 12,
        hasReadyQuest ? '#b84227' : '#1e4637',
        'left',
        700
      );
      paintText(
        c,
        promise ? '给你留了礼物' : hasReadyQuest ? '可交委托' : `${npcSpec.title.slice(0, 4)} · ♥${nRec.affinity}`,
        pr.x + 40,
        pr.y + 32,
        w < 350 ? 9.5 : 10,
        '#6a5d4b',
        'left',
        500
      );
      this.registerBtn({
        id: `town_npc_${npcSpec.id}`,
        label: `拜访${npcSpec.title}${npcSpec.name}`,
        rect: pr,
        run: () => {
          this.bakeryCounter=npcSpec.id==='npc_rabbit' && !hasReadyQuest && !promise ? {picking:false,page:0} : null;
          this.activeNpcId = npcSpec.id;
          this.npcQuestPage = Math.max(0,readyQuestIndex);
          this.npcModalTab = hasReadyQuest ? 'quest' : 'chat';
          this.npcGiftPage = 0;
          this.worldModalReturnScreen = 'town_scenic';
          this.roamCardId = promise?.id ?? null;
          this.roamFavor = {playing: false, choice: null};
          this.screen = promise ? 'roam_promise' : 'npc_modal';
          return 'paperTap';
        },
      });
    });

    const activeSpot = town.spots.find((s) => s.id === this.scenicFocusedSpotId);
    if (activeSpot) {
      const cw = Math.min(w - 24, 300);
      const lines = wrapChineseLines(c, `${activeSpot.trackLabel}：${activeSpot.note}`, cw - 24, 12.5);
      const ch = 26 + lines.length * 18;
      const cr: Rect = { x: Math.round((w - cw) / 2), y: npcPinY + 52, w: cw, h: ch };
      this.brush.drawBadge(c, cr, {
        materialIdx: 6,
        tint: '#fbf5e8',
        tintAlpha: 0.92,
        edgeHex: '#bfa885',
        stitchHex: 'rgba(154, 130, 96, 0.45)',
        radius: 8,
        cutCorner: true,
      });
      lines.forEach((ln, i) => paintText(c, ln, cr.x + 12, cr.y + 18 + i * 18, 12.5, '#263e38', 'left', 400));
    }

    // 自由探索 4 动作交互区（位于底部 5 键上方，零等待即时反馈）
    const navY = h - 14 - 46;
    const actionGap = 6;
    const row2Y = navY - 8 - 44;
    const row1Y = row2Y - 6 - 44;
    const halfActionW = Math.floor((w - padX * 2 - actionGap) / 2);
    const reqTool = TOOLS_CATALOG[townCfg.secretSpot.requiredTool];
    const hasSecretTool = this.engine.hasTool(townCfg.secretSpot.requiredTool);
    const hasSideAvailable = SIDE_QUESTS_CATALOG.some(
      (sq) => sq.townId === townId && !st.world.completedSideQuests.includes(sq.id)
    );

    // 若体力快见底，高亮一条“回神茶补给”在最上方；否则如果本镇有奇遇/熟人小游戏，显示入口按钮
    const encounterTheme =
      townId === 'riverbend'
        ? 'riverbend_boat'
        : townId === 'mistsong'
          ? 'mistsong_lantern'
          : townId === 'starhill'
            ? 'starhill_star'
            : null;
    if (st.world.stamina < 6 && this.engine.canOfferAd('stamina_tea').available) {
      this.drawBtn(
        c,
        'ad_town_stamina_tea',
        '🎬 精力告急 · 喝碗特制回神草本茶（满精+40）',
        { x: padX, y: row1Y - 50, w: w - padX * 2, h: 44 },
        'primary',
        mood,
        () => {
          this.triggerRewardedAd('stamina_tea');
          return 'lanternChime';
        },
        11.5
      );
    } else if (encounterTheme) {
      const encLabel =
        encounterTheme === 'riverbend_boat'
          ? st.otter.firstGiftClaimed ? '陪阿噗再装一船' : '阿噗招手：「帮我抬一下这只竹篓？」'
          : encounterTheme === 'mistsong_lantern'
            ? '陪灯影挂一排花灯'
            : '陪星枝到坡上认星';
      this.drawBtn(
        c,
        'meet_otter_play',
        encLabel,
        { x: padX, y: row1Y - 50, w: w - padX * 2, h: 44 },
        'accent_green',
        mood,
        () => {
          this.openEncounterByTheme(encounterTheme, false);
          return 'woodKnock';
        },
        11.5
      );
    }

    const gatherFirstId = townCfg.gatherPool[0]?.itemId;
    const gatherFirstName = gatherFirstId ? ITEMS_CATALOG[gatherFirstId]?.name ?? '特产' : '特产';
    const expCost=this.engine.getExpeditionStaminaCost();
    this.drawBtn(
      c,
      'town_expedition_btn',
      `🧭 探险寻宝带故事 (-${expCost}⚡)`,
      { x: padX, y: row1Y, w: halfActionW, h: 44 },
      'primary',
      mood,
      () => {
        const res = this.engine.goTownExpedition(townId);
        this.save();
        if (res.ok) {
          this.scenicTownOverride = townId;
          this.expeditionPage=0;
          this.screen = 'expedition_modal';
          return 'stampChord';
        }
        if (res.message) this.showToast(res.message);
        return 'woodKnock';
      },
      w < 350 ? 10.5 : 11.5
    );

    this.drawBtn(
      c,
      'town_fish_btn',
      `🎣 ${townCfg.fishingSpotName} (-1⚡)`,
      { x: padX + halfActionW + actionGap, y: row1Y, w: halfActionW, h: 44 },
      'accent_green',
      mood,
      () => {
        this.scenicTownOverride = townId;
        this.fishingSlip = {title:'', detail:''};
        this.screen = 'fishing_modal';
        return 'ripple';
      },
      w < 350 ? 10.5 : 11.5
    );

    const thirdActionW = Math.floor((w - padX * 2 - actionGap * 2) / 3);
    const gatherShort = gatherFirstId === 'sea_kelp' ? '黑海带' : gatherFirstName;
    this.drawBtn(
      c,
      'town_gather_btn',
      `🌿 采${gatherShort}`,
      { x: padX, y: row2Y, w: thirdActionW, h: 44 },
      'secondary',
      mood,
      () => {
        const res = this.engine.gatherInTown(townId);
        this.save();
        if (res.message) this.showToast(res.message);
        return res.ok ? 'stampChord' : 'woodKnock';
      },
      w < 350 ? 10.5 : 11.5
    );

    const secShort = hasSecretTool
      ? townCfg.secretSpot.name
      : '需' + (reqTool.id === 'lantern' ? '防风灯笼' : reqTool.name);
    this.drawBtn(
      c,
      'town_secret_btn',
      hasSecretTool ? `🔍 ${secShort}` : `🔒 ${secShort}`,
      { x: padX + thirdActionW + actionGap, y: row2Y, w: thirdActionW, h: 44 },
      hasSecretTool ? 'secondary' : 'ghost',
      mood,
      () => {
        const res = this.engine.exploreTownSecret(townId);
        this.save();
        if (res.message) this.showToast(res.message);
        return res.ok ? 'stampChord' : 'woodKnock';
      },
      w < 350 ? 10.5 : 11.5
    );

    this.drawBtn(
      c,
      'town_shop_btn',
      isHot ? '🏮 集市×1.8' : '🏮 集市',
      { x: padX + (thirdActionW + actionGap) * 2, y: row2Y, w: thirdActionW, h: 44 },
      isHot ? 'accent_green' : 'secondary',
      mood,
      () => {
        this.scenicTownOverride = townId;
        this.shopTab = 'buy';
        this.shopPage = 0;
        this.screen = 'town_shop_modal';
        return 'paperTap';
      },
      w < 350 ? 10.5 : 11.5
    );

    // 底部 5 枚无缝切换导航（完全取消离线卡钟，直接进世界、换镇、看背包与支线）
    const navGap = w < 350 ? 5 : 6;
    const navW = Math.floor((w - padX * 2 - navGap * 4) / 5);
    const navFs = w < 350 ? 11 : 12;

    this.drawBtn(
      c,
      'back_to_courtyard',
      '← 小院',
      { x: padX, y: navY, w: navW, h: 46 },
      'secondary',
      mood,
      () => {
        this.screen = 'courtyard';
        return 'paperTap';
      },
      navFs
    );

    this.drawBtn(
      c,
      'scenic_to_map',
      '换镇',
      { x: padX + (navW + navGap), y: navY, w: navW, h: 46 },
      'secondary',
      mood,
      () => {
        this.mapCardBack=false;
        this.mapSelectedTownId = townId;
        this.screen = 'world_map';
        return 'paperTap';
      },
      navFs
    );

    this.drawBtn(
      c,
      'scenic_to_bag',
      '背包',
      { x: padX + (navW + navGap) * 2, y: navY, w: navW, h: 46 },
      'secondary',
      mood,
      () => {
        this.worldModalReturnScreen = 'town_scenic';
        this.screen = 'backpack_modal';
        return 'paperTap';
      },
      navFs
    );

    this.drawBtn(
      c,
      'scenic_to_quest',
      hasSideAvailable ? '委托✦' : '委托',
      { x: padX + (navW + navGap) * 3, y: navY, w: navW, h: 46 },
      hasSideAvailable ? 'accent_green' : 'secondary',
      mood,
      () => {
        this.questPage = 0;
        this.questTab = 'side';
        this.worldModalReturnScreen = 'town_scenic';
        this.screen = 'quest_modal';
        return 'paperTap';
      },
      navFs
    );

    this.drawBtn(
      c,
      'scenic_open_weather',
      `${getWeatherIcon(weather.kind)}${Math.round(weather.tempC)}°`,
      { x: padX + (navW + navGap) * 4, y: navY, w: navW, h: 46 },
      'secondary',
      mood,
      () => {
        this.weatherReturnScreen = 'town_scenic';
        this.screen = 'weather_modal';
        return 'paperTap';
      },
      navFs
    );
    const obstacles = this.buttons.map((button) => button.rect);
    renderFieldSecrets(this.createWorldHost(clockSec), c, townId, w, safeTop, row1Y - 54,
      stage, obstacles, clockSec);
  }

  // ==================== 通用信纸弹窗外框 ====================

  private drawModalSheet(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    desiredH: number,
    title: string,
    closeId: string | null,
    onClose?: () => void
  ): Rect {
    c.fillStyle = 'rgba(16, 20, 24, 0.52)';
    c.fillRect(0, 0, w, h);

    const padX = w < 350 ? 10 : 16;
    const minTop = Math.max(12, this.topInset);
    const mw = Math.min(w - padX * 2, 392);
    const mh = Math.min(h - minTop - 12, desiredH);
    const mx = Math.round((w - mw) / 2);
    const my = Math.max(minTop, Math.round((h - mh) / 2));
    const r: Rect = { x: mx, y: my, w: mw, h: mh };

    this.brush.drawBadge(c, r, {
      materialIdx: 6,
      tint: '#fbf5e8',
      tintAlpha: 0.90,
      edgeHex: '#bca582',
      stitchHex: 'rgba(154, 130, 96, 0.45)',
      radius: 12,
      cutCorner: true,
    });

    paintText(c, title, mx + 16, my + 28, w < 350 ? 15 : 16.5, '#1e4637', 'left', 700, true);

    if (closeId && onClose) {
      this.drawBtn(
        c,
        closeId,
        '关闭',
        { x: mx + mw - 56, y: my + 8, w: 48, h: 44 },
        'ghost',
        'day',
        () => {
          onClose();
          return 'paperTap';
        },
        12
      );
    }
    return r;
  }

  // ==================== 3. 实物行囊台与六镇出发模态窗 ====================

  private renderBagModal(c: CanvasRenderingContext2D, w: number, h: number, clockSec: number): void {
    const st = this.engine.state;
    const catId = st.activeCatId ?? 'xiaoju';
    const isPrologue = !st.tutorialDone;
    const compact = h < 620;
    const brothOffer = !isPrologue && (this.engine.canOfferAd('bag_broth').available || st.ads.nextTripBrothPrepared);
    const town = WORLD_TOWNS_MAP.find(entry => entry.id === this.soloTown);
    renderBentoDoorstep(c, this.brush, w, h, {
      pressedId: this.pressedId,
      cat: catId, packed: this.riceballPacked ? this.draftBento : null,
      town: town?.name ?? '让它选去处', time: isPrologue ? '约 90 秒回来' : this.draftDuration + ' 小时后回来',
      charmIcon: this.draftCharm ? CHARM_CATALOG[this.draftCharm].craftIconIndex : null,
      period: this.currentPeriod, weather: this.engine.getWeatherSnapshot().kind,
      lift: this.riceLift, departure: this.departingTime === null ? null : Math.min(1, this.departingTime / SENDOFF_SECONDS),
      reduced: st.settings.reducedMotion, topInset: this.topInset, clock: clockSec,
      add: btn => { if (!this.bagTagOpen) this.registerBtn(btn); },
      choose: food => {
        if (this.riceballPacked && this.draftBento === food) return;
        this.draftBento = food;
        this.riceballPacked = true;
        this.riceLift = 1;
      },
      remove: () => { this.riceballPacked = false; },
      route: () => { this.bagTagOpen = true; },
      close: () => { this.syncBagDraft(); this.screen = 'courtyard'; },
      send: () => {
        if (!this.riceballPacked || this.departingTime !== null) return null;
        const r = this.engine.startTrip({solo: true, bentoId: this.draftBento,
          charmId: this.draftCharm, townId: this.soloTown, durationHours: this.draftDuration});
        if (!r.ok) { if (r.message) this.showToast(r.message); return 'paperTap'; }
        this.departingTime = 0;
        this.riceballPacked = false;
        this.soloTown = undefined;
        this.save();
        return 'stampChord';
      },
    });
    if (!this.bagTagOpen) return;
    const box = this.drawModalSheet(c, w, h, Math.min(h - 14, isPrologue ? 362 : brothOffer ? 482 : 438),
      '行李签', 'bag_tag_done', () => { this.bagTagOpen = false; });
    let y = box.y + 56;
    paintText(c, '再带一样随身小物', box.x + 16, y, 12, '#595347', 'left', 600);
    y += compact ? 11 : 14;
    const thirdW = Math.floor((box.w - 44) / 3);
    (['umbrella', 'notebook', 'kite'] as CharmId[]).forEach((cid, i) => {
      const sel = this.draftCharm === cid;
      const spec = CHARM_CATALOG[cid];
      const cr: Rect = { x: box.x + 16 + i * (thirdW + 6), y, w: thirdW, h: compact ? 48 : 54 };
      this.brush.drawBadge(c, cr, {
        materialIdx: sel ? 2 : 4,
        tint: sel ? '#1e503e' : '#eadec9',
        tintAlpha: sel ? 0.88 : 0.86,
        edgeHex: sel ? '#123326' : '#bda887',
        stitchHex: sel ? 'rgba(240, 232, 214, 0.45)' : 'rgba(136, 118, 92, 0.38)',
        radius: 12,
        pressed: this.pressedId === `bag_charm_${cid}`,
      });
      this.brush.drawCraftIcon(c, spec.craftIconIndex, cr.x + cr.w / 2, cr.y + 17, 26);
      paintText(
        c,
        (sel ? '✓ ' : '') + spec.name,
        cr.x + cr.w / 2,
        cr.y + (compact ? 38 : 43),
        11,
        sel ? '#fffaf0' : '#323830',
        'center',
        sel ? 700 : 600
      );
      this.registerBtn({
        id: `bag_charm_${cid}`,
        label: `携带${spec.name}`,
        rect: cr,
        run: () => {
          this.draftCharm = cid;
          return 'paperTap';
        },
      });
    });

    y += compact ? 64 : 70;
    const nextMainline = this.engine.getNextMainlineTarget(catId);
    paintText(c, this.soloTown ? '捎句话指定去处 · 再点同一镇可让猫选' : '让猫自己选 · 想见谁就点一个镇', box.x + 16, y, 12, '#595347', 'left', 600);
    y += compact ? 11 : 14;
    WORLD_TOWNS_MAP.forEach((town, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const sel = this.soloTown === town.id;
      const isBm = nextMainline?.townId === town.id;
      const shortName = town.name.replace('镇', '').replace('港', '');
      const lbl = `${sel ? '✓' : ''}${shortName}${isBm ? '✦' : ''}`;
      this.drawBtn(
        c,
        `bag_town_${town.id}`,
        lbl,
        { x: box.x + 16 + col * (thirdW + 6), y: y + row * (compact ? 47 : 50), w: thirdW, h: 44 },
        sel ? 'accent_green' : 'ghost',
        'day',
        () => {
          this.soloTown = sel ? undefined : town.id;
          return 'paperTap';
        },
        11.5
      );
    });

    y += compact ? 100 : 108;
    if (isPrologue) {
      paintText(c, '第一次独行约 90 秒，半路会捎来第一封短笺。', box.x + 16, y + 16, w < 350 ? 11 : 12, '#595347', 'left', 500);
    } else {
      paintText(c, '想让它逛多久？', box.x + 16, y, 12, '#595347', 'left', 600);
      y += compact ? 11 : 14;
      ([
        [2, '2h · 20纸'],
        [6, '6h · 60纸'],
        [10, '10h · 100纸'],
      ] as const).forEach(([hrs, lbl], i) => {
        const sel = this.draftDuration === hrs;
        this.drawBtn(
          c,
          `bag_dur_${hrs}`,
          (sel ? '✓ ' : '') + lbl,
          { x: box.x + 16 + i * (thirdW + 6), y, w: thirdW, h: 44 },
          sel ? 'accent_green' : 'ghost',
          'day',
          () => {
            this.draftDuration = hrs;
            return 'paperTap';
          },
          11.5
        );
      });

    }

    if (brothOffer) {
      const brothY = y + (compact ? 50 : 54);
      const prepared = st.ads.nextTripBrothPrepared;
      this.drawBtn(
        c,
        'ad_bag_broth',
        prepared
          ? '✓ 已备好特制鲜鱼暖汤 · 归来彩纸额外加赠'
          : '🎬 加带特制鲜鱼暖汤（彩纸+50% · 必遇朋友）',
        { x: box.x + 16, y: brothY, w: box.w - 32, h: 44 },
        prepared ? 'accent_green' : 'secondary',
        'day',
        () => {
          if (prepared) {
            this.showToast('鲜鱼暖汤已经稳稳装进保温罐里啦');
            return 'paperTap';
          }
          this.triggerRewardedAd('bag_broth');
          return 'stampChord';
        },
        w < 350 ? 11 : 12
      );
    }

  }

  // ==================== 4. 归家来信与双选回信模态窗 ====================

  private renderMidpointLetter(c: CanvasRenderingContext2D, w: number, h: number): void {
    const trip = this.engine.state.activeTrip;
    if (!trip) {
      this.screen = 'courtyard';
      return;
    }
    const name = CAT_PROFILES[trip.catId].name;
    const town = WORLD_TOWNS_MAP.find(entry => entry.id === trip.townId);
    const from = town?.name ?? '村口';
    const theme = town && FRIENDS_CATALOG[town.friendId]?.minigameTheme;
    const invite = theme && trip.encounterOffered;
    const assets = this.brush.getAssets();
    const image = town ? this.getTownDioramaImg(town.id) : assets.courtyardDiorama;
    const sheetW = Math.min(w - 40, 367);
    const x = (w-sheetW)/2;
    const margin = 19;
    const font = w < 350 ? 18 : 20;
    const note = trip.midpointNote.replace(/^「(.*)」$/u,'$1');
    const sentences = note.match(/[^。！？]+[。！？]?/gu) ?? [note];
    const lines = sentences.flatMap(sentence => wrapChineseLines(c, sentence, sheetW-2*margin-font, font));
    const lineH = font + 9;
    const imageH = Math.min(h*.21, 152);
    const sheetH = 22 + imageH + 52 + lines.length*lineH + 37 + (invite ? 62 : 8);
    const top = Math.max(this.topInset+12, (h-sheetH-66)*.53);
    const foldY = top+imageH+50;
    const signY = foldY+22+lines.length*lineH+7;
    // 一张对折的镇景明信片。折痕始终在正文上面，落款跟随实际行数。
    c.fillStyle = 'rgba(41,32,23,.32)';
    c.fillRect(0,0,w,h);
    c.save();
    c.translate(x+sheetW/2,top+sheetH/2);
    c.rotate(-.027);
    c.fillStyle='#bca37e';
    c.fillRect(-sheetW/2+2,-sheetH/2+4,sheetW,sheetH);
    c.restore();
    c.fillStyle='#f9efd9';
    c.fillRect(x,top,sheetW,sheetH);
    const picW = sheetW-24;
    if (image) {
      const scale = Math.max(picW/image.width,imageH/image.height);
      const sw = picW/scale, sh = imageH/scale;
      c.drawImage(image,(image.width-sw)/2,(image.height-sh)*.59,sw,sh,x+12,top+12,picW,imageH);
    }
    paintText(c,`寄自${from}`,x+margin,top+imageH+31,15,'#71533d','left',600);
    c.fillStyle='#d3c1a4';
    c.fillRect(x,foldY,sheetW,1);
    c.fillStyle='#fff8eb';
    c.fillRect(x,foldY+1,sheetW,2);
    lines.forEach((line,i)=>paintText(c,line,x+margin,foldY+27+i*lineH,font,'#3c342d','left',500));
    paintText(c,name,x+sheetW-margin,signY,17,'#684e3c','right',600);
    if (invite && theme) {
      const place = {riverbend_boat:'去渡口帮忙装船',mistsong_lantern:'去灯铺挂灯',starhill_star:'去观星台看星星'}[theme];
      this.drawBtn(c,'accept_midpoint_invite',place,{x:x+margin,y:signY+18,w:sheetW-2*margin,h:44},'accent_green','day',()=>{
        this.openEncounterByTheme(theme,false);
        return 'woodKnock';
      },16);
    }
    this.drawBtn(c,'close_midpoint','把信折好',{x:w/2-65,y:top+sheetH+12,w:130,h:46},'ghost','day',()=>{
      this.screen='courtyard';
      return 'paperTap';
    },16);
  }

  private renderLetterModal(c: CanvasRenderingContext2D, w: number, h: number, clockSec: number): void {
    const tripId = this.viewingTripId ?? this.engine.state.historyTrips[0]?.tripId;
    const view = tripId ? this.engine.getLetterView(tripId) : null;
    if (!view) {
      this.screen = 'courtyard';
      return;
    }

    const inset = Math.max(12, this.topInset);
    const paperW = Math.min(w - 24, 402);
    const paperH = Math.min(h - inset - 14, 592);
    const x = (w - paperW) / 2;
    const y = Math.max(inset, (h - paperH) / 2);
    const margin = paperW < 310 ? 20 : 26;
    const left = x + margin;
    const innerW = paperW - margin * 2;
    const right = left + innerW;
    const bottom = y + paperH - 12;
    const ink = '#362f26';
    const rust = '#844228';
    const name = CAT_PROFILES[view.catId].name;
    const trip = this.engine.state.historyTrips.find(entry => entry.tripId === tripId);
    const town = WORLD_TOWNS_MAP.find(entry => entry.id === trip?.townId)?.name ?? '村口';
    const button = (id: string, label: string, rect: Rect, run: UiButton['run'], filled = false) => {
      if (filled || this.pressedId === id) {
        c.fillStyle = this.pressedId === id ? '#5c382a' : rust;
        c.fillRect(rect.x, rect.y + 3, rect.w, rect.h - 6);
      }
      const lines = wrapChineseLines(c, label, rect.w - 6, 16);
      lines.forEach((line, i) => paintText(c, line, rect.x + rect.w / 2,
        rect.y + rect.h / 2 + (i - (lines.length - 1) / 2) * 20, 16,
        filled || this.pressedId === id ? '#fff9ea' : rust, 'center', 600));
      this.registerBtn({ id, label, rect, run });
    };
    const assets = this.brush.getAssets();
    paintDoorstep(c, w, h, assets.feltDoorstep ?? assets.courtyardDiorama);
    const light = () => lightDoorstep(c, w, h, this.currentPeriod, this.engine.getWeatherSnapshot().kind,
      clockSec, this.engine.state.settings.reducedMotion);
    if (this.letterPage < 0) {
      const ew = Math.min(w * .83, h * .55, 342);
      const eh = ew * .66;
      const cx = w * .51, cy = h * .65;
      this.brush.drawRelitCat(c, view.catId, 0, w * .59, cy - eh * .38,
        Math.min(w * .52, h * .26), 0, clockSec, this.engine.state.settings.reducedMotion,
        MOOD_VISUALS.day, {dx: -.5, dy: -.8, hasLit: false});
      c.save();
      c.translate(cx, cy + (this.pressedId === 'letter_unseal' ? 2 : 0));
      c.rotate(-.078);
      c.fillStyle = 'rgba(54,32,18,.28)';
      c.fillRect(-ew / 2 + 3, -eh / 2 + 5, ew, eh);
      if (assets.letterEnvelope) c.drawImage(assets.letterEnvelope, -ew / 2, -eh / 2, ew, eh);
      else {
        c.fillStyle = '#e6c597';
        c.fillRect(-ew / 2, -eh / 2, ew, eh);
        this.brush.drawPawStamp(c, 0, 0, .85);
      }
      paintText(c, '喵村 · 家里收', -ew * .36, -eh * .30, 20, ink, 'left', 600, true);
      paintText(c, town + '　' + name, ew * .40, eh * .31, 16, ink, 'right', 500, true);
      c.restore();
      light();
      this.registerBtn({id: 'letter_unseal', label: '拆开' + name + '的信',
        rect: {x: cx - ew * .49, y: cy - eh * .45, w: ew * .98, h: eh * .90},
        run: () => { this.letterPage = 0; this.stampAnim = 1; return 'paperTap'; }});
      return;
    }
    light();
    const rule = (at: number) => {
      c.fillStyle = '#d5c5ae';
      c.fillRect(left, at, innerW, 1);
    };
    const head = y + 10;
    const title = view.title.split(' · ').at(-1) ?? view.title;
    const lineH = 29;
    const bodyLines = wrapChineseLines(c, view.body, innerW - 12, 18);
    const titleY = head + 70;
    const photoY = titleY + 30;
    const photoH = Math.max(0, Math.min(196, Math.round(paperH * .28),
      bottom - 120 - photoY - Math.min(bodyLines.length, 4) * lineH));
    const bodyY = photoY + (photoH >= 62 ? photoH + 27 : 4);
    const pageSize = (start: number, end: number) => Math.max(1, Math.floor((end - start) / lineH));
    const frontSize = pageSize(bodyY, bottom - 107);
    const frontPages = Math.ceil(bodyLines.length / frontSize);
    const illustration=view.illustrationId && ILLUSTRATIONS[view.illustrationId];
    const photoTitle=illustration ? illustration.title.split(' · ').at(-1) : ALL_PHOTOS[view.photoId]?.title;
    const reply = view.replyOptions?.find(option => option.id === view.selectedReplyId);
    const notes = [photoTitle && '随信的照片：《' + photoTitle + '》', view.bentoNote, view.extraItemNote, view.charmPostscript,
      reply && `你回给${name}：${reply.label}`]
      .filter((note): note is string => Boolean(note))
      .flatMap(note => [...wrapChineseLines(c, note, innerW - 12, 18), '']);
    const titleLines = wrapChineseLines(c, title, innerW - 9, 21);
    const backY = head + 112 + (titleLines.length - 1) * 28;
    const backSize = pageSize(backY, bottom - 113);
    const backPages = Math.max(1, Math.ceil(Math.max(0, notes.length - 1) / backSize));
    const last = frontPages + backPages - 1;
    const page = Math.min(this.letterPage, last);
    const front = page < frontPages;
    const rise = this.engine.state.settings.reducedMotion ? 0 : Math.round(this.stampAnim ** 2 * 16);
    const sheetY = front ? bodyY - 46 + rise : y;
    c.fillStyle = '#d1b994';
    c.fillRect(x + 3, sheetY + 4, paperW, bottom + 12 - sheetY);
    const stock = c.createLinearGradient(x, 0, right, 0);
    stock.addColorStop(0, '#f5e8cc');
    stock.addColorStop(.47, '#fff8e8');
    stock.addColorStop(.51, '#f7edd7');
    stock.addColorStop(.55, '#fff8e8');
    stock.addColorStop(1, '#fcf2dd');
    c.fillStyle = stock;
    c.fillRect(x, sheetY, paperW, bottom + 12 - sheetY);
    const closeRect = {x: right - 48, y: head, w: 48, h: 44};
    if (front) {
      c.fillStyle = '#f8ecd4';
      c.fillRect(closeRect.x, head + 6, closeRect.w, 32);
    } else paintText(c, town + '寄来', left, head + 22, 15, rust, 'left', 600);
    button('close_letter_modal', '合上', closeRect, () => {
      this.screen = this.letterFromAlbum ? 'album_modal' : 'courtyard';
      return 'paperTap';
    });
    const move = (to: number): SoundCue => { this.letterPage = to; return 'paperTap'; };
    if (front) {
      if (photoH >= 62) {
        const pr = {x: left + 10, y: photoY - 40 + rise, w: innerW - 28, h: photoH};
        c.save();
        c.translate(pr.x + pr.w / 2, pr.y + pr.h / 2);
        c.rotate(-0.062);
        c.fillStyle = '#dbd0bb';
        c.fillRect(-pr.w / 2 - 3, -pr.h / 2 - 2, pr.w + 8, pr.h + 9);
        c.fillStyle = '#fffdf5';
        c.fillRect(-pr.w / 2 - 5, -pr.h / 2 - 5, pr.w + 10, pr.h + 22);
        this.brush.drawPhotoOrIllust(c, {x: -pr.w / 2, y: -pr.h / 2, w: pr.w, h: pr.h}, view.photoId, view.illustrationId, true);
        c.restore();
      }
      paintText(c, page === 0 ? '家里：' : name+'的续页', left, bodyY + rise - 4, 19, ink, 'left', 600, true);
      const lines = bodyLines.slice(page * frontSize, (page + 1) * frontSize);
      lines.forEach((line, i) => paintText(c, line, left, bodyY + 26 + rise + i * lineH, 18, ink, 'left', 400));
      if (page === frontPages - 1) {
        const signY = bodyY + 28 + rise + lines.length * lineH;
        paintText(c, name, right - 26, signY, 17, ink, 'right', 600, true);
        this.brush.drawPawStamp(c, right - 10, signY, .58);
      }
    } else {
      titleLines.forEach((line, i) => paintText(c, line, left, titleY + i * 28, 21, ink, 'left', 600, true));
      const start = (page - frontPages) * backSize;
      notes.slice(start, start + backSize).forEach((line, i) =>
        paintText(c, line, left, backY + i * lineH, 18, ink, 'left', 400));
    }

    if (page < last) {
      if (page > 0) button('letter_prev', '上一页', {x: left, y: bottom - 45, w: 80, h: 45}, () => move(page - 1));
      button('letter_next', page === frontPages - 1 ? '翻看信背' : '下一页',
        {x: right - 104, y: bottom - 45, w: 104, h: 45}, () => move(page + 1));
      c.fillStyle = '#d6be95';
      c.beginPath();
      c.moveTo(x + paperW - 18, bottom + 12);
      c.lineTo(x + paperW, bottom - 7);
      c.lineTo(x + paperW - 2, bottom + 10);
      c.fill();
      return;
    }
    button('letter_prev', '上一页', {x: right - 126, y: head, w: 74, h: 44}, () => move(page - 1));
    rule(bottom - 100);
    if (view.replyOptions && !view.selectedReplyId) {
      view.replyOptions.forEach((opt, i) => {
        button('letter_reply_' + i, '回：' + opt.label, {x: left, y: bottom - 96 + i * 49, w: innerW, h: 46}, () => {
          const res = this.engine.replyToLetter(view.tripId, opt.id);
          if(res.ok)this.letterPage=Number.MAX_SAFE_INTEGER;
          this.stampAnim = 1;
          this.save();
          if (!res.ok && res.message) this.showToast(res.message);
          return 'stampChord';
        });
      });
    } else {
      if (view.encounterAvailable && view.encounterTheme) {
        const theme = view.encounterTheme;
        const label = theme === 'riverbend_boat' ? '去帮水獭装船' : theme === 'mistsong_lantern' ? '去和狐狸挂灯' : '去和小鹿观星';
        button('letter_open_boat', label, {x: left, y: bottom - 96, w: innerW, h: 46}, () => {
          this.openEncounterByTheme(theme, true);
          return 'woodKnock';
        });
      }
      button('letter_finish_back', this.letterFromAlbum ? '收回旅行册' : '收好信，回小院', {x: left, y: bottom - 47, w: innerW, h: 46}, () => {
        this.screen = this.letterFromAlbum ? 'album_modal' : 'courtyard';
        return 'paperTap';
      }, true);
    }
  }
  // ==================== 5. 水獭装船 4×4 实物摆放小游戏 ====================

  private renderBoatGameScreen(c: CanvasRenderingContext2D, w: number, h: number, clockSec: number): void {
    const st = this.engine.state;
    const att = st.activeAttempt ?? this.engine.openOrResumeBoatGame({ isReplay: true });
    const puzzle = this.engine.getPuzzleById(att.puzzleId);

    this.drawDioramaCover(
      c,
      w,
      h,
      this.brush.getAssets().riverbendDiorama,
      'day',
      [],
      clockSec,
      true
    );
    c.fillStyle = 'rgba(22, 34, 38, 0.62)';
    c.fillRect(0, 0, w, h);

    if(att.submitted && att.won){
      const assets=this.brush.getAssets();
      const motion=this.boatLaunch?.id===att.attemptId && !st.settings.reducedMotion
        ? Math.max(0,Math.min(1,(clockSec-this.boatLaunch.time)/.85)) : 1;
      const push=motion*motion*(3-2*motion);
      const sheet=this.drawModalSheet(c,w,h,434,'河湾渡口',null);
      const left=sheet.x+14, inner=sheet.w-28, top=sheet.y+24;
      const photo={x:left,y:top+24,w:inner,h:172};
      c.save();c.beginPath();c.rect(photo.x,photo.y,photo.w,photo.h);c.clip();
      const art=assets.riverbendDiorama;
      if(art){
        // 船主和木船都在渡口原画内；让货物落进这艘船，避免再叠一只水獭。
        const sw=art.width*.54, sh=sw*photo.h/inner;
        const sx=art.width*.46, sy=art.height*.752-sh*.5;
        c.drawImage(art,sx,sy,sw,sh,left,photo.y,inner,photo.h);
        for(const [i,placement] of att.placements.entries()){
          const piece=puzzle.pieces.find(p=>p.id===placement.pieceId);
          if(piece?.craftIconIndex===undefined)continue;
          const last=i===att.placements.length-1;
          const x=left+inner*(.26+i*.083)+(last?(1-push)*16:0);
          const y=photo.y+photo.h*.5+inner*(.08-i*.028)-(last?Math.sin(Math.PI*push)*4:0);
          this.brush.drawCraftIcon(c,piece.craftIconIndex,x,y,inner*.11);
        }
      }
      c.restore();
      const lines=wrapChineseLines(c,att.feedbackText,inner,16);
      lines.forEach((line,i)=>paintText(c,line,left,photo.y+photo.h+25+i*23,16,'#384735','left',600));
      const rewardY=photo.y+photo.h+33+lines.length*23;
      const reward=this.boatLaunch?.id===att.attemptId?this.boatLaunch.paper:0;
      const paddle=att.feedbackText===OTTER_DIALOGUES.firstGiftWin;
      if(paddle || reward)paintText(c,[paddle?'小木桨挂件':'',reward?'彩纸 +'+reward:''].filter(Boolean).join('　'),left,rewardY,15,'#6d553c','left',600);
      if(paddle){
        const prop=DECOR_CATALOG.find(d=>d.id==='gift_otter_paddle');
        if(prop)this.brush.drawCourtyardProp(c,prop.propAtlasIndex,left+inner-22,rewardY,42);
      }
      const y=sheet.y+sheet.h-60,half=(inner-8)/2;
      this.drawBtn(c,'boat_play_again','再摆一船',{x:left,y,w:half,h:46},'secondary','day',()=>{
        this.engine.openOrResumeBoatGame({isReplay:true,forceNew:true});this.selectedPieceId=null;this.selectedPieceRot=0;this.save();return 'paperTap';
      },15);
      const cat=att.bondCatId && att.bondCatId!=='xiaoju'?att.bondCatId:null;
      const label=cat?'去找'+CAT_PROFILES[cat].name:this.encounterOrigin==='npc_modal'?'找阿噗聊聊':this.encounterOrigin==='town_scenic'?'回到渡口':'回到小院';
      this.drawBtn(c,'boat_done_exit',label,{x:left+half+8,y,w:half,h:46},'accent_green','day',()=>{
        this.engine.closeBoatGame();
        if(cat){this.activeBondCatId=cat;this.screen='bond_quest';}
        else this.screen=this.encounterOrigin;
        this.encounterOrigin='courtyard';this.save();return 'paperTap';
      },15);
      return;
    }
    const padX = w < 350 ? 10 : 16;
    const topY = Math.max(12, this.topInset);
    const topShift = topY - 12;
    this.drawBtn(
      c,
      'boat_leave',
      '← 先上岸',
      { x: padX, y: topY, w: 88, h: 44 },
      'secondary',
      'day',
      () => {
        this.engine.closeBoatGame();
        this.screen=this.encounterOrigin;
        this.encounterOrigin='courtyard';
        this.save();
        return 'paperTap';
      },
      12.5
    );

    const earned = st.dailyMinigame.winPaperEarned;
    paintText(c, `水獭装船 · ${puzzle.title}`, w - padX, 24 + topShift, 14, '#fff8eb', 'right', 700);
    paintText(
      c,
      `今日胜利彩纸 ${earned}/${DAILY_MINIGAME_PAPER_CAP} · 木桨${st.otter.firstGiftClaimed ? '已收' : '待领'}`,
      w - padX,
      44 + topShift,
      11.5,
      'rgba(255, 238, 206, 0.92)',
      'right',
      500
    );

    const bubbleRect: Rect = { x: padX, y: 64 + topShift, w: w - padX * 2, h: 50 };
    this.brush.drawBadge(c, bubbleRect, {
      materialIdx: 6,
      tint: '#fbf5e8',
      tintAlpha: 0.94,
      edgeHex: '#bfa885',
      stitchHex: 'rgba(154, 130, 96, 0.45)',
      radius: 10,
      cutCorner: true,
    });
    const givingPaddle = att.submitted && (att.feedbackText === OTTER_DIALOGUES.firstGiftWin ||
      att.feedbackText === OTTER_DIALOGUES.firstGiftThreeTries);
    this.brush.drawNpcHead(c, 'npc_otter', bubbleRect.x + 23, bubbleRect.y + 22, 38);
    if (givingPaddle) {
      const paddle = DECOR_CATALOG.find((d) => d.id === 'gift_otter_paddle');
      if (paddle) this.brush.drawCourtyardProp(c, paddle.propAtlasIndex, bubbleRect.x + 39, bubbleRect.y + 30, 30);
    }
    const textX = givingPaddle ? 57 : 46;
    const fbLines = wrapChineseLines(c, att.feedbackText, bubbleRect.w - textX - 10, 12);
    fbLines.slice(0, 2).forEach((ln, i) => {
      paintText(c, ln, bubbleRect.x + textX, bubbleRect.y + 17 + i * 17, 12, '#233f35', 'left', 500);
    });

    const maxBoard = Math.min(w - padX * 2 - 16, h - 344, 248);
    const cellSize = Math.max(46, Math.floor(maxBoard / 4));
    const boardSize = cellSize * 4;
    const bx = Math.round((w - boardSize) / 2);
    const by = 124;

    this.brush.drawBadge(
      c,
      { x: bx - 10, y: by - 10, w: boardSize + 20, h: boardSize + 20 },
      {
        materialIdx: 4,
        tint: '#8b6646',
        tintAlpha: 0.90,
        edgeHex: '#593e28',
        stitchHex: 'rgba(238, 214, 178, 0.35)',
        radius: 14,
      }
    );

    const targetSet = new Set(puzzle.targetRegion.map(cellKey));
    const blockedSet = new Set((puzzle.blocked ?? []).map(cellKey));
    const cellOwner = new Map<string, string>();
    for (const pl of att.placements) {
      const spec = puzzle.pieces.find((p) => p.id === pl.pieceId);
      if (!spec) continue;
      for (const cell of getOccupiedCells(spec, pl)) {
        cellOwner.set(cellKey(cell), pl.pieceId);
      }
    }

    const hintCells = new Set<string>();
    if (att.hintPlacement) {
      const hSpec = puzzle.pieces.find((p) => p.id === att.hintPlacement!.pieceId);
      if (hSpec) {
        for (const hc of getOccupiedCells(hSpec, att.hintPlacement)) {
          hintCells.add(cellKey(hc));
        }
      }
    }

    // 第一遍绘制空船舱经纬草编席、阻挡木梁与木甲板背景 + 注册热区
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const k = `${r},${col}`;
        const isBlocked = blockedSet.has(k);
        const isMat = targetSet.has(k) && !isBlocked;
        const ownerId = cellOwner.get(k);
        const ownerSpec = ownerId ? puzzle.pieces.find((p) => p.id === ownerId) : undefined;
        const cx = bx + col * cellSize;
        const cy = by + r * cellSize;
        const cellRect: Rect = { x: cx + 2, y: cy + 2, w: cellSize - 4, h: cellSize - 4 };

        if (isMat) {
          this.brush.drawWovenMatCell(c, cellRect);
        } else if (isBlocked) {
          c.fillStyle = '#47301e';
          c.fillRect(cellRect.x, cellRect.y, cellRect.w, cellRect.h);
          c.strokeStyle = 'rgba(214, 178, 126, 0.35)';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(cellRect.x + 6, cellRect.y + 6);
          c.lineTo(cellRect.x + cellRect.w - 6, cellRect.y + cellRect.h - 6);
          c.moveTo(cellRect.x + cellRect.w - 6, cellRect.y + 6);
          c.lineTo(cellRect.x + 6, cellRect.y + cellRect.h - 6);
          c.stroke();
        } else {
          c.fillStyle = 'rgba(72, 51, 34, 0.72)';
          c.fillRect(cellRect.x, cellRect.y, cellRect.w, cellRect.h);
        }

        if (!att.submitted) {
          this.registerBtn({
            id: `board_cell_${r}_${col}`,
            label: ownerSpec ? `拿回${ownerSpec.name}` : isMat ? `草席第${r + 1}行第${col + 1}列` : '船沿甲板',
            rect: { x: cx, y: cy, w: cellSize, h: cellSize },
            run: () => {
              if (ownerId) {
                this.engine.removeBoatPiece(ownerId);
                this.selectedPieceId = ownerId;
                this.save();
                return 'paperTap';
              }
              const activePieceId =
                this.selectedPieceId ??
                puzzle.pieces.find((p) => !att.placements.some((pl) => pl.pieceId === p.id))?.id ??
                null;
              if (!activePieceId) {
                this.showToast('三件行李都在船上了，点已放行李可拿回，或点开船提交');
                return 'paperTap';
              }
              const pSpec = puzzle.pieces.find((p) => p.id === activePieceId)!;
              const rot = pSpec.canRotate ? this.selectedPieceRot : 0;
              const res = this.engine.placeBoatPiece(activePieceId, rot, { r, c: col });
              if (res.ok) {
                const nextUnplaced = puzzle.pieces.find(
                  (p) => !this.engine.state.activeAttempt?.placements.some((pl) => pl.pieceId === p.id)
                );
                this.selectedPieceId = nextUnplaced?.id ?? null;
                this.selectedPieceRot = 0;
                this.save();
                return 'woodKnock';
              }
              return 'paperTap';
            },
          });
        }
      }
    }

    // 第二遍整体跨格绘制已放下的立体实物行李
    for (const pl of att.placements) {
      const spec = puzzle.pieces.find((p) => p.id === pl.pieceId);
      if (spec) {
        this.brush.drawCargoPieceOnBoard(c, spec, pl, cellSize, bx, by);
      }
    }

    // 提示虚线框叠层
    for (const hk of hintCells) {
      const [hr, hc] = hk.split(',').map(Number);
      const hx = bx + hc * cellSize + 4;
      const hy = by + hr * cellSize + 4;
      c.save();
      c.setLineDash([4, 3]);
      c.strokeStyle = '#ffcf5c';
      c.lineWidth = 2.6;
      c.strokeRect(hx, hy, cellSize - 8, cellSize - 8);
      c.restore();
    }

    // 下方三件候选实物行李手牌槽
    const trayY = by + boardSize + 16;
    const slotGap = 6;
    const slotW = Math.floor((w - padX * 2 - slotGap * 2) / 3);
    const slotH = 70;

    if (!this.selectedPieceId && !att.submitted) {
      const firstUnplaced = puzzle.pieces.find((p) => !att.placements.some((pl) => pl.pieceId === p.id));
      if (firstUnplaced) this.selectedPieceId = firstUnplaced.id;
    }

    puzzle.pieces.forEach((pSpec, idx) => {
      const isPlaced = att.placements.some((pl) => pl.pieceId === pSpec.id);
      const isSel = !isPlaced && this.selectedPieceId === pSpec.id;
      const sx = padX + idx * (slotW + slotGap);
      const sr: Rect = { x: sx, y: trayY, w: slotW, h: slotH };

      this.brush.drawBadge(c, sr, {
        materialIdx: isSel ? 0 : 6,
        tint: isPlaced ? '#b9b2a4' : isSel ? '#fff3dc' : '#f4ecdc',
        tintAlpha: 0.92,
        edgeHex: isSel ? '#c84b31' : '#9c8c74',
        stitchHex: isSel ? 'rgba(200, 75, 49, 0.55)' : 'rgba(130, 114, 90, 0.35)',
        radius: 10,
        shadow: false,
      });

      if (pSpec.craftIconIndex !== undefined) {
        c.save();
        if (isPlaced) c.globalAlpha = 0.45;
        this.brush.drawCraftIcon(c, pSpec.craftIconIndex, sx + slotW * 0.40, trayY + 25, 36);
        c.restore();
      }
      // 右上角微缩格数/朝向提示
      const rot = isSel && pSpec.canRotate ? this.selectedPieceRot : 0;
      const shapeLen = pSpec.baseShape.length;
      const shapeTag =
        shapeLen === 1
          ? '1格'
          : shapeLen === 2
            ? (pSpec.baseShape[1].r !== 0) !== (rot % 2 === 1)
              ? '竖2'
              : '横2'
            : pSpec.baseShape.some((cell) => cell.r > 0) && pSpec.baseShape.some((cell) => cell.c > 0)
              ? '折3'
              : '直3';
      paintText(c, shapeTag, sx + slotW - 10, trayY + 14, 9.5, '#7e6d52', 'right', 600);

      const shortName = pSpec.name.replace(/（.*）/, '');
      paintText(
        c,
        isPlaced ? `✓ ${shortName}` : shortName,
        sx + slotW / 2,
        trayY + slotH - 13,
        w < 350 ? 10.5 : 11.5,
        isPlaced ? '#646057' : '#243c34',
        'center',
        600
      );

      if (!att.submitted) {
        this.registerBtn({
          id: `piece_slot_${pSpec.id}`,
          label: isPlaced ? `拿回${pSpec.name}` : `选中${pSpec.name}`,
          rect: sr,
          run: () => {
            if (isPlaced) {
              this.engine.removeBoatPiece(pSpec.id);
            }
            this.selectedPieceId = pSpec.id;
            this.selectedPieceRot = 0;
            this.save();
            return 'paperTap';
          },
        });
      }
    });

    const row2Y = h - 12 - 46;
    const row1Y = row2Y - 50;

    if (!att.submitted) {
      const toolGap = 5;
      const toolW = Math.floor((w - padX * 2 - toolGap * 3) / 4);
      const tfs = w < 350 ? 11 : 12;

      this.drawBtn(
        c,
        'boat_rotate',
        '↻ 转向',
        { x: padX, y: row1Y, w: toolW, h: 44 },
        'ghost',
        'day',
        () => {
          if (!this.selectedPieceId) return 'paperTap';
          const spec = puzzle.pieces.find((p) => p.id === this.selectedPieceId);
          if (!spec || !spec.canRotate) {
            this.showToast('这件行李固定朝向，不用转啦');
            return 'paperTap';
          }
          this.selectedPieceRot = ((this.selectedPieceRot + 1) % 4) as 0 | 1 | 2 | 3;
          att.moveCount += 1;
          return 'paperTap';
        },
        tfs
      );

      this.drawBtn(
        c,
        'boat_undo',
        '↶ 撤销',
        { x: padX + (toolW + toolGap), y: row1Y, w: toolW, h: 44 },
        'ghost',
        'day',
        () => {
          this.engine.undoBoatMove();
          this.save();
          return 'paperTap';
        },
        tfs
      );

      this.drawBtn(
        c,
        'boat_reset',
        '重置',
        { x: padX + (toolW + toolGap) * 2, y: row1Y, w: toolW, h: 44 },
        'ghost',
        'day',
        () => {
          this.engine.resetBoatBoard();
          this.save();
          return 'paperTap';
        },
        tfs
      );

      const offerBoatAssist =
        this.engine.canOfferAd('puzzle_assist').available && (att.usedHint || Boolean(att.bondCatId));
      if (offerBoatAssist) {
        this.drawBtn(
          c,
          'ad_puzzle_assist',
          '🎬 行家锦囊',
          { x: padX + (toolW + toolGap) * 3, y: row1Y, w: toolW, h: 44 },
          'accent_green',
          'day',
          () => {
            this.triggerRewardedAd('puzzle_assist');
            return 'lanternChime';
          },
          tfs
        );
      } else {
        this.drawBtn(
          c,
          'boat_hint',
          '指个位置',
          { x: padX + (toolW + toolGap) * 3, y: row1Y, w: toolW, h: 44 },
          'secondary',
          'day',
          () => {
            const hint = this.engine.requestBoatHint();
            if (hint) {
              this.selectedPieceId = hint.pieceId;
              this.selectedPieceRot = hint.rotation;
            }
            this.save();
            return 'lanternChime';
          },
          tfs
        );
      }

      this.drawBtn(
        c,
        'boat_submit',
        '开船 · 提交摆法',
        { x: padX, y: row2Y, w: w - padX * 2, h: 46 },
        'primary',
        'day',
        () => {
          const res = this.engine.submitBoatAttempt();
          this.save();
          if (res.won) {
            this.toastText=null;
            this.boatLaunch={id:att.attemptId,time:clockSec,paper:res.paperEarned};
            return 'stampChord';
          }
          if (res.receivedPaddle) {
            this.showToast('陪船主摆满三回，收到初会礼「小木桨挂件」');
            return 'stampChord';
          }
          this.showToast('还有行李没放妥，可免费原题再试');
          return 'woodKnock';
        },
        14
      );
    } else {
      const halfW = Math.floor((w - padX * 2 - 8) / 2);
      this.drawBtn(
        c,
        'boat_play_again',
        '免费原题再试',
        { x: padX, y: row2Y, w: halfW, h: 46 },
        'accent_green',
        'day',
        () => {
          this.engine.retryCurrentBoatPuzzle();
          this.toastText=null;
          this.selectedPieceId = null;
          this.selectedPieceRot = 0;
          this.save();
          return 'paperTap';
        },
        13
      );

      this.drawBtn(
        c,
        'boat_done_exit',
        '先上岸',
        { x: padX + halfW + 8, y: row2Y, w: halfW, h: 46 },
        'primary',
        'day',
        () => {
          this.engine.closeBoatGame();
          this.screen=this.encounterOrigin;
          this.encounterOrigin='courtyard';
          this.save();
          return 'paperTap';
        },
        12.5
      );
    }
  }

  // ==================== 5B. 雾松狐狸挂灯 记忆小游戏（24 题） ====================

  private renderMemoryGameScreen(c: CanvasRenderingContext2D, w: number, h: number, clockSec: number): void {
    const st = this.engine.state;
    const att = st.activeMemoryAttempt ?? this.engine.openOrResumeMemoryGame({ isReplay: true });
    const puzzle = this.engine.getMemoryPuzzleById(att.puzzleId);
    const compact = h < 660;

    this.drawDioramaCover(
      c,
      w,
      h,
      this.brush.getAssets().mistsongDiorama,
      'night',
      [],
      clockSec,
      true
    );
    c.fillStyle = 'rgba(20, 28, 34, 0.72)';
    c.fillRect(0, 0, w, h);

    if(att.submitted && att.won){
      const box=this.drawModalSheet(c,w,h,405,'雾松灯铺',null);
      const left=box.x+14,inner=box.w-28;
      const photo={x:left,y:box.y+49,w:inner,h:178};
      const result=this.encounterFinish?.id===att.attemptId?this.encounterFinish:null;
      drawLitEaves(c,this.brush,photo,att.slots,result&&!st.settings.reducedMotion?clockSec-result.time:2);
      const y=photo.y+photo.h+23;
      const lines=wrapChineseLines(c,att.feedbackText,inner,16);
      lines.forEach((line,i)=>paintText(c,line,left,y+i*23,16,'#364836','left',600));
      if(result){
        const reward=[result.gift?'纸灯穗挂饰':'',result.paper?'彩纸 +'+result.paper:''].filter(Boolean).join('　');
        if(reward)paintText(c,reward,left,y+lines.length*23+5,15,'#70543c','left',550);
        if(result.gift){
          const tassel=DECOR_CATALOG.find(p=>p.id==='gift_fox_tassel');
          if(tassel)this.brush.drawCourtyardProp(c,tassel.propAtlasIndex,left+inner-22,y+lines.length*23+4,40);
        }
      }
      const bottom=box.y+box.h-58,half=(inner-8)/2;
      this.drawBtn(c,'mem_retry','再挂一排',{x:left,y:bottom,w:half,h:44},'secondary','day',()=>{
        this.engine.openOrResumeMemoryGame({isReplay:true,forceNew:true});this.save();return 'paperTap';
      },15);
      const cat=att.bondCatId && att.bondCatId!=='xiaoju'?att.bondCatId:null;
      const label=cat?'去找'+CAT_PROFILES[cat].name:this.encounterOrigin==='npc_modal'?'找灯影聊聊':this.encounterOrigin==='town_scenic'?'回灯铺门前':'回到小院';
      this.drawBtn(c,'mem_exit',label,{x:left+half+8,y:bottom,w:half,h:44},'accent_green','day',()=>{
        this.engine.closeMemoryGame();
        if(cat){this.activeBondCatId=cat;this.screen='bond_quest';}else this.screen=this.encounterOrigin;
        this.encounterOrigin='courtyard';this.save();return 'paperTap';
      },15);
      return;
    }
    const padX = w < 350 ? 10 : 16;
    const topY = Math.max(12, this.topInset);
    const topShift = topY - 12;
    this.drawBtn(
      c,
      'mem_leave',
      '← 先下山',
      { x: padX, y: topY, w: 88, h: 44 },
      'secondary',
      'day',
      () => {
        this.engine.closeMemoryGame();
        this.screen=this.encounterOrigin;this.encounterOrigin='courtyard';
        this.save();
        return 'paperTap';
      },
      12.5
    );

    const earned = st.dailyMinigame.winPaperEarned;
    paintText(c, `狐狸挂灯 · ${puzzle.title}`, w - padX, 24 + topShift, 14, '#fff8eb', 'right', 700);
    paintText(
      c,
      `今日胜利彩纸 ${earned}/${DAILY_MINIGAME_PAPER_CAP} · 灯穗${st.friends.fox.firstGiftClaimed ? '已收' : '待领'}`,
      w - padX,
      44 + topShift,
      11.5,
      'rgba(255, 238, 206, 0.92)',
      'right',
      500
    );

    const bubbleRect: Rect = { x: padX, y: 62 + topShift, w: w - padX * 2, h: 48 };
    this.brush.drawBadge(c, bubbleRect, {
      materialIdx: 6,
      tint: '#fbf5e8',
      tintAlpha: 0.94,
      edgeHex: '#bfa885',
      stitchHex: 'rgba(154, 130, 96, 0.45)',
      radius: 10,
      cutCorner: true,
    });
    const fbLines = wrapChineseLines(c, att.feedbackText, bubbleRect.w - 20, 11.5);
    fbLines.slice(0, 2).forEach((ln, i) => {
      paintText(c, ln, bubbleRect.x + 10, bubbleRect.y + 15 + i * 16, 11.5, '#233f35', 'left', 500);
    });
    if (!att.masked && !att.submitted) {
      const pct = Math.max(0, Math.min(1, att.revealedRemainingMs / puzzle.displayMs));
      c.fillStyle = '#e5d8be';
      c.fillRect(bubbleRect.x + 10, bubbleRect.y + bubbleRect.h - 6, bubbleRect.w - 20, 4);
      c.fillStyle = '#c84b31';
      c.fillRect(bubbleRect.x + 10, bubbleRect.y + bubbleRect.h - 6, Math.round((bubbleRect.w - 20) * pct), 4);
    }

    // 上方木檐挂钩区
    const eaveY = 116;
    const eaveH = compact ? 86 : 108;
    const eaveRect: Rect = { x: padX, y: eaveY, w: w - padX * 2, h: eaveH };
    this.brush.drawBadge(c, eaveRect, {
      materialIdx: 4,
      tint: '#7d5a3b',
      tintAlpha: 0.92,
      edgeHex: '#4f3520',
      stitchHex: 'rgba(245, 224, 186, 0.35)',
      radius: 12,
    });
    const count = puzzle.positions.length;
    const hookGap = 8;
    const hookW = Math.floor((eaveRect.w - 20 - (count - 1) * hookGap) / count);
    const hookH = eaveH - 16;

    for (let i = 0; i < count; i++) {
      const hx = eaveRect.x + 10 + i * (hookW + hookGap);
      const hy = eaveRect.y + 8;
      const hr: Rect = { x: hx, y: hy, w: hookW, h: hookH };
      this.brush.drawBadge(c, hr, {
        materialIdx: 6,
        tint: !att.masked ? '#fff2d8' : att.slots[i] ? '#f5ebd6' : '#e4d8c0',
        tintAlpha: 0.94,
        edgeHex: '#bfa67a',
        radius: 8,
        shadow: false,
      });

      const showLanternId = !att.masked ? puzzle.targetItemIds[i] : att.slots[i];
      if (showLanternId && LANTERN_CATALOG[showLanternId]) {
        const spec = LANTERN_CATALOG[showLanternId];
        this.brush.drawLanternItem(
          c,
          spec,
          hx + hookW / 2,
          hy + hookH * 0.44,
          compact ? 50 : 62,
          !att.masked || att.submitted
        );
        paintText(c, spec.name, hx + hookW / 2, hy + hookH - 10, 10, '#2c4237', 'center', 600);
      } else {
        paintText(c, `挂钩 ${puzzle.positions[i] + 1}`, hx + hookW / 2, hy + hookH * 0.46, 11, '#857761', 'center', 600);
        paintText(c, '点此挂灯', hx + hookW / 2, hy + hookH * 0.72, 10, '#a39278', 'center', 400);
      }

      if (!att.submitted) {
        this.registerBtn({
          id: `mem_hook_${i}`,
          label: `挂钩${i + 1}`,
          rect: hr,
          run: () => {
            if (att.masked && att.slots[i]) {
              this.engine.clearMemorySlot(i);
            } else {
              this.engine.placeMemorySlot(i);
            }
            this.save();
            return 'lanternChime';
          },
        });
      }
    }

    // 中下 3×2 候选灯笼栏
    const gridTop = eaveY + eaveH + (compact ? 10 : 18);
    const optGap = 6;
    const optW = Math.floor((w - padX * 2 - optGap * 2) / 3);
    const optH = compact ? 74 : 96;
    puzzle.options.forEach((optId, idx) => {
      const spec = LANTERN_CATALOG[optId];
      if (!spec) return;
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const ox = padX + col * (optW + optGap);
      const oy = gridTop + row * (optH + optGap);
      const or: Rect = { x: ox, y: oy, w: optW, h: optH };
      const sel = att.selectedOptionId === optId;

      this.brush.drawBadge(c, or, {
        materialIdx: sel ? 0 : 6,
        tint: sel ? '#fff2de' : '#f4ecdc',
        tintAlpha: 0.94,
        edgeHex: sel ? '#c84b31' : '#bda885',
        stitchHex: sel ? 'rgba(200, 75, 49, 0.55)' : undefined,
        radius: 10,
        shadow: false,
      });
      this.brush.drawLanternItem(c, spec, ox + optW / 2, oy + optH * 0.42, compact ? 44 : 56, false);
      paintText(c, spec.name, ox + optW / 2, oy + optH - 11, 10, sel ? '#c84b31' : '#30433a', 'center', sel ? 700 : 500);

      if (!att.submitted) {
        this.registerBtn({
          id: `mem_opt_${optId}`,
          label: `选择${spec.name}`,
          rect: or,
          run: () => {
            this.engine.selectMemoryLantern(optId);
            this.save();
            return 'paperTap';
          },
        });
      }
    });

    const row2Y = h - 12 - 46;
    const row1Y = row2Y - 50;
    const halfW = Math.floor((w - padX * 2 - 8) / 2);

    if (!att.submitted) {
      const offerMemAssist =
        att.replaysRemaining <= 0 && this.engine.canOfferAd('puzzle_assist').available;
      if (offerMemAssist) {
        this.drawBtn(
          c,
          'ad_puzzle_assist',
          '🎬 行家锦囊 · 再亮8秒',
          { x: padX, y: row1Y, w: halfW, h: 44 },
          'accent_green',
          'day',
          () => {
            this.triggerRewardedAd('puzzle_assist');
            return 'lanternChime';
          },
          11.5
        );
      } else {
        this.drawBtn(
          c,
          'mem_repeek',
          `↻ 重看示范(剩${att.replaysRemaining})`,
          { x: padX, y: row1Y, w: halfW, h: 44 },
          att.replaysRemaining > 0 ? 'secondary' : 'ghost',
          'day',
          () => {
            const r = this.engine.repeekMemoryPuzzle();
            this.save();
            if (!r.ok && r.message) this.showToast(r.message);
            return 'lanternChime';
          },
          12
        );
      }
      this.drawBtn(
        c,
        'mem_clear',
        '取下重挂',
        { x: padX + halfW + 8, y: row1Y, w: halfW, h: 44 },
        'ghost',
        'day',
        () => {
          for (let i = 0; i < att.slots.length; i++) this.engine.clearMemorySlot(i);
          this.save();
          return 'paperTap';
        },
        12
      );
      this.drawBtn(
        c,
        'mem_submit',
        '挂稳亮灯 · 提交核对',
        { x: padX, y: row2Y, w: w - padX * 2, h: 46 },
        'primary',
        'day',
        () => {
          const r = this.engine.submitMemoryAttempt();
          this.save();
          if (r.won) {
            this.toastText=null;
            this.encounterFinish={id:att.attemptId,time:clockSec,paper:r.paperEarned,gift:r.receivedGift};
            return 'stampChord';
          }
          if (r.receivedGift) {
            this.showToast('陪狐狸试灯满三回，收到「纸灯穗挂饰」');
            return 'stampChord';
          }
          this.showToast('花纹略有差错，可免费照原样重试');
          return 'woodKnock';
        },
        14
      );
    } else {
      this.drawBtn(
        c,
        'mem_retry',
        '免费原题再试',
        { x: padX, y: row2Y, w: halfW, h: 46 },
        'accent_green',
        'day',
        () => {
          this.toastText=null;
          this.engine.retryCurrentMemoryPuzzle();
          this.save();
          return 'paperTap';
        },
        13
      );
      this.drawBtn(
        c,
        'mem_exit',
        '先下竹梯',
        { x: padX + halfW + 8, y: row2Y, w: halfW, h: 46 },
        'primary',
        'day',
        () => {
          this.engine.closeMemoryGame();
          this.screen=this.encounterOrigin;this.encounterOrigin='courtyard';
          this.save();
          return 'paperTap';
        },
        12.5
      );
    }
  }

  // ==================== 5C. 星坡小鹿观星对图 观察小游戏（24 局） ====================

  private renderObserveGameScreen(c: CanvasRenderingContext2D, w: number, h: number, clockSec: number): void {
    const st = this.engine.state;
    const att = st.activeObserveAttempt ?? this.engine.openOrResumeObserveGame({ isReplay: true });
    const puzzle = this.engine.getObservePuzzleById(att.puzzleId);
    const round = puzzle.rounds[att.roundIndex];
    const compact = h < 660;

    this.drawDioramaCover(
      c,
      w,
      h,
      this.brush.getAssets().starhillDiorama,
      'night',
      [],
      clockSec,
      true
    );
    c.fillStyle = 'rgba(14, 22, 34, 0.76)';
    c.fillRect(0, 0, w, h);

    if(att.submitted && att.won){
      const box=this.drawModalSheet(c,w,h,410,'星坡观星台',null);
      const left=box.x+14,inner=box.w-28,photo={x:left,y:box.y+49,w:inner,h:181};
      const result=this.encounterFinish?.id===att.attemptId?this.encounterFinish:null;
      const progress=result && !st.settings.reducedMotion ? Math.max(0,Math.min(1,(clockSec-result.time)/.8)) : 1;
      const matched=puzzle.rounds.filter((r,i)=>att.chosenOptionIndices[i]===r.correctIndex);
      drawObservatorySky(c,this.brush,photo,matched[matched.length-1].target,progress);
      const y=photo.y+photo.h+24;
      const lines=wrapChineseLines(c,att.feedbackText,inner,16);
      lines.forEach((line,i)=>paintText(c,line,left,y+i*23,16,'#344535','left',600));
      const details=['认出 '+att.correctCount+' / 3 幅',result?.gift?'星星贴片':'',result?.paper?'彩纸 +'+result.paper:''].filter(Boolean);
      paintText(c,details.join('　'),left,y+lines.length*23+5,14,'#675640','left',550);
      const bottom=box.y+box.h-58,half=(inner-8)/2;
      this.drawBtn(c,'obs_retry','再看一片天',{x:left,y:bottom,w:half,h:44},'secondary','day',()=>{
        this.engine.openOrResumeObserveGame({isReplay:true,forceNew:true});this.save();return 'paperTap';
      },15);
      const cat=att.bondCatId && att.bondCatId!=='xiaoju'?att.bondCatId:null;
      const label=cat?'去找'+CAT_PROFILES[cat].name:this.encounterOrigin==='npc_modal'?'找星枝聊聊':this.encounterOrigin==='town_scenic'?'回到星坡':'回到小院';
      this.drawBtn(c,'obs_exit',label,{x:left+half+8,y:bottom,w:half,h:44},'accent_green','day',()=>{
        this.engine.closeObserveGame();
        if(cat){this.activeBondCatId=cat;this.screen='bond_quest';}else this.screen=this.encounterOrigin;
        this.encounterOrigin='courtyard';this.save();return 'paperTap';
      },15);
      return;
    }
    const finishRound=()=>{
      const sub=this.engine.submitObserveAttempt();
      this.toastText=null;
      if(sub.won)this.encounterFinish={id:att.attemptId,time:clockSec,paper:sub.paperEarned,gift:sub.receivedGift};
      else if(sub.receivedGift)this.showToast('星枝把星星贴片留给你了。');
      this.save();return sub.won?'stampChord' as const:'woodKnock' as const;
    };
    const padX = w < 350 ? 10 : 16;
    const topY = Math.max(12, this.topInset);
    const topShift = topY - 12;
    this.drawBtn(
      c,
      'obs_leave',
      '← 先下坡',
      { x: padX, y: topY, w: 88, h: 44 },
      'secondary',
      'day',
      () => {
        this.engine.closeObserveGame();
        this.screen=this.encounterOrigin;this.encounterOrigin='courtyard';
        this.save();
        return 'paperTap';
      },
      12.5
    );

    const earned = st.dailyMinigame.winPaperEarned;
    paintText(c, `观星对图 · ${puzzle.title}`, w - padX, 24 + topShift, 14, '#fff8eb', 'right', 700);
    paintText(
      c,
      `第 ${att.roundIndex + 1}/3 轮 · 今日彩纸 ${earned}/${DAILY_MINIGAME_PAPER_CAP}`,
      w - padX,
      44 + topShift,
      11.5,
      'rgba(255, 238, 206, 0.92)',
      'right',
      500
    );

    const bubbleRect: Rect = { x: padX, y: 62 + topShift, w: w - padX * 2, h: 42 };
    this.brush.drawBadge(c, bubbleRect, {
      materialIdx: 6,
      tint: '#fbf5e8',
      tintAlpha: 0.94,
      edgeHex: '#bfa885',
      stitchHex: 'rgba(154, 130, 96, 0.45)',
      radius: 10,
      cutCorner: true,
    });
    const fbLines = wrapChineseLines(c, att.feedbackText, bubbleRect.w - 20, 11.5);
    fbLines.slice(0, 2).forEach((ln, i) => {
      paintText(c, ln, bubbleRect.x + 10, bubbleRect.y + 14 + i * 15, 11.5, '#233f35', 'left', 500);
    });

    // 目标星群星盘展示卡
    const targetTop = 110;
    const targetH = compact ? 104 : 148;
    const targetW = Math.min(w - padX * 2, compact ? 200 : 250);
    const targetRect: Rect = {
      x: Math.round((w - targetW) / 2),
      y: targetTop,
      w: targetW,
      h: targetH,
    };
    this.brush.drawStarChart(c, round.target, targetRect, true);
    paintText(
      c,
      `对照目标星图（答对 ≥2 轮即胜）`,
      w / 2,
      targetTop + targetH + 12,
      11,
      '#ffe8b6',
      'center',
      600
    );

    // 下方 3×2 候选星图
    const gridTop = targetTop + targetH + (compact ? 24 : 28);
    const optGap = 8;
    const optW = Math.floor((w - padX * 2 - optGap * 2) / 3);
    const optH = compact ? 86 : 114;

    round.options.forEach((optGraph, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const ox = padX + col * (optW + optGap);
      const oy = gridTop + row * (optH + optGap);
      const or: Rect = { x: ox, y: oy, w: optW, h: optH };
      const picked = att.chosenOptionIndices[att.roundIndex] === idx;
      this.brush.drawStarChart(c, optGraph, or, picked);

      if (!att.submitted) {
        this.registerBtn({
          id: `obs_opt_${idx}`,
          label: `选第${idx + 1}幅星图`,
          rect: or,
          run: () => {
            const pickRes = this.engine.chooseObserveOption(idx);
            if(pickRes.allPicked)return finishRound();
            this.save();
            return 'lanternChime';
          },
        });
      }
    });

    const botY = h - 14 - 46;
    const halfW = Math.floor((w - padX * 2 - 8) / 2);
    if (!att.submitted) {
      const offerObsAssist = this.engine.canOfferAd('puzzle_assist').available;
      if (offerObsAssist) {
        this.drawBtn(
          c,
          'obs_restart_round',
          '从第 1 轮重比',
          { x: padX, y: botY, w: halfW, h: 46 },
          'ghost',
          'day',
          () => {
            this.engine.retryCurrentObservePuzzle();
            this.save();
            return 'paperTap';
          },
          12
        );
        this.drawBtn(
          c,
          'ad_puzzle_assist',
          '🎬 行家锦囊(标出星图)',
          { x: padX + halfW + 8, y: botY, w: halfW, h: 46 },
          'accent_green',
          'day',
          () => {
            const wasLastRound = att.roundIndex === 2;
            this.triggerRewardedAd('puzzle_assist', undefined, () => {
              if(wasLastRound)finishRound();
            });
            return 'lanternChime';
          },
          11.5
        );
      } else {
        this.drawBtn(
          c,
          'obs_restart_round',
          '从第 1 轮重新比对',
          { x: padX, y: botY, w: w - padX * 2, h: 46 },
          'ghost',
          'day',
          () => {
            this.engine.retryCurrentObservePuzzle();
            this.save();
            return 'paperTap';
          },
          13
        );
      }
    } else {
      this.drawBtn(
        c,
        'obs_retry',
        '免费原题再试',
        { x: padX, y: botY, w: halfW, h: 46 },
        'accent_green',
        'day',
        () => {
          this.engine.retryCurrentObservePuzzle();
          this.toastText=null;
          this.save();
          return 'paperTap';
        },
        13
      );
      this.drawBtn(
        c,
        'obs_exit',
        '先下星坡',
        { x: padX + halfW + 8, y: botY, w: halfW, h: 46 },
        'primary',
        'day',
        () => {
          this.engine.closeObserveGame();
          this.screen=this.encounterOrigin;this.encounterOrigin='courtyard';
          this.save();
          return 'paperTap';
        },
        12.5
      );
    }
  }

  // ==================== 6. 旅行册（六镇48照片 / 故事 / 碰面回忆） ====================

  private tryFramingPhoto(photoId:string):void {
    this.frameLayoutW=0;
    this.displaySlot='wall';
    this.frameFromAlbum=true;
    this.frameCandidate=photoId;
    this.screen='collection_modal';
  }

  private openTripAlbum(): void {
    this.albumTab = 'stories';
    this.albumTripIndex = 0;
    this.focusedPhotoId = null;
    this.screen = 'album_modal';
  }

  private renderAlbumModal(c: CanvasRenderingContext2D, w: number, h: number): void {
    const st = this.engine.state;
    const totalOwnedPhotos = st.ownedPhotoIds.filter((id) => id !== 'photo_prologue_gate').length;
    const box = this.drawModalSheet(
      c,
      w,
      h,
      524,
      '喵村旅行册',
      'close_album_modal',
      () => {
        this.screen = 'courtyard';
      }
    );

    const tabW = Math.floor((box.w - 40) / 3);
    const tabs: Array<['photos' | 'stories' | 'boat_memory', string]> = [
      ['stories', '旅途来信'],
      ['photos', `照片 ${totalOwnedPhotos}/48`],
      ['boat_memory', '碰面回忆'],
    ];
    tabs.forEach(([tid, lbl], i) => {
      const sel = this.albumTab === tid;
      this.drawBtn(
        c,
        `album_tab_${tid}`,
        lbl,
        { x: box.x + 14 + i * (tabW + 6), y: box.y + 59, w: tabW, h: 44 },
        sel ? 'accent_green' : 'ghost',
        'day',
        () => {
          this.albumTab = tid;
          this.focusedPhotoId = null;
          return 'paperTap';
        },
        14
      );
    });

    const contentTop = box.y + 111;
    if (this.albumTab === 'photos') {
      if (this.focusedPhotoId && ALL_PHOTOS[this.focusedPhotoId]) {
        const p = ALL_PHOTOS[this.focusedPhotoId];
        const pr: Rect = { x: box.x + 16, y: contentTop + 4, w: box.w - 32, h: 196 };
        this.brush.drawPhotoOrIllust(c, pr, p.id, null);
        paintText(c, `${p.landmark} · 《${p.title}》`, box.x + 16, pr.y + pr.h + 22, 14, '#1e4637', 'left', 700);
        const lines = wrapChineseLines(c, `${p.sceneDesc} ${p.backCaption}`, box.w - 32, 12.5);
        lines.slice(0, 3).forEach((ln, i) => {
          paintText(c, ln, box.x + 16, pr.y + pr.h + 46 + i * 19, 12.5, '#3b4a42', 'left', 400);
        });
        this.drawBtn(
          c,
          'photo_detail_back',
          '← 返回相册',
          { x: box.x + 16, y: box.y + box.h - 58, w: (box.w - 40)/2, h: 44 },
          'ghost',
          'day',
          () => {
            this.focusedPhotoId = null;
            return 'paperTap';
          }
        );
        this.drawBtn(c,'album_frame_photo','试挂照片',
          {x:box.x+box.w/2+4,y:box.y+box.h-58,w:(box.w-40)/2,h:44},'accent_green','day',
          ()=>{this.tryFramingPhoto(p.id);return 'paperTap';},15);
        return;
      }

      // 顶部小镇翻页切换栏（每钮 >= 72×44px）
      const townPool = TOWN_PHOTOS_BY_ID[this.albumTownId];
      const townOwned = townPool.filter((p) => st.ownedPhotoIds.includes(p.id)).length;
      const townLabel = WORLD_TOWNS_MAP.find((t) => t.id === this.albumTownId)?.name ?? '河湾镇';
      const switchW = 74;
      this.drawBtn(
        c,
        'album_town_prev',
        '◀ 上一镇',
        { x: box.x + 16, y: contentTop, w: switchW, h: 44 },
        'ghost',
        'day',
        () => {
          const curIdx = WORLD_TOWNS_MAP.findIndex((t) => t.id === this.albumTownId);
          this.albumTownId = WORLD_TOWNS_MAP[(curIdx + WORLD_TOWNS_MAP.length - 1) % WORLD_TOWNS_MAP.length].id;
          return 'paperTap';
        },
        11.5
      );
      paintText(c, `${townLabel} (${townOwned}/8)`, box.x + box.w / 2, contentTop + 22, 13.5, '#1e4637', 'center', 700);
      this.drawBtn(
        c,
        'album_town_next',
        '下一镇 ▶',
        { x: box.x + box.w - 16 - switchW, y: contentTop, w: switchW, h: 44 },
        'ghost',
        'day',
        () => {
          const curIdx = WORLD_TOWNS_MAP.findIndex((t) => t.id === this.albumTownId);
          this.albumTownId = WORLD_TOWNS_MAP[(curIdx + 1) % WORLD_TOWNS_MAP.length].id;
          return 'paperTap';
        },
        11.5
      );

      const gridTop = contentTop + 52;
      const cols = 2;
      const cellW = Math.floor((box.w - 38) / cols);
      const compact = h < 660;
      const cellH = compact ? 54 : 62;
      townPool.forEach((p, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = box.x + 16 + col * (cellW + 6);
        const cy = gridTop + row * (cellH + 6);
        const owned = st.ownedPhotoIds.includes(p.id);
        const cr: Rect = { x: cx, y: cy, w: cellW, h: cellH };

        if (owned) {
          this.brush.drawPhotoOrIllust(c, cr, p.id, null);
          c.fillStyle = 'rgba(20, 28, 26, 0.56)';
          c.fillRect(cx, cy + cellH - 20, cellW, 20);
          paintText(c, p.title, cx + cellW / 2, cy + cellH - 10, 10.5, '#fffaf0', 'center', 600);
          this.registerBtn({
            id: `open_photo_${p.id}`,
            label: `查看照片${p.title}`,
            rect: cr,
            run: () => {
              this.focusedPhotoId = p.id;
              return 'paperTap';
            },
          });
        } else {
          this.brush.drawBadge(c, cr, {
            materialIdx: 4,
            tint: '#ebe2d0',
            tintAlpha: 0.7,
            edgeHex: '#cbb898',
            stitchHex: 'rgba(150, 132, 102, 0.35)',
            radius: 6,
            cutCorner: true,
            shadow: false,
          });
          paintText(c, `${p.landmark} · 未拍到`, cx + cellW / 2, cy + cellH / 2, 10.5, '#8c8374', 'center', 500);
        }
      });

      const adCheck = this.engine.canOfferAd('extra_photo');
      if (adCheck.available) {
        this.drawBtn(
          c,
          'ad_extra_photo',
          '🎬 看一段小剧场 · 多洗一张未收照片',
          { x: box.x + 16, y: box.y + box.h - 54, w: box.w - 32, h: 44 },
          'accent_green',
          'day',
          () => {
            this.triggerRewardedAd('extra_photo');
            return 'stampChord';
          },
          12
        );
      }
    } else if (this.albumTab === 'stories') {
      if (!st.historyTrips.length) {
        this.brush.drawPawStamp(c,w/2,contentTop+85,1.3);
        paintText(c,'第一页留给第一次出门的猫。',w/2,contentTop+136,16,'#615140');
        return;
      }
      const index=Math.min(this.albumTripIndex,st.historyTrips.length-1);
      const trip=st.historyTrips[index];
      const letter=this.engine.getLetterView(trip.tripId);
      if (!letter) return;
      const name=CAT_PROFILES[trip.catId].name;
      const town=WORLD_TOWNS_MAP.find(t=>t.id===trip.townId)?.name??'村口';
      const margin=22, left=box.x+margin, inner=box.w-margin*2;
      const footer=box.y+box.h-57;
      const picTop=contentTop+12;
      const picH=Math.min(inner*.64,footer-picTop-187);
      const pic={x:left+4,y:picTop,w:inner-8,h:picH};
      c.save();
      c.translate(w/2,pic.y+pic.h/2);
      c.rotate(-.022);
      c.fillStyle='#bca98b';c.fillRect(-pic.w/2-3,-pic.h/2-2,pic.w+10,pic.h+35);
      c.fillStyle='#fff9ea';c.fillRect(-pic.w/2-5,-pic.h/2-5,pic.w+10,pic.h+34);
      this.brush.drawPhotoOrIllust(c,{x:-pic.w/2,y:-pic.h/2,w:pic.w,h:pic.h},trip.photoId,null,true);
      paintText(c,town+' · '+(ALL_PHOTOS[trip.photoId]?.title??'旅途中'),-pic.w/2+3,pic.h/2+15,14,'#594638','left',600);
      c.fillStyle='rgba(204,177,128,.74)';
      c.fillRect(-pic.w*.28,-pic.h/2-9,43,12);
      c.restore();
      const textY=pic.y+pic.h+58;
      paintText(c,name+'的来信',left,textY,19,'#34493a','left',700,true);
      paintText(c,toBeijingDayKey(trip.returnAtMs),left+inner,textY,13,'#716452','right',500);
      const excerpt=wrapChineseLines(c,letter.body.replace(/\s+/g,' '),inner-18,16);
      excerpt.slice(0,2).forEach((line,i)=>paintText(c,i===1 && excerpt.length>2?line.slice(0,-1)+'…':line,
        left,textY+29+23*i,16,'#443b30','left',400));
      const frameW=st.ownedPhotoIds.includes(trip.photoId)?Math.min(109,inner*.43):0;
      if(frameW) this.drawBtn(c,'album_frame_photo','试挂照片',{x:left,y:footer-54,w:frameW,h:44},
        'secondary','day',()=>{this.tryFramingPhoto(trip.photoId);return 'paperTap';},15);
      const letterX=frameW ? frameW+7 : 0;
      this.drawBtn(c,`reopen_letter_${trip.tripId}`,'展开这封信',{x:left+letterX,y:footer-54,w:inner-letterX,h:44},
        'accent_green','day',()=>{
          this.viewingTripId=trip.tripId;this.letterPage=0;this.letterFromAlbum=true;
          this.screen='letter_modal';return 'paperTap';
        },16);
      if(index+1<st.historyTrips.length) this.drawBtn(c,'album_trip_older','往前翻',
        {x:left,y:footer,w:80,h:44},'ghost','day',()=>{this.albumTripIndex=index+1;return 'paperTap';},14);
      paintText(c,`${st.historyTrips.length-index} / ${st.historyTrips.length}`,w/2,footer+22,14,'#635440');
      if(index>0) this.drawBtn(c,'album_trip_newer','往后翻',
        {x:left+inner-80,y:footer,w:80,h:44},'ghost','day',()=>{this.albumTripIndex=index-1;return 'paperTap';},14);
    } else {
      paintText(
        c,
        '选一段回忆，再和老朋友玩一局。',
        box.x + box.w / 2,
        contentTop + 26,
        11.5,
        '#4c554d',
        'center',
        500
      );
      const memories: Array<{
        id: string;
        theme: 'riverbend_boat' | 'mistsong_lantern' | 'starhill_star';
        label: string;
      }> = [
        {
          id: 'album_play_boat_memory',
          theme: 'riverbend_boat',
          label: `河湾 · 水獭装船摆放（已玩 ${st.otter.completedAttempts} 局）`,
        },
        {
          id: 'album_play_memory_lantern',
          theme: 'mistsong_lantern',
          label: `雾松 · 狐狸挂灯记忆（已玩 ${st.friends.fox.completedAttempts} 局）`,
        },
        {
          id: 'album_play_observe_star',
          theme: 'starhill_star',
          label: `星坡 · 小鹿观星观察（已玩 ${st.friends.deer.completedAttempts} 局）`,
        },
      ];
      memories.forEach((m, i) => {
        this.drawBtn(
          c,
          m.id,
          m.label,
          { x: box.x + 16, y: contentTop + 58 + i * 62, w: box.w - 32, h: 48 },
          i === 0 ? 'primary' : 'accent_green',
          'day',
          () => {
            this.openEncounterByTheme(m.theme, true);
            return 'woodKnock';
          },
          12.5
        );
      });
    }
  }

  // ==================== 7. 小院布置分页（24常规 + 12朋友礼 + 结局物） ====================

  private renderDecorModal(c: CanvasRenderingContext2D, w: number, h: number): void {
    const st = this.engine.state;
    const trial = this.decorTrial;
    if (trial) {
      const owned = st.ownedDecorIds.includes(trial.id);
      const equipped = st.equippedDecor[trial.slot] === trial.id;
      const locked = !owned && trial.kind !== 'regular';
      const short = !owned && st.paperBalance < trial.costPaper;
      const slotName = {desk:'桌边',casement:'窗檐',corner:'院角',gate:'院门',wall:'墙边',keepsake:'廊下'}[trial.slot];
      // 院门和墙角在下半屏，把纸签移到上面，给家具留出完整的视野。
      const panelH = 167;
      const y = trial.courtyardPos.y > .53 ? Math.max(6,this.topInset) : h-panelH;
      this.brush.drawBadge(c,{x:8,y,w:w-16,h:panelH-4},{
        materialIdx:4,tint:'#faf0dd',tintAlpha:.98,edgeHex:'#b69b73',radius:12,shadow:false
      });
      paintText(c,trial.name,22,y+25,18,'#294b3a','left',700);
      paintText(c,slotName,w-24,y+25,14,'#66543e','right',500);
      const lines = wrapChineseLines(c,trial.caption,w-48,15);
      lines.forEach((line,i)=>paintText(c,line,22,y+55+i*21,15,'#514838','left',500));
      const label = equipped ? '收进柜子' : owned ? '摆在'+slotName : locked ? '查看来历' :
        short ? '还差 '+(trial.costPaper-st.paperBalance)+' 张彩纸' : '用 '+trial.costPaper+' 张彩纸做';
      const by=y+panelH-60;
      this.drawBtn(c,'decor_trial_back','再挑挑',{x:20,y:by,w:86,h:44},'ghost','day',()=>{
        this.decorTrial=null;return 'paperTap';
      },15);
      this.drawBtn(c,'decor_trial_confirm',label,{x:114,y:by,w:w-134,h:44},locked||short?'ghost':'accent_green','day',()=>{
        const result=this.engine.craftOrToggleDecor(trial.id);
        if(result.ok){this.save();this.decorTrial=null;this.screen='courtyard';}
        if(result.message)this.showToast(result.message);
        return result.ok?'stampChord':'paperTap';
      },15);
      return;
    }
    const box = this.drawModalSheet(
      c,
      w,
      h,
      532,
      `小院手作 · 彩纸 ${st.paperBalance}`,
      'close_decor_modal',
      () => {
        this.screen = 'courtyard';
      }
    );

    const pageSize = 4;
    const totalPages = Math.max(1, Math.ceil(DECOR_CATALOG.length / pageSize));
    const safePage = Math.max(0, Math.min(totalPages - 1, this.decorPage));
    this.decorPage = safePage;
    const slice = DECOR_CATALOG.slice(safePage * pageSize, safePage * pageSize + pageSize);

    let y = box.y + 52;
    for (const spec of slice) {
      const owned = st.ownedDecorIds.includes(spec.id);
      const equipped = st.equippedDecor[spec.slot] === spec.id;
      const polished = st.polishedDecorIds.includes(spec.id);
      const rowRect: Rect = { x: box.x + 14, y, w: box.w - 28, h: 50 };
      this.brush.drawBadge(c, rowRect, {
        materialIdx: 4,
        tint: polished ? '#f8eed2' : equipped ? '#eaf2e3' : '#f4ecdc',
        tintAlpha: 0.88,
        edgeHex: polished ? '#d09b42' : equipped ? '#5b8269' : '#cbb898',
        radius: 9,
        shadow: false,
      });

      this.brush.drawCourtyardProp(
        c,
        spec.propAtlasIndex,
        rowRect.x + 26,
        rowRect.y + 27,
        34,
        false,
        spec.id === 'decor_photo_clip' ? st.deskPhotoId : null,
        spec.tintHex,
        polished,
        spec.id
      );

      paintText(c,spec.name,rowRect.x+50,rowRect.y+16,14,'#1e4637','left',700);
      const status = equipped ? '已摆好' : owned ? '在柜里' : spec.kind==='regular' ? spec.costPaper+' 张彩纸' : '朋友的纪念礼';
      paintText(c,status+(polished?' · 已精装':''),rowRect.x+50,rowRect.y+36,13,'#64543e','left',500);
      const actionLabel = equipped ? '看看' : '试摆';
      const btnW = w < 350 ? 74 : 84;
      this.drawBtn(
        c,
        `decor_act_${spec.id}`,
        actionLabel,
        { x: rowRect.x + rowRect.w - btnW - 8, y: rowRect.y + 3, w: btnW, h: 44 },
        owned ? (equipped ? 'ghost' : 'accent_green') : spec.kind === 'regular' ? 'primary' : 'ghost',
        'day',
        () => {
          this.decorTrial=spec;
          return 'paperTap';
        },
        12
      );
      y += 54;
    }

    // 分页导航栏
    const pageBarY = box.y + 274;
    const navBtnW = 76;
    this.drawBtn(
      c,
      'decor_prev_page',
      '◀ 上一页',
      { x: box.x + 14, y: pageBarY, w: navBtnW, h: 44 },
      'ghost',
      'day',
      () => {
        this.decorPage = (safePage + totalPages - 1) % totalPages;
        return 'paperTap';
      },
      11.5
    );
    paintText(
      c,
      `第 ${safePage + 1} / ${totalPages} 页`,
      box.x + box.w / 2,
      pageBarY + 22,
      11,
      '#6d5d46',
      'center',
      600
    );
    this.drawBtn(
      c,
      'decor_next_page',
      '下一页 ▶',
      { x: box.x + box.w - 14 - navBtnW, y: pageBarY, w: navBtnW, h: 44 },
      'ghost',
      'day',
      () => {
        this.decorPage = (safePage + 1) % totalPages;
        return 'paperTap';
      },
      11.5
    );

    // 精装焕新快捷入口（对当前页或已摆上的常规家具进行 60 彩纸精装焕新，延长长线收集）
    const polishCandidate =
      slice.find(
        (d) =>
          d.kind === 'regular' &&
          st.ownedDecorIds.includes(d.id) &&
          !st.polishedDecorIds.includes(d.id)
      ) ??
      DECOR_CATALOG.find(
        (d) =>
          d.kind === 'regular' &&
          st.ownedDecorIds.includes(d.id) &&
          !st.polishedDecorIds.includes(d.id)
      );

    if (st.ownedDecorIds.includes('decor_photo_clip') && st.ownedPhotoIds.length > 0) {
      const curTitle = st.deskPhotoId ? ALL_PHOTOS[st.deskPhotoId]?.title ?? '风景照' : '未夹照片';
      this.drawBtn(
        c,
        'cycle_desk_photo',
        `木夹相片：《${curTitle}》 · 换一张`,
        { x: box.x + 14, y: box.y + box.h - 154, w: box.w - 28, h: 44 },
        'ghost',
        'day',
        () => {
          const idx = st.deskPhotoId ? st.ownedPhotoIds.indexOf(st.deskPhotoId) : -1;
          const nextId = st.ownedPhotoIds[(idx + 1) % st.ownedPhotoIds.length];
          const r = this.engine.setDeskClipPhoto(nextId);
          this.save();
          if (r.message) this.showToast(r.message);
          return 'paperTap';
        },
        12
      );
    }

    if (polishCandidate) {
      this.drawBtn(
        c,
        'decor_polish_next',
        `✦ 精装焕新「${polishCandidate.name}」(${DECOR_POLISH_COST}彩纸)`,
        { x: box.x + 14, y: box.y + box.h - 104, w: box.w - 28, h: 44 },
        st.paperBalance >= DECOR_POLISH_COST ? 'secondary' : 'ghost',
        'day',
        () => {
          const r = this.engine.polishDecor(polishCandidate.id);
          this.save();
          if (r.message) this.showToast(r.message);
          return r.ok ? 'stampChord' : 'woodKnock';
        },
        w < 350 ? 11 : 12
      );
    }

    const adCheck = this.engine.canOfferAd('extra_paper');
    if (adCheck.available) {
      this.drawBtn(
        c,
        'ad_extra_paper',
        '🎬 看一段小剧场 · 领取 35 张温润彩纸',
        { x: box.x + 14, y: box.y + box.h - 54, w: box.w - 28, h: 44 },
        'accent_green',
        'day',
        () => {
          this.triggerRewardedAd('extra_paper');
          return 'stampChord';
        },
        12.5
      );
    } else if (!st.settings.bypassFirstDayAdGuard && st.ownedDecorIds.length < 24) {
      paintText(
        c,
        '前 15 分钟安静体验中 · 可选驿站小剧场稍后开放',
        box.x + box.w / 2,
        box.y + box.h - 28,
        10.5,
        '#867b67',
        'center',
        400
      );
    }
  }

  // ==================== 8. 六位朋友访客册与做客场景 ====================

  private renderVisitModal(c: CanvasRenderingContext2D, w: number, h: number, clockSec: number): void {
    const st = this.engine.state;
    const activeVisit = st.activeVisit;

    if (activeVisit) {
      const fid = activeVisit.friendId;
      const art = this.brush.getAssets();
      if (fid === 'otter' && activeVisit.hostCatId === 'xiaoju' && art.visitorHandoff && art.visitorPorch && art.visitorRowboat && art.storyOtterVisit) {
        const id = activeVisit.visitId;
        if (this.otterSceneId !== id) {
          this.otterSceneId = id;
          this.otterTouchTime = clockSec;
        }
        const photo = activeVisit.isReplay || this.otterPhotoOpen === id;
        const stage = photo ? 'photo' : activeVisit.completed ? 'placed' : this.otterBoatInHand === id ? 'holding' : 'offered';
        renderOtterPorch(c, this.brush, w, h, {
          handoff: art.visitorHandoff, porch: art.visitorPorch, boat: art.visitorRowboat, photo: art.storyOtterVisit, stage,
          heading: activeVisit.heading, replay: activeVisit.isReplay, date: st.friends.otter.visitDateStr,
          elapsed: clockSec - this.otterTouchTime, reduced: st.settings.reducedMotion, topInset: this.topInset,
          period: this.engine.getCurrentTimePeriod(), weather: this.engine.getWeatherSnapshot().kind, clock: clockSec,
          add: btn => this.registerBtn(btn),
          take: () => { this.otterBoatInHand = id; this.otterTouchTime = clockSec; return 'paperTap'; },
          place: heading => {
            const result = this.engine.chooseFriendVisitChoice(heading);
            if (!result.ok) return null;
            this.otterTouchTime = clockSec;
            this.save();
            return 'stampChord';
          },
          seePhoto: () => { this.otterPhotoOpen = id; this.otterTouchTime = clockSec; return 'paperTap'; },
          close: () => { this.engine.closeVisitScene(); this.otterBoatInHand = null; this.otterPhotoOpen = null; this.screen = 'courtyard'; this.save(); return 'paperTap'; },
        });
        return;
      }
      const meta = FRIENDS_CATALOG[fid];
      const dlg = FRIEND_DIALOGUES[fid];
      const fState = st.friends[fid];
      const hostName = CAT_PROFILES[activeVisit.hostCatId].name;
      const illustId = `illust_${fid}_visit`;
      const title = activeVisit.isReplay
        ? `做客回忆（${fState.visitDateStr ?? ''} · 接待猫：${hostName}）`
        : `${meta.name}来小院做客 · ${hostName}在家接待`;
      const box = this.drawModalSheet(c, w, h, 508, title, 'close_visit_scene', () => {
        this.engine.closeVisitScene();
        this.screen = 'courtyard';
        this.save();
      });

      const artW = box.w - 32;
      const artH = Math.round(artW * 0.62);
      this.brush.drawPhotoOrIllust(
        c,
        { x: box.x + 16, y: box.y + 52, w: artW, h: artH },
        null,
        illustId
      );

      let ty = box.y + 52 + artH + 20;
      const chosenOpt = dlg.visitChoices.find((ch) => ch.id === activeVisit.heading);
      const speech = chosenOpt ? chosenOpt.replyText : dlg.visitIntro;
      const lines = wrapChineseLines(c, speech, artW, 13);
      for (const ln of lines.slice(0, 3)) {
        paintText(c, ln, box.x + 16, ty, 13, '#223b32', 'left', 400);
        ty += 20;
      }

      if (activeVisit.completed && activeVisit.heading) {
        const cap = ILLUSTRATIONS[illustId]?.caption ?? '';
        paintText(
          c,
          `合影题注：「${cap}」`,
          box.x + 16,
          ty + 4,
          11.5,
          '#8b5536',
          'left',
          500
        );
        this.drawBtn(
          c,
          'finish_visit_scene',
          `收好${meta.familiarGiftName}与合影 · 送别朋友`,
          { x: box.x + 16, y: box.y + box.h - 58, w: artW, h: 46 },
          'primary',
          'day',
          () => {
            this.engine.closeVisitScene();
            this.screen = 'courtyard';
            this.save();
            return 'stampChord';
          },
          13
        );
      } else {
        const halfW = Math.floor((artW - 8) / 2);
        dlg.visitChoices.forEach((choice, idx) => {
          this.drawBtn(
            c,
            `visit_heading_${choice.id}`,
            choice.label,
            { x: box.x + 16 + idx * (halfW + 8), y: box.y + box.h - 58, w: halfW, h: 46 },
            idx === 0 ? 'accent_green' : 'primary',
            'day',
            () => {
              const r = this.engine.chooseFriendVisitChoice(choice.id);
              this.save();
              if (r.receivedGift) this.showToast(`收到熟识礼「${r.giftName}」与来访合影！`);
              return 'stampChord';
            },
            w < 350 ? 11.5 : 13
          );
        });
      }
      return;
    }

    const fid = this.visitFriendId;
    const meta = FRIENDS_CATALOG[fid];
    const fState = st.friends[fid];
    const dlg = FRIEND_DIALOGUES[fid];
    const box = this.drawModalSheet(
      c,
      w,
      h,
      558,
      '喵村访客册',
      'close_visit_modal',
      () => { this.screen = 'courtyard'; }
    );
    const left=box.x+16, inner=box.w-32;
    const btnY=box.y+box.h-58;
    const tabsY=btnY-102;
    const sceneY=box.y+57;
    const sceneH=Math.min(146,Math.max(54,tabsY-sceneY-174));
    const scene=this.getTownDioramaImg(meta.townId);
    const photo={x:left+4,y:sceneY+4,w:inner-8,h:sceneH-8};
    c.fillStyle='#cbb296';c.fillRect(left+1,sceneY+2,inner,sceneH);
    c.fillStyle='#fffaf0';c.fillRect(left,sceneY,inner,sceneH);
    if(fState.firstVisitCompleted && fid==='otter' && fState.hostCatId==='xiaoju'){
      this.brush.drawPhotoOrIllust(c,photo,null,'illust_otter_visit');
    }else if(scene){
      const scale=Math.max(photo.w/scene.width,photo.h/scene.height);
      const sw=photo.w/scale,sh=photo.h/scale;
      c.drawImage(scene,(scene.width-sw)/2,(scene.height-sh)*.46,sw,sh,photo.x,photo.y,photo.w,photo.h);
    }
    const nameY=sceneY+sceneH+21;
    paintText(c,meta.name,left,nameY,19,'#264836','left',700);
    paintText(c,meta.townName,left+inner,nameY,15,'#746047','right',500);
    const visits=fState.visitedTripIds.length;
    const playHint=meta.minigameTheme && !fState.completedAttempts ? '再陪我玩一局「'+meta.minigameLabel.split('（')[0]+'」。' : '';
    const note=fState.firstVisitCompleted
      ? (fState.visitDateStr??'那天')+'，'+CAT_PROFILES[fState.hostCatId??'xiaoju'].name+'在小院接待了我。'
      : fState.familiarUnlocked ? dlg.inviteNote.replace(/^.*?「/,'「')
      : '到'+meta.townName+'串门三趟，就能约我去小院。'+playHint;
    const lines=wrapChineseLines(c,note,inner,15);
    lines.forEach((line,i)=>paintText(c,line,left,nameY+29+i*20,15,'#453d32','left',500));
    const detailY=tabsY-40;
    const keepsake=(fState.firstGiftClaimed?'已收到':'初识礼')+' · '+meta.firstGiftName;
    paintText(c,keepsake,left,detailY,13,'#69573f','left',500);
    const status=fState.firstVisitCompleted?'已留在小院 · '+meta.familiarGiftName:
      fState.familiarUnlocked?'来访会带 · '+meta.familiarGiftName:
      '已到访 '+visits+' 趟'+(meta.minigameTheme?' · 已同玩 '+fState.completedAttempts+' 局':'');
    paintText(c,status,left,detailY+20,13,'#69573f','left',500);

    const friendList=Object.values(FRIENDS_CATALOG);
    const tabW=(inner-12)/3;
    friendList.forEach((friend,i)=>{
      this.drawBtn(c,'visit_pick_'+friend.id,friend.name,
        {x:left+(i%3)*(tabW+6),y:tabsY+Math.floor(i/3)*49,w:tabW,h:44},
        friend.id===fid?'accent_green':'ghost','day',()=>{this.visitFriendId=friend.id;return 'paperTap';},13);
    });
    if (fState.firstVisitCompleted) {
      const hostCat = fState.hostCatId ? CAT_PROFILES[fState.hostCatId].name : '小橘';
      this.drawBtn(
        c,
        'replay_otter_visit',
        `重温做客回忆（当时由${hostCat}接待）`,
        { x: box.x + 16, y: btnY, w: box.w - 32, h: 46 },
        'accent_green',
        'day',
        () => {
          this.engine.startFriendVisit(fid, true);
          return 'paperTap';
        },
        13
      );
    } else if (fState.familiarUnlocked) {
      const away = Boolean(st.activeTrip);
      this.drawBtn(
        c,
        'invite_otter_now',
        away ? '等猫回家结算后再请他来' : `请${meta.name}来小院坐坐`,
        { x: box.x + 16, y: btnY, w: box.w - 32, h: 46 },
        away ? 'ghost' : 'primary',
        'day',
        () => {
          const r = this.engine.startFriendVisit(fid, false);
          this.save();
          if (!r.ok && r.message) this.showToast(r.message);
          return r.ok ? 'lanternChime' : 'paperTap';
        },
        13.5
      );
    } else {
      this.drawBtn(
        c,
        'visit_back_courtyard',
        '回小院',
        { x: box.x + 16, y: btnY, w: box.w - 32, h: 46 },
        'ghost',
        'day',
        () => {
          this.screen = 'courtyard';
          return 'paperTap';
        },
        13
      );
    }
  }
}
import { drawMomoPrint } from './roster-keepsake.ts';
