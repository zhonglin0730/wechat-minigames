import { ITEMS_CATALOG } from '../content/open-world.ts';
import { ISLANDS } from '../core/islands.ts';
import type { SliceAssetKey } from '../platform/assets.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';

export const islandArt = {
  island_coral: { asset: 'islandCoralDiorama', crop: [.80,.42], fish: [.27,.71], note: [.70,.25] },
  island_lotus: { asset: 'islandLotusDiorama', crop: [.68,.62], fish: [.34,.40], note: [.69,.25] },
  island_onsen: { asset: 'islandOnsenDiorama', crop: [.34,.60], fish: [.63,.49], note: [.74,.29] },
} satisfies Record<keyof typeof ISLANDS, { asset: SliceAssetKey; crop: number[]; fish: number[]; note: number[] }>;

export function renderPier(
  host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  onClose: () => void, enter: () => void, openLog: () => void,
) {
  const f = host.engine.getIslandForecast();
  const canEarnTicket = !f.active && f.visitsLeft > 0 && host.ferryAdsSupported && host.engine.canOfferAd('island_ticket').available;
  const canUseBoat = f.speedboatAvailable && host.ferryAdsSupported && host.engine.canOfferAd('island_speedboat').available;
  const spareTicket = !f.active && f.visitsLeft > 0 && f.open && f.tickets > 0;
  const journalRow = (spareTicket || canEarnTicket || canUseBoat) ? 2 : 1;
  const box = host.drawModalSheet(c, w, h, journalRow === 2 ? 414 : 359, '晚风港 · 木栈码头', 'pier_close', onClose);
  const left = box.x + 16;
  const width = box.w - 32;
  const card = { x: left, y: box.y + 57, w: width, h: 108 };
  host.brush.drawBadge(c, card, { materialIdx: 4, tint: '#e5ead7', tintAlpha: .94, edgeHex: '#7d997e', radius: 10, cutCorner: true });
  paintText(c, '今日航线', left + 12, card.y + 20, 11, '#546755', 'left', 600);
  paintText(c, '街坊支线也赠船票', left + width - 12, card.y + 20, 10, '#63765f', 'right', 500);
  paintText(c, f.islandName, left + 12, card.y + 48, 22, '#233f35', 'left', 700);
  paintText(c, f.open ? f.tideLabel + ' · 正在登船' : '退潮 · 班船歇航', left + 12, card.y + 72, 13, '#994c32', 'left', 600);
  paintText(c, '下一班 ' + f.nextDeparture, left + 12, card.y + 91, 12, '#534b3f', 'left', 500);
  paintText(c, '07:00–10:59　12:00–16:59　19:00–23:59', left, box.y + 185, w < 350 ? 11 : 12, '#514a3f', 'left', 500);
  paintText(c, '船票 ' + f.tickets + ' 张  ·  今日余 ' + f.visitsLeft + ' 趟  ·  喵币 ' + host.engine.state.world.coins, left, box.y + 208, 12, '#233f35', 'left', 650);
  const half = (width - 8) / 2;
  const action = (id: string, label: string, row: number, col: number | null, run: () => void, primary = false) => {
    host.drawBtn(c, id, label, { x: col === 1 ? left + half + 8 : left, y: box.y + 226 + row * 55, w: col === null ? width : half, h: 46 },
      primary ? 'primary' : 'secondary', 'day', () => { run(); return 'paperTap'; }, w < 350 ? 11.5 : 13);
  };
  const finish = (r: { ok: boolean; message?: string }) => {
    if (r.ok) host.save();
    if (r.message) host.showToast(r.message);
  };
  if (f.active) {
    action('pier_board', '回到' + ISLANDS[f.active.islandId].name, 0, null, enter, true);
  } else if (f.visitsLeft > 0 && f.open && f.tickets > 0) {
    action('pier_board', '检票登船', 0, null, () => {
      const r = host.engine.boardIsland();
      if (r.ok) enter();
      finish(r);
    }, true);
  } else if (f.visitsLeft > 0) {
    const buy = (f.open ? '买船票 · ' : '为下班备票 · ') + f.price + ' 喵币';
    action('pier_buy_ticket', buy, 0, null, () => finish(host.engine.buyIslandTicket()), f.open);
  } else {
    paintText(c, '今天的两趟都走过了，明早再来。', left, box.y + 250, 13, '#6a5a47', 'left', 500);
  }
  if (!f.active && f.visitsLeft > 0) {
    if (spareTicket) {
      action('pier_buy_ticket', '备张船票 · ' + f.price + ' 币', 1, 0, () => finish(host.engine.buyIslandTicket()));
    }
    if (canEarnTicket) {
      const column = canUseBoat ? 0 : spareTicket ? 1 : null;
      action('pier_ad_ticket', '看视频领顺风票', 1, column, () => host.triggerRewardedAd('island_ticket'));
    }
    if (canUseBoat) {
      action('pier_ad_speedboat', '看视频借快艇', 1, canEarnTicket ? 1 : null,
        () => host.triggerRewardedAd('island_speedboat', () => { if (host.engine.state.world.islands?.active) enter(); }));
    }
  }
  action('pier_journal', '离岛见闻', journalRow, f.parcelCount ? 0 : null, openLog);
  if (f.parcelCount) action('pier_parcel', '取寄存 · ' + f.parcelCount, journalRow, 1, () => finish(host.engine.collectIslandParcel()));
}

