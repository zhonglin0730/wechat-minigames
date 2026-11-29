import { renderNeighborKeepsake } from './neighbor-keepsake.ts';
import { renderNeighborErrand } from './neighbor-errand.ts';
import { renderNeighborChat } from './neighbor-chat.ts';
import { renderNeighborGift, type ReceivedGift } from './neighbor-gift.ts';
import { renderSatchel } from './satchel.ts';
import { renderMainItinerary } from './main-itinerary.ts';
import { foodCells } from './kitchen-stove.ts';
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
} from '../content/open-world.ts';
import { ALL_NPC_IDS, TOWN_NPCS_BY_ID, NPC_RESIDENTS_CATALOG, type NpcId } from '../content/npcs.ts';
import type { MeowVillageEngine } from '../core/engine.ts';
import type { Rect, SoundCue } from '../core/slice.ts';
import { type AdSlot, type DestinationTownId, type MinigameTheme, type TimeMood } from '../core/types.ts';
import { getPeriodMeta } from '../core/weather.ts';
import { CraftUiBrush, paintText, roundPillPath, wrapChineseLines } from './ui-primitives.ts';
import { renderRationShelf } from './roaming.ts';
import { printSpecimen, renderMuseum } from './fieldwork.ts';
import { specimenMeasure } from '../core/fieldwork.ts';

import { renderTea } from './neighborhood.ts';
import { meteorForecast } from '../core/neighbors.ts';

export interface WorldHostContext {
  engine: MeowVillageEngine;
  brush: CraftUiBrush;
  scenicTownId: DestinationTownId;
  backpackPage: number;
  bagInspect: string | null;
  inspectBag(id:string|null):void;
  museumOpen: boolean;
  openIslandLog(): void;
  ferryAdsSupported: boolean;
  museumPage: number;
  museumSpecimen: string | null;
  selectMuseumSpecimen(id: string | null): void;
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
  npcModalTab: 'chat' | 'gift' | 'quest' | 'lv2' | 'lv3';
  setNpcModalTab(t: 'chat' | 'gift' | 'quest' | 'lv2' | 'lv3'): void;
  keepsakeOpenedAt: number;
  markKeepsakeOpened(): void;
  sceneClock: number;
  receivedGift: ReceivedGift | null;
  receiveGift(item: string): void;
  npcQuestPage: number;
  setNpcQuestPage(p:number): void;
  npcGiftPage: number;
  setNpcGiftPage(p: number): void;
  townArt(id:DestinationTownId): HTMLImageElement|undefined;
  npcDirPage: number;
  setNpcDirPage(p: number): void;
  closeToCourtyard(): void;
  closeToScenicTown(townId?: DestinationTownId): void;
  closeWeatherModal(): void;
  refreshWeather(): void;
  expeditionPage:number;
  setExpeditionPage(page:number):void;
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
  renderSatchel(host,c,w,h);
}

// ==================== 2. 铁锅自由烹饪 ＆ 食谱图鉴 ====================

