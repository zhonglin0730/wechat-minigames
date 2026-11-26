// 首页（Title Screen）、八猫名册、手绘微缩世界地图、小院手记与系统设置渲染模块
import {
  CAT_PROFILES,
  FULL_CAT_ROSTER,
  RIVERBEND_PHOTOS,
  WORLD_TOWNS_MAP,
} from '../content/catalog.ts';
import type { MeowVillageEngine } from '../core/engine.ts';
import { MOOD_LABELS, MOOD_ORDER, type Rect, type SoundCue } from '../core/slice.ts';
import type { DestinationTownId, TimeMood } from '../core/types.ts';
import { CraftUiBrush, MOOD_VISUALS, paintText, wrapChineseLines } from './ui-primitives.ts';

export interface HomeHostContext {
  engine: MeowVillageEngine;
  brush: CraftUiBrush;
  rosterFocusId: string;
  mapSelectedTownId: string;
  confirmResetPending: boolean;
  setRosterFocusId(id: string): void;
  setMapSelectedTownId(id: string): void;
  setConfirmResetPending(v: boolean): void;
  stepCatPosePreview(): void;
  getCatPosePreview(): number;
  getCatBounce(): number;
  triggerCatBounce(): void;
  drawDioramaCover(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    img: HTMLImageElement | undefined,
    mood: TimeMood,
    lamps: Array<{ x: number; y: number; r: number }>,
    clockSec: number,
    reducedMotion: boolean
  ): { drawX: number; drawY: number; drawW: number; drawH: number };
  drawBtn(
    c: CanvasRenderingContext2D,
    id: string,
    label: string,
    rect: Rect,
    variant: 'primary' | 'secondary' | 'accent_green' | 'ghost',
    mood: TimeMood,
    run: () => SoundCue | null,
    fontSize?: number
  ): void;
  registerBtn(btn: { id: string; label: string; rect: Rect; run: () => SoundCue | null }): void;
  drawModalSheet(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    desiredH: number,
    title: string,
    closeId: string | null,
    onClose?: () => void
  ): Rect;
  openScreen(
    next:
      | 'title_home'
      | 'cat_roster'
      | 'courtyard'
      | 'world_map'
      | 'bag_modal'
      | 'settings_modal'
      | 'village_notes',
    presetTown?: DestinationTownId
  ): void;
  showToast(msg: string): void;
  save(): void;
  resetClockOffset(): void;
  syncAudioSettings(): void;
}

const TITLE_LAMPS = [
  { x: 0.492, y: 0.168, r: 74 },
  { x: 0.728, y: 0.212, r: 80 },
  { x: 0.66, y: 0.20, r: 82 },
  { x: 0.862, y: 0.562, r: 72 },
];

