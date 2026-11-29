// 《喵村来信 · 微缩开放箱庭版》工具帆布包、铁锅烹饪、摆摊跑商、探险见闻、主支线手账、镇集与实时钓鱼界面
import { CAT_PROFILES, WORLD_TOWNS_MAP } from '../content/catalog.ts';
import {
  BAG_UPGRADE_TIERS,
  EXPEDITION_STORIES_CATALOG,
  ITEMS_CATALOG,
  MAIN_QUEST_STAGES,
  OPEN_TOWNS_CONFIG,
  RECIPES_CATALOG,
  SIDE_QUESTS_CATALOG,
  TOOLS_CATALOG,
  type ToolId,
} from '../content/open-world.ts';
import { ALL_NPC_IDS, NPC_RESIDENTS_CATALOG, type NpcId } from '../content/npcs.ts';
import type { MeowVillageEngine } from '../core/engine.ts';
import type { Rect, SoundCue } from '../core/slice.ts';
import { toBeijingDayKey, type AdSlot, type DestinationTownId, type MinigameTheme, type TimeMood } from '../core/types.ts';
import { getPeriodMeta } from '../core/weather.ts';
import { CraftUiBrush, getWeatherIcon, paintText, roundPillPath, wrapChineseLines } from './ui-primitives.ts';
import { renderRationShelf } from './roaming.ts';
import { renderMuseum } from './fieldwork.ts';
import { MEALS, mealKinds } from '../core/fieldwork.ts';

import { renderTea } from './neighborhood.ts';
import { meteorForecast } from '../core/neighbors.ts';

export interface WorldHostContext {
  engine: MeowVillageEngine;
  brush: CraftUiBrush;
  scenicTownId: DestinationTownId;
  backpackPage: number;
  museumOpen: boolean;
  openIslandLog(): void;
  ferryAdsSupported: boolean;
  museumPage: number;
  setMuseumOpen(open: boolean): void;
  setMuseumPage(page: number): void;
  setBackpackPage(p: number): void;
  cookTab: 'free' | 'recipes' | 'ration';
  setCookTab(t: 'free' | 'recipes' | 'ration'): void;
  cookPotSlots: string[];
  setCookPotSlots(slots: string[]): void;
  cookPage: number;
  setCookPage(p: number): void;
  stallSelectedSlot: number;
  setStallSelectedSlot(i: number): void;
  stallPickPage: number;
  setStallPickPage(p: number): void;
  questTab: 'main' | 'side' | 'stories';
  setQuestTab(t: 'main' | 'side' | 'stories'): void;
  questPage: number;
  setQuestPage(p: number): void;
  shopTab: 'buy' | 'sell' | 'tea';
  setShopTab(t: 'buy' | 'sell' | 'tea'): void;
  shopPage: number;
  setShopPage(p: number): void;
  fishingPhase: number;
  activeNpcId: NpcId;
  setActiveNpcId(id: NpcId): void;
  npcModalTab: 'chat' | 'gift' | 'quest';
  setNpcModalTab(t: 'chat' | 'gift' | 'quest'): void;
  npcGiftPage: number;
  setNpcGiftPage(p: number): void;
  npcDirPage: number;
  setNpcDirPage(p: number): void;
  closeToCourtyard(): void;
  closeToScenicTown(townId?: DestinationTownId): void;
  closeWeatherModal(): void;
  refreshWeather(): void;
  openExpeditionModal(): void;
  openNpcModal(npcId: NpcId): void;
  previousRoamPromise(): string | undefined;
  revisitRoamPromise(id: string): void;
  openNpcDirectory(): void;
  openMinigameFromNpc(theme: MinigameTheme): void;
  openWorldMap(): void;
  triggerRewardedAd(slot: AdSlot, onCompleted?: () => void): void;
  drawBtn(
    c: CanvasRenderingContext2D,
    id: string,
    label: string,
    rect: Rect,
    variant: 'primary' | 'secondary' | 'accent_green' | 'ghost',
    mood: TimeMood,
    run: () => SoundCue | null,
    fontSize?: number,
    activateOnPress?: boolean
  ): void;
  registerBtn(btn: { id: string; label: string; rect: Rect; activateOnPress?: boolean; run: () => SoundCue | null }): void;
  drawModalSheet(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    desiredH: number,
    title: string,
    closeId: string | null,
    onClose?: () => void
  ): Rect;
  showToast(msg: string): void;
  save(): void;
}

// ==================== 1. 帆布包与 5 大探索工具 ====================

export function renderBackpackModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  if (host.museumOpen) return renderMuseum(host, c, w, h);
  const st = host.engine.state;
  const world = st.world;
  const used = host.engine.getUsedBagSlots();
  const maxSlots = host.engine.getMaxBagSlots();
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 540),
    `帆布背包 (${used}/${maxSlots}) · 🪙 ${world.coins}`,
    'close_backpack_modal',
    () => host.closeToCourtyard()
  );

  let y = box.y + 50;
  paintText(c, '探索工具腰包（常驻随身不占食材格）', box.x + 14, y, 11.5, '#595347', 'left', 600);
  y += 12;

  const toolOrder: ToolId[] = ['fishing_rod', 'umbrella', 'lantern', 'kite', 'notebook'];
  const gap = 5;
  const tw = Math.floor((box.w - 28 - gap * 4) / 5);
  toolOrder.forEach((tid, idx) => {
    const spec = TOOLS_CATALOG[tid];
    const owned = host.engine.hasTool(tid);
    const tr: Rect = { x: box.x + 14 + idx * (tw + gap), y, w: tw, h: 48 };
    host.drawBtn(
      c,
      `bag_tool_${tid}`,
      owned ? `${spec.badgeText}${spec.name.slice(0, 2)}` : `🔒${spec.name.slice(0, 2)}`,
      tr,
      owned ? 'accent_green' : 'ghost',
      'day',
      () => {
        if (owned) {
          const rodTag = tid === 'fishing_rod' && world.rodLevel >= 2 ? '（已升级好钓竿）' : '';
          host.showToast(`${spec.name}${rodTag}：${spec.desc}`);
        } else {
          const tName = WORLD_TOWNS_MAP.find((t) => t.id === spec.soldInTown)?.name ?? '外镇';
          host.showToast(`未获得【${spec.name}】，去${tName}杂货铺花费 ${spec.priceCoins}🪙 购买`);
        }
        return 'paperTap';
      },
      w < 350 ? 10 : 11
    );
  });

  y += 60;
  const ownedIds = Object.keys(world.inventory).filter((id) => (world.inventory[id] ?? 0) > 0 && ITEMS_CATALOG[id]);
  paintText(
    c,
    ownedIds.length > 0 ? '背包装载物品（点选料理可直接吃掉回体力）' : '背包里空空的，出门钓条鱼或采些食材吧！',
    box.x + 14,
    y,
    11.5,
    '#595347',
    'left',
    600
  );
  y += 14;

  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(ownedIds.length / perPage));
  const safePage = Math.max(0, Math.min(totalPages - 1, host.backpackPage));
  host.setBackpackPage(safePage);
  const pageItems = ownedIds.slice(safePage * perPage, safePage * perPage + perPage);

  const cellGap = 6;
  const colW = Math.floor((box.w - 28 - cellGap) / 2);
  const rowH = h < 620 ? 52 : 58;
  pageItems.forEach((itemId, idx) => {
    const spec = ITEMS_CATALOG[itemId];
    const qty = world.inventory[itemId] ?? 0;
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ix = box.x + 14 + col * (colW + cellGap);
    const iy = y + row * (rowH + 6);
    const ir: Rect = { x: ix, y: iy, w: colW, h: rowH };
    const isEdible = spec.staminaRestore > 0;
    const meal = mealKinds.find((key) => MEALS[key].item === itemId);
    const tag =
      itemId === 'dish_mystery_ball'
        ? '±⚡盲盒 · 12🪙'
        : spec.category === 'quest'
          ? '信物'
          : isEdible
            ? `+${spec.staminaRestore}⚡ · ${spec.sellPrice}🪙`
            : `${spec.sellPrice}🪙`;

    host.drawBtn(
      c,
      `bag_item_${itemId}`,
      meal ? `${MEALS[meal].name} · ${spec.name.slice(0, 3)} ×${qty}` : `${spec.name.slice(0, w < 350 ? 5 : 7)} ×${qty}`,
      ir,
      spec.category === 'dish' ? 'secondary' : 'ghost',
      'day',
      () => {
        if (spec.category === 'dish') {
          const res = host.engine.eatFood(itemId);
          host.save();
          if (res.message) host.showToast(res.message);
          return 'stampChord';
        }
        host.showToast(`【${spec.name}】(${tag})：${spec.desc}`);
        return 'paperTap';
      },
      w < 350 ? 11 : 12
    );
  });

  const navY = box.y + box.h - 104;
  if (totalPages > 1) {
    const navW = 84;
    host.drawBtn(
      c,
      'bag_prev_page',
      '◀ 上页',
      { x: box.x + 14, y: navY, w: navW, h: 44 },
      'ghost',
      'day',
      () => {
        host.setBackpackPage((safePage + totalPages - 1) % totalPages);
        return 'paperTap';
      },
      11.5
    );
    paintText(c, `第 ${safePage + 1}/${totalPages} 页`, box.x + box.w / 2, navY + 22, 11.5, '#6d5d46', 'center', 600);
    host.drawBtn(
      c,
      'bag_next_page',
      '下页 ▶',
      { x: box.x + box.w - 14 - navW, y: navY, w: navW, h: 44 },
      'ghost',
      'day',
      () => {
        host.setBackpackPage((safePage + 1) % totalPages);
        return 'paperTap';
      },
      11.5
    );
  }

  host.drawBtn(
    c,
    'bag_go_world',
    '背起包出门',
    { x: box.x + box.w / 2 + 3, y: box.y + box.h - 54, w: box.w / 2 - 17, h: 44 },
    'primary',
    'day',
    () => {
      host.openWorldMap();
      return 'paperTap';
    },
    13
  );
  host.drawBtn(c, 'bag_museum_tab', '博物手账', { x: box.x + 14, y: box.y + box.h - 54, w: box.w / 2 - 17, h: 44 },
    'secondary', 'day', () => { host.setMuseumOpen(true); return 'paperTap'; }, 13);
}

// ==================== 2. 铁锅自由烹饪 ＆ 18 道食谱图鉴 ====================