export function renderIslandLog(
  host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  page: number, setPage: (page: number) => void, close: () => void,
) {
  const ids = host.engine.state.world.islands?.stories ?? [];
  const box = host.drawModalSheet(c, w, h, 314, '离岛见闻', 'pier_log_close', close);
  if (!ids.length) {
    paintText(c, '第一次靠岸后，去岛上走一走。', box.x + 16, box.y + 100, 14, '#5d5549','left',500);
    return;
  }
  const idx = Math.min(page, ids.length - 1);
  const story = ISLANDS[ids[idx]];
  paintText(c,story.storyTitle,box.x+16,box.y+76,17,'#234a3c','left',700);
  const lines = wrapChineseLines(c,story.storyText,box.w-36,13);
  lines.forEach((line,i)=>paintText(c,line,box.x+18,box.y+109+i*21,13,'#594f40','left',500));
  if (ids[idx] === 'island_onsen' && host.engine.state.world.islands?.onsenPawStamp) {
    host.brush.drawPawStamp(c,box.x+box.w-54,box.y+210,.65);
    paintText(c,'小橘的湿爪印',box.x+box.w-16,box.y+239,11,'#4c726b','right');
  }
  if (ids[idx] === 'island_lotus' && host.engine.state.world.islands?.lotusChorusStamp) {
    const x = box.x + box.w - 55, y = box.y + 202;
    c.save();
    c.translate(x,y);
    c.rotate(-.12);
    c.scale(1,.74);
    c.strokeStyle = '#537653';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0,0);
    c.arc(0,0,22,.62,Math.PI * 2 + .32);
    c.closePath();
    c.stroke();
    for (const angle of [-2.4,-1.2,1.5,2.6]) {
      c.beginPath();
      c.moveTo(0,0);
      c.lineTo(16 * Math.cos(angle),16 * Math.sin(angle));
      c.stroke();
    }
    c.restore();
    paintText(c,'荷叶合唱印',box.x+box.w-16,box.y+239,11,'#476744','right');
  }
  if (ids[idx] === 'island_coral' && host.engine.state.world.islands?.coralClawStamp) {
    const x = box.x + box.w - 55, y = box.y + 202;
    c.save();
    c.translate(x,y);
    c.rotate(-.15);
    c.strokeStyle = '#ad5a42';
    c.fillStyle = '#ad5a42';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0,0,20,0,Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(-6,10);
    c.bezierCurveTo(-16,5,-14,-6,-8,-12);
    c.lineTo(-3,-3);
    c.lineTo(8,-13);
    c.bezierCurveTo(12,-2,7,6,0,7);
    c.lineTo(-1,12);
    c.closePath();
    c.fill();
    c.restore();
    paintText(c,'蟹钳瓜印',box.x+box.w-16,box.y+239,11,'#914f3c','right');
  }
  if (ids.length > 1) host.drawBtn(c,'pier_log_next','下一篇 · '+(idx+1)+'/'+ids.length,
    {x:box.x+16,y:box.y+box.h-58,w:box.w-32,h:44},'secondary','day',()=>{
      setPage((idx+1)%ids.length); return 'paperTap';
    });
}