export function renderTitleHome(
  host: HomeHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  clockSec: number
): void {
  const st = host.engine.state;
  const mood = st.settings.mood;
  const cfg = MOOD_VISUALS[mood];

  // 全屏呼吸旅人小院，顶部/底部零穿透，保持最纯净的微缩风景构图
  const stage = host.drawDioramaCover(
    c,
    w,
    h,
    host.brush.getAssets().courtyardDiorama,
    mood,
    TITLE_LAMPS,
    clockSec,
    st.settings.reducedMotion
  );

  // 小院石毯中央：默认睁眼伸懒腰或微笑招手迎接玩家
  const showcaseCat = st.activeCatId ?? 'xiaoju';
  const fx = stage.drawX + 0.53 * stage.drawW;
  const fy = stage.drawY + 0.515 * stage.drawH;
  const hit = host.brush.drawRelitCat(
    c,
    showcaseCat,
    mood === 'night' ? 3 : 0,
    fx,
    fy,
    Math.round(stage.drawW * 0.185),
    host.getCatBounce(),
    clockSec,
    st.settings.reducedMotion,
    cfg,
    { dx: 0.15, dy: -0.95, hasLit: mood !== 'day' }
  );
  host.registerBtn({
    id: 'title_pet_cat',
    label: '轻抚小院里的猫咪',
    rect: hit,
    run: () => {
      host.triggerCatBounce();
      host.showToast(`${CAT_PROFILES[showcaseCat].name}摇着尾巴等你推开院门`);
      return 'ripple';
    },
  });

  // 顶部留白安全区（y >= 34）绘制棉纸+原木火漆 Logo 铭牌
  const padX = w < 350 ? 14 : 22;
  const plaqueW = Math.min(w - padX * 2, 326);
  const plaqueH = 82;
  const plaqueRect: Rect = {
    x: Math.round((w - plaqueW) / 2),
    y: Math.max(32, Math.round(h * 0.055)),
    w: plaqueW,
    h: plaqueH,
  };
  host.brush.drawTitlePlaque(c, plaqueRect, '喵村来信', '备一份饭团，等一封远方来信');

  // 底部行动区
  const hasSavedPartner = Boolean(st.activeCatId);
  const phase = host.engine.getTripPhase();
  const mainBtnW = Math.min(w - padX * 2, 312);
  const mainBtnX = Math.round((w - mainBtnW) / 2);
  const subRowY = h - 18 - 44;
  const mainBtnY = subRowY - 12 - 50;

  if (hasSavedPartner && st.activeCatId) {
    const partnerName = CAT_PROFILES[st.activeCatId].name;
    const statusLabel =
      phase === 'returned_pending'
        ? `✉ 院门信箱里有${partnerName}的新来信`
        : phase === 'traveling'
          ? `旅伴${partnerName}正在外头走走 · 点击照看小院`
          : `当前旅伴：${partnerName} · 彩纸 ${st.paperBalance}`;
    const chipW = Math.min(w - padX * 2, 276);
    const chipRect: Rect = {
      x: Math.round((w - chipW) / 2),
      y: mainBtnY - 34,
      w: chipW,
      h: 26,
    };
    host.brush.drawBadge(c, chipRect, {
      materialIdx: 6,
      tint: '#fdf6e7',
      tintAlpha: 0.90,
      edgeHex: '#bfa885',
      radius: 13,
      shadow: false,
    });
    paintText(c, statusLabel, chipRect.x + chipRect.w / 2, chipRect.y + 13, 11.5, '#244739', 'center', 600);
  }

  host.drawBtn(
    c,
    'title_enter_game',
    hasSavedPartner ? '回旅人小院' : '推开院门 · 初入喵村',
    { x: mainBtnX, y: mainBtnY, w: mainBtnW, h: 50 },
    'primary',
    mood,
    () => {
      if (hasSavedPartner) {
        host.openScreen('courtyard');
      } else {
        host.setRosterFocusId('xiaoju');
        host.openScreen('cat_roster');
      }
      return 'stampChord';
    },
    15
  );

  // 底部辅助胶囊（设置 + 小院手记，均 >= 44px）
  const halfSubW = Math.floor((mainBtnW - 10) / 2);
  host.drawBtn(
    c,
    'title_open_notes',
    '小院手记',
    { x: mainBtnX, y: subRowY, w: halfSubW, h: 44 },
    'secondary',
    mood,
    () => {
      host.openScreen('village_notes');
      return 'paperTap';
    },
    12.5
  );
  host.drawBtn(
    c,
    'title_open_settings',
    '音乐与设置',
    { x: mainBtnX + halfSubW + 10, y: subRowY, w: halfSubW, h: 44 },
    'secondary',
    mood,
    () => {
      host.setConfirmResetPending(false);
      host.openScreen('settings_modal');
      return 'paperTap';
    },
    12.5
  );
}