export function renderCookingModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const st = host.engine.state;
  const world = st.world;
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 548),
    `小院大铁锅 · 已会 ${world.discoveredRecipes.length}/18 道菜`,
    'close_cook_modal',
    () => host.closeToCourtyard()
  );

  const tabW = Math.floor((box.w - 40) / 3);
  (['free', 'recipes', 'ration'] as const).forEach((tab, idx) => {
    const lbl = tab === 'free' ? '铁锅试菜' : tab === 'recipes' ? '我的食谱' : '出门干粮格';
    host.drawBtn(
      c,
      `cook_tab_${tab}`,
      lbl,
      { x: box.x + 14 + idx * (tabW + 6), y: box.y + 54, w: tabW, h: 44 },
      host.cookTab === tab ? 'accent_green' : 'ghost',
      'day',
      () => {
        host.setCookTab(tab);
        return 'paperTap';
      },
      w < 350 ? 11 : 12
    );
  });

  if (host.cookTab === 'ration') return renderRationShelf(host, c, box);
  if (host.cookTab === 'recipes') {
    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(RECIPES_CATALOG.length / perPage));
    const safePage = Math.max(0, Math.min(totalPages - 1, host.cookPage));
    host.setCookPage(safePage);
    const slice = RECIPES_CATALOG.slice(safePage * perPage, safePage * perPage + perPage);

    let y = box.y + 102;
    for (const rec of slice) {
      const known = world.discoveredRecipes.includes(rec.id);
      const canMake = rec.ingredients.every((ingId) => {
        const need = rec.ingredients.filter((x) => x === ingId).length;
        return host.engine.getItemQty(ingId) >= need;
      });
      const rowRect: Rect = { x: box.x + 14, y, w: box.w - 28, h: 58 };
      host.brush.drawBadge(c, rowRect, {
        materialIdx: 4,
        tint: known ? '#f6efe0' : '#eae2d2',
        tintAlpha: 0.9,
        edgeHex: known ? '#bda57f' : '#cbb898',
        radius: 9,
        shadow: false,
      });
      paintText(c, known ? rec.name : '？？？未知秘方', rowRect.x + 12, rowRect.y + 18, 12.5, '#1e4637', 'left', 700);
      paintText(
        c,
        known ? `配方：${rec.categoryHint}` : `线索：${rec.unlockNote.slice(0, 14)}…`,
        rowRect.x + 12,
        rowRect.y + 39,
        10.5,
        '#6c6252',
        'left',
        400
      );

      host.drawBtn(
        c,
        `cook_rec_${rec.id}`,
        canMake ? '一键煮' : known ? '缺料' : '试猜',
        { x: rowRect.x + rowRect.w - 78, y: rowRect.y + 7, w: 70, h: 44 },
        canMake ? 'primary' : 'ghost',
        'day',
        () => {
          if (!canMake) {
            const needStr = rec.ingredients.map((id) => ITEMS_CATALOG[id]?.name ?? id).join(' + ');
            host.showToast(known ? `需要材料：${needStr}` : `${rec.categoryHint}（多试几次组合吧！）`);
            return 'paperTap';
          }
          const res = host.engine.cookIngredients(rec.ingredients);
          host.save();
          if (res.message) host.showToast(res.message);
          return res.ok ? 'stampChord' : 'woodKnock';
        },
        11.5
      );
      y += 64;
    }

    const navY = box.y + box.h - 56;
    const nw = 84;
    host.drawBtn(
      c,
      'cook_rec_prev',
      '◀ 上页',
      { x: box.x + 14, y: navY, w: nw, h: 44 },
      'ghost',
      'day',
      () => {
        host.setCookPage((safePage + totalPages - 1) % totalPages);
        return 'paperTap';
      },
      11.5
    );
    paintText(c, `第 ${safePage + 1}/${totalPages} 页`, box.x + box.w / 2, navY + 22, 12, '#6d5d46', 'center', 600);
    host.drawBtn(
      c,
      'cook_rec_next',
      '下页 ▶',
      { x: box.x + box.w - 14 - nw, y: navY, w: nw, h: 44 },
      'ghost',
      'day',
      () => {
        host.setCookPage((safePage + 1) % totalPages);
        return 'paperTap';
      },
      11.5
    );
    return;
  }

  // 自由试菜界面
  const slots = host.cookPotSlots;
  let y = box.y + 104;
  paintText(
    c,
    world.doubleCookCharge ? '🔥 已架旺火！下锅将直接双份出锅！' : '任选 2～3 样食材下锅，试出新名菜！',
    box.x + 14,
    y,
    11.5,
    world.doubleCookCharge ? '#c84b31' : '#595347',
    'left',
    600
  );
  y += 14;

  const slotW = Math.floor((box.w - 28 - 12) / 3);
  for (let i = 0; i < 3; i++) {
    const ingId = slots[i];
    const sr: Rect = { x: box.x + 14 + i * (slotW + 6), y, w: slotW, h: 48 };
    host.drawBtn(
      c,
      `cook_slot_${i}`,
      ingId ? `${ITEMS_CATALOG[ingId]?.name.slice(0, 4)}✕` : `锅位 ${i + 1}`,
      sr,
      ingId ? 'secondary' : 'ghost',
      'day',
      () => {
        if (ingId) {
          const next = [...slots];
          next.splice(i, 1);
          host.setCookPotSlots(next);
        } else {
          host.showToast('点下面背包里的鱼产或食材丢进锅里');
        }
        return 'paperTap';
      },
      11
    );
  }

  y += 58;
  const cookableIds = Object.keys(world.inventory).filter((id) => {
    const cat = ITEMS_CATALOG[id]?.category;
    const inPot = slots.filter((x) => x === id).length;
    return (world.inventory[id] ?? 0) - inPot > 0 && (cat === 'fish' || cat === 'crop' || cat === 'rare');
  });

  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(cookableIds.length / perPage));
  const safePage = Math.max(0, Math.min(totalPages - 1, host.cookPage));
  host.setCookPage(safePage);
  const pageSlice = cookableIds.slice(safePage * perPage, safePage * perPage + perPage);

  const colW = Math.floor((box.w - 28 - 6) / 2);
  pageSlice.forEach((ingId, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const inPot = slots.filter((x) => x === ingId).length;
    const leftQty = (world.inventory[ingId] ?? 0) - inPot;
    const spec = ITEMS_CATALOG[ingId];
    host.drawBtn(
      c,
      `cook_add_${ingId}`,
      `${spec.name.slice(0, 6)} ×${leftQty}`,
      { x: box.x + 14 + col * (colW + 6), y: y + row * 48, w: colW, h: 44 },
      'ghost',
      'day',
      () => {
        if (slots.length >= 3) {
          host.showToast('铁锅最多一次投 3 样食材哦');
          return 'woodKnock';
        }
        host.setCookPotSlots([...slots, ingId]);
        return 'paperTap';
      },
      11.5
    );
  });
  if (cookableIds.length === 0) {
    paintText(c, '锅边暂无可投食材，去各镇钓钓鱼采些鲜货吧！', box.x + box.w / 2, y + 60, 12, '#7c6d59', 'center', 500);
  }

  const mysteryQty = world.inventory['dish_mystery_ball'] ?? 0;
  if (mysteryQty > 0) {
    host.drawBtn(
      c,
      'cook_taste_mystery_btn',
      `🎲 当场试吃【不知名奇味料理】×${mysteryQty}（随机±体力）`,
      { x: box.x + 14, y: box.y + 324, w: box.w - 28, h: 44 },
      'secondary',
      'day',
      () => {
        const res = host.engine.eatFood('dish_mystery_ball');
        host.save();
        if (res.message) host.showToast(res.message);
        return (res.deltaStamina ?? 0) >= 0 ? 'stampChord' : 'woodKnock';
      },
      w < 350 ? 11 : 12
    );
  }

  const offerDoubleAd = host.engine.canOfferAd('pot_double').available;
  const btnAreaY = box.y + box.h - (offerDoubleAd ? 106 : 56);
  if (offerDoubleAd) {
    host.drawBtn(
      c,
      'ad_pot_double',
      '🎬 旺火添柴 · 本锅料理直接双份出锅！',
      { x: box.x + 14, y: btnAreaY, w: box.w - 28, h: 44 },
      'accent_green',
      'day',
      () => { host.triggerRewardedAd('pot_double'); return 'paperTap'; },
      12
    );
  }

  const fireY = box.y + box.h - 54;
  if (totalPages > 1) {
    const cycleW = 86;
    host.drawBtn(
      c,
      'cook_ing_next',
      `换页(${safePage + 1}/${totalPages})`,
      { x: box.x + 14, y: fireY, w: cycleW, h: 44 },
      'ghost',
      'day',
      () => {
        host.setCookPage((safePage + 1) % totalPages);
        return 'paperTap';
      },
      11
    );
    host.drawBtn(
      c,
      'cook_fire_btn',
      `🔥 生火煮锅 (${slots.length}/3)`,
      { x: box.x + 20 + cycleW, y: fireY, w: box.w - 34 - cycleW, h: 44 },
      slots.length >= 2 ? 'primary' : 'ghost',
      'day',
      () => {
        const res = host.engine.cookIngredients(slots);
        if (res.ok) host.setCookPotSlots([]);
        host.save();
        if (res.message) host.showToast(res.message);
        return res.ok ? 'stampChord' : 'woodKnock';
      },
      13
    );
  } else {
    host.drawBtn(
      c,
      'cook_fire_btn',
      `🔥 生火开锅试菜 (${slots.length}/3 食材)`,
      { x: box.x + 14, y: fireY, w: box.w - 28, h: 44 },
      slots.length >= 2 ? 'primary' : 'ghost',
      'day',
      () => {
        const res = host.engine.cookIngredients(slots);
        if (res.ok) host.setCookPotSlots([]);
        host.save();
        if (res.message) host.showToast(res.message);
        return res.ok ? 'stampChord' : 'woodKnock';
      },
      13
    );
  }
}

// ==================== 3. 小院「喵村食摊」与六镇行情指北 ====================

