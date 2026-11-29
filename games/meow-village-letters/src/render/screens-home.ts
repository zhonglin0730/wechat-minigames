// 首页（Title Screen）、八猫名册、手绘微缩世界地图、小院手记与系统设置渲染模块
import {
  CAT_BOND_INSTANCES,
  CAT_PROFILES,
  CHARM_CATALOG,
  FULL_CAT_ROSTER,
  TOWN_PHOTOS_BY_ID,
  WORLD_TOWNS_MAP,
} from '../content/catalog.ts';
import {
  CAT_PASSIVE_SKILLS,
  OPEN_TOWNS_CONFIG,
  SIDE_QUESTS_CATALOG,
  TOOLS_CATALOG,
} from '../content/open-world.ts';
import { ALL_NPC_IDS, NPC_RESIDENTS_CATALOG, type NpcId } from '../content/npcs.ts';
import type { MeowVillageEngine } from '../core/engine.ts';
import type { Rect, SoundCue } from '../core/slice.ts';
import type { CatId, DestinationTownId, RealTimePeriod, TimeMood } from '../core/types.ts';
import { getPeriodMeta } from '../core/weather.ts';
import type { WorldMapCamera } from './world-map-camera.ts';
import {
  CraftUiBrush,
  MOOD_VISUALS,
  PERIOD_VISUALS,
  placeScenicMarker,
  drawWeatherOverlay,
  getWeatherIcon,
  paintText,
  wrapChineseLines,
} from './ui-primitives.ts';

export interface HomeHostContext {
  engine: MeowVillageEngine;
  brush: CraftUiBrush;
  rosterFocusId: string;
  mapSelectedTownId: string;
  mapWindLetter: string | null;
  confirmResetPending: boolean;
  setRosterFocusId(id: string): void;
  setMapSelectedTownId(id: string): void;
  setMapWindLetter(id: string | null): void;
  setConfirmResetPending(v: boolean): void;
  stepCatPosePreview(): void;
  getCatPosePreview(): number;
  getCatBounce(): number;
  getMainCatPose(mood: TimeMood, period?: RealTimePeriod): number;
  getMainCatPrevPoseInfo(mood: TimeMood, period?: RealTimePeriod): { poseIndex: number; blend: number } | undefined;
  getTopInset(): number;
  triggerCatBounce(): void;
  openBondQuest(catId: Exclude<CatId, 'xiaoju'>): void;
  openScenicTown(townId: DestinationTownId): void;
  openRoamArchive(id: string): void;
  drawDioramaCover(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    img: HTMLImageElement | undefined,
    mood: TimeMood,
    lamps: Array<{ x: number; y: number; r: number }>,
    clockSec: number,
    reducedMotion: boolean,
    period?: RealTimePeriod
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
      | 'village_notes'
      | 'weather_modal',
    presetTown?: DestinationTownId
  ): void;
  showToast(msg: string): void;
  save(): void;
  resetClockOffset(): void;
  syncAudioSettings(): void;
}