export function renderCatRoster(
  host: HomeHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  clockSec: number
): void {
  const st = host.engine.state;
  const mood = st.settings.mood;
  const cfg = MOOD_VISUALS[mood];

  // 柔和微缩景深背景 + 温润亚麻纸全屏画框（完全遮罩底层，无穿透）
  host.drawDioramaCover(
    c,
    w,
    h,
    host.brush.getAssets().courtyardDiorama,
    'day',
    [],
    clockSec,
    true
  );
  c.fillStyle = 'rgba(24, 30, 26, 0.56)';
  c.fillRect(0, 0, w, h);

  const padX = w < 350 ? 10 : 14;
  const panel: Rect = { x: padX, y: 12, w: w - padX * 2, h: h - 24 };
  host.brush.drawBadge(c, panel, {
    materialIdx: 6,
    tint: '#faf3e4',
    tintAlpha: 0.94,
    edgeHex: '#bda580',
    stitchHex: 'rgba(148, 126, 92, 0.45)',
    radius: 14,
    cutCorner: true,
  });

  // 顶部标题与返回
  const backLabel = st.activeCatId ? '← 回小院' : '← 回首页';
  host.drawBtn(
    c,
    'roster_back',
    backLabel,
    { x: panel.x + 10, y: panel.y + 10, w: 84, h: 44 },
    'ghost',
    'day',
    () => {
      host.openScreen(st.activeCatId ? 'courtyard' : 'title_home');
      return 'paperTap';
    },
    12
  );
  paintText(c, '喵村八猫名册', panel.x + panel.w - 14, panel.y + 26, 16, '#1e4637', 'right', 700, true);
  paintText(c, '归家结算后随时更换旅伴', panel.x + panel.w - 14, panel.y + 44, 11, '#786b56', 'right', 400);

  // 1. 底部主按钮与八猫 4x2 胸像网格自底向上锁定安全高度，消除底部大片空白
  const actionRect: Rect = { x: panel.x + 12, y: panel.y + panel.h - 56, w: panel.w - 24, h: 46 };
  const entry = FULL_CAT_ROSTER.find((r) => r.id === host.rosterFocusId) ?? FULL_CAT_ROSTER[0];
  const compact = h < 660;
  const cols = 4;
  const colGap = w < 350 ? 6 : 8;
  const cellW = Math.floor((panel.w - 24 - colGap * 3) / cols);
  const cellH = compact ? 54 : 68;
  const rowGap = compact ? 6 : 8;
  const gridTotalH = cellH * 2 + rowGap;
  const gridTop = actionRect.y - (compact ? 8 : 12) - gridTotalH;

  // 2. 上半区立绘舞台卡
  const stageTop = panel.y + 60;
  const stageH = compact ? 116 : 184;
  const stageRect: Rect = { x: panel.x + 12, y: stageTop, w: panel.w - 24, h: stageH };
  host.brush.drawBadge(c, stageRect, {
    materialIdx: 4,
    tint: entry.playable ? '#efe7d2' : '#ebe4d6',
    tintAlpha: 0.92,
    edgeHex: '#ccb999',
    stitchHex: 'rgba(145, 124, 92, 0.32)',
    radius: 10,
    shadow: false,
  });

  const spriteCx = stageRect.x + Math.round(stageRect.w * 0.24);
  const spriteCy = stageRect.y + stageRect.h - (compact ? 10 : 16);
  if (entry.id === 'xiaoju' || entry.id === 'momo') {
    const spriteSize = compact ? 96 : 144;
    const hit = host.brush.drawRelitCat(
      c,
      entry.id,
      host.getCatPosePreview(),
      spriteCx,
      spriteCy,
      spriteSize,
      host.getCatBounce(),
      clockSec,
      st.settings.reducedMotion,
      cfg,
      { dx: 0.2, dy: -0.9, hasLit: false }
    );
    host.registerBtn({
      id: 'roster_preview_pose',
      label: `换个姿势看看${entry.name}`,
      rect: {
        x: Math.max(stageRect.x, hit.x),
        y: Math.max(stageRect.y, hit.y),
        w: Math.max(54, hit.w),
        h: Math.max(54, hit.h),
      },
      run: () => {
        host.stepCatPosePreview();
        host.triggerCatBounce();
        return 'ripple';
      },
    });
  } else {
    host.brush.drawCatHead(
      c,
      entry.headIndex,
      spriteCx,
      stageRect.y + stageRect.h * 0.48,
      compact ? 84 : 118
    );
  }

  const infoX = stageRect.x + Math.round(stageRect.w * 0.46);
  const infoMaxW = stageRect.w - (infoX - stageRect.x) - 10;
  paintText(c, entry.name, infoX, stageRect.y + (compact ? 20 : 26), compact ? 16 : 19, '#1d4537', 'left', 700, true);
  // 篇名小纸章
  const tagText = entry.chapterTitle;
  const tagW = compact ? 48 : 54;
  const tagRect: Rect = {
    x: infoX + (compact ? 40 : 48),
    y: stageRect.y + (compact ? 10 : 15),
    w: tagW,
    h: 20,
  };
  host.brush.drawBadge(c, tagRect, {
    materialIdx: 0,
    tint: entry.playable ? '#c84b31' : '#8e7c64',
    tintAlpha: 0.9,
    edgeHex: entry.playable ? '#8d2f1b' : '#6b5b47',
    radius: 6,
    shadow: false,
  });
  paintText(c, tagText, tagRect.x + tagW / 2, tagRect.y + 10, 10, '#fffaf0', 'center', 700);

  paintText(c, entry.coatTag, infoX, stageRect.y + (compact ? 40 : 48), compact ? 10.5 : 11.5, '#7c654a', 'left', 500);

  const qLines = wrapChineseLines(c, entry.quote, infoMaxW, compact ? 11 : 12.5);
  qLines.slice(0, compact ? 2 : 3).forEach((ln, i) => {
    paintText(c, ln, infoX, stageRect.y + (compact ? 60 : 74) + i * (compact ? 15 : 18), compact ? 11 : 12.5, '#30443b', 'left', 400);
  });
  paintText(
    c,
    entry.playable ? '轻点猫咪可切换动作' : `篇章：${entry.chapterTitle} · 喵村小住中`,
    infoX,
    stageRect.y + stageRect.h - (compact ? 12 : 16),
    10,
    '#8b6844',
    'left',
    500
  );

  // 3. 中上区：手工虚线信笺「✦ 故事缘由与下一程」专卡，彻底填补空白并自然衔接剧情
  const storyTop = stageRect.y + stageRect.h + (compact ? 7 : 11);
  const storyH = Math.max(112, gridTop - (compact ? 8 : 11) - storyTop);
  const storyCard: Rect = { x: panel.x + 12, y: storyTop, w: panel.w - 24, h: storyH };
  host.brush.drawBadge(c, storyCard, {
    materialIdx: 6,
    tint: '#f8f0df',
    tintAlpha: 0.94,
    edgeHex: '#c8b28e',
    stitchHex: 'rgba(154, 130, 96, 0.42)',
    radius: 10,
    cutCorner: true,
    shadow: false,
  });

  const progLabel =
    entry.id === 'xiaoju' || entry.id === 'momo'
      ? st.tutorialDone
        ? `河湾第一章 · ${st.cats[entry.id].chapterStep}/3`
        : '序章 · 初入小院'
      : '小院留守日常';
  paintText(c, '✦ 故事缘由', storyCard.x + 12, storyCard.y + (compact ? 16 : 20), compact ? 11.5 : 13, '#1e4637', 'left', 700);
  paintText(c, progLabel, storyCard.x + storyCard.w - 12, storyCard.y + (compact ? 16 : 20), compact ? 10 : 11, '#8c5534', 'right', 600);

  const bFontSize = compact ? 11 : 12.5;
  const bLineH = compact ? 15.5 : 19.5;
  const bLines = wrapChineseLines(c, entry.backstory, storyCard.w - 24, bFontSize);
  const maxBodyLines = Math.max(3, Math.floor((storyCard.h - (compact ? 58 : 102)) / bLineH));
  bLines.slice(0, maxBodyLines).forEach((ln, i) => {
    paintText(c, ln, storyCard.x + 12, storyCard.y + (compact ? 35 : 46) + i * bLineH, bFontSize, '#2e4139', 'left', 400);
  });

  // 在宽屏故事卡内补充清晰「出门心愿」，填补下方留白并让每只猫的目标感更立体
  if (!compact) {
    const wishY = storyCard.y + storyCard.h - 52;
    paintText(c, `心愿方向：${entry.wishText}`, storyCard.x + 12, wishY, 11.5, '#7a593a', 'left', 600);
  }

  // 底部衔接线索高亮条
  const hookBar: Rect = {
    x: storyCard.x + 10,
    y: storyCard.y + storyCard.h - (compact ? 27 : 34),
    w: storyCard.w - 20,
    h: compact ? 21 : 25,
  };
  host.brush.drawBadge(c, hookBar, {
    materialIdx: 4,
    tint: entry.playable ? '#eae4ce' : '#ece5d5',
    tintAlpha: 0.9,
    edgeHex: '#cbb896',
    radius: 6,
    shadow: false,
  });
  const hookStr =
    entry.id === 'xiaoju' || entry.id === 'momo'
      ? st.tutorialDone
        ? `线索：${st.cats[entry.id].bookmarkText}`
        : entry.storyHook
      : entry.storyHook;
  const hookMaxChars = w < 350 ? 22 : 27;
  paintText(
    c,
    hookStr.length > hookMaxChars ? hookStr.slice(0, hookMaxChars - 1) + '…' : hookStr,
    hookBar.x + 8,
    hookBar.y + hookBar.h / 2,
    compact ? 10 : 11,
    entry.playable ? '#1e503e' : '#736552',
    'left',
    600
  );

  // 4. 4×2 八猫萌系头像矩阵
  FULL_CAT_ROSTER.forEach((cat, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = panel.x + 12 + col * (cellW + colGap);
    const cy = gridTop + row * (cellH + rowGap);
    const cr: Rect = { x: cx, y: cy, w: cellW, h: cellH };
    const isFocused = host.rosterFocusId === cat.id;
    const isActivePartner = st.activeCatId === cat.id;

    host.brush.drawBadge(c, cr, {
      materialIdx: isFocused ? 0 : 6,
      tint: isFocused ? '#fff2dd' : cat.playable ? '#f5ecda' : '#eae2d2',
      tintAlpha: 0.92,
      edgeHex: isFocused ? '#c84b31' : isActivePartner ? '#2a624b' : '#c7b392',
      stitchHex: isFocused ? 'rgba(200, 75, 49, 0.55)' : 'rgba(145, 128, 98, 0.35)',
      radius: 10,
      shadow: false,
    });

    const headSize = compact ? 36 : 46;
    host.brush.drawCatHead(c, cat.headIndex, cx + cellW / 2, cy + Math.round(cellH * 0.38), headSize);
    paintText(
      c,
      isActivePartner ? `${cat.name}·伴` : cat.name,
      cx + cellW / 2,
      cy + cellH - 11,
      compact ? 10.5 : 11.5,
      cat.playable ? '#1e4637' : '#736c5e',
      'center',
      isFocused ? 700 : 500
    );

    host.registerBtn({
      id: `roster_pick_${cat.id}`,
      label: `查看${cat.name}`,
      rect: cr,
      run: () => {
        host.setRosterFocusId(cat.id);
        return 'paperTap';
      },
    });
  });

  // 5. 底部主确认按钮
  if (entry.id === 'xiaoju' || entry.id === 'momo') {
    const cid = entry.id;
    const isCurrent = st.activeCatId === cid;
    host.drawBtn(
      c,
      'roster_confirm_partner',
      isCurrent ? `${entry.name}已在身边 · 回到旅人小院` : `请${entry.name}做今日旅伴`,
      actionRect,
      isCurrent ? 'accent_green' : 'primary',
      'day',
      () => {
        if (!isCurrent) {
          const r = host.engine.selectOrSwitchCat(cid);
          if (!r.ok) {
            if (r.message) host.showToast(r.message);
            return 'woodKnock';
          }
          host.save();
          if (r.message) host.showToast(r.message);
        }
        host.openScreen('courtyard');
        return 'stampChord';
      },
      14
    );
  } else {
    host.drawBtn(
      c,
      'roster_partner_resting',
      `${entry.name}正在院外歇息（当前可伴游：小橘 / 墨墨）`,
      actionRect,
      'ghost',
      'day',
      () => {
        host.showToast(entry.courtyardNote);
        return 'paperTap';
      },
      w < 350 ? 11.5 : 12.5
    );
  }
}