export function renderStallModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const st = host.engine.state;
  const world = st.world;
  const hotTownName = WORLD_TOWNS_MAP.find((t) => t.id === world.marketHotTownId)?.name ?? '星坡镇';
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 548),
    `院前食摊 · 🪙 ${world.coins} · 待收 ${world.stallPendingCoins}`,
    'close_stall_modal',
    () => host.closeToCourtyard()
  );

  let y = box.y + 52;
  const maxStallSubChars = w < 350 ? 22 : 27;
  const rawStallSub = `📈 热市[${hotTownName}] · ${host.engine.isCatRecruited('tuantuan') ? '团团看摊+20%生效中' : '点空摊槽上架料理/鱼'}`;
  paintText(
    c,
    rawStallSub.length > maxStallSubChars ? rawStallSub.slice(0, maxStallSubChars - 1) + '…' : rawStallSub,
    box.x + 14,
    y,
    w < 350 ? 10 : 11,
    '#c84b31',
    'left',
    600
  );
  y += 16;

  // 4 个木货摊槽位（2×2）
  const halfW = Math.floor((box.w - 34) / 2);
  for (let i = 0; i < 4; i++) {
    const sl = world.stallSlots[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const isSel = host.stallSelectedSlot === i;
    const item = sl.itemId ? ITEMS_CATALOG[sl.itemId] : null;
    const lbl = item ? `📦 ${item.name.slice(0, 6)}` : isSel ? `✓ 选摊位 ${i + 1}` : `空货位 ${i + 1}`;
    host.drawBtn(
      c,
      `stall_slot_${i}`,
      lbl,
      { x: box.x + 14 + col * (halfW + 6), y: y + row * 48, w: halfW, h: 44 },
      item ? 'secondary' : isSel ? 'accent_green' : 'ghost',
      'day',
      () => {
        host.setStallSelectedSlot(i);
        return 'paperTap';
      },
      11.5
    );
  }

  y += 104;
  // 一键招呼街坊买光 或 广告铃铛
  const offerBellAd = host.engine.canOfferAd('stall_bell').available;
  if (offerBellAd) {
    host.drawBtn(
      c,
      'stall_call_buyers',
      '📣 吆喝开卖',
      { x: box.x + 14, y, w: halfW, h: 44 },
      'primary',
      'day',
      () => {
        const r = host.engine.callStallBuyersNow(1);
        host.save();
        if (r.message) host.showToast(r.message);
        return 'stampChord';
      },
      12
    );
    host.drawBtn(
      c,
      'ad_stall_bell',
      '🎬 招客铃(1.5倍秒空)',
      { x: box.x + 20 + halfW, y, w: halfW, h: 44 },
      'accent_green',
      'day',
      () => { host.triggerRewardedAd('stall_bell'); return 'paperTap'; },
      11
    );
  } else {
    host.drawBtn(
      c,
      'stall_call_buyers',
      world.stallPendingCoins > 0
        ? `🪙 收拢摊位钱盒 (+${world.stallPendingCoins})`
        : '📣 招呼街坊来买木货摊料理',
      { x: box.x + 14, y, w: box.w - 28, h: 44 },
      'primary',
      'day',
      () => {
        const r = host.engine.callStallBuyersNow(1);
        host.save();
        if (r.message) host.showToast(r.message);
        return r.ok ? 'stampChord' : 'paperTap';
      },
      12.5
    );
  }

  y += 56;
  paintText(c, `点选下方货物上架到「摊位 ${host.stallSelectedSlot + 1}」：`, box.x + 14, y, 11.5, '#595347', 'left', 600);
  y += 14;

  const sellableIds = Object.keys(world.inventory).filter(
    (id) => (world.inventory[id] ?? 0) > 0 && (ITEMS_CATALOG[id]?.sellPrice ?? 0) > 0
  );
  const perPage = 4;
  const totalPages = Math.max(1, Math.ceil(sellableIds.length / perPage));
  const safePage = Math.max(0, Math.min(totalPages - 1, host.stallPickPage));
  host.setStallPickPage(safePage);
  const slice = sellableIds.slice(safePage * perPage, safePage * perPage + perPage);

  slice.forEach((id, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const spec = ITEMS_CATALOG[id];
    const qty = world.inventory[id] ?? 0;
    host.drawBtn(
      c,
      `stall_put_${id}`,
      `${spec.name.slice(0, 5)}(${qty})·~${Math.round(spec.sellPrice * 1.25)}🪙`,
      { x: box.x + 14 + col * (halfW + 6), y: y + row * 48, w: halfW, h: 44 },
      'ghost',
      'day',
      () => {
        const r = host.engine.placeOnStall(host.stallSelectedSlot, id);
        host.save();
        if (r.message) host.showToast(r.message);
        return r.ok ? 'woodKnock' : 'paperTap';
      },
      w < 350 ? 10 : 11
    );
  });

  if (sellableIds.length === 0) {
    paintText(c, '包里暂无待售料理或鱼获，先下锅做菜或去各镇钓鱼吧！', box.x + box.w / 2, y + 36, 11.5, '#7c6d59', 'center', 500);
  }

  const botY = box.y + box.h - 52;
  if (totalPages > 1) {
    host.drawBtn(
      c,
      'stall_pick_next',
      `下一页货物 (${safePage + 1}/${totalPages}) ▶`,
      { x: box.x + 14, y: botY, w: box.w - 28, h: 44 },
      'ghost',
      'day',
      () => {
        host.setStallPickPage((safePage + 1) % totalPages);
        return 'paperTap';
      },
      12
    );
  } else {
    host.drawBtn(
      c,
      'stall_to_map',
      `去【${hotTownName}】跑商卖货赚大钱 ▶`,
      { x: box.x + 14, y: botY, w: box.w - 28, h: 44 },
      'accent_green',
      'day',
      () => {
        host.closeToScenicTown(world.marketHotTownId);
        return 'paperTap';
      },
      12.5
    );
  }
}

// ==================== 4. 冒险手账（8 阶段主线 + 18 个非主线支线 + 每日委托） ====================

