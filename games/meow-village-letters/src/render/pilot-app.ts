// 《喵村来信》正式全流程交互舞台与手作缝线界面控制器
import {
  ALL_PHOTOS,
  BENTO_CATALOG,
  CAT_PROFILES,
  CHARM_CATALOG,
  DECOR_CATALOG,
  ILLUSTRATIONS,
  RIVERBEND_PHOTOS,
} from '../content/catalog.ts';
import { OTTER_DIALOGUES, PROLOGUE_SCRIPTS } from '../content/letters.ts';
import { DAILY_MINIGAME_PAPER_CAP, MeowVillageEngine } from '../core/engine.ts';
import {
  MOOD_LABELS,
  MOOD_ORDER,
  TOWNS,
  hitRect,
  sanitizeViewport,
  type Rect,
  type SoundCue,
  type ValidViewport,
} from '../core/slice.ts';
import { cellKey, getOccupiedCells } from '../core/solver.ts';
import type { BentoId, CatId, CharmId, DestinationTownId, TimeMood } from '../core/types.ts';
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
  CraftUiBrush,
  MOOD_VISUALS,
  paintText,
  wrapChineseLines,
  type SurfaceMaker,
} from './ui-primitives.ts';

export type UiScreen =
  | 'title_home'
  | 'cat_roster'
  | 'courtyard'
  | 'world_map'
  | 'town_scenic'
  | 'bag_modal'
  | 'letter_modal'
  | 'boat_game'
  | 'album_modal'
  | 'decor_modal'
  | 'visit_modal'
  | 'settings_modal'
  | 'village_notes';

export interface UiButton {
  id: string;
  label: string;
  rect: Rect;
  run: () => SoundCue | null;
}

const COURTYARD_LAMPS: Array<{ id: string; x: number; y: number; r: number }> = [
  { id: 'cy_left', x: 0.492, y: 0.168, r: 72 },
  { id: 'cy_mid', x: 0.728, y: 0.212, r: 78 },
  { id: 'cy_win', x: 0.66, y: 0.20, r: 80 },
  { id: 'cy_gate', x: 0.862, y: 0.562, r: 72 },
];

export class PilotAppRenderer {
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
  private rosterPosePreview = 0;
  private stampAnim = 0;
  private welcomeDismissedCats = new Set<CatId>();
  private pentatonicStep = 0;

  // 子界面临时交互状态
  private rosterFocusId = 'xiaoju';
  private mapSelectedTownId = 'riverbend';
  private confirmResetPending = false;
  private draftBento: BentoId = 'nori_riceball';
  private draftCharm: CharmId | null = 'umbrella';
  private draftTown: DestinationTownId = 'riverbend';
  private draftDuration: 2 | 6 | 10 = 2;
  private viewingTripId: string | null = null;
  private albumTab: 'photos' | 'stories' | 'boat_memory' = 'photos';
  private focusedPhotoId: string | null = null;
  private selectedPieceId: string | null = null;
  private selectedPieceRot: 0 | 1 | 2 | 3 = 0;
  private scenicFocusedSpotId: string | null = null;
  private scenicTownOverride: DestinationTownId | null = null;
  private courtyardLanternBright = true;

  private buttons: UiButton[] = [];
  private advanceClockFn?: (deltaMs: number) => void;
  private resetClockFn?: () => void;
  private persistFn?: () => void;
  private syncAudioFn?: () => void;

  constructor(
    engine: MeowVillageEngine,
    makeSurface: SurfaceMaker,
    opts?: {
      startScreen?: UiScreen;
      onAdvanceClock?: (deltaMs: number) => void;
      onResetClock?: () => void;
      onPersist?: () => void;
      onSyncAudio?: () => void;
    }
  ) {
    this.engine = engine;
    this.brush = new CraftUiBrush(makeSurface);
    this.advanceClockFn = opts?.onAdvanceClock;
    this.resetClockFn = opts?.onResetClock;
    this.persistFn = opts?.onPersist;
    this.syncAudioFn = opts?.onSyncAudio;

    if (opts?.startScreen) {
      this.screen = opts.startScreen;
    } else {
      this.screen = 'title_home';
    }
    this.rosterFocusId = engine.state.activeCatId ?? 'xiaoju';
    this.syncBagDraft();
  }

  public setAssets(assets: SliceAssets): void {
    this.brush.setAssets(assets);
  }

  public setPressedId(id: string | null): void {
    this.pressedId = id;
  }