export function renderWorldMap(
  host: HomeHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  clockSec: number
): void {
  const st = host.engine.state;
  const mood = st.settings.mood;
  const cfg = MOOD_VISUALS[mood];
  const stage = host.drawDioramaCover(
    c,
    w,
    h,
    host.brush.getAssets().worldMap,
    mood,
    [],
    clockSec,
    st.settings.reducedMotion
  );

  // 顶部地图落款与返回
  const padX = w < 350 ? 10 : 14;
  host.drawBtn(
    c,
    'map_back_courtyard',
    '← 回小院',
    { x: padX, y: 14, w: 86, h: 44 },
    'secondary',
    mood,
    () => {
      host.openScreen('courtyard');
      return 'paperTap';
    },
    12.5
  );
  paintText(c, '喵村与周边六镇', w - padX, 28, 17, cfg.topInk, 'right', 700, true);
  const catId = st.activeCatId ?? 'xiaoju';
  const hasRbMainline = st.cats[catId].chapterStep < 3;
  paintText(
    c,
    hasRbMainline ? `红色书签：${CAT_PROFILES[catId].name}想去河湾镇` : `${CAT_PROFILES[catId].name}第一章已毕 · 可自由漫游`,
    w - padX,
    48,
    11,
    cfg.subInk,
    'right',
    500
  );

  // 地图六座小镇手作纸签按钮（均 >= 64x44px，严控下界在风物卡上方，绝不被遮挡）
  const cardH = 172;
  for (const town of WORLD_TOWNS_MAP) {
    const px = Math.round(stage.drawX + town.mapPos.x * stage.drawW);
    const py = Math.round(stage.drawY + town.mapPos.y * stage.drawH);
    const pillW = town.openInCurrentChapter ? 74 : 66;
    const pillH = 44;
    const clampedX = Math.max(8, Math.min(w - pillW - 8, px - Math.round(pillW / 2)));
    const clampedY = Math.max(70, Math.min(h - cardH - pillH - 22, py - Math.round(pillH / 2)));
    const pr: Rect = { x: clampedX, y: clampedY, w: pillW, h: pillH };
    const selected = host.mapSelectedTownId === town.id;
    const isBookmark = town.id === 'riverbend' && hasRbMainline;

    host.brush.drawBadge(c, pr, {
      materialIdx: selected ? 0 : 6,
      tint: selected ? '#c84b31' : town.openInCurrentChapter ? '#fbf4e3' : '#e4dccb',
      tintAlpha: 0.94,
      edgeHex: selected ? '#8f2f1c' : town.openInCurrentChapter ? '#a78d67' : '#9c9282',
      stitchHex: selected ? 'rgba(255,244,226,0.5)' : 'rgba(130,114,88,0.4)',
      radius: 10,
      cutCorner: true,
    });
    paintText(
      c,
      town.name,
      pr.x + pr.w / 2,
      pr.y + (town.openInCurrentChapter ? 17 : 22),
      12.5,
      selected ? '#fffaf0' : town.openInCurrentChapter ? '#1e4637' : '#6b655a',
      'center',
      700
    );
    if (town.openInCurrentChapter) {
      paintText(
        c,
        isBookmark ? '书签' : '可前往',
        pr.x + pr.w / 2,
        pr.y + 33,
        9.5,
        selected ? '#ffe5c8' : isBookmark ? '#c84b31' : '#587462',
        'center',
        600
      );
    }

    if (isBookmark) {
      c.save();
      c.fillStyle = '#c84b31';
      c.beginPath();
      c.moveTo(pr.x + pr.w - 14, pr.y - 4);
      c.lineTo(pr.x + pr.w - 4, pr.y - 4);
      c.lineTo(pr.x + pr.w - 4, pr.y + 10);
      c.lineTo(pr.x + pr.w - 9, pr.y + 6);
      c.lineTo(pr.x + pr.w - 14, pr.y + 10);
      c.closePath();
      c.fill();
      c.restore();
    }

    host.registerBtn({
      id: `map_town_${town.id}`,
      label: `查看${town.name}`,
      rect: pr,
      run: () => {
        host.setMapSelectedTownId(town.id);
        return 'paperTap';
      },
    });
  }

  // 底部风物介绍卡（标题与状态分开排布，确保 320px 极小屏零重叠）
  const focused = WORLD_TOWNS_MAP.find((t) => t.id === host.mapSelectedTownId) ?? WORLD_TOWNS_MAP[0];
  const card: Rect = { x: padX, y: h - cardH - 12, w: w - padX * 2, h: cardH };
  host.brush.drawBadge(c, card, {
    materialIdx: 6,
    tint: '#fbf5e8',
    tintAlpha: 0.95,
    edgeHex: '#bfa885',
    stitchHex: 'rgba(154, 130, 96, 0.45)',
    radius: 12,
    cutCorner: true,
  });

  const ownedInTown =
    focused.id === 'riverbend'
      ? RIVERBEND_PHOTOS.filter((p) => st.ownedPhotoIds.includes(p.id)).length
      : st.ownedPhotoIds.filter((id) => id.startsWith('ms_photo_')).length;
  const statusTag = focused.openInCurrentChapter
    ? focused.id === 'riverbend'
      ? `河湾来访 ${st.otter.visitedTripIds.length} 趟 · 照片 ${ownedInTown}/8`
      : `漫游照片 ${ownedInTown}/2`
    : '季节路牌修筑中';

  paintText(c, focused.name, card.x + 14, card.y + 20, 15, '#1e4637', 'left', 700, true);
  paintText(c, statusTag, card.x + card.w - 14, card.y + 20, 11, '#8c5534', 'right', 600);
  paintText(c, `常驻居民：${focused.residentLabel}`, card.x + 14, card.y + 40, 11.5, '#6d624f', 'left', 500);

  const dLines = wrapChineseLines(c, focused.sceneryDesc, card.w - 28, 12);
  dLines.slice(0, 3).forEach((ln, i) => {
    paintText(c, ln, card.x + 14, card.y + 62 + i * 17, 12, '#34483f', 'left', 400);
  });

  const btnRect: Rect = { x: card.x + 14, y: card.y + card.h - 54, w: card.w - 28, h: 44 };
  if (focused.openInCurrentChapter && focused.destinationId) {
    const dest = focused.destinationId;
    const isAway = host.engine.getTripPhase() !== 'idle';
    host.drawBtn(
      c,
      'map_go_town',
      isAway
        ? '当前旅伴还在外头，回小院看看'
        : !st.tutorialDone
          ? '先去村口试走认门，随后即可前往'
          : `选定${focused.name} · 准备行囊`,
      btnRect,
      isAway ? 'ghost' : 'primary',
      'day',
      () => {
        if (isAway) {
          host.openScreen('courtyard');
        } else {
          host.openScreen('bag_modal', dest);
        }
        return 'paperTap';
      },
      13
    );
  } else {
    host.drawBtn(
      c,
      'map_town_locked',
      `${focused.name}通往远方的山径正在铺石子`,
      btnRect,
      'ghost',
      'day',
      () => {
        host.showToast(`${focused.name}即将随下一章开放，先去河湾镇和雾松镇逛逛吧`);
        return 'paperTap';
      },
      12
    );
  }
}