export function renderQuestModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const st = host.engine.state;
  const world = st.world;
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 548),
    w < 350 ? '喵村冒险手账' : `冒险手账 · 主${world.claimedMainQuests.length}/8 · 支${world.completedSideQuests.length}/18`,
    'close_quest_modal',
    () => host.closeToCourtyard()
  );

  const tabGap = 5;
  const thirdW = Math.floor((box.w - 28 - tabGap * 2) / 3);
  (['side', 'main', 'stories'] as const).forEach((tab, idx) => {
    const lbl =
      tab === 'side'
        ? `📜 支线(${world.completedSideQuests.length}/18)`
        : tab === 'main'
          ? `🌟 主线(${world.claimedMainQuests.length}/8)`
          : `📖 见闻(${world.discoveredStories.length}/24)`;
    host.drawBtn(
      c,
      `quest_tab_${tab}`,
      lbl,
      { x: box.x + 14 + idx * (thirdW + tabGap), y: box.y + 48, w: thirdW, h: 44 },
      host.questTab === tab ? 'accent_green' : 'ghost',
      'day',
      () => {
        host.setQuestTab(tab);
        host.setQuestPage(0);
        return 'paperTap';
      },
      w < 350 ? 10 : 11
    );
  });

  if (host.questTab === 'stories') {
    const unlockedStories = EXPEDITION_STORIES_CATALOG.filter((s) => world.discoveredStories.includes(s.id));
    if (unlockedStories.length === 0) {
      paintText(c, '尚未带回探险故事，去各镇点【🧭 探险】寻找风物与见闻吧！', box.x + box.w / 2, box.y + 220, 12, '#6d5d46', 'center', 500);
      host.drawBtn(
        c,
        'go_expedition_from_quest',
        '打开世界地图 · 立刻出门探险',
        { x: box.x + 14, y: box.y + box.h - 54, w: box.w - 28, h: 44 },
        'primary',
        'day',
        () => {
          host.openWorldMap();
          return 'paperTap';
        },
        12.5
      );
      return;
    }

    const perPage = 2;
    const totalPages = Math.ceil(unlockedStories.length / perPage);
    const safePage = Math.max(0, Math.min(totalPages - 1, host.questPage));
    host.setQuestPage(safePage);
    const slice = unlockedStories.slice(safePage * perPage, safePage * perPage + perPage);
    const catName = CAT_PROFILES[st.activeCatId ?? 'xiaoju'].name;

    let y = box.y + 102;
    for (const s of slice) {
      const tName = WORLD_TOWNS_MAP.find((t) => t.id === s.townId)?.name ?? '外镇';
      const sr: Rect = { x: box.x + 14, y, w: box.w - 28, h: 170 };
      host.brush.drawBadge(c, sr, {
        materialIdx: 6,
        tint: '#fbf5e8',
        tintAlpha: 0.94,
        edgeHex: '#c0ad8c',
        radius: 10,
        cutCorner: true,
        shadow: false,
      });
      paintText(c, `[${tName} · ${s.moodTag}] ${s.title}`, sr.x + 12, sr.y + 20, w < 350 ? 11.5 : 12.5, '#1e4637', 'left', 700);
      const bodyLines = wrapChineseLines(c, s.body.replace(/\{cat\}/g, catName), sr.w - 24, 11.5);
      bodyLines.slice(0, 5).forEach((ln, idx) => {
        paintText(c, ln, sr.x + 12, sr.y + 44 + idx * 18, 11.5, '#3b4a42', 'left', 400);
      });
      paintText(c, `初识奖励：+${s.bonusPaper} 彩纸`, sr.x + 12, sr.y + sr.h - 16, 10.5, '#8b5c34', 'left', 600);
      y += 178;
    }

    if (totalPages > 1) {
      const navY = box.y + box.h - 54;
      const nw = 84;
      host.drawBtn(
        c,
        'story_prev_page',
        '◀ 上页',
        { x: box.x + 14, y: navY, w: nw, h: 44 },
        'ghost',
        'day',
        () => {
          host.setQuestPage((safePage + totalPages - 1) % totalPages);
          return 'paperTap';
        },
        11.5
      );
      paintText(c, `见闻 ${safePage + 1}/${totalPages} 页`, box.x + box.w / 2, navY + 22, 11.5, '#6d5d46', 'center', 600);
      host.drawBtn(
        c,
        'story_next_page',
        '下页 ▶',
        { x: box.x + box.w - 14 - nw, y: navY, w: nw, h: 44 },
        'ghost',
        'day',
        () => {
          host.setQuestPage((safePage + 1) % totalPages);
          return 'paperTap';
        },
        11.5
      );
    }
    return;
  }

  if (host.questTab === 'main') {
    const perPage = 4;
    const totalPages = Math.ceil(MAIN_QUEST_STAGES.length / perPage);
    const safePage = Math.max(0, Math.min(totalPages - 1, host.questPage));
    host.setQuestPage(safePage);
    const slice = MAIN_QUEST_STAGES.slice(safePage * perPage, safePage * perPage + perPage);

    let y = box.y + 102;
    for (const mq of slice) {
      const claimed = world.claimedMainQuests.includes(mq.id);
      const ready = host.engine.isMainQuestSatisfied(mq.id);
      const rr: Rect = { x: box.x + 14, y, w: box.w - 28, h: 82 };
      host.brush.drawBadge(c, rr, {
        materialIdx: 4,
        tint: claimed ? '#e5ecdf' : ready ? '#fff3d9' : '#f4ecdc',
        tintAlpha: 0.92,
        edgeHex: ready && !claimed ? '#c84b31' : '#c0ad8c',
        radius: 9,
        shadow: false,
      });
      paintText(c, `${mq.stageNum}. ${mq.title}`, rr.x + 10, rr.y + 18, 12.5, '#1e4637', 'left', 700);
      const lines = wrapChineseLines(c, mq.objectiveText, rr.w - 98, 10.5);
      lines.slice(0, 2).forEach((ln, i) => paintText(c, ln, rr.x + 10, rr.y + 39 + i * 15, 10.5, '#4d5248', 'left', 400));
      paintText(c, `赏：${mq.rewardCoins}🪙 + ${mq.rewardPaper}纸`, rr.x + 10, rr.y + 70, 10, '#8b5c34', 'left', 600);

      host.drawBtn(
        c,
        `mq_act_${mq.id}`,
        claimed ? '已领赏' : ready ? '领赏' : '未完成',
        { x: rr.x + rr.w - 82, y: rr.y + 19, w: 72, h: 44 },
        claimed ? 'ghost' : ready ? 'primary' : 'ghost',
        'day',
        () => {
          const r = host.engine.claimMainQuest(mq.id);
          host.save();
          if (r.message) host.showToast(r.message);
          return r.ok ? 'stampChord' : 'paperTap';
        },
        11.5
      );
      y += 88;
    }

    const navY = box.y + box.h - 54;
    host.drawBtn(
      c,
      'quest_page_toggle',
      `切换主线页 (${safePage + 1}/${totalPages}) ▶`,
      { x: box.x + 14, y: navY, w: box.w - 28, h: 44 },
      'ghost',
      'day',
      () => {
        host.setQuestPage((safePage + 1) % totalPages);
        return 'paperTap';
      },
      12
    );
    return;
  }

  // 18 个非主线支线列表（未完成排前 + 聚焦当前所在小镇的排在最前）
  const sortedQuests = [...SIDE_QUESTS_CATALOG].sort((a, b) => {
    const aDone = world.completedSideQuests.includes(a.id) ? 1 : 0;
    const bDone = world.completedSideQuests.includes(b.id) ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    const aHere = a.townId === host.scenicTownId ? 0 : 1;
    const bHere = b.townId === host.scenicTownId ? 0 : 1;
    return aHere - bHere;
  });

  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(sortedQuests.length / perPage));
  const safePage = Math.max(0, Math.min(totalPages - 1, host.questPage));
  host.setQuestPage(safePage);
  const slice = sortedQuests.slice(safePage * perPage, safePage * perPage + perPage);

  let y = box.y + 102;
  for (const sq of slice) {
    const done = world.completedSideQuests.includes(sq.id);
    const hasAll = sq.requires.every((r) => host.engine.getItemQty(r.itemId) >= r.qty);
    const tName = WORLD_TOWNS_MAP.find((t) => t.id === sq.townId)?.name ?? '外镇';
    const rr: Rect = { x: box.x + 14, y, w: box.w - 28, h: 112 };
    host.brush.drawBadge(c, rr, {
      materialIdx: 4,
      tint: done ? '#e5ecdf' : hasAll ? '#fff3d9' : '#f4ecdc',
      tintAlpha: 0.92,
      edgeHex: hasAll && !done ? '#c84b31' : '#c0ad8c',
      radius: 10,
      shadow: false,
    });

    paintText(c, `[${tName}] ${sq.npcName} · ${sq.title}`, rr.x + 10, rr.y + 18, w < 350 ? 11.5 : 12.5, '#1e4637', 'left', 700);
    const reqText = sq.requires
      .map((r) => `${ITEMS_CATALOG[r.itemId]?.name ?? r.itemId}(${host.engine.getItemQty(r.itemId)}/${r.qty})`)
      .join(' · ');
    paintText(c, `需求：${reqText}`, rr.x + 10, rr.y + 39, 10.5, hasAll ? '#24664a' : '#7b5538', 'left', 600);
    const pLines = wrapChineseLines(c, sq.prompt, rr.w - 20, 10.5);
    pLines.slice(0, 1).forEach((ln) => paintText(c, ln, rr.x + 10, rr.y + 57, 10.5, '#4b5149', 'left', 400));
    paintText(
      c,
      `谢礼：${sq.rewardCoins}🪙 + ${sq.rewardPaper}彩纸${sq.rewardSpecialLabel ? ' + 特礼' : ''}`,
      rr.x + 10,
      rr.y + 84,
      10,
      '#8b5c34',
      'left',
      600
    );

    host.drawBtn(
      c,
      `sq_act_${sq.id}`,
      done ? '已完成' : hasAll ? '✦ 交任务' : `去${tName.slice(0, 2)}`,
      { x: rr.x + rr.w - 84, y: rr.y + 62, w: 74, h: 44 },
      done ? 'ghost' : hasAll ? 'primary' : 'accent_green',
      'day',
      () => {
        if (done) {
          host.showToast(sq.completeReply);
          return 'paperTap';
        }
        if (hasAll) {
          const r = host.engine.deliverSideQuest(sq.id);
          host.save();
          if (r.message) host.showToast(r.message);
          return r.ok ? 'stampChord' : 'woodKnock';
        }
        host.closeToScenicTown(sq.townId);
        return 'paperTap';
      },
      11.5
    );
    y += 118;
  }

  const navY = box.y + box.h - 54;
  const nw = 84;
  host.drawBtn(
    c,
    'sq_prev_page',
    '◀ 上页',
    { x: box.x + 14, y: navY, w: nw, h: 44 },
    'ghost',
    'day',
    () => {
      host.setQuestPage((safePage + totalPages - 1) % totalPages);
      return 'paperTap';
    },
    11.5
  );
  paintText(c, `支线 ${safePage + 1}/${totalPages} 页`, box.x + box.w / 2, navY + 22, 11.5, '#6d5d46', 'center', 600);
  host.drawBtn(
    c,
    'sq_next_page',
    '下页 ▶',
    { x: box.x + box.w - 14 - nw, y: navY, w: nw, h: 44 },
    'ghost',
    'day',
    () => {
      host.setQuestPage((safePage + 1) % totalPages);
      return 'paperTap';
    },
    11.5
  );
}

// ==================== 5. 镇集杂货铺 ＆ 高价跑商卖出 ====================