  public getButtons(): UiButton[] {
    return this.buttons;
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

  private syncBagDraft(): void {
    const b = this.engine.state.lastBag;
    this.draftBento = b.bentoId;
    this.draftCharm = b.charmId;
    this.draftTown = b.townId;
    this.draftDuration = b.durationHours;
  }

  public step(dtSec: number): boolean {
    const dt = Math.max(0, Math.min(0.1, dtSec));
    let active = false;
    if (this.catBounce > 0) {
      this.catBounce = Math.max(0, this.catBounce - dt * 3.0);
      active = true;
    }
    if (this.stampAnim > 0) {
      this.stampAnim = Math.max(0, this.stampAnim - dt * 2.2);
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
    reducedMotion: boolean
  ): { drawX: number; drawY: number; drawW: number; drawH: number } {
    const cfg = MOOD_VISUALS[mood];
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
      mist.addColorStop(0, `rgba(244, 240, 246, ${(cfg.dawnMistAlpha * 0.85).toFixed(3)})`);
      mist.addColorStop(1, 'rgba(232, 238, 240, 0)');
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
    fontSize = 13
  ): void {
    const cfg = MOOD_VISUALS[mood];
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
      this.brush.drawBadge(c, rect, {
        materialIdx: mood === 'night' ? 3 : 6,
        tint: cfg.hudBaseHex,
        tintAlpha: cfg.hudAlpha,
        edgeHex: cfg.hudEdgeHex,
        stitchHex: cfg.stitchHex,
        radius: Math.min(22, rect.h / 2),
        pressed,
      });
      paintText(c, label, rect.x + rect.w / 2, rect.y + rect.h / 2, fontSize, cfg.hudInk, 'center', 600);
    }
    this.registerBtn({ id, label, rect, run });
  }

  private createHomeHost(): HomeHostContext {
    return {
      engine: this.engine,
      brush: this.brush,
      rosterFocusId: this.rosterFocusId,
      mapSelectedTownId: this.mapSelectedTownId,
      confirmResetPending: this.confirmResetPending,
      setRosterFocusId: (id) => {
        this.rosterFocusId = id;
        this.rosterPosePreview = 0;
      },
      setMapSelectedTownId: (id) => {
        this.mapSelectedTownId = id;
      },
      setConfirmResetPending: (v) => {
        this.confirmResetPending = v;
      },
      stepCatPosePreview: () => {
        this.rosterPosePreview = (this.rosterPosePreview + 1) % 4;
      },
      getCatPosePreview: () => this.rosterPosePreview,
      getCatBounce: () => this.catBounce,
      triggerCatBounce: () => {
        this.catBounce = 1;
      },
      drawDioramaCover: (c, w, h, img, mood, lamps, clockSec, reducedMotion) =>
        this.drawDioramaCover(c, w, h, img, mood, lamps, clockSec, reducedMotion),
      drawBtn: (c, id, label, rect, variant, mood, run, fontSize) =>
        this.drawBtn(c, id, label, rect, variant, mood, run, fontSize),
      registerBtn: (btn) => this.registerBtn(btn),
      drawModalSheet: (c, w, h, desiredH, title, closeId, onClose) =>
        this.drawModalSheet(c, w, h, desiredH, title, closeId, onClose),
      openScreen: (next, presetTown) => {
        if (presetTown) {
          this.syncBagDraft();
          this.draftTown = presetTown;
        }
        if (next === 'bag_modal' && !presetTown) {
          this.syncBagDraft();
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

    if (this.screen === 'title_home') {
      renderTitleHome(this.createHomeHost(), c, w, h, clockSec);
    } else if (this.screen === 'cat_roster') {
      renderCatRoster(this.createHomeHost(), c, w, h, clockSec);
    } else if (this.screen === 'world_map') {
      renderWorldMap(this.createHomeHost(), c, w, h, clockSec);
    } else if (this.screen === 'town_scenic') {
      this.renderScenicTown(c, w, h, clockSec, nowMs);
    } else if (this.screen === 'boat_game') {
      this.renderBoatGameScreen(c, w, h, clockSec);
    } else {
      // 严禁底层文字或按钮穿透：仅当在 courtyard 本身时才画小院 HUD 与底部按钮
      const isBaseCourtyard = this.screen === 'courtyard';
      this.renderCourtyardBase(c, w, h, clockSec, nowMs, isBaseCourtyard);
      if (this.screen === 'bag_modal') this.renderBagModal(c, w, h);
      else if (this.screen === 'letter_modal') this.renderLetterModal(c, w, h);
      else if (this.screen === 'album_modal') this.renderAlbumModal(c, w, h);
      else if (this.screen === 'decor_modal') this.renderDecorModal(c, w, h);
      else if (this.screen === 'visit_modal') this.renderVisitModal(c, w, h);
      else if (this.screen === 'settings_modal') renderSettingsModal(this.createHomeHost(), c, w, h);
      else if (this.screen === 'village_notes') renderVillageNotesModal(this.createHomeHost(), c, w, h);
    }

    // 全局轻反馈 Toast（严格避免跨屏残留）
    if (this.toastText && (this.toastScreen === this.screen || this.screen === 'courtyard')) {
      c.font = '500 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
      const tw = Math.min(w - 28, Math.round(c.measureText(this.toastText).width + 30));
      const toastY =
        this.screen === 'courtyard' || this.screen === 'town_scenic' || this.screen === 'world_map'
          ? 84
          : this.screen === 'title_home'
            ? 124
            : h - 114;
      const tr: Rect = { x: Math.round((w - tw) / 2), y: toastY, w: tw, h: 32 };
      this.brush.drawBadge(c, tr, {
        materialIdx: 2,
        tint: '#1e4235',
        tintAlpha: 0.94,
        edgeHex: '#122b22',
        stitchHex: 'rgba(235, 222, 194, 0.45)',
        radius: 16,
      });
      paintText(c, this.toastText, tr.x + tr.w / 2, tr.y + tr.h / 2, 12.5, '#fbf6eb', 'center', 500);
    }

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
    const cfg = MOOD_VISUALS[mood];
    const lamps = [...COURTYARD_LAMPS];
    if (st.equippedDecor.corner === 'decor_moss_lantern') {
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
      st.settings.reducedMotion
    );

    // 绘制已摆放在小院里的立体陈设
    for (const spec of DECOR_CATALOG) {
      if (st.equippedDecor[spec.slot] !== spec.id) continue;
      const px = stage.drawX + spec.courtyardPos.x * stage.drawW;
      const py = stage.drawY + spec.courtyardPos.y * stage.drawH;
      const flip = spec.id === 'gift_otter_boat' && st.otter.chosenHeading === 'casement';
      this.brush.drawCourtyardProp(
        c,
        spec.propAtlasIndex,
        px,
        py,
        Math.round(stage.drawW * 0.145),
        flip,
        spec.id === 'decor_photo_clip' ? st.deskPhotoId : null
      );
    }

    const phase = this.engine.getTripPhase();
    const catId = st.activeCatId ?? 'xiaoju';

    if (phase === 'idle') {
      const fx = stage.drawX + 0.53 * stage.drawW;
      const showWelcomeCard = interactive && !st.tutorialDone && !this.welcomeDismissedCats.has(catId);
      const fy = stage.drawY + (showWelcomeCard ? 0.46 : 0.515) * stage.drawH;
      const pose = mood === 'night' ? 3 : this.catPoseIndex;
      const hit = this.brush.drawRelitCat(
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
        { dx: 0.15, dy: -0.95, hasLit: mood !== 'day' }
      );
      if (interactive) {
        this.registerBtn({
          id: 'pet_home_cat',
          label: `摸摸在家的${CAT_PROFILES[catId].name}`,
          rect: hit,
          run: () => {
            this.catBounce = 1;
            this.catPoseIndex = (this.catPoseIndex + 1) % 3;
            this.showToast(`${CAT_PROFILES[catId].name}在石毯上舒服地转了个身`);
            return 'ripple';
          },
        });

        // 小院无功利微互动：廊下铜灯开关
        const lanternX = Math.max(12, Math.min(w - 58, Math.round(stage.drawX + 0.728 * stage.drawW - 23)));
        const lanternY = Math.max(82, Math.min(h - 140, Math.round(stage.drawY + 0.212 * stage.drawH - 22)));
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

        // 初入小院剧情衔接引导信笺（自然衔接八猫名册里的出门缘由到首趟村口试走）
        if (showWelcomeCard) {
          const prol = PROLOGUE_SCRIPTS[catId];
          const cw = Math.min(w - 24, 344);
          const introLines = wrapChineseLines(c, prol.welcomeIntro, cw - 28, w < 350 ? 11.5 : 12.5);
          const lineH = w < 350 ? 17 : 19;
          const ch = 44 + Math.min(4, introLines.length) * lineH + 54;
          const cardY = Math.max(Math.round(hit.y + hit.h + 6), h - 72 - ch);
          const wr: Rect = { x: Math.round((w - cw) / 2), y: cardY, w: cw, h: ch };

          this.brush.drawBadge(c, wr, {
            materialIdx: 6,
            tint: '#fbf5e8',
            tintAlpha: 0.94,
            edgeHex: '#bfa885',
            stitchHex: 'rgba(154, 130, 96, 0.45)',
            radius: 12,
            cutCorner: true,
          });
          this.brush.drawCatHead(c, catId, wr.x + 26, wr.y + 22, 28);
          paintText(c, prol.welcomeTitle, wr.x + 46, wr.y + 22, 13.5, '#1e4637', 'left', 700);
          introLines.slice(0, 4).forEach((ln, idx) => {
            paintText(c, ln, wr.x + 14, wr.y + 48 + idx * lineH, w < 350 ? 11.5 : 12.5, '#2b3f36', 'left', 400);
          });

          const dismissW = w < 350 ? 86 : 96;
          const goW = cw - 28 - dismissW - 8;
          const btnY = wr.y + wr.h - 52;
          this.drawBtn(
            c,
            'welcome_dismiss',
            '先逛小院',
            { x: wr.x + 14, y: btnY, w: dismissW, h: 44 },
            'ghost',
            mood,
            () => {
              this.welcomeDismissedCats.add(catId);
              return 'paperTap';
            },
            12
          );
          this.drawBtn(
            c,
            'welcome_open_bag',
            '替它装好饭团 · 去村口',
            { x: wr.x + 14 + dismissW + 8, y: btnY, w: goW, h: 44 },
            'primary',
            mood,
            () => {
              this.welcomeDismissedCats.add(catId);
              this.syncBagDraft();
              this.screen = 'bag_modal';
              return 'paperTap';
            },
            w < 350 ? 11.5 : 12.5
          );
        }
      }
    } else if (phase === 'traveling' && st.activeTrip) {
      const remSec = Math.max(1, Math.ceil((st.activeTrip.returnAtMs - nowMs) / 1000));
      const remLabel =
        remSec >= 3600
          ? `约剩 ${(remSec / 3600).toFixed(1)} 小时`
          : remSec >= 60
            ? `约剩 ${Math.ceil(remSec / 60)} 分钟`
            : `约 ${remSec} 秒到家`;
      const townName =
        st.activeTrip.townId === 'courtyard_edge'
          ? '村口'
          : st.activeTrip.townId === 'riverbend'
            ? '河湾镇'
            : '雾松镇';
      const totalMs = Math.max(1000, st.activeTrip.returnAtMs - st.activeTrip.startAtMs);
      const progress = Math.max(0.05, Math.min(1, (nowMs - st.activeTrip.startAtMs) / totalMs));

      const cardW = Math.min(w - 28, 294);
      const cardRect: Rect = { x: Math.round((w - cardW) / 2), y: Math.round(h * 0.40), w: cardW, h: 122 };
      this.brush.drawBadge(c, cardRect, {
        materialIdx: 6,
        tint: '#fbf5e8',
        tintAlpha: 0.92,
        edgeHex: '#bfa885',
        stitchHex: 'rgba(154, 130, 96, 0.45)',
        radius: 12,
        cutCorner: true,
      });

      paintText(
        c,
        `${CAT_PROFILES[st.activeTrip.catId].name}正在去${townName}的路上 · ${remLabel}`,
        cardRect.x + 14,
        cardRect.y + 24,
        12.5,
        '#204537',
        'left',
        600
      );

      // 旅途进展缝线进度条
      const barRect: Rect = { x: cardRect.x + 14, y: cardRect.y + 44, w: cardW - 28, h: 8 };
      c.save();
      c.fillStyle = '#e5d8be';
      c.fillRect(barRect.x, barRect.y, barRect.w, barRect.h);
      c.fillStyle = '#c84b31';
      c.fillRect(barRect.x, barRect.y, Math.round(barRect.w * progress), barRect.h);
      c.restore();

      if (interactive) {
        const midReached = this.engine.isMidpointReached();
        const pocketWatchW = 92;
        const viewBtnW = cardW - 28 - pocketWatchW - 8;

        this.drawBtn(
          c,
          'go_scenic_trip',
          st.activeTrip.townId === 'courtyard_edge'
            ? midReached
              ? '读途中短笺'
              : '看看院外竹栏'
            : midReached
              ? '✉ 拆途中短笺 · 看实景'
              : '去沿途风景看看',
          { x: cardRect.x + 14, y: cardRect.y + 64, w: viewBtnW, h: 44 },
          'accent_green',
          mood,
          () => {
            if (st.activeTrip?.townId === 'courtyard_edge') {
              if (this.engine.isMidpointReached()) {
                const mid = this.engine.readMidpointNote();
                this.showToast(mid.note ?? '它正慢悠悠在村口闻饭香呢');
              } else {
                this.showToast('再等一会儿，就能收到从村口寄回的途中短笺');
              }
            } else {
              this.scenicTownOverride = null;
              this.screen = 'town_scenic';
            }
            return 'paperTap';
          },
          12
        );

        this.drawBtn(
          c,
          'fast_forward_trip',
          midReached ? '⌚ 迎归家' : '⌚ 拨快钟',
          { x: cardRect.x + 14 + viewBtnW + 8, y: cardRect.y + 64, w: pocketWatchW, h: 44 },
          'ghost',
          mood,
          () => {
            if (!this.advanceClockFn || !st.activeTrip) return 'paperTap';
            const target = midReached ? st.activeTrip.returnAtMs + 500 : st.activeTrip.midpointAtMs + 500;
            this.advanceClockFn(Math.max(1000, target - nowMs));
            this.save();
            this.showToast(midReached ? '院钟轻响，猫已经回到院门信箱旁！' : '时辰过半，信箱里飘落一封途中短笺');
            return 'lanternChime';
          },
          11.5
        );
      }
    } else if (phase === 'returned_pending' && st.activeTrip && interactive) {
      const cardW = Math.min(w - 32, 276);
      const mr: Rect = { x: Math.round((w - cardW) / 2), y: Math.round(h * 0.43), w: cardW, h: 54 };
      this.drawBtn(
        c,
        'claim_returned_mailbox',
        `✉ ${CAT_PROFILES[st.activeTrip.catId].name}回来了 · 点此拆信领奖`,
        mr,
        'primary',
        mood,
        () => {
          const res = this.engine.settleActiveTrip();
          if (res.ok && res.trip) {
            this.viewingTripId = res.trip.tripId;
            this.screen = 'letter_modal';
            this.save();
            if (res.firstPhotoHint) this.showToast(res.firstPhotoHint);
          }
          return 'stampChord';
        },
        13.5
      );
    }

    // 若不是纯粹小院主舞台（例如弹窗打开中），不再绘制顶栏/底栏，彻底消除底层穿透与贴顶裁切！
    if (!interactive) return;

    // 顶部左侧暖棉纸状态名牌（距顶 12px，距右按钮留足 150px，绝不越界不裁切）
    const padX = w < 350 ? 10 : 14;
    const rightGroupW = 44 * 3 + 5 * 2;
    const plaqueW = Math.min(w - padX * 2 - rightGroupW - 8, 214);
    const plaqueRect: Rect = { x: padX, y: 12, w: plaqueW, h: 58 };
    this.brush.drawBadge(c, plaqueRect, {
      materialIdx: mood === 'night' ? 3 : 6,
      tint: cfg.hudBaseHex,
      tintAlpha: 0.90,
      edgeHex: cfg.hudEdgeHex,
      stitchHex: cfg.stitchHex,
      radius: 10,
      cutCorner: true,
    });

    const rbVisits = st.otter.visitedTripIds.length;
    paintText(
      c,
      `彩纸 ${st.paperBalance} · 河湾 ${rbVisits} 访 · ${CAT_PROFILES[catId].name}`,
      plaqueRect.x + 10,
      plaqueRect.y + 19,
      w < 350 ? 10.5 : 11.5,
      cfg.hudInk,
      'left',
      700
    );
    const bm = st.cats[catId].bookmarkText;
    const maxBmChars = w < 350 ? 12 : 17;
    paintText(
      c,
      bm.length > maxBmChars ? bm.slice(0, maxBmChars - 1) + '…' : bm,
      plaqueRect.x + 10,
      plaqueRect.y + 39,
      w < 350 ? 10 : 10.5,
      mood === 'night' ? '#dfd3bc' : '#6c6252',
      'left',
      500
    );

    // 右上角三枚 44×44 圆扣：伙伴（名册）、天色、设置
    const topY = 12;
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
        if (this.engine.getTripPhase() !== 'idle') {
          this.showToast('当前伙伴还在外头或待拆信，归家结算后再换伴吧');
          return 'woodKnock';
        }
        this.rosterFocusId = st.activeCatId ?? 'xiaoju';
        this.screen = 'cat_roster';
        return 'paperTap';
      },
    });

    const moodShort = mood === 'day' ? '昼' : mood === 'night' ? '夜' : '晨';
    this.drawBtn(c, 'cycle_mood', moodShort, moodRect, 'secondary', mood, () => {
      const next = MOOD_ORDER[(MOOD_ORDER.indexOf(mood) + 1) % MOOD_ORDER.length];
      this.engine.setMood(next);
      this.save();
      this.showToast(`小院天色已转为${MOOD_LABELS[next]}`);
      return 'lanternChime';
    });

    this.drawBtn(c, 'open_settings', '设', setRect, 'secondary', mood, () => {
      this.confirmResetPending = false;
      this.screen = 'settings_modal';
      return 'paperTap';
    });

    // 首次凑齐 80 彩纸制作首件木夹底座的温柔提示
    if (st.tutorialDone && st.paperBalance >= 80 && !st.ownedDecorIds.includes('decor_photo_clip')) {
      const tipW = Math.min(w - 24, 300);
      this.drawBtn(
        c,
        'quick_craft_clip',
        '✦ 彩纸够 80 了 · 点此做个「木夹底座」夹照片',
        { x: Math.round((w - tipW) / 2), y: h - 118, w: tipW, h: 44 },
        'accent_green',
        mood,
        () => {
          const r = this.engine.craftOrToggleDecor('decor_photo_clip');
          this.save();
          if (r.message) this.showToast(r.message);
          return 'stampChord';
        },
        12
      );
    }

    // 底部 5 枚手作缝线导航按钮（320px 下每枚 56×46px >= 44px，零重叠直达全功能）
    const gap = w < 350 ? 5 : 6;
    const navY = h - 14 - 46;
    const btnW = Math.floor((w - padX * 2 - gap * 4) / 5);
    const fs = w < 350 ? 11.5 : 12.5;

    const mainLabel =
      phase === 'returned_pending' ? '拆信' : phase === 'traveling' ? '旅途' : !st.tutorialDone ? '试走' : '出发';

    this.drawBtn(
      c,
      'nav_depart',
      mainLabel,
      { x: padX, y: navY, w: btnW, h: 46 },
      'primary',
      mood,
      () => {
        if (phase === 'returned_pending') {
          const res = this.engine.settleActiveTrip();
          if (res.ok && res.trip) {
            this.viewingTripId = res.trip.tripId;
            this.screen = 'letter_modal';
            this.save();
          }
          return 'stampChord';
        }
        if (phase === 'traveling') {
          if (st.activeTrip?.townId === 'courtyard_edge') {
            const mid = this.engine.readMidpointNote();
            this.showToast(mid.note ?? '它正在村口慢悠悠转呢');
          } else {
            this.scenicTownOverride = null;
            this.screen = 'town_scenic';
          }
          return 'paperTap';
        }
        this.syncBagDraft();
        this.screen = 'bag_modal';
        return 'paperTap';
      },
      fs
    );

    this.drawBtn(
      c,
      'nav_map',
      '地图',
      { x: padX + (btnW + gap), y: navY, w: btnW, h: 46 },
      'secondary',
      mood,
      () => {
        this.mapSelectedTownId = this.draftTown;
        this.screen = 'world_map';
        return 'paperTap';
      },
      fs
    );

    this.drawBtn(
      c,
      'nav_album',
      '图鉴',
      { x: padX + (btnW + gap) * 2, y: navY, w: btnW, h: 46 },
      'secondary',
      mood,
      () => {
        this.focusedPhotoId = null;
        this.screen = 'album_modal';
        return 'paperTap';
      },
      fs
    );

    this.drawBtn(
      c,
      'nav_decor',
      '布置',
      { x: padX + (btnW + gap) * 3, y: navY, w: btnW, h: 46 },
      'secondary',
      mood,
      () => {
        this.screen = 'decor_modal';
        return 'paperTap';
      },
      fs
    );

    const canInvite = st.otter.familiarUnlocked && !st.otter.firstVisitCompleted;
    this.drawBtn(
      c,
      'nav_visit',
      canInvite ? '来访✦' : '访客',
      { x: padX + (btnW + gap) * 4, y: navY, w: btnW, h: 46 },
      canInvite ? 'accent_green' : 'secondary',
      mood,
      () => {
        this.screen = 'visit_modal';
        return 'paperTap';
      },
      fs
    );
  }

  // ==================== 2. 旅途微缩实景视窗 ====================

  private renderScenicTown(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    clockSec: number,
    nowMs: number
  ): void {
    const st = this.engine.state;
    const mood = st.settings.mood;
    const cfg = MOOD_VISUALS[mood];
    const trip = st.activeTrip;
    const townId: DestinationTownId =
      this.scenicTownOverride ??
      (trip && (trip.townId === 'riverbend' || trip.townId === 'mistsong') ? trip.townId : 'riverbend');
    const town = TOWNS[townId];
    const img =
      townId === 'riverbend'
        ? this.brush.getAssets().riverbendDiorama
        : this.brush.getAssets().mistsongDiorama;

    const lamps = town.lanterns.map((l) => ({ x: l.pos.x, y: l.pos.y, r: l.radius }));
    const stage = this.drawDioramaCover(c, w, h, img, mood, lamps, clockSec, st.settings.reducedMotion);

    const catId = trip?.catId ?? st.activeCatId ?? 'xiaoju';
    const fx = stage.drawX + town.catAnchor.x * stage.drawW;
    const fy = stage.drawY + town.catAnchor.y * stage.drawH;
    this.brush.drawRelitCat(
      c,
      catId,
      mood === 'night' ? 3 : 2,
      fx,
      fy,
      Math.round(stage.drawW * 0.165),
      this.catBounce,
      clockSec,
      st.settings.reducedMotion,
      cfg,
      { dx: 0.4, dy: -0.9, hasLit: mood !== 'day' }
    );

    for (const sp of town.spots) {
      const bx = Math.max(24, Math.min(w - 24, Math.round(stage.drawX + (sp.anchor.x + sp.pillOffset.x * 0.4) * stage.drawW)));
      const by = Math.max(92, Math.min(h - 165, Math.round(stage.drawY + (sp.anchor.y + sp.pillOffset.y * 0.5) * stage.drawH)));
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
          this.scenicFocusedSpotId = this.scenicFocusedSpotId === sp.id ? null : sp.id;
          return sp.sound;
        },
      });
    }

    const activeSpot = town.spots.find((s) => s.id === this.scenicFocusedSpotId);
    if (activeSpot) {
      const cw = Math.min(w - 28, 292);
      const lines = wrapChineseLines(c, `${activeSpot.trackLabel}：${activeSpot.note}`, cw - 24, 12.5);
      const ch = 26 + lines.length * 18;
      const cr: Rect = { x: Math.round((w - cw) / 2), y: 98, w: cw, h: ch };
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

    if (trip && this.engine.isMidpointReached()) {
      const mid = this.engine.readMidpointNote();
      const cw = Math.min(w - 24, 320);
      const lines = wrapChineseLines(c, `途中短笺：${mid.note ?? ''}`, cw - 24, 13);
      const hasOtter = Boolean(mid.canMeetOtter);
      const ch = 30 + lines.length * 19 + (hasOtter ? 52 : 0);
      const cr: Rect = { x: Math.round((w - cw) / 2), y: h - 14 - 46 - 12 - ch, w: cw, h: ch };
      this.brush.drawBadge(c, cr, {
        materialIdx: 6,
        tint: '#fbf5e8',
        tintAlpha: 0.94,
        edgeHex: '#bfa885',
        stitchHex: 'rgba(154, 130, 96, 0.45)',
        radius: 10,
        cutCorner: true,
      });
      lines.forEach((ln, i) => paintText(c, ln, cr.x + 12, cr.y + 20 + i * 19, 13, '#223e34', 'left', 500));
      if (hasOtter) {
        this.drawBtn(
          c,
          'meet_otter_play',
          '水獭招手：陪船主摆摆三件行李',
          { x: cr.x + 12, y: cr.y + ch - 50, w: cw - 24, h: 44 },
          'accent_green',
          mood,
          () => {
            this.engine.openOrResumeBoatGame({ isReplay: false });
            this.selectedPieceId = null;
            this.selectedPieceRot = 0;
            this.screen = 'boat_game';
            this.save();
            return 'woodKnock';
          },
          12.5
        );
      }
    }

    const padX = w < 350 ? 12 : 16;
    paintText(c, town.name, padX, 28, 22, cfg.topInk, 'left', 700, true);
    paintText(c, town.subtitles[mood], padX, 52, 11.5, cfg.subInk, 'left', 500);

    const navY = h - 14 - 46;
    this.drawBtn(
      c,
      'back_to_courtyard',
      '← 回小院',
      { x: padX, y: navY, w: 92, h: 46 },
      'secondary',
      mood,
      () => {
        this.screen = 'courtyard';
        return 'paperTap';
      }
    );

    if (trip && nowMs < trip.returnAtMs && this.advanceClockFn) {
      const midReached = this.engine.isMidpointReached();
      this.drawBtn(
        c,
        'scenic_ff',
        midReached ? '⌚ 迎归家' : '⌚ 拨快钟',
        { x: padX + 98, y: navY, w: 98, h: 46 },
        'primary',
        mood,
        () => {
          const target = midReached ? trip.returnAtMs + 500 : trip.midpointAtMs + 500;
          this.advanceClockFn!(Math.max(1000, target - nowMs));
          this.save();
          if (midReached) {
            this.screen = 'courtyard';
            this.showToast('猫已经回到院门信箱旁啦！');
          } else {
            this.showToast('收到一封途中短笺！');
          }
          return 'lanternChime';
        },
        12.5
      );
    }

    this.drawBtn(
      c,
      'scenic_mood',
      MOOD_LABELS[mood],
      { x: w - padX - 88, y: navY, w: 88, h: 46 },
      'secondary',
      mood,
      () => {
        const next = MOOD_ORDER[(MOOD_ORDER.indexOf(mood) + 1) % MOOD_ORDER.length];
        this.engine.setMood(next);
        this.save();
        return 'lanternChime';
      },
      12.5
    );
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
    const mw = Math.min(w - padX * 2, 392);
    const mh = Math.min(h - 24, desiredH);
    const mx = Math.round((w - mw) / 2);
    const my = Math.round((h - mh) / 2);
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

  // ==================== 3. 实物行囊台与选镇出发模态窗 ====================

  private renderBagModal(c: CanvasRenderingContext2D, w: number, h: number): void {
    const st = this.engine.state;
    const catId = st.activeCatId ?? 'xiaoju';
    const isPrologue = !st.tutorialDone;
    const box = this.drawModalSheet(
      c,
      w,
      h,
      isPrologue ? 414 : 522,
      isPrologue ? `替${CAT_PROFILES[catId].name}装份村口试走行囊` : `替${CAT_PROFILES[catId].name}准备行囊`,
      'close_bag_modal',
      () => {
        this.screen = 'courtyard';
      }
    );

    let y = box.y + 56;
    paintText(c, '1. 免费饭团便当', box.x + 16, y, 12.5, '#595347', 'left', 600);
    y += 14;
    const halfW = Math.floor((box.w - 38) / 2);
    (['nori_riceball', 'sesame_riceball'] as BentoId[]).forEach((bid, i) => {
      const sel = this.draftBento === bid;
      const spec = BENTO_CATALOG[bid];
      const br: Rect = { x: box.x + 16 + i * (halfW + 6), y, w: halfW, h: 52 };
      this.brush.drawBadge(c, br, {
        materialIdx: sel ? 2 : 4,
        tint: sel ? '#1e503e' : '#eadec9',
        tintAlpha: sel ? 0.88 : 0.86,
        edgeHex: sel ? '#123326' : '#bda887',
        stitchHex: sel ? 'rgba(240, 232, 214, 0.45)' : 'rgba(136, 118, 92, 0.38)',
        radius: 14,
        pressed: this.pressedId === `bag_bento_${bid}`,
      });
      this.brush.drawCraftIcon(c, spec.craftIconIndex, br.x + 26, br.y + br.h / 2, 34);
      paintText(
        c,
        (sel ? '✓ ' : '') + spec.name,
        br.x + 48,
        br.y + br.h / 2,
        w < 350 ? 11.5 : 12.5,
        sel ? '#fffaf0' : '#323830',
        'left',
        sel ? 700 : 600
      );
      this.registerBtn({
        id: `bag_bento_${bid}`,
        label: `选择${spec.name}`,
        rect: br,
        run: () => {
          this.draftBento = bid;
          return 'paperTap';
        },
      });
    });

    y += 66;
    paintText(c, '2. 可重复携带随身小物', box.x + 16, y, 12.5, '#595347', 'left', 600);
    y += 14;
    const thirdW = Math.floor((box.w - 44) / 3);
    (['umbrella', 'notebook', 'kite'] as CharmId[]).forEach((cid, i) => {
      const sel = this.draftCharm === cid;
      const spec = CHARM_CATALOG[cid];
      const cr: Rect = { x: box.x + 16 + i * (thirdW + 6), y, w: thirdW, h: 66 };
      this.brush.drawBadge(c, cr, {
        materialIdx: sel ? 2 : 4,
        tint: sel ? '#1e503e' : '#eadec9',
        tintAlpha: sel ? 0.88 : 0.86,
        edgeHex: sel ? '#123326' : '#bda887',
        stitchHex: sel ? 'rgba(240, 232, 214, 0.45)' : 'rgba(136, 118, 92, 0.38)',
        radius: 12,
        pressed: this.pressedId === `bag_charm_${cid}`,
      });
      this.brush.drawCraftIcon(c, spec.craftIconIndex, cr.x + cr.w / 2, cr.y + 23, 34);
      paintText(
        c,
        (sel ? '✓ ' : '') + spec.name,
        cr.x + cr.w / 2,
        cr.y + 52,
        11.5,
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

    if (isPrologue) {
      y += 82;
      paintText(
        c,
        '首次出门先去村口试走 90 秒，归来赠 20 彩纸与首张留念照',
        box.x + box.w / 2,
        y,
        w < 350 ? 11 : 12,
        '#6a5d4b',
        'center',
        500
      );
      this.drawBtn(
        c,
        'confirm_depart',
        '背好行囊 · 去村口认认门（90秒）',
        { x: box.x + 16, y: box.y + box.h - 60, w: box.w - 32, h: 46 },
        'primary',
        'day',
        () => {
          const r = this.engine.startTrip({ bentoId: this.draftBento, charmId: this.draftCharm });
          this.screen = 'courtyard';
          this.save();
          if (r.message) this.showToast(r.message);
          return 'stampChord';
        },
        14
      );
      return;
    }

    y += 78;
    const hasMainline = st.cats[catId].chapterStep < 3;
    paintText(c, '3. 前往目的地（书签标示当前故事）', box.x + 16, y, 12.5, '#595347', 'left', 600);
    y += 14;
    const towns: Array<{ id: DestinationTownId; label: string }> = [
      { id: 'riverbend', label: hasMainline ? '河湾镇［故事书签］' : '河湾镇［日常］' },
      { id: 'mistsong', label: '雾松镇［漫游］' },
    ];
    towns.forEach((tItem, i) => {
      const sel = this.draftTown === tItem.id;
      this.drawBtn(
        c,
        `bag_town_${tItem.id}`,
        (sel ? '✓ ' : '') + tItem.label,
        { x: box.x + 16 + i * (halfW + 6), y, w: halfW, h: 44 },
        sel ? 'accent_green' : 'ghost',
        'day',
        () => {
          this.draftTown = tItem.id;
          return 'paperTap';
        },
        w < 350 ? 11 : 12.5
      );
    });

    y += 56;
    paintText(c, '4. 选择行程时长与基础彩纸', box.x + 16, y, 12.5, '#595347', 'left', 600);
    y += 14;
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

    this.drawBtn(
      c,
      'confirm_depart',
      `出发去${this.draftTown === 'riverbend' ? '河湾镇' : '雾松镇'}`,
      { x: box.x + 16, y: box.y + box.h - 58, w: box.w - 32, h: 46 },
      'primary',
      'day',
      () => {
        const r = this.engine.startTrip({
          bentoId: this.draftBento,
          charmId: this.draftCharm,
          townId: this.draftTown,
          durationHours: this.draftDuration,
        });
        this.screen = 'courtyard';
        this.save();
        if (r.message) this.showToast(r.message);
        return 'stampChord';
      },
      14
    );
  }

  // ==================== 4. 归家来信与双选回信模态窗 ====================

  private renderLetterModal(c: CanvasRenderingContext2D, w: number, h: number): void {
    const tripId = this.viewingTripId ?? this.engine.state.historyTrips[0]?.tripId;
    const view = tripId ? this.engine.getLetterView(tripId) : null;
    if (!view) {
      this.screen = 'courtyard';
      return;
    }

    const box = this.drawModalSheet(c, w, h, Math.min(h - 20, 546), view.title, 'close_letter_modal', () => {
      this.screen = 'courtyard';
    });

    const artW = box.w - 32;
    const artH = Math.min(Math.round(artW * 0.60), Math.round(box.h * 0.32));
    const artRect: Rect = { x: box.x + 16, y: box.y + 48, w: artW, h: artH };
    this.brush.drawPhotoOrIllust(c, artRect, view.photoId, view.illustrationId);

    const photoTitle = ALL_PHOTOS[view.photoId]?.title;
    let ty = artRect.y + artRect.h + 15;
    if (photoTitle) {
      const pInfoLines = wrapChineseLines(c, `夹回照片：《${photoTitle}》 · ${view.bentoNote}`, artW, 11);
      for (const pln of pInfoLines.slice(0, 2)) {
        paintText(c, pln, box.x + 16, ty, 11, '#796c59', 'left', 500);
        ty += 16;
      }
      ty += 3;
    }

    const bodyLines = wrapChineseLines(c, view.body, artW, 13);
    for (const ln of bodyLines.slice(0, 4)) {
      paintText(c, ln, box.x + 16, ty, 13, '#223b32', 'left', 400);
      ty += 19;
    }

    if (view.extraItemNote) {
      ty += 2;
      const exLines = wrapChineseLines(c, view.extraItemNote, artW, 11.5);
      for (const ln of exLines.slice(0, 2)) {
        paintText(c, ln, box.x + 16, ty, 11.5, '#8c5334', 'left', 500);
        ty += 17;
      }
    } else if (view.charmPostscript) {
      ty += 2;
      const psLines = wrapChineseLines(c, `附记：${view.charmPostscript}`, artW, 11.5);
      for (const ln of psLines.slice(0, 2)) {
        paintText(c, ln, box.x + 16, ty, 11.5, '#5a6b60', 'left', 400);
        ty += 17;
      }
    }

    if (view.selectedReplyId) {
      this.brush.drawPawStamp(c, box.x + box.w - 42, box.y + box.h - 134, 1 + this.stampAnim * 0.35);
    }

    const botY2 = box.y + box.h - 56;
    const botY1 = botY2 - 52;

    if (view.replyOptions && !view.selectedReplyId) {
      view.replyOptions.forEach((opt, i) => {
        this.drawBtn(
          c,
          `letter_reply_${i}`,
          `回信：${opt.label}`,
          { x: box.x + 16, y: i === 0 ? botY1 : botY2, w: artW, h: 46 },
          i === 0 ? 'primary' : 'accent_green',
          'day',
          () => {
            const res = this.engine.replyToLetter(view.tripId, opt.id);
            this.stampAnim = 1;
            this.save();
            if (res.message) this.showToast(res.message);
            return 'stampChord';
          },
          13
        );
      });
    } else {
      if (view.encounterAvailable) {
        this.drawBtn(
          c,
          'letter_open_boat',
          '翻开水獭装船邀请（陪船主摆一局）',
          { x: box.x + 16, y: botY1, w: artW, h: 45 },
          'accent_green',
          'day',
          () => {
            this.engine.openOrResumeBoatGame({ isReplay: true });
            this.selectedPieceId = null;
            this.selectedPieceRot = 0;
            this.screen = 'boat_game';
            this.save();
            return 'woodKnock';
          },
          12.5
        );
      }
      this.drawBtn(
        c,
        'letter_finish_back',
        '把信夹进旅行册 · 回小院',
        { x: box.x + 16, y: botY2, w: artW, h: 46 },
        'primary',
        'day',
        () => {
          this.screen = 'courtyard';
          return 'paperTap';
        },
        13.5
      );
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

    const padX = w < 350 ? 10 : 16;
    this.drawBtn(
      c,
      'boat_leave',
      '← 先上岸',
      { x: padX, y: 12, w: 88, h: 44 },
      'secondary',
      'day',
      () => {
        this.engine.closeBoatGame();
        this.screen = 'courtyard';
        this.save();
        return 'paperTap';
      },
      12.5
    );

    const earned = st.dailyMinigame.winPaperEarned;
    paintText(c, `水獭装船 · ${puzzle.title}`, w - padX, 24, 14, '#fff8eb', 'right', 700);
    paintText(
      c,
      `今日胜利彩纸 ${earned}/${DAILY_MINIGAME_PAPER_CAP} · 木桨${st.otter.firstGiftClaimed ? '已收' : '待领'}`,
      w - padX,
      44,
      11.5,
      'rgba(255, 238, 206, 0.92)',
      'right',
      500
    );

    const bubbleRect: Rect = { x: padX, y: 64, w: w - padX * 2, h: 50 };
    this.brush.drawBadge(c, bubbleRect, {
      materialIdx: 6,
      tint: '#fbf5e8',
      tintAlpha: 0.94,
      edgeHex: '#bfa885',
      stitchHex: 'rgba(154, 130, 96, 0.45)',
      radius: 10,
      cutCorner: true,
    });
    const fbLines = wrapChineseLines(c, att.feedbackText, bubbleRect.w - 20, 12);
    fbLines.slice(0, 2).forEach((ln, i) => {
      paintText(c, ln, bubbleRect.x + 10, bubbleRect.y + 17 + i * 17, 12, '#233f35', 'left', 500);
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

    // 第一遍绘制空船舱经纬草编席与木甲板背景 + 注册热区
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const k = `${r},${col}`;
        const isMat = targetSet.has(k);
        const ownerId = cellOwner.get(k);
        const ownerSpec = ownerId ? puzzle.pieces.find((p) => p.id === ownerId) : undefined;
        const cx = bx + col * cellSize;
        const cy = by + r * cellSize;
        const cellRect: Rect = { x: cx + 2, y: cy + 2, w: cellSize - 4, h: cellSize - 4 };

        if (isMat) {
          this.brush.drawWovenMatCell(c, cellRect);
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
      const isVert = pSpec.baseShape.length > 1 && (pSpec.baseShape[1].r !== 0) !== (rot % 2 === 1);
      const shapeTag = pSpec.baseShape.length === 1 ? '1格' : isVert ? '竖2' : '横2';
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
            const extra = res.paperEarned > 0 ? ` +${res.paperEarned}彩纸` : '';
            const gift = res.receivedPaddle ? ' · 获得「小木桨挂件」' : '';
            this.showToast(`船稳稳开出去了！${extra}${gift}`);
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
        att.won ? '再摆下一船' : '免费原题再试',
        { x: padX, y: row2Y, w: halfW, h: 46 },
        'accent_green',
        'day',
        () => {
          if (att.won) this.engine.openOrResumeBoatGame({ isReplay: true, forceNew: true });
          else this.engine.retryCurrentBoatPuzzle();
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
        '收好奖励 · 回小院',
        { x: padX + halfW + 8, y: row2Y, w: halfW, h: 46 },
        'primary',
        'day',
        () => {
          this.engine.closeBoatGame();
          this.screen = 'courtyard';
          this.save();
          return 'paperTap';
        },
        13
      );
    }
  }

  // ==================== 6. 旅行册（图鉴 / 故事 / 装船回忆） ====================

  private renderAlbumModal(c: CanvasRenderingContext2D, w: number, h: number): void {
    const st = this.engine.state;
    const rbOwned = RIVERBEND_PHOTOS.filter((p) => st.ownedPhotoIds.includes(p.id)).length;
    const box = this.drawModalSheet(c, w, h, 520, `喵村旅行册 · 河湾相册 ${rbOwned}/8`, 'close_album_modal', () => {
      this.screen = 'courtyard';
    });

    const tabW = Math.floor((box.w - 40) / 3);
    const tabs: Array<['photos' | 'stories' | 'boat_memory', string]> = [
      ['photos', `普通图鉴(${rbOwned}/8)`],
      ['stories', `信件(${st.historyTrips.length})`],
      ['boat_memory', '装船回忆'],
    ];
    tabs.forEach(([tid, lbl], i) => {
      const sel = this.albumTab === tid;
      this.drawBtn(
        c,
        `album_tab_${tid}`,
        lbl,
        { x: box.x + 14 + i * (tabW + 6), y: box.y + 52, w: tabW, h: 44 },
        sel ? 'accent_green' : 'ghost',
        'day',
        () => {
          this.albumTab = tid;
          this.focusedPhotoId = null;
          return 'paperTap';
        },
        w < 350 ? 11 : 12
      );
    });

    const contentTop = box.y + 106;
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
          '← 返回八格相册',
          { x: box.x + 16, y: box.y + box.h - 58, w: box.w - 32, h: 44 },
          'ghost',
          'day',
          () => {
            this.focusedPhotoId = null;
            return 'paperTap';
          }
        );
        return;
      }

      const cols = 2;
      const cellW = Math.floor((box.w - 38) / cols);
      const cellH = 74;
      RIVERBEND_PHOTOS.forEach((p, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = box.x + 16 + col * (cellW + 6);
        const cy = contentTop + row * (cellH + 6);
        const owned = st.ownedPhotoIds.includes(p.id);
        const cr: Rect = { x: cx, y: cy, w: cellW, h: cellH };

        if (owned) {
          this.brush.drawPhotoOrIllust(c, cr, p.id, null);
          c.fillStyle = 'rgba(20, 28, 26, 0.56)';
          c.fillRect(cx, cy + cellH - 22, cellW, 22);
          paintText(c, p.title, cx + cellW / 2, cy + cellH - 11, 11, '#fffaf0', 'center', 600);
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
          paintText(c, `${p.landmark} · 未拍到`, cx + cellW / 2, cy + cellH / 2, 11, '#8c8374', 'center', 500);
        }
      });

      const adCheck = this.engine.canOfferAd('extra_photo');
      if (adCheck.available) {
        this.drawBtn(
          c,
          'ad_extra_photo',
          '🎬 看一段小剧场 · 多洗一张河湾未收照片',
          { x: box.x + 16, y: box.y + box.h - 56, w: box.w - 32, h: 44 },
          'accent_green',
          'day',
          () => {
            const r = this.engine.performSimulatedAd('extra_photo', 'completed');
            this.save();
            if (r.message) this.showToast(r.message);
            return 'stampChord';
          },
          12
        );
      }
    } else if (this.albumTab === 'stories') {
      if (st.historyTrips.length === 0) {
        paintText(c, '还没有归家信件，快带小猫出门走走吧', box.x + box.w / 2, contentTop + 100, 13, '#7b7466', 'center', 500);
        return;
      }
      st.historyTrips.slice(0, 6).forEach((t, i) => {
        const lv = this.engine.getLetterView(t.tripId);
        const ry = contentTop + i * 58;
        this.drawBtn(
          c,
          `reopen_letter_${t.tripId}`,
          `${CAT_PROFILES[t.catId].name} · ${lv?.title.slice(0, 15) ?? '归家信'}`,
          { x: box.x + 16, y: ry, w: box.w - 32, h: 50 },
          'ghost',
          'day',
          () => {
            this.viewingTripId = t.tripId;
            this.screen = 'letter_modal';
            return 'paperTap';
          },
          12.5
        );
      });
    } else {
      paintText(
        c,
        `已累计陪水獭完整摆船 ${st.otter.completedAttempts} 局 · 初会木桨${st.otter.firstGiftClaimed ? '已收到' : '满3局或首胜送'}`,
        box.x + box.w / 2,
        contentTop + 34,
        12.5,
        '#2d463c',
        'center',
        600
      );
      paintText(
        c,
        '从回忆册随时陪船主重温装船，不消耗也不增加旅行到访次数',
        box.x + box.w / 2,
        contentTop + 62,
        11.5,
        '#6f695d',
        'center',
        400
      );
      this.drawBtn(
        c,
        'album_play_boat_memory',
        '翻开回忆 · 陪水獭摆一局小船',
        { x: box.x + 16, y: contentTop + 104, w: box.w - 32, h: 48 },
        'primary',
        'day',
        () => {
          this.engine.openOrResumeBoatGame({ isReplay: true, forceNew: true });
          this.selectedPieceId = null;
          this.selectedPieceRot = 0;
          this.screen = 'boat_game';
          this.save();
          return 'woodKnock';
        },
        13.5
      );
    }
  }

  // ==================== 7. 小院布置与木夹换片页 ====================

  private renderDecorModal(c: CanvasRenderingContext2D, w: number, h: number): void {
    const st = this.engine.state;
    const box = this.drawModalSheet(
      c,
      w,
      h,
      532,
      `布置旅人小院 · 彩纸余额 ${st.paperBalance}`,
      'close_decor_modal',
      () => {
        this.screen = 'courtyard';
      }
    );

    let y = box.y + 52;
    for (const spec of DECOR_CATALOG) {
      const owned = st.ownedDecorIds.includes(spec.id);
      const equipped = st.equippedDecor[spec.slot] === spec.id;
      const rowRect: Rect = { x: box.x + 14, y, w: box.w - 28, h: 52 };
      this.brush.drawBadge(c, rowRect, {
        materialIdx: 4,
        tint: equipped ? '#eaf2e3' : '#f4ecdc',
        tintAlpha: 0.88,
        edgeHex: equipped ? '#5b8269' : '#cbb898',
        radius: 9,
        shadow: false,
      });

      this.brush.drawCourtyardProp(
        c,
        spec.propAtlasIndex,
        rowRect.x + 26,
        rowRect.y + 28,
        36,
        false,
        spec.id === 'decor_photo_clip' ? st.deskPhotoId : null
      );

      paintText(c, spec.name, rowRect.x + 50, rowRect.y + 17, 13, '#1e4637', 'left', 700);
      paintText(
        c,
        spec.caption.slice(0, w < 350 ? 11 : 15) + '…',
        rowRect.x + 50,
        rowRect.y + 36,
        10.5,
        '#6d6659',
        'left',
        400
      );

      const actionLabel = owned
        ? equipped
          ? '收起'
          : '摆上'
        : spec.kind === 'regular'
          ? `制作·${spec.costPaper}`
          : '纪念礼';
      const btnW = w < 350 ? 74 : 84;
      this.drawBtn(
        c,
        `decor_act_${spec.id}`,
        actionLabel,
        { x: rowRect.x + rowRect.w - btnW - 8, y: rowRect.y + 4, w: btnW, h: 44 },
        owned ? (equipped ? 'ghost' : 'accent_green') : spec.kind === 'regular' ? 'primary' : 'ghost',
        'day',
        () => {
          const r = this.engine.craftOrToggleDecor(spec.id);
          this.save();
          if (r.message) this.showToast(r.message);
          return r.ok ? 'stampChord' : 'paperTap';
        },
        12
      );
      y += 56;
    }

    if (st.ownedDecorIds.includes('decor_photo_clip') && st.ownedPhotoIds.length > 0) {
      const curTitle = st.deskPhotoId ? ALL_PHOTOS[st.deskPhotoId]?.title ?? '风景照' : '未夹照片';
      this.drawBtn(
        c,
        'cycle_desk_photo',
        `木夹相片：《${curTitle}》 · 点此换一张`,
        { x: box.x + 14, y: box.y + box.h - 104, w: box.w - 28, h: 44 },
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

    const adCheck = this.engine.canOfferAd('extra_paper');
    if (adCheck.available) {
      this.drawBtn(
        c,
        'ad_extra_paper',
        '🎬 看一段小剧场 · 领取 30 张温润彩纸',
        { x: box.x + 14, y: box.y + box.h - 54, w: box.w - 28, h: 44 },
        'accent_green',
        'day',
        () => {
          const r = this.engine.performSimulatedAd('extra_paper', 'completed');
          this.save();
          if (r.message) this.showToast(r.message);
          return 'stampChord';
        },
        12.5
      );
    } else if (!st.settings.bypassFirstDayAdGuard && st.ownedDecorIds.length < 4) {
      paintText(
        c,
        '首日安静陪伴保护中 · 驿站加赠小剧场将于明日开放（可在设置中调校）',
        box.x + box.w / 2,
        box.y + box.h - 28,
        10.5,
        '#867b67',
        'center',
        400
      );
    }
  }

  // ==================== 8. 访客册与水獭首次做客场景 ====================

  private renderVisitModal(c: CanvasRenderingContext2D, w: number, h: number): void {
    const st = this.engine.state;
    const activeVisit = st.activeVisit;

    if (activeVisit) {
      const hostName = CAT_PROFILES[activeVisit.hostCatId].name;
      const title = activeVisit.isReplay
        ? `做客回忆（${st.otter.visitDateStr ?? ''} · 接待猫：${hostName}）`
        : `水獭船主来小院做客 · ${hostName}在家接待`;
      const box = this.drawModalSheet(c, w, h, 508, title, 'close_visit_scene', () => {
        this.engine.closeVisitScene();
        this.screen = 'courtyard';
        this.save();
      });

      const artW = box.w - 32;
      const artH = Math.round(artW * 0.66);
      this.brush.drawPhotoOrIllust(
        c,
        { x: box.x + 16, y: box.y + 52, w: artW, h: artH },
        null,
        'illust_otter_visit'
      );

      let ty = box.y + 52 + artH + 20;
      const speech = activeVisit.heading
        ? OTTER_DIALOGUES.visitHeadingReply[activeVisit.heading]
        : OTTER_DIALOGUES.visitIntro;
      const lines = wrapChineseLines(c, speech, artW, 13);
      for (const ln of lines.slice(0, 3)) {
        paintText(c, ln, box.x + 16, ty, 13, '#223b32', 'left', 400);
        ty += 20;
      }

      if (activeVisit.completed && activeVisit.heading) {
        paintText(
          c,
          `合影题注：「${ILLUSTRATIONS.illust_otter_visit.caption}」`,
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
          '收好小木船与合影 · 送别船主',
          { x: box.x + 16, y: box.y + box.h - 58, w: artW, h: 46 },
          'primary',
          'day',
          () => {
            this.engine.closeVisitScene();
            this.screen = 'courtyard';
            this.save();
            return 'stampChord';
          },
          13.5
        );
      } else {
        const halfW = Math.floor((artW - 8) / 2);
        this.drawBtn(
          c,
          'visit_heading_casement',
          '船头朝窗',
          { x: box.x + 16, y: box.y + box.h - 58, w: halfW, h: 46 },
          'accent_green',
          'day',
          () => {
            const r = this.engine.chooseVisitBoatHeading('casement');
            this.save();
            if (r.receivedBoat) this.showToast('收到熟识礼「手作小木船」与来访合影！');
            return 'stampChord';
          },
          13.5
        );
        this.drawBtn(
          c,
          'visit_heading_door',
          '船头朝院门',
          { x: box.x + 24 + halfW, y: box.y + box.h - 58, w: halfW, h: 46 },
          'primary',
          'day',
          () => {
            const r = this.engine.chooseVisitBoatHeading('door');
            this.save();
            if (r.receivedBoat) this.showToast('收到熟识礼「手作小木船」与来访合影！');
            return 'stampChord';
          },
          13.5
        );
      }
      return;
    }

    const box = this.drawModalSheet(c, w, h, 420, '喵村访客册 · 河湾水獭船主', 'close_visit_modal', () => {
      this.screen = 'courtyard';
    });

    const visits = st.otter.visitedTripIds.length;
    const plays = st.otter.completedAttempts;
    let y = box.y + 66;
    paintText(c, `真实到访河湾：${visits} / 3 趟`, box.x + 18, y, 13.5, '#1e4637', 'left', 600);
    y += 24;
    paintText(c, `完整参与装船：${plays} / 1 局`, box.x + 18, y, 13.5, '#1e4637', 'left', 600);
    y += 24;
    paintText(
      c,
      `朋友礼物：小木桨［${st.otter.firstGiftClaimed ? '已得' : '未得'}］ · 手作小木船［${st.otter.firstVisitCompleted ? '已得' : '做客送'}］`,
      box.x + 18,
      y,
      12,
      '#685f50',
      'left',
      500
    );

    y += 34;
    const noteText = st.otter.familiarUnlocked
      ? OTTER_DIALOGUES.inviteNote
      : '「常去河湾走走（满3趟真实到访）并陪船主摆过一局行李后，船主就会捎信来喵村做客。」';
    const nLines = wrapChineseLines(c, noteText, box.w - 36, 13);
    nLines.forEach((ln, i) => {
      paintText(c, ln, box.x + 18, y + i * 20, 13, '#33483f', 'left', 400);
    });

    const btnY = box.y + box.h - 60;
    if (st.otter.firstVisitCompleted) {
      const hostCat = st.otter.hostCatId ? CAT_PROFILES[st.otter.hostCatId].name : '小橘';
      this.drawBtn(
        c,
        'replay_otter_visit',
        `重温做客回忆（当时由${hostCat}接待）`,
        { x: box.x + 16, y: btnY, w: box.w - 32, h: 46 },
        'accent_green',
        'day',
        () => {
          this.engine.startOtterVisit(true);
          return 'paperTap';
        },
        13
      );
    } else if (st.otter.familiarUnlocked) {
      const away = Boolean(st.activeTrip);
      this.drawBtn(
        c,
        'invite_otter_now',
        away ? '等猫回家结算后再请他来' : '请水獭船主来小院坐坐',
        { x: box.x + 16, y: btnY, w: box.w - 32, h: 46 },
        away ? 'ghost' : 'primary',
        'day',
        () => {
          const r = this.engine.startOtterVisit(false);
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
        '知道了 · 回小院安排行程',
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