export function renderCookingModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const st = host.engine.state;
  const world = st.world;
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, 548),
    `小院大铁锅 · 已会 ${world.discoveredRecipes.length}/${RECIPES_CATALOG.length} 道菜`,
    'close_cook_modal',
    () => host.closeToCourtyard()
  );

  const tabY = box.y + 54, tabH = 44;
  const tabBottom = tabY + tabH;
  const tabW = Math.floor((box.w - 40) / 3);
  (['free', 'recipes', 'ration'] as const).forEach((tab, idx) => {
    const lbl = tab === 'free' ? '铁锅试菜' : tab === 'recipes' ? '我的食谱' : '出门干粮格';
    host.drawBtn(
      c,
      `cook_tab_${tab}`,
      lbl,
      { x: box.x + 14 + idx * (tabW + 6), y: tabY, w: tabW, h: tabH },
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

    let y = tabBottom + 12;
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
      const hint = known ? `配方：${rec.categoryHint}` : `线索：${rec.unlockNote}`;
      const hintLines = wrapChineseLines(c, hint, rowRect.w - 100, 11);
      paintText(c, known ? rec.name : '？？？未知秘方', rowRect.x + 12, rowRect.y + 14, 12.5, '#1e4637', 'left', 700);
      hintLines.slice(0, 2).forEach((line, i) => {
        const label = i === 1 && hintLines.length > 2 ? line.slice(0, -1) + '…' : line;
        paintText(c, label, rowRect.x + 12, rowRect.y + 33 + i * 15, 11, '#6c6252', 'left', 400);
      });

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
  let y = tabBottom + 26;
  paintText(
    c,
    world.doubleCookCharge ? '旺火已架好，这锅能煮双份' : '选两三样食材，放进锅里。',
    box.x + 14,
    y,
    14,
    world.doubleCookCharge ? '#c84b31' : '#595347',
    'left',
    600
  );
  y += 25;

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
      { x: box.x + 14, y: y + 3 * 48 + 4, w: box.w - 28, h: 44 },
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

export function renderStallModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number, inset: number): void {
  const engine = host.engine;
  const world = engine.state.world;
  const assets = host.brush.getAssets();
  function oval(cx:number,cy:number,rx:number,ry:number) {
    c.save(); c.translate(cx,cy); c.scale(rx,ry);
    c.beginPath(); c.arc(0,0,1,0,2*Math.PI); c.fill(); c.restore();
  }
  const top = Math.max(8,inset);
  const margin = 12;
  const gap = 8;
  const half = (w-2*margin-gap)/2;
  const stockY = h-206;
  const sellY = stockY-55;
  const boardH = Math.min(w*.80, sellY-top-62);
  const boardY = sellY-boardH-7;
  const hotTown = WORLD_TOWNS_MAP.find(t=>t.id===world.marketHotTownId)?.name ?? '星坡镇';
  const ctrl = (id:string, label:string, x:number, y:number, width:number, action:()=>SoundCue,
    style:'primary'|'secondary'|'accent_green'|'ghost'='ghost', font=15) =>
    host.drawBtn(c,id,label,{x,y,w:width,h:44},style,'day',action,font);
  ctrl('close_stall_modal','回小院',margin,top,76,()=>{host.closeToCourtyard();return 'paperTap';});
  const wallet = `钱袋 ${world.coins}`;
  host.brush.drawBadge(c,{x:w-120,y:top+5,w:108,h:34},{materialIdx:6,tint:'#efe0bf',tintAlpha:.95,edgeHex:'#b49468',radius:6});
  paintText(c,wallet,w-66,top+22,15,'#4e3c2b','center',600);
  c.fillStyle='#836345';
  c.fillRect(0,boardY,w,boardH);
  if (assets.stallTrays) c.drawImage(assets.stallTrays,0,boardY,w,boardH);
  world.stallSlots.forEach((slot,i)=>{
    const cx = w*(i%2===0 ? .285 : .712);
    const cy = boardY+boardH*(i<2 ? .25 : .72);
    const diameter = Math.min(w*.32,boardH*.47);
    if (!assets.stallTrays) {
      c.fillStyle='#c9a774';
      oval(cx,cy,diameter*.52,diameter*.44);
    }
    const spec = slot.itemId && ITEMS_CATALOG[slot.itemId];
    const cell = slot.itemId ? foodCells[slot.itemId] : undefined;
    if (cell !== undefined && assets.kitchenFood) {
      const side = assets.kitchenFood.width/3;
      const size = diameter*.83;
      c.drawImage(assets.kitchenFood,cell%3*side,Math.floor(cell/3)*side,side,side,cx-size/2,cy-size*.62,size,size);
    }
    const selected = i===host.stallSelectedSlot;
    const label = spec ? spec.name : slot.buyerName ? '卖完了' : selected ? '正往这盘摆' : '';
    if (label) {
      c.font='600 14px "Microsoft YaHei",sans-serif';
      const tw = Math.min(w*.45,c.measureText(label).width+16);
      const yy = spec && cell===undefined ? cy : cy+diameter*.28;
      c.fillStyle=selected ? '#315841' : '#f5e5c8';
      c.fillRect(cx-tw/2,yy-11,tw,22);
      paintText(c,label,cx,yy,14,selected?'#fff9e9':'#453625','center',600);
    }
    host.registerBtn({id:'stall_slot_'+i,label:`第${i+1}盘 · ${label||'空盘'}`,
      rect:{x:i%2*w/2,y:boardY+Math.floor(i/2)*boardH/2,w:w/2,h:boardH/2},
      run:()=>{host.setStallSelectedSlot(i);host.showToast('');return 'paperTap';}});
  });
  c.fillStyle='#f2e5cd';
  c.fillRect(0,boardY+boardH,w,h-boardY-boardH);
  ctrl('stall_call_buyers','招呼街坊',margin,sellY,half,()=>{
    const count = engine.inviteStallBuyers();
    if (count) {host.save();host.showToast('');}
    else host.showToast('先往竹盘上摆点货吧');
    return count ? 'woodKnock' : 'paperTap';
  },'accent_green');
  const pending = world.stallPendingCoins;
  const boxX = margin+half+gap;
  c.fillStyle='#705239';
  c.fillRect(boxX,sellY+2,half,42);
  c.fillStyle='#b78d59';
  c.fillRect(boxX+3,sellY+4,half-6,35);
  c.fillStyle='#533d2c';
  c.fillRect(boxX+7,sellY+7,half-14,25);
  if (pending) {
    for (let i=0;i<3;i++) {
      const cx = boxX+18+i*4, cy = sellY+23-i*3;
      c.fillStyle='#ba873a'; oval(cx,cy+1,7,4);
      c.fillStyle='#f0c56c'; oval(cx,cy,7,3);
    }
  }
  const boxLabel = pending ? `收 ${pending} 币` : '空钱盒';
  paintText(c,boxLabel,boxX+half*.55,sellY+20,15,'#fff1d4','center',600);
  host.registerBtn({id:'stall_collect',label:boxLabel,rect:{x:boxX,y:sellY,w:half,h:44},run:()=>{
    const r = engine.collectStallCoins();
    if (r.ok) host.save();
    host.showToast(r.message ?? '钱盒还是空的');
    return r.ok ? 'stampChord' : 'paperTap';
  }});
  const ids = Object.keys(world.inventory).filter(id=>world.inventory[id]>0 && ITEMS_CATALOG[id]?.sellPrice>0);
  const pages = Math.max(1,Math.ceil(ids.length/4));
  const page = Math.min(host.stallPickPage,pages-1);
  host.setStallPickPage(page);
  paintText(c,`摆进第 ${host.stallSelectedSlot+1} 盘`,margin+4,stockY+12,16,'#423c2e','left',700);
  if (engine.isCatRecruited('tuantuan')) paintText(c,'团团看摊 +20%',w-margin,stockY+12,13,'#5c513a','right',500);
  ids.slice(page*4,page*4+4).forEach((id,i)=>{
    const spec=ITEMS_CATALOG[id];
    const x=margin+(i%2)*(half+gap), y=stockY+30+Math.floor(i/2)*48;
    host.brush.drawBadge(c,{x,y,w:half,h:44},{materialIdx:6,tint:'#fff5e1',tintAlpha:.95,edgeHex:'#c1a883',radius:7});
    paintText(c,spec.name,x+half/2,y+13,14,'#443a2d','center',600);
    paintText(c,`有 ${world.inventory[id]} · 约 ${Math.round(spec.sellPrice*1.25)} 币`,x+half/2,y+32,13,'#675640','center',500);
    host.registerBtn({id:'stall_put_'+id,label:spec.name,rect:{x,y,w:half,h:44},run:()=>{
      const r=engine.placeOnStall(host.stallSelectedSlot,id);
      if (r.ok) {host.save();host.showToast('');}
      else if (r.message) host.showToast(r.message);
      return r.ok ? 'woodKnock' : 'paperTap';
    }});
  });
  if (!ids.length) paintText(c,'包里空了，去镇上补点货吧。',w/2,stockY+70,15,'#655640');
  const bell = engine.canOfferAd('stall_bell').available;
  const bottom=h-55, leftW=bell ? half : w-2*margin;
  if (pages>1) ctrl('stall_pick_next',`换一篮 ${page+1}/${pages}`,margin,bottom,leftW,()=>{
    host.setStallPickPage((page+1)%pages);return 'paperTap';
  });
  else ctrl('stall_to_map',`去${hotTown}赶集`,margin,bottom,leftW,()=>{
    host.closeToScenicTown(world.marketHotTownId);return 'paperTap';
  });
  if (bell) ctrl('ad_stall_bell','看视频 · 招客铃',margin+half+gap,bottom,half,()=>{
    host.triggerRewardedAd('stall_bell');return 'paperTap';
  },'secondary',14);
}

// ==================== 4. 冒险手账（8 阶段主线 + 18 个非主线支线 + 每日委托） ====================

export function renderQuestModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const st = host.engine.state;
  const world = st.world;
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, host.questTab === 'stories' && !world.discoveredStories.length ? 418 : 548),
    '喵村冒险手账 · ' + (host.questTab === 'side' ? world.completedSideQuests.length+'/18' :
      host.questTab === 'main' ? world.claimedMainQuests.length+'/8' : world.discoveredStories.length+'/24'),
    'close_quest_modal',
    () => host.closeToCourtyard()
  );

  const tabGap = 5;
  const thirdW = Math.floor((box.w - 28 - tabGap * 2) / 3);
  (['side', 'main', 'stories'] as const).forEach((tab, idx) => {
    const lbl = tab === 'side' ? '街坊托付' : tab === 'main' ? '主线行程' : '旅途见闻';
    host.drawBtn(
      c,
      `quest_tab_${tab}`,
      lbl,
      { x: box.x + 14 + idx * (thirdW + tabGap), y: box.y + 54, w: thirdW, h: 44 },
      host.questTab === tab ? 'accent_green' : 'ghost',
      'day',
      () => {
        host.setQuestTab(tab);
        const next = tab === 'main' ? MAIN_QUEST_STAGES.findIndex(q =>
          !world.claimedMainQuests.includes(q.id) && host.engine.isMainQuestSatisfied(q.id)) : -1;
        const firstOpen = tab === 'main' ? MAIN_QUEST_STAGES.findIndex(q => !world.claimedMainQuests.includes(q.id)) : 0;
        host.setQuestPage(next >= 0 ? next : Math.max(0,firstOpen));
        return 'paperTap';
      },
      13
    );
  });

  if (host.questTab === 'stories') {
    const stories = world.discoveredStories.slice().reverse()
      .map(id => EXPEDITION_STORIES_CATALOG.find(s => s.id === id)).filter(s => s !== undefined);
    const index = Math.min(stories.length-1, Math.max(0,host.questPage));
    const story = stories[index];
    const townId = story?.townId ?? host.scenicTownId;
    const town = WORLD_TOWNS_MAP.find(t => t.id === townId);
    const left = box.x+19, inner = box.w-38, footer = box.y+box.h-56;
    const last = world.lastExpedition;
    const author = story && (world.storyDiscoverers?.[story.id] ??
      (last?.isNewStory && last.storyId===story.id ? last.catId : undefined));
    const name = author ? CAT_PROFILES[author]?.name : undefined;
    const body = story ? story.body.replace(/\{cat\}/g,name ?? '小猫') : '还没带回见闻。选一个小镇，去探险看看吧。';
    const bodyLines = wrapChineseLines(c,body,inner-10,16);
    const picY = box.y+113;
    const artH = Math.min(154,footer-picY-109-bodyLines.length*24);
    const photo = host.townArt(townId);
    c.fillStyle='#cdbda3'; c.fillRect(left+1,picY+2,inner,artH+29);
    c.fillStyle='#fffbef'; c.fillRect(left,picY,inner,artH+29);
    if(photo){
      const pw=inner-10, scale=Math.max(pw/photo.width,artH/photo.height);
      const sw=pw/scale, sh=artH/scale;
      c.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)*.5,sw,sh,left+5,picY+5,pw,artH);
    }
    paintText(c,(town?.name ?? '小镇')+(story?' · '+story.moodTag:''),left+9,picY+artH+17,13,'#6f5942','left',500);
    let y=picY+artH+54;
    if(story){
      paintText(c,story.title,left+4,y,17,'#234b39','left',700);
      y+=29;
    }
    bodyLines.forEach((line,i)=>paintText(c,line,left+4,y+i*24,16,'#394339','left',400));
    if (!story) {
      host.drawBtn(c,'go_expedition_from_quest','打开地图',{x:left,y:footer,w:inner,h:44},'accent_green','day',()=>{
        host.openWorldMap();return 'paperTap';
      },15);
    } else {
      paintText(c,'初次发现 · '+story.bonusPaper+' 彩纸',left+4,y+bodyLines.length*24+4,13,'#74593c','left',500);
      if(stories.length>1){
        host.drawBtn(c,'story_prev_page','上一篇',{x:left,y:footer,w:82,h:44},'ghost','day',()=>{
          host.setQuestPage((index+stories.length-1)%stories.length);return 'paperTap';
        },14);
        host.drawBtn(c,'story_next_page','下一篇',{x:left+inner-82,y:footer,w:82,h:44},'ghost','day',()=>{
          host.setQuestPage((index+1)%stories.length);return 'paperTap';
        },14);
      }
      paintText(c,(index+1)+' / '+stories.length,box.x+box.w/2,footer+22,14,'#705b42','center',600);
    }
    return;
  }

  if (host.questTab === 'main') return renderMainItinerary(host,c,box);

  // 每镇三张便条固定在同一页，交付后留在原位读回信。
  const towns = [...WORLD_TOWNS_MAP].sort((a,b) => Number(b.id === host.scenicTownId) - Number(a.id === host.scenicTownId));
  const allNotes = towns.flatMap(town => SIDE_QUESTS_CATALOG.filter(q => q.townId === town.id));
  const note = allNotes[host.questPage] ?? allNotes[0];
  const townIndex = towns.findIndex(town => town.id === note.townId);
  const town = towns[townIndex];
  const here = allNotes.filter(q => q.townId === town.id);
  const shortTitles: Record<string,string> = {
    sq_rb_watch:'老怀表',sq_rb_soup:'暖肚热汤',sq_rb_shrimp:'夜航备餐',
    sq_wf_rubbing:'磨坊古碑',sq_wf_cake:'栗香蛋糕',sq_wf_egg_cake:'早班干粮',
    sq_bs_bridge:'跨溪便桥',sq_bs_tea_pot:'春笋茶锅',sq_bs_trout:'宴请花纹鳟',
    sq_ms_matsutake:'暗林松茸',sq_ms_steam:'窑工试壶',sq_ms_stew:'山海双鲜',
    sq_bp_chest:'潮汐铜匣',sq_bp_salt_fish:'灯塔值夜',sq_bp_seafood_pot:'船员庆功',
    sq_sh_rubbing:'古碑星图',sq_sh_tea:'夜班暖茶',sq_sh_tart:'赏星点心',
  };
  const left = box.x + 14, inner = box.w - 28, top = box.y;
  here.forEach((q,index) => host.drawBtn(c,'sq_note_'+q.id,shortTitles[q.id] ?? q.title,
    {x:left + index*(thirdW+tabGap),y:top+109,w:thirdW,h:44},q.id===note.id?'primary':'ghost','day',() => {
      host.setQuestPage(allNotes.indexOf(q)); return 'paperTap';
    },13));
  const done = world.completedSideQuests.includes(note.id);
  const ready = note.requires.every(req => host.engine.getItemQty(req.itemId) >= req.qty);
  const photo = host.townArt(town.id);
  if (photo) {
    const side = Math.min(photo.width,photo.height);
    c.save(); c.translate(left+35,top+199); c.rotate(-.045);
    c.fillStyle='#d1c1a6'; c.fillRect(-32,-31,65,67);
    c.fillStyle='#fff8e8'; c.fillRect(-33,-33,65,67);
    c.drawImage(photo,(photo.width-side)/2,(photo.height-side)*.5,side,side,-29,-29,57,54);
    c.restore();
  }
  paintText(c,town.name+' · '+note.npcName,left+77,top+180,13,'#69573f','left',500);
  wrapChineseLines(c,note.title,inner-80,16).forEach((line,i) =>
    paintText(c,line,left+77,top+205+i*20,16,'#234a3a','left',700));
  const body = done ? note.completeReply : note.prompt;
  const lines = wrapChineseLines(c,body,inner-12,15);
  lines.forEach((line,i) => paintText(c,line,left+6,top+255+i*23,15,'#3c4135','left',400));
  let y = top+255+lines.length*23+12;
  for (const req of note.requires) {
    const qty = host.engine.getItemQty(req.itemId);
    paintText(c,ITEMS_CATALOG[req.itemId].name,left+6,y,14,'#254c39','left',650);
    paintText(c,done?'已送到':qty+' / '+req.qty,left+inner-6,y,14,'#71593c','right',600);
    y+=21;
  }
  paintText(c,'谢礼 · '+note.rewardCoins+' 喵币、'+note.rewardPaper+' 彩纸、船票 1 张',left+6,y+6,12,'#6b513a','left',500);
  if (note.rewardSpecialLabel) {
    wrapChineseLines(c,note.rewardSpecialLabel,inner-12,12).forEach((line,i) =>
      paintText(c,line,left+6,y+25+i*16,12,'#6b513a','left',500));
  }
  const navY = top+box.h-54;
  host.drawBtn(c,'sq_act_'+note.id,done?'看过回信了':ready?'把东西交给'+note.npcName:'去'+town.name,
    {x:left,y:navY-58,w:inner,h:44},ready && !done?'primary':'accent_green','day',() => {
      if (done) { host.closeToCourtyard(); return 'paperTap'; }
      if (!ready) { host.closeToScenicTown(town.id); return 'paperTap'; }
      const result = host.engine.deliverSideQuest(note.id);
      host.save();
      if (!result.ok && result.message) host.showToast(result.message);
      return result.ok?'stampChord':'woodKnock';
    },14);
  function turnTown(offset:number) {
    const next = towns[(townIndex+offset+towns.length)%towns.length];
    host.setQuestPage(allNotes.findIndex(q => q.townId===next.id));
    return 'paperTap' as const;
  }
  host.drawBtn(c,'sq_prev_page','上一镇',{x:left,y:navY,w:76,h:44},'ghost','day',() => turnTown(-1),13);
  paintText(c,town.name+' '+(townIndex+1)+'/'+towns.length,box.x+box.w/2,navY+22,13,'#654e37','center',600);
  host.drawBtn(c,'sq_next_page','下一镇',{x:left+inner-76,y:navY,w:76,h:44},'ghost','day',() => turnTown(1),13);
}

