import { drawRosterKeepsake } from './roster-keepsake.ts';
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
import { NPC_RESIDENTS_CATALOG, type NpcId } from '../content/npcs.ts';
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
  paintText,
  wrapChineseLines,
} from './ui-primitives.ts';

export interface HomeHostContext {
  engine: MeowVillageEngine;
  brush: CraftUiBrush;
  rosterFocusId: string;
  mapSelectedTownId: string;
  mapCardBack:boolean;
  flipMapCard():void;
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
  townArt(id:DestinationTownId): HTMLImageElement|undefined;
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
  closeHomeSheet(): void;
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
  if(weather.kind==='clear') host.brush.drawTitleAtmosphere(c,w,h,mood,clockSec,st.settings.reducedMotion);
  drawWeatherOverlay(c, w, h, weather.kind, period, clockSec, st.settings.reducedMotion);

  // 2. 村口圆石观景台中央：主角猫迎风远眺与招手（凌晨时段默认偏爱蜷睡/打盹神态）
  const showcaseCat = st.activeCatId ?? 'xiaoju';
  const fx = stage.drawX + 0.45 * stage.drawW;
  const fy = stage.drawY + 0.695 * stage.drawH;
  const catBounce = host.getCatBounce();
  const lampLit = period === 'dusk' || period === 'evening' || period === 'midnight' || period === 'early_morning';
  const phase=host.engine.getTripPhase();
  const walk=showcaseCat==='xiaoju' ? st.roaming?.active : null;
  const away=phase==='traveling' || (phase==='idle' && !!walk);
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

  // 3. 顶部双绳悬挂手作原木活字牌匾
  const padX = w < 350 ? 14 : 20;
  const plaqueW = Math.min(w - padX * 2, 264);
  const plaqueH = compact ? 64 : 72;
  const plaqueY = Math.max(compact ? 18 : 28, host.getTopInset() + 8);
  const plaqueRect: Rect = {
    x: Math.round((w - plaqueW) / 2),
    y: plaqueY,
    w: plaqueW,
    h: plaqueH,
  };
  host.brush.drawTitlePlaque(c, plaqueRect, '喵村来信');

  // 4. 底部唯一焦点通行证主按钮 + 3 枚轻胶囊
  const mainBtnW = Math.min(w - padX * 2, 316);
  const mainBtnX = Math.round((w - mainBtnW) / 2);
  const subRowY = h - (compact ? 12 : 16) - 44;
  const mainBtnH = compact ? 50 : 54;
  const mainBtnY = subRowY - (compact ? 10 : 12) - mainBtnH;

  const partnerName = CAT_PROFILES[showcaseCat].name;
  const townId=st.activeTrip?.townId ?? walk?.card.townId;
  const destination=WORLD_TOWNS_MAP.find(t=>t.id===townId)?.name ?? '村口';
  const hasMidpoint=phase==='traveling' && host.engine.isMidpointReached() && !st.activeTrip?.midpointRead;
  const hasLetter=phase==='returned_pending' || hasMidpoint;
  const status=phase==='returned_pending' ? partnerName+'带着信回来了' :
    hasMidpoint ? destination+'捎来了途中信' : away ? partnerName+'去了'+destination : '';
  const enterLabel=hasLetter ? '回院收信' : away || st.tutorialDone ? '回到小院' : '陪'+partnerName+'进院';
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