export function renderIslandShore(
  host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number, topInset: number,
  stage: {drawX:number;drawY:number;drawW:number;drawH:number},
  storyOpen: boolean, setStoryOpen: (open: boolean) => void, back: () => void, openActivity: () => void,
) {
  const visit = host.engine.state.world.islands?.active;
  if (!visit) { back(); return; }
  const info = ISLANDS[visit.islandId];
  const art = islandArt[visit.islandId];
  const pad = 14;
  const top = Math.max(14, topInset);
  const plaque = { x: pad, y: top, w: Math.min(176,w-2*pad), h: 54 };
  host.brush.drawBadge(c, plaque, {materialIdx:6,tint:'#fbf3df',tintAlpha:.94,edgeHex:'#998567',radius:10,cutCorner:true});
  paintText(c,info.name,pad+12,top+18,17,'#214536','left',700);
  const found = Number(visit.specialty) + Number(visit.fish) + Number(visit.story);
  paintText(c,'靠岸手记 · '+found+' / 3',pad+12,top+38,11,'#655943','left',500);
  if (storyOpen) {
    const box = host.drawModalSheet(c,w,h,258,info.storyTitle,'island_story_close',()=>setStoryOpen(false));
    wrapChineseLines(c,info.storyText,box.w-36,13).forEach((line,i)=>{
      paintText(c,line,box.x+18,box.y+81+i*22,13,'#514939','left',500);
    });
    return;
  }
  type Find = 'specialty'|'fish'|'story';
  const spots: Array<{kind:Find;anchor:number[];label:string}> = [
    {kind:'specialty',anchor:art.crop,label:ITEMS_CATALOG[info.specialtyId].name},
    {kind:'fish',anchor:art.fish,label:visit.fish ? ITEMS_CATALOG[info.fishId].name : '水面鱼影'},
    {kind:'story',anchor:art.note,label:'岛上见闻'},
  ];
  const occupied: Array<{ x:number;y:number;w:number;h:number }> = [];
  for (const spot of spots) {
    const width = Math.max(72,spot.label.length*12+24);
    const x = Math.max(pad,Math.min(w-pad-width,stage.drawX+stage.drawW*spot.anchor[0]-width/2));
    let y = Math.max(top+74,Math.min(h-141,stage.drawY+stage.drawH*spot.anchor[1]-22));
    while (occupied.some(r=> x < r.x+r.w+5 && x+width+5 > r.x && y < r.y+r.h+5 && y+49 > r.y)) y+=50;
    occupied.push({x,y,w:width,h:44});
    const name = (visit[spot.kind] ? '✓ ' : '') + spot.label;
    const pill = { x, y:y+7, w:width, h:30 };
    host.brush.drawBadge(c,pill,{ materialIdx:6,tint:visit[spot.kind]?'#dce6d2':'#fff2d5',tintAlpha:.93,edgeHex:'#94794e',radius:14 });
    paintText(c,name,x+width/2,y+22,11.5,'#254435','center',650);
    host.registerBtn({id:'island_'+spot.kind,label:name,rect:{x,y,w:width,h:44},run:()=>{
      if (!visit[spot.kind]) {
        const r = host.engine.collectIslandFind(spot.kind);
        if (r.ok) host.save();
        if (r.message && spot.kind !== 'story') host.showToast(r.message);
      }
      if (spot.kind === 'story' && visit.story) setStoryOpen(true);
      return 'ripple';
    }});
  }
  const [activityId, activityLabel] = {
    island_onsen: ['island_orange_float','陪小橘漂暖橘'],
    island_lotus: ['island_frog_chorus','给蛙合唱接一拍'],
    island_coral: ['island_melon_knock','跟小螃蟹敲瓜'],
  }[visit.islandId];
  const half = (w - 2*pad - 8) / 2;
  host.drawBtn(c,activityId,activityLabel,{x:pad,y:h-62,w:half,h:46},
    'accent_green','day',()=>{openActivity(); return 'ripple';},13);
  host.drawBtn(c,'island_return','随船回晚风港',{x:pad+half+8,y:h-62,w:half,h:46},'secondary','day',()=>{
    const r = host.engine.leaveIsland();
    if (r.ok) { host.save(); back(); }
    if (r.message) host.showToast(r.message);
    return 'woodKnock';
  },13);
}