export function renderTownShopModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const st = host.engine.state;
  const world = st.world;
  const townId = host.scenicTownId;
  const townName = WORLD_TOWNS_MAP.find((t) => t.id === townId)?.name ?? '外镇';
  const isHot = world.marketHotTownId === townId;
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 540),
    `${townName}集市 · 🪙 ${world.coins}${isHot ? ' 🔥今日暴涨' : ''}`,
    'close_shop_modal',
    () => host.closeToScenicTown(townId)
  );

  const tabW = Math.floor((box.w - 40) / 3);
  (['buy', 'sell', 'tea'] as const).forEach((tab, idx) => {
    host.drawBtn(
      c,
      `shop_tab_${tab}`,
      tab === 'buy' ? '买货' : tab === 'sell' ? '卖货' : '茶市行情',
      { x: box.x + 14 + idx * (tabW + 6), y: box.y + 54, w: tabW, h: 44 },
      host.shopTab === tab ? 'accent_green' : 'ghost',
      'day',
      () => {
        host.setShopTab(tab);
        host.setShopPage(0);
        return 'paperTap';
      },
      11.5
    );
  });

  if (host.shopTab === 'tea') { renderTea(host, c, box); return; }
  if (host.shopTab === 'buy') {
    const cfg = OPEN_TOWNS_CONFIG[townId];
    const nextBagTier = BAG_UPGRADE_TIERS.find((t) => t.capacity > world.bagCapacity);
    let y = box.y + 104;

    if (nextBagTier && nextBagTier.soldInTown === townId) {
      host.drawBtn(
        c,
        'shop_upgrade_bag',
        `🎒 ${nextBagTier.title} · ${nextBagTier.priceCoins}🪙`,
        { x: box.x + 14, y, w: box.w - 28, h: 46 },
        world.coins >= nextBagTier.priceCoins ? 'primary' : 'ghost',
        'day',
        () => {
          const r = host.engine.upgradeBagTier();
          host.save();
          if (r.message) host.showToast(r.message);
          return r.ok ? 'stampChord' : 'woodKnock';
        },
        11.5
      );
      y += 56;
    }

    for (const entry of cfg.shopItems) {
      if (entry.kind === 'tool') {
        const spec = TOOLS_CATALOG[entry.id];
        const owned = host.engine.hasTool(spec.id);
        const rr: Rect = { x: box.x + 14, y, w: box.w - 28, h: 66 };
        host.brush.drawBadge(c, rr, {
          materialIdx: 4,
          tint: owned ? '#e5ecdf' : '#fff3d9',
          tintAlpha: 0.92,
          edgeHex: '#bda57f',
          radius: 9,
          shadow: false,
        });
        paintText(c, `${spec.badgeText} ${spec.name}`, rr.x + 12, rr.y + 19, 13, '#1e4637', 'left', 700);
        paintText(c, spec.desc.slice(0, w < 350 ? 15 : 19) + '…', rr.x + 12, rr.y + 42, 10.5, '#59554a', 'left', 400);
        host.drawBtn(
          c,
          `shop_buy_tool_${spec.id}`,
          owned ? '已有' : `${spec.priceCoins}🪙购`,
          { x: rr.x + rr.w - 82, y: rr.y + 11, w: 72, h: 44 },
          owned ? 'ghost' : world.coins >= spec.priceCoins ? 'primary' : 'ghost',
          'day',
          () => {
            const r = host.engine.buyTool(spec.id);
            host.save();
            if (r.message) host.showToast(r.message);
            return r.ok ? 'stampChord' : 'woodKnock';
          },
          11.5
        );
        y += 74;
      } else {
        const spec = ITEMS_CATALOG[entry.id];
        const rr: Rect = { x: box.x + 14, y, w: box.w - 28, h: 56 };
        host.brush.drawBadge(c, rr, {
          materialIdx: 4,
          tint: '#f4ecdc',
          tintAlpha: 0.9,
          edgeHex: '#cbb898',
          radius: 9,
          shadow: false,
        });
        paintText(c, `${spec.name}（背包已有 ${host.engine.getItemQty(spec.id)}）`, rr.x + 12, rr.y + 19, 12.5, '#1e4637', 'left', 700);
        paintText(c, spec.desc.slice(0, w < 350 ? 14 : 18) + '…', rr.x + 12, rr.y + 39, 10.5, '#666052', 'left', 400);
        host.drawBtn(
          c,
          `shop_buy_item_${spec.id}`,
          `买·${spec.buyPrice}🪙`,
          { x: rr.x + rr.w - 82, y: rr.y + 6, w: 72, h: 44 },
          world.coins >= spec.buyPrice ? 'accent_green' : 'ghost',
          'day',
          () => {
            const r = host.engine.buyShopIngredient(spec.id);
            host.save();
            if (r.message) host.showToast(r.message);
            return r.ok ? 'paperTap' : 'woodKnock';
          },
          11.5
        );
        y += 62;
      }
    }
    return;
  }

  // 跑商高价卖货页
  const sellable = Object.keys(world.inventory).filter(
    (id) => (world.inventory[id] ?? 0) > 0 && (ITEMS_CATALOG[id]?.sellPrice ?? 0) > 0
  );
  const perPage = 4;
  const totalPages = Math.max(1, Math.ceil(sellable.length / perPage));
  const safePage = Math.max(0, Math.min(totalPages - 1, host.shopPage));
  host.setShopPage(safePage);
  const slice = sellable.slice(safePage * perPage, safePage * perPage + perPage);

  let y = box.y + 104;
  for (const id of slice) {
    const spec = ITEMS_CATALOG[id];
    const qty = world.inventory[id] ?? 0;
    const q = host.engine.getMarketSellPrice(townId, id);
    const rr: Rect = { x: box.x + 14, y, w: box.w - 28, h: 58 };
    host.brush.drawBadge(c, rr, {
      materialIdx: 4,
      tint: q.isDemand || q.isHotTown ? '#fff1d6' : '#f4ecdc',
      tintAlpha: 0.92,
      edgeHex: q.isDemand || q.isHotTown ? '#c84b31' : '#cbb898',
      radius: 9,
      shadow: false,
    });
    paintText(c, `${spec.name} ×${qty}${q.isDemand ? ' ✦热销溢价' : ''}`, rr.x + 12, rr.y + 19, 12.5, '#1e4637', 'left', 700);
    paintText(c, `本镇回收价：${q.price}🪙/个`, rr.x + 12, rr.y + 40, 10.5, '#8c5534', 'left', 600);
    host.drawBtn(
      c,
      `shop_sell_${id}`,
      `卖1·+${q.price}`,
      { x: rr.x + rr.w - 86, y: rr.y + 7, w: 76, h: 44 },
      q.isDemand || q.isHotTown ? 'primary' : 'secondary',
      'day',
      () => {
        const r = host.engine.sellItemToMarket(townId, id, 1);
        host.save();
        if (r.message) host.showToast(r.message);
        return 'stampChord';
      },
      11.5
    );
    y += 64;
  }

  if (sellable.length === 0) {
    paintText(c, '帆布包里还没有可卖出的料理或鱼货！', box.x + box.w / 2, box.y + 210, 12.5, '#7c6d59', 'center', 500);
  }

  if (totalPages > 1) {
    host.drawBtn(
      c,
      'shop_sell_next',
      `下一页待售货物 (${safePage + 1}/${totalPages}) ▶`,
      { x: box.x + 14, y: box.y + box.h - 54, w: box.w - 28, h: 44 },
      'ghost',
      'day',
      () => {
        host.setShopPage((safePage + 1) % totalPages);
        return 'paperTap';
      },
      12
    );
  }
}

// ==================== 6. 实时抛竿游标时机垂钓（🎣 钓鱼小手感） ====================

export function renderFishingModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const st = host.engine.state;
  const world = st.world;
  const townId = host.scenicTownId;
  const cfg = OPEN_TOWNS_CONFIG[townId];
  const box = host.drawModalSheet(
    c,
    w,
    h,
    360,
    `${cfg.fishingSpotName} · ${world.rodLevel >= 2 ? '顺手好钓竿' : '青竹钓竿'}`,
    'close_fish_modal',
    () => host.closeToScenicTown(townId)
  );

  paintText(
    c,
    world.fishingBuffCharges > 0
      ? `✨ 特制鲜虾金饵生效中（剩 ${world.fishingBuffCharges} 竿必出稀有大鱼！）`
      : '浮标滑进中间【金色区】点提竿可一次双倍上钩！',
    box.x + box.w / 2,
    box.y + 72,
    w < 350 ? 11 : 12,
    world.fishingBuffCharges > 0 ? '#c84b31' : '#2d4b3d',
    'center',
    600
  );

  // 水平拉杆时机槽
  const barW = box.w - 40;
  const barX = box.x + 20;
  const barY = box.y + 114;
  const barH = 38;
  const goodRadius = world.rodLevel >= 2 ? 0.34 : 0.28;
  const perfRadius = (world.rodLevel >= 2 ? 0.16 : 0.11) + (world.fieldwork.buffs.fishing > 0 ? 0.09 : 0);

  c.save();
  roundPillPath(c, { x: barX, y: barY, w: barW, h: barH }, 12);
  c.fillStyle = '#d7cbb4';
  c.fill();
  c.strokeStyle = '#9e8864';
  c.lineWidth = 2;
  c.stroke();

  // 良好绿区
  c.fillStyle = '#7ea87e';
  c.fillRect(barX + barW * (0.5 - goodRadius), barY + 4, barW * goodRadius * 2, barH - 8);
  // 完美金区
  c.fillStyle = '#e59a3c';
  c.fillRect(barX + barW * (0.5 - perfRadius), barY + 4, barW * perfRadius * 2, barH - 8);

  // 动态游标浮标
  const cursorX = barX + barW * Math.max(0.03, Math.min(0.97, host.fishingPhase));
  c.fillStyle = '#c84b31';
  c.beginPath();
  c.arc(cursorX, barY + barH / 2, 13, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#fffaf0';
  c.lineWidth = 2.5;
  c.stroke();
  c.restore();

  paintText(
    c,
    `当前体力 ${world.stamina}/${host.engine.getMaxStamina()} · 背包 ${host.engine.getUsedBagSlots()}/${host.engine.getMaxBagSlots()}`,
    box.x + box.w / 2,
    box.y + 178,
    11.5,
    '#6a5f4d',
    'center',
    500
  );

  const offerBait = host.engine.canOfferAd('fishing_bait').available;
  if (offerBait) {
    host.drawBtn(
      c,
      'ad_fishing_bait',
      '🎬 换上特制鲜虾金饵（下 2 竿必中稀有货）',
      { x: box.x + 16, y: box.y + box.h - 114, w: box.w - 32, h: 44 },
      'accent_green',
      'day',
      () => { host.triggerRewardedAd('fishing_bait'); return 'paperTap'; },
      12
    );
  }

  host.drawBtn(
    c,
    'fish_pull_btn',
    '🎣 看准浮标 · 提竿拉线！（消耗 1⚡）',
    { x: box.x + 16, y: box.y + box.h - 60, w: box.w - 32, h: 48 },
    'primary',
    'day',
    () => {
      const dist = Math.abs(host.fishingPhase - 0.5);
      const grade = dist <= perfRadius ? 'perfect' : 'good';
      const r = host.engine.castFishing(townId, grade);
      host.save();
      if (r.discoveredBondCatId) {
        host.showToast(`${r.message ?? ''} · ✦ 在水边意外遇见新猫线索！`);
      } else if (r.message) {
        host.showToast(r.message);
      }
      return r.ok ? 'stampChord' : 'woodKnock';
    },
    13.5
  );
}

// ==================== 7. 外镇探险归来手记（随机寻物 + 带回鲜活故事） ====================