  host.brush.drawBadge(c,mainBtnRect,{materialIdx:0,tint:'#bb5139',tintAlpha:.91,edgeHex:'#8d402d',
    stitchHex:'rgba(255,235,201,.72)',radius:16,shadow:true});
  const emblemX=mainBtnX+36, emblemY=mainBtnY+mainBtnH/2;
  if(hasLetter && coverAssets.letterEnvelope){
    c.save();c.translate(emblemX,emblemY);c.rotate(-.10);
    c.drawImage(coverAssets.letterEnvelope,-22,-15,44,30);c.restore();
  } else if(away && coverAssets.wrapCloth){
    c.drawImage(coverAssets.wrapCloth,emblemX-19,emblemY-19,38,38);
  } else host.brush.drawCatHead(c,showcaseCat,emblemX,emblemY,38);
  const labelX=w/2+12;
  paintText(c,enterLabel,labelX,status?emblemY-9:emblemY,18,'#fff9e9','center',700);
  if(status)paintText(c,status,labelX,emblemY+12,14,'#fff6df','center',500);
  host.registerBtn({
    id:'title_enter_game',
    label:status?enterLabel+' · '+status:enterLabel,
    rect: mainBtnRect,
    run: () => {
      host.openScreen('courtyard');
      return 'stampChord';
    },
  });