export function renderSettingsModal(
  host: HomeHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  const st = host.engine.state;
  const box = host.drawModalSheet(c, w, h, 476, '小院设置与邮驿调校', 'close_settings_modal', () => {
    host.openScreen(st.activeCatId ? 'courtyard' : 'title_home');
  });

  const innerW = box.w - 32;
  let y = box.y + 56;

  // 1. 轻音效开关
  host.drawBtn(
    c,
    'set_toggle_sfx',
    `材质轻音效：${st.settings.muted ? '已静音（点击开启）' : '已开启（点击静音）'}`,
    { x: box.x + 16, y, w: innerW, h: 44 },
    st.settings.muted ? 'ghost' : 'accent_green',
    'day',
    () => {
      st.settings.muted = !st.settings.muted;
      host.syncAudioSettings();
      host.save();
      return st.settings.muted ? null : 'paperTap';
    },
    12.5
  );
  y += 52;

  // 2. 庭院轻背景乐开关（SPEC §2.5）
  host.drawBtn(
    c,
    'set_toggle_bgm',
    `庭院八音盒轻音乐：${st.settings.bgmMuted ? '已关闭' : '已开启'}`,
    { x: box.x + 16, y, w: innerW, h: 44 },
    st.settings.bgmMuted ? 'ghost' : 'accent_green',
    'day',
    () => {
      host.engine.setBgmMuted(!st.settings.bgmMuted);
      host.syncAudioSettings();
      host.save();
      return 'lanternChime';
    },
    12.5
  );
  y += 52;

  // 3. 减少动态与天色
  const halfW = Math.floor((innerW - 8) / 2);
  host.drawBtn(
    c,
    'set_toggle_motion',
    st.settings.reducedMotion ? '动画：减少动态' : '动画：弹性舒缓',
    { x: box.x + 16, y, w: halfW, h: 44 },
    st.settings.reducedMotion ? 'accent_green' : 'ghost',
    'day',
    () => {
      st.settings.reducedMotion = !st.settings.reducedMotion;
      host.save();
      return 'paperTap';
    },
    12
  );
  host.drawBtn(
    c,
    'set_cycle_mood',
    `天色：${MOOD_LABELS[st.settings.mood]}`,
    { x: box.x + 24 + halfW, y, w: halfW, h: 44 },
    'secondary',
    'day',
    () => {
      const next = MOOD_ORDER[(MOOD_ORDER.indexOf(st.settings.mood) + 1) % MOOD_ORDER.length];
      host.engine.setMood(next);
      host.save();
      return 'lanternChime';
    },
    12
  );
  y += 56;

  // 4. 邮驿首日礼券开关
  host.drawBtn(
    c,
    'set_toggle_ad_guard',
    st.settings.bypassFirstDayAdGuard
      ? '邮驿加赠礼券：已立即开放预览'
      : '首 24h 安静期保护中（点击提前体验驿站礼券）',
    { x: box.x + 16, y, w: innerW, h: 44 },
    st.settings.bypassFirstDayAdGuard ? 'accent_green' : 'ghost',
    'day',
    () => {
      st.settings.bypassFirstDayAdGuard = !st.settings.bypassFirstDayAdGuard;
      host.save();
      host.showToast(
        st.settings.bypassFirstDayAdGuard ? '相册与布置页已开放加赠礼券体验' : '已恢复首 24 小时安静无打扰保护'
      );
      return 'paperTap';
    },
    w < 350 ? 11 : 12
  );
  y += 56;

  // 5. 返回封面首页
  host.drawBtn(
    c,
    'set_back_title',
    '回到《喵村来信》封面首页',
    { x: box.x + 16, y, w: innerW, h: 44 },
    'secondary',
    'day',
    () => {
      host.setConfirmResetPending(false);
      host.openScreen('title_home');
      return 'paperTap';
    },
    13
  );
  y += 56;

  // 6. 二次确认重新开局
  host.drawBtn(
    c,
    'set_reset_save',
    host.confirmResetPending ? '⚠ 确认清空现有手记并重开新小院？点此执行' : '重新开启一份新小院档案',
    { x: box.x + 16, y, w: innerW, h: 44 },
    host.confirmResetPending ? 'primary' : 'ghost',
    'day',
    () => {
      if (!host.confirmResetPending) {
        host.setConfirmResetPending(true);
        host.showToast('再点一次即清空本地档案重开，无误请确认');
        return 'woodKnock';
      }
      host.engine.resetToFreshAccount();
      host.resetClockOffset();
      host.setConfirmResetPending(false);
      host.save();
      host.openScreen('title_home');
      host.showToast('已备好全新的旅人小院，欢迎再次来信');
      return 'stampChord';
    },
    12
  );
}