export function renderExpeditionModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const world = host.engine.state.world;
  const rep = world.lastExpedition;
  if (!rep) {
    const townId = host.scenicTownId;
    const box = host.drawModalSheet(c, w, h, 320, '外镇探险手记', 'close_exp_modal', () => host.closeToScenicTown(townId));
    paintText(c, '背起帆布包去外镇走一遭，就能带回宝物和故事！', box.x + box.w / 2, box.y + 130, 12.5, '#4b5248', 'center', 500);
    host.drawBtn(
      c,
      'exp_start_first',
      '🧭 立刻开始本次探险 (-4⚡)',
      { x: box.x + 16, y: box.y + box.h - 58, w: box.w - 32, h: 46 },
      'primary',
      'day',
      () => {
        const res = host.engine.goTownExpedition(townId);
        host.save();
        if (res.message) host.showToast(res.message);
        return res.ok ? 'stampChord' : 'woodKnock';
      },
      13
    );
    return;
  }

  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 520),
    `${rep.townName}探险 · ${rep.moodTag}`,
    'close_exp_modal',
    () => host.closeToScenicTown(rep.townId)
  );

  paintText(
    c,
    `${rep.isNewStory ? '✦ 新见闻 · ' : ''}${rep.title}`,
    box.x + 16,
    box.y + 56,
    w < 350 ? 13 : 14.5,
    '#1e4637',
    'left',
    700
  );

  // 故事信纸卡
  const storyCard: Rect = { x: box.x + 14, y: box.y + 76, w: box.w - 28, h: rep.toolBonusLine ? 196 : 154 };
  host.brush.drawBadge(c, storyCard, {
    materialIdx: 6,
    tint: '#f8f0df',
    tintAlpha: 0.96,
    edgeHex: '#c6af8b',
    stitchHex: 'rgba(154, 130, 96, 0.42)',
    radius: 10,
    cutCorner: true,
    shadow: false,
  });

  const sLines = wrapChineseLines(c, rep.storyText, storyCard.w - 24, w < 350 ? 11.5 : 12.5);
  sLines.slice(0, 6).forEach((ln, idx) => {
    paintText(c, ln, storyCard.x + 12, storyCard.y + 20 + idx * 20, w < 350 ? 11.5 : 12.5, '#2b3f36', 'left', 400);
  });
  if (rep.toolBonusLine) {
    const bLines = wrapChineseLines(c, `✨ ${rep.toolBonusLine}`, storyCard.w - 24, 11);
    bLines.slice(0, 2).forEach((ln, idx) => {
      paintText(c, ln, storyCard.x + 12, storyCard.y + storyCard.h - 38 + idx * 15, 11, '#c84b31', 'left', 600);
    });
  }

  // 带回战利品与消耗
  let ly = storyCard.y + storyCard.h + 18;
  paintText(
    c,
    `本次消耗 -${rep.staminaSpent}⚡（剩余 ${world.stamina}/${host.engine.getMaxStamina()}⚡） · 收录故事 ${world.discoveredStories.length}/24`,
    box.x + 16,
    ly,
    11,
    '#6a5d4b',
    'left',
    600
  );
  ly += 20;
  const lootStr =
    rep.loot.length > 0
      ? rep.loot.map((l) => `${ITEMS_CATALOG[l.itemId]?.name ?? l.itemId}×${l.qty}`).join(' · ')
      : '满包见闻折算成喵币';
  const lootLines = wrapChineseLines(c, `🎒 找回物品：${lootStr}`, box.w - 32, 12);
  lootLines.slice(0, 2).forEach((ln, idx) => {
    paintText(c, ln, box.x + 16, ly + idx * 18, 12, '#1e503e', 'left', 700);
  });
  ly += 42;
  paintText(
    c,
    `🪙 顺路收获：+${rep.coinsGained} 喵币 · +${rep.paperGained} 彩纸`,
    box.x + 16,
    ly,
    12,
    '#8b5c34',
    'left',
    700
  );

  const halfW = Math.floor((box.w - 34) / 2);
  const botY = box.y + box.h - 56;
  host.drawBtn(
    c,
    'exp_done_btn',
    '收好进包 · 回小镇',
    { x: box.x + 14, y: botY, w: halfW, h: 46 },
    'secondary',
    'day',
    () => {
      host.closeToScenicTown(rep.townId);
      return 'paperTap';
    },
    12
  );
  host.drawBtn(
    c,
    'exp_again_btn',
    '🧭 再探一次 (-4⚡)',
    { x: box.x + 20 + halfW, y: botY, w: halfW, h: 46 },
    'primary',
    'day',
    () => {
      const res = host.engine.goTownExpedition(rep.townId);
      host.save();
      if (res.message) host.showToast(res.message);
      return res.ok ? 'stampChord' : 'woodKnock';
    },
    12.5
  );
}

// ==================== 8. 十二动物街坊深度交谈录（闲聊秘方 · 投喂好感 · 专属委托 · 串门伴手礼） ====================

export function renderNpcModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number, nowMs: number): void {
  const st = host.engine.state;
  const world = st.world;
  const npc = NPC_RESIDENTS_CATALOG[host.activeNpcId] ?? NPC_RESIDENTS_CATALOG.npc_otter;
  const rec = host.engine.getNpcBond(npc.id);
  const tier = host.engine.getNpcTierLabel(rec.affinity);
  const townName = WORLD_TOWNS_MAP.find((t) => t.id === npc.townId)?.name ?? '外镇';
  const compact = h < 620 || w < 350;

  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 548),
    `${npc.name} · ${npc.title}`,
    'close_npc_modal',
    () => host.closeToCourtyard()
  );

  // 1. 顶部街坊头像名片卡 + 好感槽 + 里程碑领礼键
  const profRect: Rect = { x: box.x + 14, y: box.y + 46, w: box.w - 28, h: compact ? 68 : 74 };
  host.brush.drawBadge(c, profRect, {
    materialIdx: 4,
    tint: '#f6eedc',
    tintAlpha: 0.94,
    edgeHex: '#c4ae8a',
    radius: 10,
    shadow: false,
  });

  const headCx = profRect.x + 34;
  const headCy = profRect.y + profRect.h / 2;
  c.save();
  c.fillStyle = '#fffaf0';
  c.beginPath();
  c.arc(headCx, headCy, 27, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = npc.accentHex;
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();
  host.brush.drawNpcHead(c, npc.id, headCx, headCy, 50);

  const infoX = profRect.x + 68;
  const milestoneReady = (rec.affinity >= 25 && !rec.claimedLv2) || (rec.affinity >= 60 && !rec.claimedLv3);
  const rightPad = milestoneReady ? 84 : 12;
  paintText(
    c,
    `[${townName}] ${npc.personalityTag.slice(0, compact ? 11 : 15)}`,
    infoX,
    profRect.y + 19,
    compact ? 10.5 : 11.5,
    '#204738',
    'left',
    700
  );
  paintText(
    c,
    `♥ 交情：${tier} (${rec.affinity}/60)${rec.affinity >= 60 ? ' · 本镇卖货+12%' : ''}`,
    infoX,
    profRect.y + 40,
    10.5,
    '#b8492f',
    'left',
    600
  );

  const barW = Math.max(70, profRect.w - 68 - rightPad);
  const barY = profRect.y + profRect.h - 14;
  c.save();
  c.fillStyle = '#e3d6bc';
  c.fillRect(infoX, barY, barW, 6);
  c.fillStyle = '#c84b31';
  c.fillRect(infoX, barY, Math.round(barW * Math.min(1, rec.affinity / 60)), 6);
  c.restore();

  if (milestoneReady) {
    host.drawBtn(
      c,
      'npc_claim_milestone',
      '🎁 回礼✦',
      { x: profRect.x + profRect.w - 78, y: profRect.y + Math.round((profRect.h - 44) / 2), w: 70, h: 44 },
      'primary',
      'day',
      () => {
        const res = host.engine.claimNpcMilestone(npc.id);
        host.save();
        if (res.message) host.showToast(res.message);
        return res.ok ? 'stampChord' : 'woodKnock';
      },
      11
    );
  }

  // 2. 街坊实时语音信纸框
  const bubbleY = profRect.y + profRect.h + 8;
  const bubbleH = compact ? 74 : 84;
  const bubbleRect: Rect = { x: box.x + 14, y: bubbleY, w: box.w - 28, h: bubbleH };
  host.brush.drawBadge(c, bubbleRect, {
    materialIdx: 6,
    tint: '#fffaf0',
    tintAlpha: 0.96,
    edgeHex: '#c6af8b',
    stitchHex: 'rgba(154, 130, 96, 0.4)',
    radius: 10,
    cutCorner: true,
    shadow: false,
  });
  const liveSpeech = rec.lastReaction ?? npc.moodGreetings[st.settings.mood];
  const spLines = wrapChineseLines(c, liveSpeech, bubbleRect.w - 24, compact ? 11 : 12);
  spLines.slice(0, 3).forEach((ln, idx) => {
    paintText(c, ln, bubbleRect.x + 12, bubbleRect.y + 20 + idx * (compact ? 18 : 20), compact ? 11 : 12, '#283e35', 'left', 500);
  });

  // 3. 三页签切换：闲聊秘方 / 投喂赠礼 / 专属委托
  const tabY = bubbleY + bubbleH + 8;
  const tabGap = 5;
  const tabW = Math.floor((box.w - 28 - tabGap * 2) / 3);
  const pendingNpcQuestCount = npc.linkedSideQuestIds.filter((qid) => !world.completedSideQuests.includes(qid)).length;
  (['chat', 'gift', 'quest'] as const).forEach((tab, idx) => {
    const lbl =
      tab === 'chat'
        ? '💬 闲聊秘方'
        : tab === 'gift'
          ? '🎁 投喂赠礼'
          : `📜 委托(${pendingNpcQuestCount})`;
    host.drawBtn(
      c,
      `npc_tab_${tab}`,
      lbl,
      { x: box.x + 14 + idx * (tabW + tabGap), y: tabY, w: tabW, h: 44 },
      host.npcModalTab === tab ? 'accent_green' : 'ghost',
      'day',
      () => {
        host.setNpcModalTab(tab);
        host.setNpcGiftPage(0);
        return 'paperTap';
      },
      w < 350 ? 10.5 : 11.5
    );
  });

  const bodyTop = tabY + 52;
  const today = toBeijingDayKey(nowMs);

  if (host.npcModalTab === 'chat') {
    const bioLines = wrapChineseLines(c, `人物小记：${npc.bio}`, box.w - 32, 11.5);
    bioLines.slice(0, 3).forEach((ln, idx) => {
      paintText(c, ln, box.x + 16, bodyTop + 12 + idx * 17, 11.5, '#595043', 'left', 400);
    });

    const favNames = npc.favoriteItems
      .slice(0, 2)
      .map((id) => ITEMS_CATALOG[id]?.name ?? id)
      .join('、');
    paintText(c, `★ 偏爱心意：${favNames}`, box.x + 16, bodyTop + 68, 11, '#8b5c34', 'left', 600);

    let actY = bodyTop + 86;
    const talkedToday = rec.talkedDayKey === today;
    host.drawBtn(
      c,
      'npc_talk_btn',
      talkedToday ? `💬 再听${npc.name}讲食谱诀窍与秘闻` : `💬 打招呼拉家常（今日首聊 +6好感 +4纸）`,
      { x: box.x + 14, y: actY, w: box.w - 28, h: 44 },
      'primary',
      'day',
      () => {
        const res = host.engine.talkToNpc(npc.id);
        host.save();
        if (res.bonusPaper && res.message) host.showToast(res.message);
        return 'paperTap';
      },
      w < 350 ? 11 : 12
    );
    actY += 50;

    const isVisitorToday =
      world.visitingCourtyardNpcId === npc.id && world.courtyardVisitorGiftClaimedDayKey !== today;
    if (isVisitorToday) {
      host.drawBtn(
        c,
        'npc_visitor_gift_btn',
        `🎁 收下${npc.name}带来的小院串门伴手礼✦`,
        { x: box.x + 14, y: actY, w: box.w - 28, h: 44 },
        'accent_green',
        'day',
        () => {
          const res = host.engine.claimCourtyardVisitorGift();
          host.save();
          if (res.message) host.showToast(res.message);
          return res.ok ? 'stampChord' : 'woodKnock';
        },
        w < 350 ? 11 : 12
      );
    } else if (npc.minigameTheme) {
      const gameTitle =
        npc.minigameTheme === 'riverbend_boat'
          ? '🛶 陪阿噗摆渡船行李（赚彩纸）'
          : npc.minigameTheme === 'mistsong_lantern'
            ? '🏮 陪灯影记纸花灯（赚彩纸）'
            : '🔭 陪星枝核对古星图（赚彩纸）';
      host.drawBtn(
        c,
        'npc_play_game_btn',
        gameTitle,
        { x: box.x + 14, y: actY, w: box.w - 28, h: 44 },
        'secondary',
        'day',
        () => {
          host.openMinigameFromNpc(npc.minigameTheme!);
          return 'woodKnock';
        },
        w < 350 ? 11 : 12
      );
    }
  } else if (host.npcModalTab === 'gift') {
    const giftableIds = Object.keys(world.inventory).filter(
      (id) => (world.inventory[id] ?? 0) > 0 && ITEMS_CATALOG[id] && ITEMS_CATALOG[id].category !== 'quest'
    );
    const giftedToday = rec.giftedDayKey === today ? rec.giftedCountToday : 0;
    paintText(
      c,
      `今日已赠 ${giftedToday}/3 次（标 ★ 为最爱双倍好感，也可喂奇味盲盒！）`,
      box.x + 14,
      bodyTop + 8,
      10.5,
      '#6d5d46',
      'left',
      600
    );

    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(giftableIds.length / perPage));
    const safePage = Math.max(0, Math.min(totalPages - 1, host.npcGiftPage));
    host.setNpcGiftPage(safePage);
    const slice = giftableIds.slice(safePage * perPage, safePage * perPage + perPage);
    const colW = Math.floor((box.w - 34) / 2);

    slice.forEach((itemId, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const spec = ITEMS_CATALOG[itemId];
      const isFav = npc.favoriteItems.includes(itemId);
      const isMys = itemId === 'dish_mystery_ball';
      const prefix = isFav ? '★' : isMys ? '🎲' : '';
      host.drawBtn(
        c,
        `npc_gift_${itemId}`,
        `${prefix}${spec.name.slice(0, w < 350 ? 5 : 6)} ×${world.inventory[itemId]}`,
        { x: box.x + 14 + col * (colW + 6), y: bodyTop + 22 + row * 48, w: colW, h: 44 },
        isFav ? 'primary' : 'secondary',
        'day',
        () => {
          const res = host.engine.giftToNpc(npc.id, itemId);
          host.save();
          if (res.message) host.showToast(res.message);
          return res.ok ? 'stampChord' : 'woodKnock';
        },
        11
      );
    });
    if (giftableIds.length === 0) {
      paintText(c, '背包里暂无料理或特产可送，先去钓鱼采集或下锅做菜吧！', box.x + box.w / 2, bodyTop + 68, 11.5, '#7c6d59', 'center', 500);
    }
    if (totalPages > 1) {
      host.drawBtn(
        c,
        'npc_gift_next_page',
        `更多背包礼物 (${safePage + 1}/${totalPages}) ▶`,
        { x: box.x + 14, y: bodyTop + 120, w: box.w - 28, h: 44 },
        'ghost',
        'day',
        () => {
          host.setNpcGiftPage((safePage + 1) % totalPages);
          return 'paperTap';
        },
        11
      );
    }
  } else {
    const quests = SIDE_QUESTS_CATALOG.filter((sq) => npc.linkedSideQuestIds.includes(sq.id));
    let qy = bodyTop + 2;
    for (const sq of quests.slice(0, 2)) {
      const done = world.completedSideQuests.includes(sq.id);
      const hasAll = sq.requires.every((r) => host.engine.getItemQty(r.itemId) >= r.qty);
      const qr: Rect = { x: box.x + 14, y: qy, w: box.w - 28, h: 82 };
      host.brush.drawBadge(c, qr, {
        materialIdx: 4,
        tint: done ? '#e5ecdf' : hasAll ? '#fff3d9' : '#f4ecdc',
        tintAlpha: 0.92,
        edgeHex: hasAll && !done ? '#c84b31' : '#c0ad8c',
        radius: 9,
        shadow: false,
      });
      paintText(c, sq.title, qr.x + 10, qr.y + 18, 12, '#1e4637', 'left', 700);
      const reqStr = sq.requires
        .map((r) => `${ITEMS_CATALOG[r.itemId]?.name ?? r.itemId}(${host.engine.getItemQty(r.itemId)}/${r.qty})`)
        .join(' ');
      paintText(c, `所需：${reqStr}`, qr.x + 10, qr.y + 40, 10.5, hasAll ? '#24664a' : '#7b5538', 'left', 600);
      paintText(c, `谢礼：+${sq.rewardCoins}🪙 +${sq.rewardPaper}纸 +22好感`, qr.x + 10, qr.y + 62, 10, '#8b5c34', 'left', 600);

      host.drawBtn(
        c,
        `npc_sq_${sq.id}`,
        done ? '已办妥' : hasAll ? '当面交付' : '缺材料',
        { x: qr.x + qr.w - 82, y: qr.y + 19, w: 72, h: 44 },
        done ? 'ghost' : hasAll ? 'primary' : 'ghost',
        'day',
        () => {
          if (done) {
            host.showToast('这桩委托已经圆满交付啦');
            return 'paperTap';
          }
          const res = host.engine.deliverSideQuest(sq.id);
          host.save();
          if (res.message) host.showToast(res.message);
          return res.ok ? 'stampChord' : 'woodKnock';
        },
        11
      );
      qy += 88;
    }
  }

  const oldPromise = host.previousRoamPromise();
  const footerW = oldPromise ? Math.floor((box.w - 34) / 2) : box.w - 28;
  if (oldPromise) host.drawBtn(c, 'npc_roam_memory', '聊聊上次赴约',
    { x: box.x + 20 + footerW, y: box.y + box.h - 52, w: footerW, h: 44 }, 'accent_green', 'day', () => {
      host.revisitRoamPromise(oldPromise); return 'paperTap';
    }, 12);
  host.drawBtn(
    c,
    'npc_open_directory_btn',
    oldPromise ? '十二街坊名录' : '📖 查看六镇十二位动物街坊全名录 ▶',
    { x: box.x + 14, y: box.y + box.h - 52, w: footerW, h: 44 },
    'ghost',
    'day',
    () => {
      host.openNpcDirectory();
      return 'paperTap';
    },
    12
  );
}