// ==================== 5. 镇集杂货铺 ＆ 高价跑商卖出 ====================

export function renderTownShopModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const st = host.engine.state;
  const world = st.world;
  const townId = host.scenicTownId;
  const townName = WORLD_TOWNS_MAP.find((t) => t.id === townId)?.name ?? '外镇';
  const isHot = world.marketHotTownId === townId;
  const cfg = OPEN_TOWNS_CONFIG[townId];
  const nextBagTier = BAG_UPGRADE_TIERS.find(t => t.capacity > world.bagCapacity);
  const sellable = Object.keys(world.inventory).filter(id => world.inventory[id] > 0 && ITEMS_CATALOG[id]?.sellPrice > 0);
  const sheetHeight = host.shopTab === 'buy'
    ? 152 + cfg.shopItems.length * 80 + (nextBagTier?.soldInTown === townId ? 56 : 0)
    : 152 + Math.max(1, Math.min(4, sellable.length)) * 80 + (sellable.length > 4 ? 54 : 0);
  const box = host.drawModalSheet(
    c,
    w,
    h,
    Math.min(h - 14, host.shopTab==='tea'?Math.min(w,420)/2+305:sheetHeight),
    host.shopTab==='tea' ? townName+'茶市 · '+world.coins+' 喵币' : `${townName}集市`,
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
  const left = box.x + 14;
  const goodsY = box.y + 140;
  paintText(c, '钱袋 · ' + world.coins + ' 喵币', left + 3, box.y + 119, 14, '#244c3c', 'left', 700);
  paintText(c, host.shopTab === 'sell' && isHot ? '今日高价收货' : '背包 ' + host.engine.getUsedBagSlots() + '/' + host.engine.getMaxBagSlots() + ' 格',
    box.x + box.w - 17, box.y + 119, 13, '#79543c', 'right', 600);

  function drawTag(y: number, id: string, name: string, detail: string, priceLabel: string,
    buttonId: string, available: boolean, onTap: Parameters<WorldHostContext['drawBtn']>[6], tool = false) {
    const row = {x:left, y, w:box.w - 28, h:72};
    host.brush.drawBadge(c, row, {materialIdx:4, tint:'#f7edd7', tintAlpha:.93, edgeHex:'#c4ad88', radius:8, shadow:false});
    const thumb = w < 350 ? 42 : 50;
    const labelX = left + 12 + thumb;
    const buttonX = left + row.w - 84;
    if (tool) paintText(c, TOOLS_CATALOG[id as keyof typeof TOOLS_CATALOG].badgeText, left + 6 + thumb/2, y + 36, 23, '#685743', 'center', 600);
    else printSpecimen(host,c,id,{x:left + 5,y:y + (72-thumb)/2,w:thumb,h:thumb});
    paintText(c, name, labelX, y + 24, 14, '#244c3c', 'left', 700);
    const lines = wrapChineseLines(c,detail,buttonX - labelX - 8,12);
    const detailY = lines.length > 1 ? y + 43 : y + 48;
    lines.slice(0,2).forEach((line,index) => paintText(c,line,labelX,detailY + index*15,12,'#685542','left',500));
    host.drawBtn(c,buttonId,priceLabel,{x:buttonX,y:y+14,w:76,h:44},
      available ? 'accent_green' : 'ghost','day',onTap,13);
  }
  if (host.shopTab === 'buy') {
    let y = goodsY;

    if (nextBagTier && nextBagTier.soldInTown === townId) {
      host.drawBtn(
        c,
        'shop_upgrade_bag',
        `缝背包至 ${nextBagTier.capacity} 格 · ${nextBagTier.priceCoins} 喵币`,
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
        const purpose = spec.desc.split(/[，。与]/)[0];
        drawTag(y,spec.id,spec.name,owned ? '已装进背包' : purpose,owned ? '已有' : spec.priceCoins + ' 喵币',
          'shop_buy_tool_'+spec.id,!owned && world.coins>=spec.priceCoins,() => {
            const r = host.engine.buyTool(spec.id);
            host.save();
            if (r.message) host.showToast(r.message);
            return r.ok ? 'stampChord' : 'woodKnock';
          },true);
      } else {
        const spec = ITEMS_CATALOG[entry.id];
        drawTag(y,spec.id,spec.name,'袋里有 '+host.engine.getItemQty(spec.id)+' 件',spec.buyPrice + ' 喵币',
          'shop_buy_item_'+spec.id,world.coins>=spec.buyPrice && host.engine.getUsedBagSlots()<host.engine.getMaxBagSlots(),() => {
            const r = host.engine.buyShopIngredient(spec.id);
            host.save();
            if (r.message) host.showToast(r.message);
            return r.ok ? 'paperTap' : 'woodKnock';
          });
      }
      y += 80;
    }
    return;
  }

  // 跑商高价卖货页
  const perPage = 4;
  const totalPages = Math.max(1, Math.ceil(sellable.length / perPage));
  const safePage = Math.max(0, Math.min(totalPages - 1, host.shopPage));
  host.setShopPage(safePage);
  const slice = sellable.slice(safePage * perPage, safePage * perPage + perPage);

  let y = goodsY;
  for (const id of slice) {
    const q = host.engine.getMarketSellPrice(townId, id);
    const detail = '袋里有 ' + world.inventory[id] + ' 件' + (q.isDemand ? ' · 热销' : '');
    drawTag(y,id,ITEMS_CATALOG[id].name,detail,'＋'+q.price+' 喵币','shop_sell_'+id,true,() => {
      const r = host.engine.sellItemToMarket(townId, id, 1);
      host.save();
      if (r.message) host.showToast(r.message);
      return r.ok ? 'stampChord' : 'woodKnock';
    });
    y += 80;
  }

  if (sellable.length === 0) {
    paintText(c, '袋里还没有可卖的货物。', box.x + box.w / 2, box.y + 210, 12.5, '#7c6d59', 'center', 500);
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

export function renderFishingModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  inset: number, slip: {title:string; detail:string}): void {
  const town = host.scenicTownId;
  if (OPEN_TOWNS_CONFIG[town].hasWaterFishing) {
    renderFishingBank(host,c,w,h,inset,slip);
    return;
  }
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

function renderFishingBank(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,inset:number,
  slip:{title:string;detail:string}):void {
  const engine=host.engine, world=engine.state.world, town=host.scenicTownId;
  const top=Math.max(10,inset), assets=host.brush.getAssets(), bank=assets.fishingBank;
  c.fillStyle='#335f61'; c.fillRect(0,0,w,h);
  if (bank) {
    const scale=Math.max(w/bank.width,h/bank.height), sw=w/scale, sh=h/scale;
    c.drawImage(bank,(bank.width-sw)/2,(bank.height-sh)/2,sw,sh,0,0,w,h);
  }
  const light=engine.getWeatherSnapshot().kind;
  c.fillStyle=light==='rain' ? 'rgba(26,46,65,.16)' : light==='snow' ? 'rgba(219,230,220,.16)' : 'rgba(0,0,0,0)';
  c.fillRect(0,0,w,h);
  host.drawBtn(c,'close_fish_modal','回镇上',{x:12,y:top,w:78,h:44},'ghost','day',()=>{
    host.closeToScenicTown(town);return 'paperTap';
  },15);
  const place=town==='riverbend'?'河湾渡口':town==='bambooshade'?'竹溪石涧':'晚风栈桥';
  const title=place+' · '+(world.rodLevel>=2?'好钓竿':'青竹竿');
  paintText(c,title,w-14,top+23,16,'#fff3d6','right',700);
  const range=(world.rodLevel>=2?.16:.11)+(world.fieldwork.buffs.fishing>0?.09:0);
  const distance=Math.abs(host.fishingPhase-.5);
  const bite=distance<=range;
  const still=engine.state.settings.reducedMotion;
  const cx=w*.53+(still?0:(host.fishingPhase-.5)*w*.09);
  const cy=h*.39, dip=1-Math.min(1,distance/.45);
  const tip=cy-25+(still?(bite?14:0):dip*dip*18);
  c.save();
  c.strokeStyle='#5d432c';c.lineWidth=6;c.beginPath();
  c.moveTo(-3,h*.71);c.quadraticCurveTo(w*.08,h*.62,w*.18,h*.55);c.stroke();
  c.strokeStyle='#c29d63';c.lineWidth=3;c.stroke();
  c.lineWidth=1.4; c.strokeStyle='#e0d3ab'; c.beginPath();
  c.moveTo(w*.18,h*.55);c.quadraticCurveTo(w*.35,h*.56,cx,cy+2);c.stroke();
  c.restore();
  for(let i=0;i<(bite?2:1);i++){
    c.save();c.translate(cx,cy+3);c.scale(1,.30);c.beginPath();
    c.arc(0,0,20+i*18+(still?0:dip*5),0,2*Math.PI);c.strokeStyle=bite?'#fff1bd':'#a6c0b7';c.lineWidth=bite?3:2;c.stroke();c.restore();
  }
  c.save();c.translate(cx,cy);c.rotate(still?0:(host.fishingPhase-.5)*.24);
  c.fillStyle='#402f26';c.fillRect(-4,tip-cy-4,8,cy-tip+6);
  c.fillStyle='#e2c688';c.fillRect(-2.5,tip-cy-3,5,cy-tip+4);
  c.fillStyle='#ba492f';c.fillRect(-2.5,tip-cy-3,5,6);
  c.save();c.translate(0,-3);c.scale(1,bite?.55:.85);
  c.fillStyle='#a34a34';c.beginPath();c.arc(0,0,6,0,2*Math.PI);c.fill();
  c.fillStyle='#dcc19b';c.fillRect(-5,0,10,2);c.restore();
  c.restore();
  const hint=world.fishingBuffCharges>0?`金饵还剩 ${world.fishingBuffCharges} 竿`:'双圈时提竿，鱼获成双';
  paintText(c,hint,w/2,cy-64,16,'#fff3d9','center',600);
  const statusY=h-127;
  if(slip.title){
    const paperW=Math.min(w-36,312), paperH=slip.detail?65:40;
    const paperY=statusY-24-paperH;
    host.brush.drawBadge(c,{x:(w-paperW)/2,y:paperY,w:paperW,h:paperH},{materialIdx:6,tint:'#fff1d3',edgeHex:'#ad8a62',radius:5});
    paintText(c,slip.title,w/2,paperY+20,17,'#443729','center',700);
    if(slip.detail) paintText(c,slip.detail,w/2,paperY+47,14,'#66513b','center',500);
  }
  const status=`体力 ${world.stamina}/${engine.getMaxStamina()}    帆布包 ${engine.getUsedBagSlots()}/${engine.getMaxBagSlots()}`;
  c.fillStyle='rgba(47,44,35,.80)';c.fillRect(w/2-112,statusY-14,224,28);
  paintText(c,status,w/2,statusY,14,'#fff4dc','center',600);
  const pull=()=>{
    const r=engine.castFishing(town,bite?'perfect':'good');
    if(r.ok && r.itemId){
      const qty=r.qty??0, record=world.fieldwork.records[r.itemId];
      slip.title=`${ITEMS_CATALOG[r.itemId].name} × ${qty}`;
      const first=record && record.count===qty;
      slip.detail=r.discoveredBondCatId?'水边遇见了'+CAT_PROFILES[r.discoveredBondCatId].name
        : record ? (first?'初次记下 · ':'个人纪录 · ')+specimenMeasure(r.itemId,record.best) : '已收进帆布包';
      if(r.message?.includes('包满仅装下部分')) slip.detail='包里只装得下这一份';
      host.save();
    } else {
      slip.title=r.reason==='bag_full'?'帆布包装满了':'体力用完了';
      slip.detail=r.reason==='bag_full'?'回院摆摊，给鲜货腾点地方':'回院歇歇，或吃点料理';
    }
    return r.ok?'stampChord':'woodKnock';
  };
  const bw=Math.min(w-32,244);
  host.drawBtn(c,'fish_pull_btn','提竿',{x:(w-bw)/2,y:h-101,w:bw,h:47},'accent_green','day',pull,18,true);
  host.registerBtn({id:'fish_touch_float',label:bite?'双圈 · 提竿':'看漂提竿',
    rect:{x:w*.25,y:cy-54,w:w*.5,h:100},run:pull,activateOnPress:true});
  if(engine.canOfferAd('fishing_bait').available){
    host.drawBtn(c,'ad_fishing_bait','看视频 · 换金饵',{x:w/2-82,y:h-48,w:164,h:44},'ghost','day',()=>{
      host.triggerRewardedAd('fishing_bait');return 'paperTap';
    },14);
  }
}

// ==================== 7. 外镇探险归来手记（随机寻物 + 带回鲜活故事） ====================

export function renderExpeditionModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const world=host.engine.state.world, rep=world.lastExpedition;
  const townId=rep?.townId??host.scenicTownId;
  const close=()=>host.closeToScenicTown(townId);
  const cost=host.engine.getExpeditionStaminaCost();
  const explore=():SoundCue=>{
    const result=host.engine.goTownExpedition(townId);
    if(result.ok){host.setExpeditionPage(0);host.save();return 'stampChord';}
    if(result.message)host.showToast(result.message);
    return 'woodKnock';
  };
  const summaryOffset=rep?.loot.length?Math.max(192,110+Math.ceil(rep.loot.length/2)*69):158;
  const sheetH=rep?(host.expeditionPage===0?summaryOffset+205:522):260;
  const box=host.drawModalSheet(c,w,h,sheetH,rep?rep.townName+' · 探险手记':'外镇探险手记','close_exp_modal',close);
  const left=box.x+16,inner=box.w-32,bottom=box.y+box.h-57;
  if(!rep){
    paintText(c,'背上帆布包，到镇里走一趟。',left,box.y+90,16,'#354b37','left',500);
    host.drawBtn(c,'exp_start_first','出发 · '+cost+' 体力',{x:left,y:bottom,w:inner,h:45},'primary','day',explore,16);
    return;
  }
  const page=host.expeditionPage;
  const noteWidth=inner-4;
  const textLines=wrapChineseLines(c,rep.storyText,noteWidth,16);
  if(rep.toolBonusLine)textLines.push('',...wrapChineseLines(c,rep.toolBonusLine,noteWidth,16));
  const linesPerPage=Math.max(1,Math.floor((bottom-(box.y+141)-56)/23));
  const pages=Math.max(1,Math.ceil(textLines.length/linesPerPage));
  const title=rep.title;
  if(page===0){
    paintText(c,CAT_PROFILES[rep.catId].name+'带回来的',left,box.y+73,19,'#284b38','left',700);
    const col=inner/2;
    rep.loot.forEach((item,i)=>{
      const row=Math.floor(i/2),cx=left+i%2*col,cy=box.y+96+row*69;
      printSpecimen(host,c,item.itemId,{x:cx+3,y:cy,w:col-8,h:40});
      paintText(c,ITEMS_CATALOG[item.itemId]?.name+' ×'+item.qty,cx+col/2,cy+50,14,'#524231','center',600);
    });
    if(!rep.loot.length)paintText(c,'帆布包装满了，收获已折成喵币。',left,box.y+119,15,'#665644','left',500);
    const sumY=box.y+summaryOffset;
    c.fillStyle='#cab697';c.fillRect(left,sumY-13,inner,1);
    paintText(c,'喵币 +'+rep.coinsGained+'    彩纸 +'+rep.paperGained,left,sumY+6,16,'#344c39','left',650);
    paintText(c,'用掉 '+rep.staminaSpent+' 体力，还剩 '+world.stamina+' / '+host.engine.getMaxStamina(),left,sumY+33,14,'#62533f','left',500);
    paintText(c,(rep.isNewStory?'新见闻':'旧地重游')+' · '+rep.moodTag,left,bottom-89,14,'#856248','left',600);
    host.drawBtn(c,'exp_read_story',title+'  ›',{x:left,y:bottom-70,w:inner,h:46},'secondary','day',()=>{
      host.setExpeditionPage(1);return 'paperTap';
    },15);
  }else{
    paintText(c,'见闻 '+world.discoveredStories.length+' / 24  ·  '+rep.moodTag,left,box.y+71,14,'#785f45','left',500);
    paintText(c,title,left,box.y+104,17,'#284b38','left',700);
    textLines.slice((page-1)*linesPerPage,page*linesPerPage).forEach((line,i)=>{
      paintText(c,line,left,box.y+141+i*23,16,'#4f4133','left',500);
    });
    host.drawBtn(c,'exp_story_next',page<pages?'继续翻页':'合上见闻',{x:left,y:bottom-55,w:inner,h:44},'ghost','day',()=>{
      host.setExpeditionPage(page<pages?page+1:0);return 'paperTap';
    },15);
  }
  const half=(inner-8)/2;
  host.drawBtn(c,'exp_done_btn','回到镇上',{x:left,y:bottom,w:half,h:45},'accent_green','day',()=>{close();return 'paperTap';},15);
  host.drawBtn(c,'exp_again_btn','再探 · '+cost+' 体力',{x:left+half+8,y:bottom,w:half,h:45},'secondary','day',explore,15);
}

// ==================== 8. 十二动物街坊深度交谈录（闲聊秘方 · 投喂好感 · 专属委托 · 串门伴手礼） ====================

export function renderNpcModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number, nowMs: number): void {
  if (host.npcModalTab === 'chat') return renderNeighborChat(host,c,w,h,nowMs);
  if (host.npcModalTab === 'gift') return renderNeighborGift(host,c,w,h,nowMs);
  if(host.npcModalTab==='lv2' || host.npcModalTab==='lv3') return renderNeighborKeepsake(host,c,w,h,host.npcModalTab);
  renderNeighborErrand(host,c,w,h);
}