// 独立封面画卷（村口远眺六镇山谷）夜景灯光锚点：森林小灯笼、山顶观星台、海角红白灯塔
const COVER_VALLEY_LAMPS = [
  { x: 0.21, y: 0.34, r: 52 },
  { x: 0.42, y: 0.36, r: 56 },
  { x: 0.65, y: 0.37, r: 58 },
  { x: 0.83, y: 0.24, r: 64 },
  { x: 0.20, y: 0.23, r: 54 },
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
  const period = host.engine.getCurrentTimePeriod();
  const weather = host.engine.getWeatherSnapshot();
  const cfg = PERIOD_VISUALS[period];
  const compact = h < 640 || w < 350;

  // 1. 专属「村口花拱门 · 远眺六镇山谷全景」独立封面画卷（同步现实 6 时段光影与杭州实时天气粒子层）
  const coverAssets = host.brush.getAssets();
  const coverImg = coverAssets.titleCoverDiorama ?? coverAssets.worldMap;
  const stage = host.drawDioramaCover(
    c,
    w,
    h,
    coverImg,
    mood,
    COVER_VALLEY_LAMPS,
    clockSec,
    st.settings.reducedMotion,
    period
  );
  host.brush.drawCoverClouds(c, w, h, mood, clockSec, st.settings.reducedMotion);
  host.brush.drawTitleAtmosphere(c, w, h, mood, clockSec, st.settings.reducedMotion);
  drawWeatherOverlay(c, w, h, weather.kind, period, clockSec, st.settings.reducedMotion);

  // 2. 村口圆石观景台中央：主角猫迎风远眺与招手（凌晨时段默认偏爱蜷睡/打盹神态）
  const showcaseCat = st.activeCatId ?? 'xiaoju';
  const fx = stage.drawX + 0.45 * stage.drawW;
  const fy = stage.drawY + 0.695 * stage.drawH;
  const catBounce = host.getCatBounce();
  const lampLit = period === 'dusk' || period === 'evening' || period === 'midnight' || period === 'early_morning';
  const away = host.engine.getTripPhase() === 'traveling' || (showcaseCat === 'xiaoju' && !!st.roaming?.active);
  const hit = away ? { x: fx, y: fy, w: 0, h: 0 } : host.brush.drawRelitCat(
    c,
    showcaseCat,
    host.getMainCatPose(mood, period),
    fx,
    fy,
    Math.round(stage.drawW * 0.19),
    catBounce,
    clockSec,
    st.settings.reducedMotion,
    cfg,
    { dx: -0.25, dy: -0.9, hasLit: lampLit },
    false,
    host.getMainCatPrevPoseInfo(mood, period)
  );
  if (!away) host.registerBtn({
    id: 'title_pet_cat',
    label: '轻抚村口观景台上的猫咪',
    rect: hit,
    run: () => {
      host.triggerCatBounce();
      host.showToast(`${CAT_PROFILES[showcaseCat].name}在村口山风里舒服地眯起眼睛蹭了蹭你`);
      return 'ripple';
    },
  });

  // 猫咪侧上方轻巧呼吸小气泡（避开猫耳与面部中心）
  if (!away && catBounce <= 0.02) {
    const bob = st.settings.reducedMotion ? 0 : Math.sin(clockSec * 2.4) * 2.5;
    const tipRect: Rect = {
      x: Math.max(8, Math.round(fx - hit.w * 0.88)),
      y: Math.max(8, Math.round(hit.y - 6 + bob)),
      w: 66,
      h: 22,
    };
    host.brush.drawBadge(c, tipRect, {
      materialIdx: 6,
      tint: '#fff9ed',
      tintAlpha: 0.92,
      edgeHex: '#c8b08a',
      radius: 11,
      shadow: false,
    });
    paintText(c, '摸摸我 ♪', tipRect.x + tipRect.w / 2, tipRect.y + tipRect.h / 2, 10, '#6a4b31', 'center', 500);
  }

  // 3. 顶部双绳悬挂手作原木活字牌匾
  const padX = w < 350 ? 14 : 20;
  const plaqueW = Math.min(w - padX * 2, 316);
  const plaqueH = compact ? 92 : 104;
  const plaqueY = Math.max(compact ? 18 : 28, host.getTopInset() + 8);
  const plaqueRect: Rect = {
    x: Math.round((w - plaqueW) / 2),
    y: plaqueY,
    w: plaqueW,
    h: plaqueH,
  };
  host.brush.drawTitlePlaque(c, plaqueRect, '喵村来信', '钓河鲜 · 煮铁锅 · 交街坊 · 探六镇奇遇');

  // 4. 底部唯一焦点通行证主按钮 + 3 枚轻胶囊
  const mainBtnW = Math.min(w - padX * 2, 316);
  const mainBtnX = Math.round((w - mainBtnW) / 2);
  const subRowY = h - (compact ? 12 : 16) - 44;
  const mainBtnH = compact ? 50 : 54;
  const mainBtnY = subRowY - (compact ? 10 : 12) - mainBtnH;

  const partnerName = CAT_PROFILES[showcaseCat].name;
  const closeNpcCount = ALL_NPC_IDS.filter((id) => (st.world.npcs?.[id]?.affinity ?? 0) >= 25).length;
  const ribbonText = away ? `${partnerName}带着饭兜出门了` : st.tutorialDone
    ? `旅伴${partnerName} · 熟络街坊 ${closeNpcCount}/12 · 见闻 ${st.world.discoveredStories.length}/24`
    : '✦ 推开村门走进小院 · 结交12位动物街坊';
  const mainBtnRect: Rect = { x: mainBtnX, y: mainBtnY, w: mainBtnW, h: mainBtnH };
  const ribbonTopY = mainBtnY - 30;

  // 5. 封面场景专属两处微互动：村口多向木路牌 + 花拱门旁今日串门街坊微章
  const signX = Math.min(w - 64, Math.max(Math.round(fx + hit.w * 0.56), Math.round(stage.drawX + 0.80 * stage.drawW - 28)));
  const signY = Math.max(plaqueRect.y + plaqueRect.h + 12, Math.round(stage.drawY + 0.48 * stage.drawH));
  if (signX >= hit.x + hit.w + 2 && signY + 46 <= ribbonTopY - 4) {
    const signRect: Rect = { x: signX, y: signY, w: 56, h: 46 };
    const pill: Rect = { x: signX + 2, y: signY + 11, w: 52, h: 24 };
    host.brush.drawBadge(c, pill, {
      materialIdx: 4,
      tint: '#fdf4e1',
      tintAlpha: 0.92,
      edgeHex: '#9e7b52',
      radius: 12,
      shadow: false,
    });
    paintText(c, '✦ 路牌', pill.x + pill.w / 2, pill.y + 12, 10.5, '#593d22', 'center', 600);
    host.registerBtn({
      id: 'title_tap_signpost',
      label: '查看村口六镇木指路牌',
      rect: signRect,
      run: () => {
        const hotTown = WORLD_TOWNS_MAP.find((t) => t.id === st.world.marketHotTownId)?.name ?? '河湾镇';
        const vId = (st.world.visitingCourtyardNpcId || 'npc_otter') as NpcId;
        const visitor = NPC_RESIDENTS_CATALOG[vId] ?? NPC_RESIDENTS_CATALOG.npc_otter;
        const tips = [
          `木路牌指向远方六镇：今日【${hotTown}】集市高价收货！`,
          `村口风信：${visitor.title}【${visitor.name}】今天正来旅人小院串门喝茶呢！`,
          '山下蓝溪通河湾、风车转处是麦穗、灯塔海湾便是晚风港！',
        ];
        const idx = Math.floor(clockSec * 3) % tips.length;
        host.showToast(tips[idx]);
        return 'woodKnock';
      },
    });
  }

  const vNpcId = (st.world.visitingCourtyardNpcId || 'npc_otter') as NpcId;
  const visitorSpec = NPC_RESIDENTS_CATALOG[vNpcId] ?? NPC_RESIDENTS_CATALOG.npc_otter;
  const packX = Math.max(10, Math.min(Math.round(hit.x - 62), Math.round(stage.drawX + 0.12 * stage.drawW)));
  const packY = Math.max(plaqueRect.y + plaqueRect.h + 16, Math.min(ribbonTopY - 50, Math.round(stage.drawY + 0.50 * stage.drawH)));
  if (packX + 58 <= hit.x - 2 && packY + 48 <= ribbonTopY - 2) {
    const packRect: Rect = { x: packX, y: packY, w: 58, h: 48 };
    host.brush.drawBadge(c, packRect, {
      materialIdx: 6,
      tint: '#fdf6e6',
      tintAlpha: 0.94,
      edgeHex: '#bda37e',
      radius: 12,
      shadow: false,
    });
    host.brush.drawNpcHead(c, visitorSpec.id, packRect.x + 29, packRect.y + 18, 28);
    paintText(c, `${visitorSpec.name}来访`, packRect.x + 29, packRect.y + 39, 9.5, '#264a3b', 'center', 600);
    host.registerBtn({
      id: 'title_tap_pack',
      label: `今日串门街坊${visitorSpec.name}`,
      rect: packRect,
      run: () => {
        host.showToast(`今天【${visitorSpec.title}·${visitorSpec.name}】拎着伴手礼在小院茶桌等你呢！`);
        return 'lanternChime';
      },
    });
  }

  host.brush.drawHeroPassButton(
    c,
    mainBtnRect,
    showcaseCat,
    away ? '回小院看看' : st.tutorialDone ? '走入小院 · 继续喵村奇遇' : `推开院门 · 陪${partnerName}进小院`,
    ribbonText,
    false
  );
  host.registerBtn({
    id: 'title_enter_game',
    label: away || st.tutorialDone ? '回旅人小院' : '推开院门 · 陪小橘启程',
    rect: mainBtnRect,
    run: () => {
      host.openScreen('courtyard');
      return 'stampChord';
    },
  });

  // 6. 底部 3 枚轻薄圆胶囊：时间与天气气象卡 + 手记 + 声音与设置
  const subGap = 8;
  const subPillW = Math.floor((mainBtnW - subGap * 2) / 3);
  const subFs = w < 350 ? 10.5 : 11.5;
  const periodMeta = getPeriodMeta(period);
  const weatherLabel = `${getWeatherIcon(weather.kind)} ${periodMeta.label} ${Math.round(weather.tempC)}°`;

  host.drawBtn(
    c,
    'title_open_weather',
    weatherLabel,
    { x: mainBtnX, y: subRowY, w: subPillW, h: 44 },
    'secondary',
    mood,
    () => {
      host.openScreen('weather_modal');
      return 'paperTap';
    },
    subFs
  );

  host.drawBtn(
    c,
    'title_open_notes',
    '📜 手记',
    { x: mainBtnX + subPillW + subGap, y: subRowY, w: subPillW, h: 44 },
    'secondary',
    mood,
    () => {
      host.openScreen('village_notes');
      return 'paperTap';
    },
    subFs
  );

  host.drawBtn(
    c,
    'title_open_settings',
    st.settings.bgmMuted ? '🔇 设置' : '🎵 设置',
    { x: mainBtnX + (subPillW + subGap) * 2, y: subRowY, w: subPillW, h: 44 },
    'secondary',
    mood,
    () => {
      host.setConfirmResetPending(false);
      host.openScreen('settings_modal');
      return 'paperTap';
    },
    subFs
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
  const panelTop = Math.max(12, host.getTopInset());
  const panel: Rect = { x: padX, y: panelTop, w: w - padX * 2, h: h - panelTop - 12 };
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
  paintText(c, `喵村八猫名册 · 已结缘 ${st.recruitedCatIds.length}/8`, panel.x + panel.w - 14, panel.y + 26, w < 350 ? 14 : 15.5, '#1e4637', 'right', 700, true);
  paintText(c, '打通外镇结缘副本迎猫回家', panel.x + panel.w - 14, panel.y + 44, 10.5, '#786b56', 'right', 400);

  // 1. 底部主按钮与八猫 4x2 胸像网格自底向上锁定安全高度
  const actionRect: Rect = { x: panel.x + 12, y: panel.y + panel.h - 56, w: panel.w - 24, h: 46 };
  const entry = FULL_CAT_ROSTER.find((r) => r.id === host.rosterFocusId) ?? FULL_CAT_ROSTER[0];
  const recruited = host.engine.isCatRecruited(entry.id);
  const bondState = st.bondQuests[entry.id];
  const bondSpec = entry.id !== 'xiaoju' ? CAT_BOND_INSTANCES[entry.id] : null;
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
    tint: recruited ? '#efe7d2' : '#e6dfd0',
    tintAlpha: 0.92,
    edgeHex: '#ccb999',
    stitchHex: 'rgba(145, 124, 92, 0.32)',
    radius: 10,
    shadow: false,
  });

  const spriteCx = stageRect.x + Math.round(stageRect.w * 0.24);
  const spriteCy = stageRect.y + stageRect.h - (compact ? 10 : 16);
  const isFourPose = entry.id === 'xiaoju' || entry.id === 'momo';
  const spriteSize = compact ? 96 : 144;
  const hit = host.brush.drawRelitCat(
    c,
    entry.id,
    isFourPose ? host.getCatPosePreview() : 0,
    spriteCx,
    spriteCy,
    spriteSize,
    host.getCatBounce(),
    clockSec,
    st.settings.reducedMotion,
    cfg,
    { dx: 0.2, dy: -0.9, hasLit: false },
    !recruited
  );
  host.registerBtn({
    id: 'roster_preview_pose',
    label: recruited
      ? isFourPose
        ? `换个姿势看看${entry.name}`
        : `摸摸${entry.name}`
      : `查看${entry.name}剪影`,
    rect: {
      x: Math.max(stageRect.x, hit.x),
      y: Math.max(stageRect.y, hit.y),
      w: Math.max(54, hit.w),
      h: Math.max(54, hit.h),
    },
    run: () => {
      if (recruited && isFourPose) host.stepCatPosePreview();
      host.triggerCatBounce();
      return 'ripple';
    },
  });

  const infoX = stageRect.x + Math.round(stageRect.w * 0.46);
  const infoMaxW = Math.max(80, stageRect.w - (infoX - stageRect.x) - 18);
  paintText(c, entry.name, infoX, stageRect.y + (compact ? 20 : 26), compact ? 16 : 19, '#1d4537', 'left', 700, true);
  // 篇名小纸章
  const tagText = recruited
    ? entry.chapterTitle
    : bondState?.status !== 'locked'
      ? '待结缘'
      : '寻访中';
  const tagW = compact ? 48 : 56;
  const tagRect: Rect = {
    x: infoX + (compact ? 40 : 48),
    y: stageRect.y + (compact ? 10 : 15),
    w: tagW,
    h: 20,
  };
  host.brush.drawBadge(c, tagRect, {
    materialIdx: 0,
    tint: recruited ? (entry.maxChapters === 5 ? '#c84b31' : '#5f7e6b') : '#967c5c',
    tintAlpha: 0.9,
    edgeHex: recruited ? (entry.maxChapters === 5 ? '#8d2f1b' : '#3d5747') : '#6c563d',
    radius: 6,
    shadow: false,
  });
  paintText(c, tagText, tagRect.x + tagW / 2, tagRect.y + 10, 10, '#fffaf0', 'center', 700);

  paintText(
    c,
    recruited ? entry.coatTag : `${entry.coatTag.split(' · ')[0]} · 尚未住进小院`,
    infoX,
    stageRect.y + (compact ? 40 : 48),
    compact ? 10.5 : 11.5,
    '#7c654a',
    'left',
    500
  );

  const stageQuote = recruited
    ? entry.quote
    : bondState && bondState.status !== 'locked' && bondSpec
      ? `「已经在外镇碰上面啦！点下面继续【${bondSpec.questTitle}】。」`
      : bondSpec
        ? bondSpec.rumorHint
        : entry.quote;
  const qLines = wrapChineseLines(c, stageQuote, infoMaxW, compact ? 11 : 12);
  qLines.slice(0, compact ? 2 : 3).forEach((ln, i) => {
    paintText(c, ln, infoX, stageRect.y + (compact ? 60 : 74) + i * (compact ? 15 : 18), compact ? 11 : 12, '#30443b', 'left', 400);
  });
  paintText(
    c,
    recruited
      ? isFourPose
        ? '轻点猫咪可切换动作'
        : `轻点摸摸${entry.name}（${entry.maxChapters}章旅程）`
      : '迎入小院后解锁完整彩色立绘与主线',
    infoX,
    stageRect.y + stageRect.h - (compact ? 12 : 16),
    10,
    '#8b6844',
    'left',
    500
  );

  // 3. 中上区：手工虚线信笺「✦ 故事缘由 / 小镇寻猫传闻」专卡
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

  const catState = st.cats[entry.id];
  const progLabel = !recruited
    ? bondState?.status === 'locked'
      ? '探索寻猫传闻'
      : '结缘副本开启'
    : !st.tutorialDone
      ? '序章 · 初入小院'
      : catState.endingClaimed
        ? `${entry.maxChapters}章圆满`
        : `第 ${catState.chapter}/${entry.maxChapters} 章 · ${catState.chapterStep}/3`;
  paintText(
    c,
    recruited ? '✦ 故事缘由' : '✦ 小镇寻猫传闻',
    storyCard.x + 12,
    storyCard.y + (compact ? 16 : 20),
    compact ? 11.5 : 13,
    '#1e4637',
    'left',
    700
  );
  paintText(c, progLabel, storyCard.x + storyCard.w - 12, storyCard.y + (compact ? 16 : 20), compact ? 10 : 11, '#8c5534', 'right', 600);

  const bFontSize = compact ? 11 : 12.5;
  const bLineH = compact ? 15.5 : 19.5;
  const storyBodyText = recruited
    ? entry.backstory
    : bondSpec
      ? `${bondSpec.rumorHint} 结缘后还能陪它开启${entry.maxChapters}章跨镇旅程。`
      : entry.backstory;
  const bLines = wrapChineseLines(c, storyBodyText, storyCard.w - 24, bFontSize);
  const maxBodyLines = Math.max(3, Math.floor((storyCard.h - (compact ? 58 : 102)) / bLineH));
  bLines.slice(0, maxBodyLines).forEach((ln, i) => {
    paintText(c, ln, storyCard.x + 12, storyCard.y + (compact ? 35 : 46) + i * bLineH, bFontSize, '#2e4139', 'left', 400);
  });

  if (!compact) {
    const wishY = storyCard.y + storyCard.h - 52;
    const skill = CAT_PASSIVE_SKILLS[entry.id];
    const rawLine = `绝活【${skill.title}】：${skill.desc}`;
    const maxChars = w < 360 ? 21 : 25;
    const safeWish = rawLine.length > maxChars ? rawLine.slice(0, maxChars - 1) + '…' : rawLine;
    paintText(c, safeWish, storyCard.x + 12, wishY, 11, '#7a593a', 'left', 600);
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
    tint: '#eae4ce',
    tintAlpha: 0.9,
    edgeHex: '#cbb896',
    radius: 6,
    shadow: false,
  });
  let hookStr = st.tutorialDone ? `线索：${catState.bookmarkText}` : entry.storyHook;
  if (!recruited && bondSpec) {
    const tName = WORLD_TOWNS_MAP.find((t) => t.id === bondSpec.encounterTownId)?.name ?? '外镇';
    const chName = CHARM_CATALOG[bondSpec.preferredCharmId].name;
    hookStr =
      bondState?.status === 'locked'
        ? `寻访建议：带【${chName}】去${tName}（或访${bondSpec.guaranteedTownVisits}趟）`
        : `✦ 已发现${entry.name}下落 · 点击下方开启三幕结缘副本`;
  }
  const hookMaxChars = w < 350 ? 22 : 28;
  paintText(
    c,
    hookStr.length > hookMaxChars ? hookStr.slice(0, hookMaxChars - 1) + '…' : hookStr,
    hookBar.x + 8,
    hookBar.y + hookBar.h / 2,
    compact ? 10 : 11,
    '#1e503e',
    'left',
    600
  );

  // 4. 4×2 八猫萌系头像矩阵（未招募显示毛毡剪影，已发现线索贴朱红角标）
  FULL_CAT_ROSTER.forEach((cat, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = panel.x + 12 + col * (cellW + colGap);
    const cy = gridTop + row * (cellH + rowGap);
    const cr: Rect = { x: cx, y: cy, w: cellW, h: cellH };
    const isFocused = host.rosterFocusId === cat.id;
    const isActivePartner = st.activeCatId === cat.id;
    const isRec = host.engine.isCatRecruited(cat.id);
    const hasClue = !isRec && st.bondQuests[cat.id]?.status !== 'locked';

    host.brush.drawBadge(c, cr, {
      materialIdx: isFocused ? 0 : 6,
      tint: isFocused ? '#fff2dd' : isRec ? '#f5ecda' : '#eae2d2',
      tintAlpha: 0.92,
      edgeHex: isFocused ? '#c84b31' : hasClue ? '#b35c37' : isActivePartner ? '#2a624b' : '#c7b392',
      stitchHex: isFocused ? 'rgba(200, 75, 49, 0.55)' : 'rgba(145, 128, 98, 0.35)',
      radius: 10,
      shadow: false,
    });

    const headSize = compact ? 36 : 46;
    host.brush.drawCatHead(c, cat.headIndex, cx + cellW / 2, cy + Math.round(cellH * 0.38), headSize, !isRec);
    const shortTag = isActivePartner
      ? `${cat.name}·伴`
      : hasClue
        ? `${cat.name}✦`
        : isRec
          ? cat.name
          : `${cat.name}·影`;
    paintText(
      c,
      shortTag,
      cx + cellW / 2,
      cy + cellH - 11,
      compact ? 10 : 11,
      isRec ? '#1e4637' : '#736552',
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

  // 5. 底部主确认按钮：未招募传闻直达寻访 / 已得线索进结缘副本 / 已入驻随时切换伴游
  const cid = entry.id;
  if (!recruited && cid !== 'xiaoju' && bondSpec) {
    const hasClue = bondState && bondState.status !== 'locked';
    const destName = WORLD_TOWNS_MAP.find((t) => t.id === bondSpec.encounterTownId)?.name ?? '外镇';
    host.drawBtn(
      c,
      'roster_confirm_partner',
      hasClue
        ? `✦ ${bondState.status === 'clue_found' ? '开启' : '继续'}【${entry.name}结缘副本】`
        : `动身去${destName} · 垂钓采集寻访${entry.name}`,
      actionRect,
      hasClue ? 'primary' : 'accent_green',
      'day',
      () => {
        if (hasClue) {
          host.openBondQuest(cid);
          return 'stampChord';
        }
        host.openScenicTown(bondSpec.encounterTownId);
        return 'paperTap';
      },
      13
    );
    return;
  }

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
        const r = host.engine.selectOrSwitchCat(cid, { requireRecruited: true });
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
}

const DISTANT_REGIONS = [
  { id: 'snow', name: '雪岭温泉乡', direction: '北境', stamp: 0, ink: '#355769',
    message: '雪岭的送信人把信袋挂在汤池边。今晚山口起雾，石阶上的一串湿脚印，只走到了第一盏灯。' },
  { id: 'coral', name: '珊瑚群岛', direction: '东海', stamp: 1, ink: '#86503e',
    message: '过了蜜瓜岛，海面还有一串珊瑚礁。灯塔守夜人拾到半枚红贝壳，说另一半在更远的岛上。' },
  { id: 'tea', name: '云端茶梯', direction: '西崖', stamp: 2, ink: '#446447',
    message: '西崖捎来一封带茶香的信。采茶人说，云散时从最上一垄往下数，能多看见一层青石茶梯。' },
] as const;

function drawMistStamp(c: CanvasRenderingContext2D, atlas: HTMLImageElement | undefined,
  stamp: number, x: number, y: number, size: number): void {
  if (atlas) c.drawImage(atlas, stamp * 300, 0, 300, 300, x, y, size, size);
}

export function renderWorldMap(
  host: HomeHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  clockSec: number,
  camera: WorldMapCamera
): void {
  const st = host.engine.state;
  const mood = st.settings.mood;
  const period = host.engine.getCurrentTimePeriod();
  const weather = host.engine.getWeatherSnapshot();
  const cfg = PERIOD_VISUALS[period];
  const padX = w < 350 ? 10 : 14;
  const topY = Math.max(14, host.getTopInset());
  const cardH = 186;
  const top = topY + 52, bottom = h - cardH - 22;
  camera.layout(w, top, bottom);
  const view = camera.view;
  c.save();
  c.translate(view.x, view.y);
  c.scale(view.scale, view.scale);
  const stage = host.drawDioramaCover(
    c,
    w,
    h,
    host.brush.getAssets().worldMap,
    mood,
    [],
    clockSec,
    true, // 地图锚点固定，手势中不叠加自动呼吸缩放。
    period
  );
  c.restore();
  drawWeatherOverlay(c, w, h, weather.kind, period, clockSec, st.settings.reducedMotion);
  const atlas = host.brush.getAssets().worldDistantMist;
  const letter = DISTANT_REGIONS.find(region => region.id === host.mapWindLetter);
  if (letter) {
    const box = host.drawModalSheet(c, w, h, 350, '远方风信预告卡', 'map_close_wind', () => host.setMapWindLetter(null));
    const cx = box.x + box.w / 2;
    drawMistStamp(c, atlas, letter.stamp, cx - 68, box.y + 46, 136);
    paintText(c, letter.direction + ' · ' + letter.name, cx, box.y + 198, 21, letter.ink, 'center', 700, true);
    const lines = wrapChineseLines(c, letter.message, box.w - 64, 14);
    lines.forEach((line, i) => paintText(c, line, box.x + 32, box.y + 232 + i * 20, 14, '#3f4a43', 'left'));
    paintText(c, '第二卷开航后，再循着这封信出发。', cx, box.y + box.h - 28, 12, letter.ink, 'center', 500, true);
    return;
  }

  // 顶部地图落款与返回
  host.drawBtn(
    c,
    'map_back_courtyard',
    '← 回小院',
    { x: padX, y: topY, w: 86, h: 44 },
    'secondary',
    mood,
    () => {
      host.openScreen('courtyard');
      return 'paperTap';
    },
    12.5
  );
  paintText(c, '第一卷 · 苍溪近谷', w - padX, topY + 14, 17, cfg.topInk, 'right', 700, true);
  const catId = st.activeCatId ?? 'xiaoju';
  const nextTarget = host.engine.getNextMainlineTarget(catId);
  const targetTownSpec = nextTarget ? WORLD_TOWNS_MAP.find((t) => t.id === nextTarget.townId) : null;
  paintText(
    c,
    nextTarget && targetTownSpec
      ? `红书签：${CAT_PROFILES[catId].name} 第${nextTarget.chapter}章想去${targetTownSpec.name}`
      : `${CAT_PROFILES[catId].name}主线已毕 · 可自由漫游六镇`,
    w - padX,
    topY + 34,
    11,
    cfg.subInk,
    'right',
    500
  );

  // 地图六座小镇手作纸签按钮
  const hotTownId = st.world.marketHotTownId;
  const placed: Rect[] = [];
  const bounds = {x: 8, y: top, w: w - 16, h: bottom - top};
  const mistSize = w < 350 ? 54 : 64;
  let zoomFocus = { x: w / 2, y: (top + bottom) / 2 };
  c.save();
  c.beginPath(); c.moveTo(0, top); c.lineTo(w, top); c.lineTo(w, bottom);
  c.lineTo(0, bottom); c.closePath(); c.clip();
  for (const region of DISTANT_REGIONS) {
    const left = region.id === 'snow' ? Math.round((w - mistSize) * .43) : region.id === 'coral' ? w - mistSize - 6 : 6;
    const position = region.id === 'coral' ? .62 : region.id === 'tea' ? .45 : 0;
    const r = {x: left, y: top + Math.round((bottom - top - mistSize - 9) * position), w: mistSize, h: mistSize + 9};
    placed.push(r);
    const marker = camera.project(r), hit = camera.visiblePart(marker);
    if (!hit) continue;
    const {x, y} = marker;
    drawMistStamp(c, atlas, region.stamp, x, y, mistSize);
    host.brush.drawBadge(c, {x, y: y + mistSize - 7, w: mistSize, h: 16}, {
      materialIdx: 6, tint: '#eef0df', tintAlpha: .95, edgeHex: '#a1aa96', radius: 6,
    });
    paintText(c, region.direction + '风信', x + mistSize / 2, y + mistSize + 1, 10, region.ink, 'center', 600);
    host.registerBtn({id: 'map_mist_' + region.id, label: region.direction + ' · ' + region.name + '风信', rect: hit,
      run: () => { host.setMapWindLetter(region.id); return 'paperTap'; }});
  }
  for (const town of WORLD_TOWNS_MAP) {
    const px = Math.round(stage.drawX + town.mapPos.x * stage.drawW);
    const py = Math.round(stage.drawY + town.mapPos.y * stage.drawH);
    const anchor = placeScenicMarker(px, py, 76, bounds, placed);
    placed.push(anchor);
    const pr = camera.project(anchor), hit = camera.visiblePart(pr);
    if (!hit) continue;
    const selected = host.mapSelectedTownId === town.id;
    if (selected) zoomFocus = { x: pr.x + pr.w / 2, y: pr.y + pr.h / 2 };
    const isBookmark = Boolean(nextTarget && town.id === nextTarget.townId);
    const isHot = town.id === hotTownId;

    host.brush.drawBadge(c, pr, {
      materialIdx: selected ? 0 : 6,
      tint: selected ? '#c84b31' : '#fbf4e3',
      tintAlpha: 0.94,
      edgeHex: selected ? '#8f2f1c' : '#a78d67',
      stitchHex: selected ? 'rgba(255,244,226,0.5)' : 'rgba(130,114,88,0.4)',
      radius: 10,
      cutCorner: true,
    });
    paintText(
      c,
      town.name,
      pr.x + pr.w / 2,
      pr.y + 17,
      12.5,
      selected ? '#fffaf0' : '#1e4637',
      'center',
      700
    );
    paintText(
      c,
      isHot ? '🔥高价收' : isBookmark ? '主线书签' : '可探索',
      pr.x + pr.w / 2,
      pr.y + 33,
      9.5,
      selected ? '#ffe5c8' : isHot ? '#c84b31' : '#587462',
      'center',
      600
    );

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
      rect: hit,
      run: () => {
        host.setMapSelectedTownId(town.id);
        return 'paperTap';
      },
    });
  }
  c.restore();

  // 底部开放世界风物与资源情报卡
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

  const ownedInTown = TOWN_PHOTOS_BY_ID[focused.id].filter((p) => st.ownedPhotoIds.includes(p.id)).length;
  const sideTotal = SIDE_QUESTS_CATALOG.filter((sq) => sq.townId === focused.id).length;
  const sideDone = SIDE_QUESTS_CATALOG.filter((sq) => sq.townId === focused.id && st.world.completedSideQuests.includes(sq.id)).length;
  const openCfg = OPEN_TOWNS_CONFIG[focused.id];
  const reqTool = TOOLS_CATALOG[openCfg.secretSpot.requiredTool];
  const statusTag = `支线 ${sideDone}/${sideTotal} · 照片 ${ownedInTown}/8`;

  paintText(c, `${focused.name}${focused.id === hotTownId ? ' 🔥高价' : ''}`, card.x + 14, card.y + 20, 15, '#1e4637', 'left', 700, true);
  paintText(c, statusTag, card.x + card.w - 14, card.y + 20, 10.5, '#8c5534', 'right', 600);
  paintText(
    c,
    `居民：${focused.residentLabel} · 秘境需${reqTool.badgeText}${reqTool.name}`,
    card.x + 14,
    card.y + 41,
    11,
    '#6d624f',
    'left',
    500
  );

  const dLines = wrapChineseLines(c, `${openCfg.fishingSpotName} / ${openCfg.gatherSpotName}。${focused.sceneryDesc}`, card.w - 28, 11.5);
  dLines.slice(0, 3).forEach((ln, i) => {
    paintText(c, ln, card.x + 14, card.y + 62 + i * 17, 11.5, '#34483f', 'left', 400);
  });

  paintText(c, '双指或滚轮缩放，放大后可拖动', card.x + 14, card.y + 114, 11, '#645a46', 'left');
  const rowX = card.x + 14, rowY = card.y + card.h - 54;
  host.drawBtn(c, 'map_toggle_zoom', view.scale === 1 ? '放大' : '全图',
    { x: rowX, y: rowY, w: 62, h: 44 }, 'secondary', mood, () => {
      camera.zoomAt(zoomFocus, view.scale === 1 ? 2 : 1);
      return 'paperTap';
    }, 13);
  const btnRect: Rect = { x: rowX + 68, y: rowY, w: card.w - 28 - 68, h: 44 };
  host.drawBtn(
    c,
    'map_go_town',
    `立即动身前往${focused.name}`,
    btnRect,
    'primary',
    'day',
    () => {
      host.openScenicTown(focused.id);
      return 'stampChord';
    },
    13
  );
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
  const curPeriod = host.engine.getCurrentTimePeriod();
  const curPeriodMeta = getPeriodMeta(curPeriod);
  const curWeather = host.engine.getWeatherSnapshot();
  host.drawBtn(
    c,
    'set_open_weather',
    `${getWeatherIcon(curWeather.kind)} ${curPeriodMeta.label}·${curWeather.conditionLabel}`,
    { x: box.x + 24 + halfW, y, w: halfW, h: 44 },
    'secondary',
    'day',
    () => {
      host.openScreen('weather_modal');
      return 'paperTap';
    },
    w < 350 ? 11 : 12
  );
  y += 56;

  // 4. 新手沉浸期驿站开关
  host.drawBtn(
    c,
    'set_toggle_ad_guard',
    st.settings.bypassFirstDayAdGuard
      ? '驿站小剧场（可选激励）：已立即开放体验'
      : '前 15 分钟安静保护中（点击提前开放驿站小剧场）',
    { x: box.x + 16, y, w: innerW, h: 44 },
    st.settings.bypassFirstDayAdGuard ? 'accent_green' : 'ghost',
    'day',
    () => {
      st.settings.bypassFirstDayAdGuard = !st.settings.bypassFirstDayAdGuard;
      host.save();
      host.showToast(
        st.settings.bypassFirstDayAdGuard ? '行囊、途中、解谜与相册小剧场已开放' : '已恢复新手 15 分钟无打扰保护'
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
  const box = host.drawModalSheet(c, w, h, Math.min(h - 16, 496), '旅人手记与今日邮差委托', 'close_notes_modal', () => {
    host.openScreen(st.activeCatId ? 'courtyard' : 'title_home');
  });

  // 顶部：每日邮差委托卡片（长线循环）
  const dc = st.dailyCommission;
  const dcTownName = WORLD_TOWNS_MAP.find((t) => t.id === dc.townId)?.name ?? '河湾镇';
  const dcThemeLabel =
    dc.theme === 'riverbend_boat'
      ? '装船小游戏'
      : dc.theme === 'mistsong_lantern'
        ? '挂灯小游戏'
        : '观星对图';
  const commCard: Rect = { x: box.x + 14, y: box.y + 52, w: box.w - 28, h: 110 };
  host.brush.drawBadge(c, commCard, {
    materialIdx: 4,
    tint: dc.claimed ? '#e6ebe0' : '#f4e8d2',
    tintAlpha: 0.94,
    edgeHex: dc.completed && !dc.claimed ? '#c84b31' : '#c0aa86',
    stitchHex: 'rgba(148, 124, 90, 0.42)',
    radius: 10,
    shadow: false,
  });
  paintText(
    c,
    `✉ 今日邮差委托 · 邮差章 ${st.postmanStamps} 枚`,
    commCard.x + 12,
    commCard.y + 18,
    12.5,
    '#1e4637',
    'left',
    700
  );
  paintText(
    c,
    `拜访【${dcTownName}】一趟，或赢 1 局【${dcThemeLabel}】`,
    commCard.x + 12,
    commCard.y + 39,
    11.5,
    '#4b564a',
    'left',
    500
  );

  host.drawBtn(
    c,
    'notes_claim_commission',
    dc.claimed
      ? `今日委托已盖章领奖（+${dc.bonusPaper}彩纸）`
      : dc.completed
        ? `✦ 委托达成 · 点击领取 +${dc.bonusPaper} 彩纸`
        : `前往${dcTownName} · 或玩${dcThemeLabel}达成`,
    { x: commCard.x + 10, y: commCard.y + 58, w: commCard.w - 20, h: 44 },
    dc.claimed ? 'ghost' : dc.completed ? 'primary' : 'accent_green',
    'day',
    () => {
      if (dc.completed && !dc.claimed) {
        const res = host.engine.claimDailyCommission();
        host.save();
        if (res.message) host.showToast(res.message);
        return 'stampChord';
      }
      if (!dc.completed) {
        if (host.engine.getTripPhase() === 'idle' && st.tutorialDone) {
          host.openScreen('bag_modal', dc.townId);
        } else {
          host.showToast(`去${dcTownName}走一趟或完成一局${dcThemeLabel}即可领奖`);
        }
      }
      return 'paperTap';
    },
    w < 350 ? 11 : 12
  );

  const paragraphs = [
    '· 初入小院由小橘陪伴启程；外镇传闻里的另外七只猫，打通三幕结缘副本就能迎它们入驻。',
    '· 出门带对随身小物更容易当趟撞见新猫下落；每只猫入驻后都会解锁属于自己的多章跨镇故事。',
    '· 常规家具做出后还能花费 60 彩纸「精装焕新」，加上每日邮差委托与温和频控的小剧场礼券，久玩也有新盼头。',
  ];

  let y = commCard.y + commCard.h + 18;
  const maxW = box.w - 36;
  const lineH = h < 660 ? 17 : 18.5;
  for (const para of paragraphs) {
    const lines = wrapChineseLines(c, para, maxW, 11.5);
    for (const ln of lines) {
      if (y > box.y + box.h - 68) break;
      paintText(c, ln, box.x + 18, y, 11.5, '#2a4238', 'left', 400);
      y += lineH;
    }
    y += 5;
  }

  const latest = st.roaming?.cards.at(-1);
  const footerW = latest ? Math.floor((box.w - 40) / 2) : box.w - 32;
  if (latest) {
    host.drawBtn(c, 'notes_roam_archive', '翻看明信片', { x: box.x + 24 + footerW, y: box.y + box.h - 56, w: footerW, h: 46 },
      'accent_green', 'day', () => { host.openRoamArchive(latest.id); return 'paperTap'; }, 13);
  }
  host.drawBtn(
    c,
    'notes_ok_btn',
    '收好手记',
    { x: box.x + 16, y: box.y + box.h - 56, w: footerW, h: 46 },
    'primary',
    'day',
    () => {
      host.openScreen(st.activeCatId ? 'courtyard' : 'title_home');
      return 'paperTap';
    },
    14
  );
}