  // 6. 底部 3 枚轻薄圆胶囊：时间与天气气象卡 + 手记 + 声音与设置
  const subGap = 8;
  const subPillW = Math.floor((mainBtnW - subGap * 2) / 3);
  const subFs = 14;
  const periodMeta = getPeriodMeta(period);
  const weatherLabel = `${periodMeta.label} ${Math.round(weather.tempC)}°`;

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
    '手记',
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
    '设置',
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
  paintText(c, `小院名册 · ${st.recruitedCatIds.length}/8`, panel.x + panel.w - 14,
    panel.y + 32, w < 350 ? 16 : 18, '#1e4637', 'right', 700);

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
  if (entry.id === 'momo' || entry.id === 'xiaoju') {
    const status = recruited ? entry.chapterTitle : bondState?.status === 'locked' && bondSpec
      ? `带${CHARM_CATALOG[bondSpec.preferredCharmId].name}，或到访河湾镇 ${bondSpec.guaranteedTownVisits} 趟`
      : '河湾镇 · 已遇见';
    drawRosterKeepsake(host, c, {x: panel.x+12, y: stageTop, w: panel.w-24, h: gridTop-stageTop-12},
      entry.id, clockSec, status);
  } else {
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
    const spriteSize = compact ? 96 : 144;
    const hit = host.brush.drawRelitCat(
      c,
      entry.id,
      0,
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
      label: recruited ? `摸摸${entry.name}` : `查看${entry.name}剪影`,
      rect: {
        x: Math.max(stageRect.x, hit.x),
        y: Math.max(stageRect.y, hit.y),
        w: Math.max(54, hit.w),
        h: Math.max(54, hit.h),
      },
      run: () => {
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
        ? `轻点摸摸${entry.name}（${entry.maxChapters}章旅程）`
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
  }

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
        if (cat.id === 'xiaoju' || cat.id === 'momo') host.triggerCatBounce();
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
        : `去${destName}找${entry.name}`,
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
    const width=Math.min(w-40,362), left=(w-width)/2;
    const lines=wrapChineseLines(c,letter.message,width-44,17);
    const paperH=167+lines.length*27, envelopeH=64;
    const y=Math.max(topY,Math.round((h-paperH-envelopeH)/2));
    const foldY=y+paperH;
    c.fillStyle='rgba(27,34,28,.55)';c.fillRect(0,0,w,h);
    const envelope=host.brush.getAssets().letterEnvelope;
    if(envelope){
      const ew=width-12, eh=ew*envelope.height/envelope.width;
      c.save();c.translate(w/2,foldY+envelopeH-8);c.rotate(-.025);
      c.drawImage(envelope,-ew/2,-eh,ew,eh);c.restore();
    }
    host.brush.drawBadge(c,{x:left,y,w:width,h:paperH},{materialIdx:6,tint:'#fcf5df',tintAlpha:.96,
      edgeHex:'#bbab87',radius:4,cutCorner:true,shadow:true});
    const stampSize=75;
    drawMistStamp(c,atlas,letter.stamp,left+width-stampSize-14,y+12,stampSize);
    paintText(c,letter.direction+'来信',left+21,y+37,22,letter.ink,'left',700);
    paintText(c,letter.name+' 寄',left+22,y+66,14,'#685a46','left',500);
    lines.forEach((line,i)=>{
      const lineY=y+112+i*27;
      c.fillStyle='rgba(146,119,80,.14)';c.fillRect(left+20,lineY+12,width-40,1);
      paintText(c,line,left+22,lineY,17,'#394334','left',400);
    });
    paintText(c,'第二卷开航后可前往',left+width-20,foldY-28,14,letter.ink,'right',550);
    host.drawBtn(c,'map_close_wind','折好风信',{x:w/2-61,y:foldY+8,w:122,h:44},'secondary',mood,()=>{
      host.setMapWindLetter(null);return 'paperTap';
    },15);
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
    const envelope = host.brush.getAssets().letterEnvelope;
    if(envelope){
      c.save();c.translate(x+mistSize/2,y+mistSize*.5);c.rotate(region.id==='coral'?.07:-.075);
      c.drawImage(envelope,-mistSize*.48,-mistSize*.325,mistSize*.96,mistSize*.65);c.restore();
    }
    const sealSize=envelope?mistSize*.52:mistSize;
    drawMistStamp(c,atlas,region.stamp,x+mistSize-sealSize,y,sealSize);
    host.brush.drawBadge(c, {x, y: y + mistSize - 7, w: mistSize, h: 18}, {
      materialIdx: 6, tint: '#eef0df', tintAlpha: .95, edgeHex: '#a1aa96', radius: 6,
    });
    paintText(c, region.direction + '风信', x + mistSize / 2, y + mistSize + 2, 12, region.ink, 'center', 600);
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
      pr.y + (isHot || isBookmark ? 15 : 22),
      14,
      selected ? '#fffaf0' : '#1e4637',
      'center',
      700
    );
    if(isHot || isBookmark) paintText(
      c,
      isHot ? '高价收货' : '主线书签',
      pr.x + pr.w / 2,
      pr.y + 33,
      11,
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
  const left=card.x+13, cardTop=card.y+10, inner=card.w-26;
  const face={x:left,y:cardTop,w:inner,h:114};
  const turn=host.mapCardBack?'翻回镇景':'翻看风物';
  if(!host.mapCardBack){
    const photo=host.townArt(focused.id), pw=Math.min(105,inner*.30), ph=95;
    c.save();c.translate(left+pw/2+3,cardTop+ph/2+6);c.rotate(-.035);
    c.fillStyle='#c7b397';c.fillRect(-pw/2,-ph/2+1,pw+1,ph+4);
    c.fillStyle='#fffae9';c.fillRect(-pw/2,-ph/2,pw,ph+2);
    if(photo){
      const dw=pw-8,dh=ph-10,scale=Math.max(dw/photo.width,dh/photo.height);
      const sw=dw/scale,sh=dh/scale;
      c.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)*.50,sw,sh,-pw/2+4,-ph/2+4,dw,dh);
    }
    c.restore();
    const tx=left+pw+14;
    paintText(c,focused.name,tx,cardTop+17,19,'#244b38','left',700);
    if(focused.id===hotTownId)paintText(c,'高价收货',left+inner,cardTop+17,12,'#944e32','right',600);
    paintText(c,focused.residentLabel,tx,cardTop+45,14,'#494936','left',550);
    paintText(c,'委托 '+sideDone+'/'+sideTotal+' · 照片 '+ownedInTown+'/'+focused.photoCount,tx,cardTop+71,13,'#635542','left',500);
  } else {
    const lines=wrapChineseLines(c,focused.sceneryDesc,inner-6,15);
    lines.forEach((line,i)=>paintText(c,line,left+2,cardTop+14+i*21,15,'#354b37','left',500));
    const below=cardTop+14+lines.length*21+4;
    paintText(c,openCfg.fishingSpotName+' · '+openCfg.gatherSpotName,left+2,below,13,'#514936','left',500);
    paintText(c,'探秘带上'+reqTool.name,left+2,below+21,13,'#635542','left',500);
  }
  paintText(c,turn+' ↻',left+inner,cardTop+104,13,'#35634b','right',650);
  host.registerBtn({id:'map_flip_card',label:turn,rect:face,run:()=>{host.flipMapCard();return 'paperTap';}});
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
    `去${focused.name}`,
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
  const settings=st.settings;
  const box=host.drawModalSheet(c,w,h,468,'小院设置','close_settings_modal',()=>{
    host.setConfirmResetPending(false);
    host.closeHomeSheet();
  });
  const left=box.x+16, inner=box.w-32, right=left+inner;
  function switchRow(id:string,label:string,on:boolean,y:number,run:()=>SoundCue|null) {
    const rect={x:left,y,w:inner,h:48};
    paintText(c,label,left+3,y+24,17,'#314c39','left',600);
    const sw={x:right-66,y:y+7,w:64,h:33};
    host.brush.drawBadge(c,sw,{materialIdx:4,tint:on?'#315945':'#e4d5b9',tintAlpha:.97,
      edgeHex:on?'#254835':'#ab9371',radius:16,shadow:false});
    const knobX=on?sw.x+47:sw.x+17;
    c.fillStyle='#fbf3de';c.beginPath();c.arc(knobX,sw.y+16,12,0,Math.PI*2);c.fill();
    paintText(c,on?'开':'关',sw.x+(on?17:47),y+23,13,on?'#fff9ea':'#554b39','center',650);
    host.registerBtn({id,label:label+'，'+(on?'已开启':'已关闭'),rect,run});
  }
  let y=box.y+59;
  switchRow('set_toggle_sfx','全部静音',settings.muted,y,()=>{
    settings.muted=!settings.muted;host.syncAudioSettings();host.save();
    return settings.muted?null:'paperTap';
  });
  y+=49;
  switchRow('set_toggle_motion','减少动态',settings.reducedMotion,y,()=>{
    settings.reducedMotion=!settings.reducedMotion;host.save();return 'paperTap';
  });
  y+=49;
  switchRow('set_toggle_bgm','庭院八音盒',!settings.bgmMuted,y,()=>{
    host.engine.setBgmMuted(!settings.bgmMuted);host.syncAudioSettings();host.save();return 'lanternChime';
  });
  y+=51;
  c.fillStyle='#cbb999';c.fillRect(left,y,inner,1);
  y+=7;
  switchRow('set_toggle_ad_guard','提前开放驿站小剧场',settings.bypassFirstDayAdGuard,y,()=>{
    settings.bypassFirstDayAdGuard=!settings.bypassFirstDayAdGuard;host.save();return 'paperTap';
  });
  paintText(c,'小剧场可自选观看。',left+3,y+56,14,'#685b48','left',500);
  y+=80;
  const half=(inner-8)/2;
  host.drawBtn(c,'set_open_weather','天气手账',{x:left,y,w:half,h:44},'secondary','day',()=>{
    host.setConfirmResetPending(false);host.openScreen('weather_modal');return 'paperTap';
  },15);
  host.drawBtn(c,'set_back_title','回到封面',{x:left+half+8,y,w:half,h:44},'secondary','day',()=>{
    host.setConfirmResetPending(false);host.openScreen('title_home');return 'paperTap';
  },15);
  const bottom=box.y+box.h-57;
  if(host.confirmResetPending){
    paintText(c,'重开会清空本机的小院存档。',left,bottom-22,15,'#83422f','left',550);
    host.drawBtn(c,'set_cancel_reset','保留小院',{x:left,y:bottom,w:half,h:44},'accent_green','day',()=>{
      host.setConfirmResetPending(false);return 'paperTap';
    },15);
  }
  const confirm=host.confirmResetPending;
  host.drawBtn(c,'set_reset_save',confirm?'确认清空':'重开小院存档',
    {x:confirm?left+half+8:left,y:bottom,w:confirm?half:inner,h:44},confirm?'primary':'ghost','day',()=>{
      if(!confirm){host.setConfirmResetPending(true);return 'woodKnock';}
      host.engine.resetToFreshAccount();host.resetClockOffset();host.setConfirmResetPending(false);
      host.syncAudioSettings();host.save();host.openScreen('title_home');return 'stampChord';
    },15);
}