// ==================== 9. 六镇十二位动物街坊全名录 ====================

export function renderNpcDirectoryModal(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number): void {
  const befriendedCount = ALL_NPC_IDS.filter((id) => host.engine.getNpcBond(id).affinity >= 25).length;
  const box=host.drawModalSheet(c,w,h,555,'街坊名录','close_npc_dir_modal',()=>host.closeToCourtyard());
  const town=WORLD_TOWNS_MAP[host.npcDirPage]??WORLD_TOWNS_MAP[0];
  const left=box.x+14, inner=box.w-28, right=left+inner;
  const tabY=box.y+box.h-104;
  const image=host.townArt(town.id);
  const imageTop=box.y+59, imageH=Math.min(82,Math.max(44,box.h-460));
  if(image){
    const scale=Math.max(inner/image.width,imageH/image.height);
    const sw=inner/scale,sh=imageH/scale;
    c.drawImage(image,(image.width-sw)/2,(image.height-sh)*.46,sw,sh,left,imageTop,inner,imageH);
  }
  const townY=imageTop+imageH+19;
  paintText(c,town.name,left,townY,19,'#244936','left',700);
  paintText(c,'已熟络 '+befriendedCount+' / 12',right,townY,13,'#6a5942','right',500);
  const top=townY+16,rowH=(tabY-top-8)/2;
  TOWN_NPCS_BY_ID[town.id].forEach((spec,i)=>{
    const y=top+i*rowH;
    c.fillStyle='#d5c2a2';c.fillRect(left,y,inner,1);
    host.brush.drawNpcHead(c,spec.id,left+25,y+29,49);
    paintText(c,spec.name,left+57,y+19,17,'#294a36','left',700);
    const affinity=host.engine.getNpcBond(spec.id).affinity;
    paintText(c,spec.title+' · '+host.engine.getNpcTierLabel(affinity)+' '+affinity,left+57,y+40,13,'#655741','left',500);
    host.drawBtn(c,'npc_dir_visit_'+spec.id,'拜访',{x:right-56,y:y+5,w:56,h:44},'secondary','day',()=>{
      host.closeToScenicTown(town.id);host.openNpcModal(spec.id);return 'paperTap';
    },14);
    paintText(c,spec.personalityTag,left,y+65,13,'#73624e','left',500);
    const favorites=spec.favoriteItems.map(id=>ITEMS_CATALOG[id].name);
    // 每行两件，完整保留食物名，换行时无需把上下两行拼起来读。
    favorites.forEach((name,j)=>{
      const row=Math.floor(j/2), col=j%2;
      if(j===0)paintText(c,'喜好',left,y+88,13,'#73624e','left',500);
      paintText(c,name,left+34+col*(inner-34)/2,y+88+row*19,14,'#473c30','left',500);
    });
  });
  const tw=(inner-12)/3;
  WORLD_TOWNS_MAP.forEach((t,i)=>host.drawBtn(c,'npc_dir_town_'+t.id,t.name,
    {x:left+i%3*(tw+6),y:tabY+Math.floor(i/3)*48,w:tw,h:44},t.id===town.id?'accent_green':'ghost','day',()=>{
      host.setNpcDirPage(i);return 'paperTap';
    },14));
}