// ==================== 9. 六镇十二位动物街坊全名录 ====================

export function renderNpcDirectoryModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const befriendedCount = ALL_NPC_IDS.filter((id) => host.engine.getNpcBond(id).affinity >= 25).length;
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 548),
    w < 350 ? `十二街坊名录 (${befriendedCount}/12)` : `六镇十二街坊名录 · 熟络 ${befriendedCount}/12`,
    'close_npc_dir_modal',
    () => host.closeToCourtyard()
  );

  const perPage = 4;
  const totalPages = Math.ceil(ALL_NPC_IDS.length / perPage);
  const safePage = Math.max(0, Math.min(totalPages - 1, host.npcDirPage));
  host.setNpcDirPage(safePage);
  const slice = ALL_NPC_IDS.slice(safePage * perPage, safePage * perPage + perPage);

  let y = box.y + 52;
  for (const nid of slice) {
    const spec = NPC_RESIDENTS_CATALOG[nid];
    const rec = host.engine.getNpcBond(nid);
    const tier = host.engine.getNpcTierLabel(rec.affinity);
    const townName = WORLD_TOWNS_MAP.find((t) => t.id === spec.townId)?.name ?? '外镇';
    const rowRect: Rect = { x: box.x + 14, y, w: box.w - 28, h: 98 };
    host.brush.drawBadge(c, rowRect, {
      materialIdx: 4,
      tint: rec.affinity >= 60 ? '#f8eed2' : rec.affinity >= 25 ? '#edf3e5' : '#f4ecdc',
      tintAlpha: 0.92,
      edgeHex: rec.affinity >= 60 ? '#cf9a41' : '#c0ad8c',
      radius: 10,
      shadow: false,
    });

    const headX = rowRect.x + 30;
    const headY = rowRect.y + rowRect.h / 2;
    c.save();
    c.fillStyle = '#fffaf0';
    c.beginPath();
    c.arc(headX, headY, 24, 0, Math.PI * 2);
    c.fill();
    c.restore();
    host.brush.drawNpcHead(c, nid, headX, headY, 44);

    const tx = rowRect.x + 60;
    paintText(c, `${spec.name} · ${spec.title} [${townName}]`, tx, rowRect.y + 20, w < 350 ? 11.5 : 12.5, '#1e4637', 'left', 700);
    paintText(c, `交情：${tier} (${rec.affinity}/60)`, tx, rowRect.y + 42, 10.5, '#b8492f', 'left', 600);
    const favName = ITEMS_CATALOG[spec.favoriteItems[0]]?.name ?? '料理';
    paintText(c, `喜好：★${favName}`, tx, rowRect.y + 62, 10.5, '#595246', 'left', 500);
    paintText(c, spec.personalityTag.slice(0, w < 350 ? 12 : 16), tx, rowRect.y + 81, 10, '#786b58', 'left', 400);

    host.drawBtn(
      c,
      `npc_dir_visit_${nid}`,
      '拜访 ▶',
      { x: rowRect.x + rowRect.w - 76, y: rowRect.y + 27, w: 68, h: 44 },
      'accent_green',
      'day',
      () => {
        host.closeToScenicTown(spec.townId);
        host.openNpcModal(nid);
        return 'paperTap';
      },
      11.5
    );

    y += 106;
  }

  const navY = box.y + box.h - 52;
  const nw = 86;
  host.drawBtn(
    c,
    'npc_dir_prev',
    '◀ 上页',
    { x: box.x + 14, y: navY, w: nw, h: 44 },
    'ghost',
    'day',
    () => {
      host.setNpcDirPage((safePage + totalPages - 1) % totalPages);
      return 'paperTap';
    },
    11.5
  );
  paintText(c, `第 ${safePage + 1}/${totalPages} 页`, box.x + box.w / 2, navY + 22, 11.5, '#6d5d46', 'center', 600);
  host.drawBtn(
    c,
    'npc_dir_next',
    '下页 ▶',
    { x: box.x + box.w - 14 - nw, y: navY, w: nw, h: 44 },
    'ghost',
    'day',
    () => {
      host.setNpcDirPage((safePage + 1) % totalPages);
      return 'paperTap';
    },
    11.5
  );
}