export function renderVillageNotesModal(
  host: HomeHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number
): void {
  const st = host.engine.state;
  const dc=st.dailyCommission;
  const town=WORLD_TOWNS_MAP.find(t=>t.id===dc.townId)!;
  const close=()=>host.closeHomeSheet();
  const box=host.drawModalSheet(c,w,h,492,'邮差委托单','close_notes_modal',close);
  const left=box.x+17,inner=box.w-34;
  const top=box.y+62, photoH=102;
  const photo=host.townArt(dc.townId);
  if(photo){
    const scale=Math.max(inner/photo.width,photoH/photo.height);
    const sw=inner/scale,sh=photoH/scale;
    c.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)*.47,sw,sh,left,top,inner,photoH);
  }
  paintText(c,'送往'+town.name,left,top+photoH+26,20,'#264b38','left',700);
  paintText(c,dc.dayKey.replaceAll('-','.'),left+inner,top+photoH+26,13,'#746047','right',500);
  const game={riverbend_boat:'装船',mistsong_lantern:'挂灯',starhill_star:'观星对图'}[dc.theme];
  paintText(c,'去镇里探险或让猫去旅行一趟。',left,top+photoH+61,15,'#514839','left',500);
  paintText(c,'陪街坊赢一局'+game+'也算办妥。',left,top+photoH+84,15,'#514839','left',500);
  const ruleY=top+photoH+106;
  c.save();c.strokeStyle='#b79c77';c.setLineDash([3,4]);c.beginPath();c.moveTo(left,ruleY);c.lineTo(left+inner,ruleY);c.stroke();c.restore();
  paintText(c,(dc.claimed?'已收':'谢礼')+' · '+dc.bonusPaper+' 张彩纸',left,ruleY+28,16,'#513f2d','left',650);
  paintText(c,'邮差章已攒 '+st.postmanStamps+' 枚',left,ruleY+55,14,'#71614b','left',500);
  const sealX=left+inner-42,sealY=ruleY+43;
  if(dc.claimed){
    host.brush.drawPawStamp(c,sealX,sealY,1.68);
  }else if(dc.completed){
    host.drawBtn(c,'notes_claim_commission','盖邮戳',{x:sealX-43,y:sealY-25,w:86,h:50},'primary','day',()=>{
      const result=host.engine.claimDailyCommission();
      if(result.ok){host.save();return 'stampChord';}
      if(result.message)host.showToast(result.message);
      return 'paperTap';
    },16);
  }
  const actionY=box.y+box.h-111;
  const half=(inner-8)/2;
  if(!dc.completed){
    const pack=host.engine.getTripPhase()==='idle' && st.tutorialDone;
    host.drawBtn(c,'notes_go_town','去镇上探险',{x:left,y:actionY,w:pack?half:inner,h:44},'accent_green','day',()=>{
      host.openScenicTown(dc.townId);return 'paperTap';
    },15);
    if(pack)host.drawBtn(c,'notes_pack_trip','给猫装饭',{x:left+half+8,y:actionY,w:half,h:44},'secondary','day',()=>{
      host.openScreen('bag_modal',dc.townId);return 'paperTap';
    },15);
  }
  const latest=st.roaming?.cards.at(-1), footY=actionY+52;
  if(latest)host.drawBtn(c,'notes_roam_archive','翻看明信片',{x:left,y:footY,w:half,h:44},'secondary','day',()=>{
    host.openRoamArchive(latest.id);return 'paperTap';
  },14);
  host.drawBtn(c,'notes_ok_btn','收好手记',{x:latest?left+half+8:left,y:footY,w:latest?half:inner,h:44},'ghost','day',()=>{close();return 'paperTap';},15);
}