export function renderVillageNotesModal(
  host: HomeHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  const st = host.engine.state;
  const box = host.drawModalSheet(c, w, h, 420, '旅人小院手记', 'close_notes_modal', () => {
    host.openScreen(st.activeCatId ? 'courtyard' : 'title_home');
  });

  const paragraphs = [
    '· 这是你的喵村小院。备一份免费饭团和随身小物，小猫便会独自出门走走。',
    '· 在外头的半程，它们有时会寄回短笺，或邀你帮水獭船主摆妥船舱里的三件行李。',
    '· 带回来的彩纸和照片可以制成桌椅风铃，摆进自己的小院；熟悉的外镇朋友也会拎着礼物来串门。',
    '· 小猫归家结算后，可以随时在八猫名册里换另一位旅伴出门，各自的故事都会好好留着。',
  ];

  let y = box.y + 62;
  const maxW = box.w - 36;
  for (const para of paragraphs) {
    const lines = wrapChineseLines(c, para, maxW, 12.5);
    for (const ln of lines) {
      paintText(c, ln, box.x + 18, y, 12.5, '#2a4238', 'left', 400);
      y += 19;
    }
    y += 10;
  }

  host.drawBtn(
    c,
    'notes_ok_btn',
    '收好手记',
    { x: box.x + 16, y: box.y + box.h - 58, w: box.w - 32, h: 46 },
    'primary',
    'day',
    () => {
      host.openScreen(st.activeCatId ? 'courtyard' : 'title_home');
      return 'paperTap';
    },
    14
  );
}