// ==================== 10. 简洁手账气象卡弹窗（现实 6 时段 ＋ 杭州实时天气） ====================

export function renderWeatherModal(
  host: WorldHostContext,
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number,
  forecast: boolean,
  turnPage: () => void
): void {
  const engine=host.engine;
  const clock=engine.getEffectiveClockParts(nowMs), weather=engine.getWeatherSnapshot();
  const period=getPeriodMeta(engine.getCurrentTimePeriod(nowMs));
  const ferry=engine.getIslandForecast(), bonuses=engine.getWeatherEcoBonuses(nowMs);
  const nightSky=weather.hourly.find(p=>p.hour>=19)?.kind??weather.kind;
  const meteor=meteorForecast(clock.dayKey,nightSky,engine.meteorPreview);
  const notes=bonuses.items.map(item=>{
    if(item.id==='rain_fishing')return '雨天钓稀有河鲜的几率 +'+bonuses.fishingRareBonusPct+'%。';
    if(item.id==='rain_umbrella')return '带油布小伞探险，多收 '+bonuses.umbrellaRainPaperBonus+' 张彩纸。';
    if(item.id==='night_forage')return '夜里探险，更容易找到肥松茸和星露蜜露。';
    return item.detail+'。';
  });
  if(meteor)notes.push('今晚有流星雨，可以回小院许愿。');
  const left=20,inner=w-left*2;
  const lines=notes.flatMap(note=>wrapChineseLines(c,note,inner,15));
  const sheetH=forecast?345:235+lines.length*22;
  const y=h-sheetH, btnY=h-59;
  host.brush.drawBadge(c,{x:5,y,w:w-10,h:sheetH+6},{
    materialIdx:6,tint:'#fbf2df',tintAlpha:.97,edgeHex:'#b49a73',
    stitchHex:'rgba(139,105,71,.4)',radius:9,cutCorner:true,shadow:false
  });
  const source=weather.source==='live'?'杭州实况':weather.source==='override'?'天气预览':'离线推算';
  paintText(c,period.label+' · 北京时间 '+clock.timeText,left,y+24,14,'#65543e','left',500);
  paintText(c,source,w-left,y+24,13,'#65543e','right',500);
  paintText(c,weather.city+' · '+weather.conditionLabel,left,y+63,24,'#284b38','left',700);
  paintText(c,Math.round(weather.tempC)+'°C',w-left,y+63,25,'#a14d32','right',700);
  c.fillStyle='#cdb99b';c.fillRect(left,y+86,inner,1);
  if(forecast){
    paintText(c,'未来六小时',left,y+109,16,'#294b38','left',700);
    paintText(c,'体感 '+Math.round(weather.apparentTempC)+'° · 湿度 '+weather.humidityPct+'%',w-left,y+109,13,'#695b47','right',500);
    const col=inner/3;
    weather.hourly.slice(0,6).forEach((point,i)=>{
      const x=left+(i%3+.5)*col,top=y+137+Math.floor(i/3)*68;
      paintText(c,point.label,x,top,14,'#75644d','center',500);
      paintText(c,point.conditionLabel+' '+Math.round(point.tempC)+'°',x,top+23,14,'#284b38','center',650);
    });
  }else{
    paintText(c,ferry.islandName+' · '+(ferry.open?ferry.tideLabel+'正在登船':'退潮歇航'),left,y+111,17,'#284b38','left',700);
    paintText(c,'下一班船  '+ferry.nextDeparture,left,y+137,16,'#544631','left',500);
    lines.forEach((line,i)=>paintText(c,line,left,y+171+i*22,15,'#405341','left',500));
  }
  const bw=(w-40)/3;
  host.drawBtn(c,'weather_turn_page',forecast?'看渡船':'六小时预报',{x:14,y:btnY,w:bw,h:45},'secondary','day',()=>{turnPage();return 'paperTap';},14);
  host.drawBtn(c,'weather_refresh_btn','刷新天气',{x:20+bw,y:btnY,w:bw,h:45},'ghost','day',()=>{host.refreshWeather();return 'lanternChime';},14);
  host.drawBtn(c,'close_weather_modal','收好手账',{x:26+2*bw,y:btnY,w:bw,h:45},'accent_green','day',()=>{host.closeWeatherModal();return 'paperTap';},14);
}