// ==================== 10. 简洁手账气象卡弹窗（现实 6 时段 ＋ 杭州实时天气） ====================

export function renderWeatherModal(
  host: WorldHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number
): void {
  const compact = h < 620 || w < 350;
  const period = host.engine.getCurrentTimePeriod(nowMs);
  const periodMeta = getPeriodMeta(period);
  const clock = host.engine.getEffectiveClockParts(nowMs);
  const weather = host.engine.getWeatherSnapshot();
  const bonuses = host.engine.getWeatherEcoBonuses(nowMs);

  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 16, compact ? 506 : 524),
    w < 350 ? '手账气象卡' : '喵村手账气象卡',
    'close_weather_modal',
    () => host.closeWeatherModal()
  );

  const innerX = box.x + 14;
  const innerW = box.w - 28;
  let y = box.y + 56;

  // 1. 主实况手账卡（北京时间 + 6 时段 + 杭州实时天气/温度/体感/湿度 + 数据来源标签）
  const heroH = compact ? 110 : 120;
  const heroRect: Rect = { x: innerX, y, w: innerW, h: heroH };
  host.brush.drawBadge(c, heroRect, {
    materialIdx: 4,
    tint: '#f6edda',
    tintAlpha: 0.94,
    edgeHex: '#c0aa85',
    stitchHex: 'rgba(148, 124, 90, 0.42)',
    radius: 10,
    shadow: false,
  });

  // 顶部行：北京时间与 6 时段名 + 右侧数据来源小标签
  paintText(
    c,
    `${periodMeta.icon} ${periodMeta.label} · 北京时间 ${clock.timeText}`,
    heroRect.x + 12,
    heroRect.y + 18,
    compact ? 11 : 12,
    '#1e4637',
    'left',
    700
  );

  const sourceLabel =
    weather.source === 'live'
      ? '杭州实况'
      : weather.source === 'override'
        ? '预览调试'
        : '杭州离线推演';
  const badgeW = weather.source === 'fallback' ? 76 : 58;
  const srcRect: Rect = {
    x: heroRect.x + heroRect.w - badgeW - 10,
    y: heroRect.y + 8,
    w: badgeW,
    h: 20,
  };
  host.brush.drawBadge(c, srcRect, {
    materialIdx: 2,
    tint: weather.source === 'live' ? '#245844' : weather.source === 'override' ? '#b85636' : '#7b6a52',
    tintAlpha: 0.92,
    edgeHex: weather.source === 'live' ? '#163a2c' : '#584b38',
    radius: 8,
    shadow: false,
  });
  paintText(c, sourceLabel, srcRect.x + srcRect.w / 2, srcRect.y + 10, 9.5, '#fffaf0', 'center', 600);

  // 中部主温度与天气状态
  const weatherIcon = getWeatherIcon(weather.kind);
  paintText(
    c,
    `${weather.city} · ${weatherIcon} ${weather.conditionLabel}`,
    heroRect.x + 12,
    heroRect.y + (compact ? 50 : 54),
    compact ? 15 : 17,
    '#1e4637',
    'left',
    700,
    true
  );
  paintText(
    c,
    `${Math.round(weather.tempC)}°C`,
    heroRect.x + heroRect.w - 14,
    heroRect.y + (compact ? 50 : 54),
    compact ? 22 : 26,
    '#c84b31',
    'right',
    700,
    true
  );

  // 体感温度、湿度与当前时段氛围句
  paintText(
    c,
    `体感 ${Math.round(weather.apparentTempC)}°C · 湿度 ${weather.humidityPct}%`,
    heroRect.x + 12,
    heroRect.y + (compact ? 76 : 82),
    compact ? 10.5 : 11.5,
    '#665947',
    'left',
    600
  );
  const ambMax = w < 350 ? 19 : 25;
  const skyTonight = weather.hourly.find(point => point.hour >= 19)?.kind ?? weather.kind;
  const ambText = meteorForecast(host.engine.getEffectiveClockParts().dayKey, skyTonight, host.engine.meteorPreview)
    ? '晴夜流星雨 · 到小院看流星许愿'
    : periodMeta.ambiance.slice(0, ambMax);
  paintText(
    c,
    ambText,
    heroRect.x + 12,
    heroRect.y + heroRect.h - 14,
    compact ? 10 : 11,
    '#7d6b52',
    'left',
    400
  );

  y += heroH + 10;

  // 2. 未来 6 小时天气趋势条
  const trendH = compact ? 88 : 94;
  const trendRect: Rect = { x: innerX, y, w: innerW, h: trendH };
  host.brush.drawBadge(c, trendRect, {
    materialIdx: 6,
    tint: '#faf3e4',
    tintAlpha: 0.94,
    edgeHex: '#cbb896',
    radius: 10,
    shadow: false,
  });
  paintText(c, '未来 6 小时天气趋势', trendRect.x + 12, trendRect.y + 16, 11.5, '#1e4637', 'left', 700);

  const hourlyList = weather.hourly.slice(0, 6);
  const cols = Math.max(1, hourlyList.length);
  const cellGap = 4;
  const cellW = Math.floor((trendRect.w - 20 - cellGap * (cols - 1)) / cols);
  const cellTop = trendRect.y + 28;
  const cellH = trendRect.h - 36;
  hourlyList.forEach((pt, idx) => {
    const cx = trendRect.x + 10 + idx * (cellW + cellGap);
    const cr: Rect = { x: cx, y: cellTop, w: cellW, h: cellH };
    c.save();
    roundPillPath(c, cr, 7);
    c.fillStyle = idx === 0 ? 'rgba(200, 75, 49, 0.10)' : 'rgba(222, 208, 182, 0.36)';
    c.fill();
    c.strokeStyle = idx === 0 ? 'rgba(200, 75, 49, 0.36)' : 'rgba(182, 160, 128, 0.38)';
    c.lineWidth = 1;
    c.stroke();
    c.restore();

    paintText(c, pt.label, cr.x + cr.w / 2, cr.y + 11, compact ? 9.5 : 10, '#685b48', 'center', 500);
    paintText(c, getWeatherIcon(pt.kind), cr.x + cr.w / 2, cr.y + Math.round(cr.h * 0.52), compact ? 13 : 14, '#1e4637', 'center', 500);
    paintText(c, `${Math.round(pt.tempC)}°`, cr.x + cr.w / 2, cr.y + cr.h - 10, compact ? 10 : 11, '#26473a', 'center', 700);
  });

  y += trendH + 8;
  const ferry = host.engine.getIslandForecast();
  const sailing = ferry.open ? ferry.tideLabel + '通航' : '退潮';
  paintText(c, ferry.islandName + ' · ' + sailing + ' · 下一班 ' + ferry.nextDeparture,
    innerX + 4, y + 11, compact ? 10.5 : 12, '#305746', 'left', 650);
  y += 25;

  // 3. 当前天色与天气正向生态加成提示条
  const botBtnY = box.y + box.h - 54;
  const bonusH = botBtnY - 6 - y;
  const bonusRect: Rect = { x: innerX, y, w: innerW, h: bonusH };
  host.brush.drawBadge(c, bonusRect, {
    materialIdx: 6,
    tint: '#eef4e7',
    tintAlpha: 0.94,
    edgeHex: '#9cb392',
    stitchHex: 'rgba(104, 134, 98, 0.38)',
    radius: 10,
    shadow: false,
  });
  paintText(
    c,
    '✦ 当前天色与天气正向生态加成',
    bonusRect.x + 12,
    bonusRect.y + 17,
    compact ? 11 : 12,
    '#1e4d3b',
    'left',
    700
  );

  const visibleItems = bonuses.items.slice(0, Math.min(3, Math.max(1, Math.floor((bonusH - 30) / 30))));
  const itemAreaTop = bonusRect.y + 30;
  const itemAreaH = bonusRect.h - 36;
  const itemStep = Math.floor(itemAreaH / Math.max(1, visibleItems.length));
  visibleItems.forEach((item, idx) => {
    const iy = itemAreaTop + idx * itemStep;
    const rowH = Math.max(30, itemStep - 4);
    const ir: Rect = { x: bonusRect.x + 10, y: iy, w: bonusRect.w - 20, h: rowH };
    c.save();
    roundPillPath(c, ir, 7);
    c.fillStyle = 'rgba(255, 252, 244, 0.76)';
    c.fill();
    c.restore();

    paintText(
      c,
      `${item.icon} ${item.title}`,
      ir.x + 8,
      ir.y + (rowH >= 42 ? 14 : Math.round(rowH * 0.38)),
      compact ? 10.5 : 11.5,
      '#1e4637',
      'left',
      700
    );
    const detailMaxChars = w < 350 ? 20 : 26;
    const detailStr = item.detail.length > detailMaxChars ? item.detail.slice(0, detailMaxChars - 1) + '…' : item.detail;
    paintText(
      c,
      detailStr,
      ir.x + 8,
      ir.y + (rowH >= 42 ? 31 : Math.round(rowH * 0.76)),
      compact ? 9.5 : 10.5,
      '#586657',
      'left',
      400
    );
  });

  // 4. 底部操作按钮：「刷新杭州天气」 + 「收好手账」（均 >= 44×44px，零重叠零越界）
  const closeW = Math.max(84, Math.floor(innerW * 0.32));
  const refreshW = innerW - closeW - 8;
  host.drawBtn(
    c,
    'weather_refresh_btn',
    '🔄 刷新杭州天气',
    { x: innerX, y: botBtnY, w: refreshW, h: 44 },
    'accent_green',
    'day',
    () => {
      host.refreshWeather();
      return 'lanternChime';
    },
    compact ? 11.5 : 12.5
  );
  host.drawBtn(
    c,
    'weather_close_btn',
    '收好手账',
    { x: innerX + refreshW + 8, y: botBtnY, w: closeW, h: 44 },
    'secondary',
    'day',
    () => {
      host.closeWeatherModal();
      return 'paperTap';
    },
    compact ? 11.5 : 12.5
  );
}
