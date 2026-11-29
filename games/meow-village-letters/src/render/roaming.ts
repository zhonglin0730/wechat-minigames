import { NPC_RESIDENTS_CATALOG } from '../content/npcs.ts';
import { ITEMS_CATALOG } from '../content/open-world.ts';
import { packRoamDish, readRoamPostcard, roamGiftItem, ROAM_TOWNS, type RoamCard } from '../core/roaming.ts';
import type { Rect } from '../core/slice.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';

const LOCAL_FAVORS = {
  wheatfield: {
    title: '陪麦朵挑一只面包', question: '风车要送一篮面包给晴羽。麦朵敲了三只，让你挑一只刚烤透的。',
    choices: ['敲起来闷闷的', '底壳响得清脆', '表皮还软软的'], correct: 1,
    retry: '麦朵把它放回炉边：「再听一下，烤透的底壳轻轻一敲就响。」',
    thanks: '你们把脆壳那只包进了布巾。风车又转了一圈，正好赶上晴羽来取。',
  },
  bambooshade: {
    title: '帮青团挑冷泡茶叶', question: '青团想泡一壶清甜的茶送给竹沙。他摊开三片叶，只挑边缘回卷、有嫩香的。',
    choices: ['绷直的老叶', '焦黑的碎叶', '嫩香微卷的新叶'], correct: 2,
    retry: '青团捻了捻叶尖：「借你闻闻，晒焦了有苦味，太老了就没有嫩香。」',
    thanks: '你把新叶放进竹筒。青团注满清水，给竹沙的那杯贴了张小小的绿签。',
  },
  breezeport: {
    title: '替铜铃收好海货', question: '下一班船要带走一筐鲜鱼。铜铃指指甲板：「今天浪大，你挑个东西，既能沥水又能拴牢。」',
    choices: ['有绳眼的竹鱼篓', '敞口浅木盘', '封死盖的油罐'], correct: 0,
    retry: '浪花淋湿甲板。铜铃说：「水得流出去，筐还得能拴在栏边。」',
    thanks: '你扶住鱼篓，铜铃把绳子穿进篓眼。船头一晃，海货稳稳留在原处。',
  },
} as const;

export interface RoamFavor {
  playing: boolean;
  choice: number | null;
}

export function renderRationShelf(host: WorldHostContext, c: CanvasRenderingContext2D, box: Rect): void {
  const state = host.engine.state;
  const stored = state.roaming?.food;
  const heading = stored ? `已包好：${ITEMS_CATALOG[stored].name}` : '篮子空着，小橘也会自己去散步。';
  paintText(c, heading, box.x + 16, box.y + 127, 13, '#63462e', 'left', 600);
  const dishes = Object.keys(state.world.inventory).filter(id => ITEMS_CATALOG[id]?.category === 'dish' && state.world.inventory[id] > 0);
  const perPage = 4;
  const page = Math.min(host.cookPage, Math.max(0, Math.ceil(dishes.length / perPage) - 1));
  if (!dishes.length) {
    paintText(c, '在铁锅煮一份料理，就能留在这格干粮篮里。', box.x + 16, box.y + 172, 11, '#756146', 'left');
  }
  dishes.slice(page * perPage, (page + 1) * perPage).forEach((id, index) => {
    host.drawBtn(c, 'roam_pack_' + id, '包一份' + ITEMS_CATALOG[id].name,
      { x: box.x + 16, y: box.y + 154 + index * 50, w: box.w - 32, h: 44 }, 'secondary', 'day', () => {
        if (packRoamDish(state, id)) { host.showToast('小橘下次出门会带上它。'); host.save(); }
        return 'paperTap';
      }, 12);
  });
  if (dishes.length > perPage) {
    host.drawBtn(c, 'roam_food_page', '翻看其他料理', { x: box.x + 16, y: box.y + 369, w: box.w - 32, h: 44 },
      'ghost', 'day', () => {host.setCookPage((page + 1) % Math.ceil(dishes.length / perPage)); return 'paperTap';}, 12);
  }
}

export function renderRoamMail(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  card: RoamCard | undefined, flip: (id: string) => void, close: () => void): void {
  const state = host.engine.state;
  const walk = state.roaming?.active;
  const town = card ? ROAM_TOWNS[card.townId] : walk ? ROAM_TOWNS[walk.card.townId] : null;
  const box = host.drawModalSheet(c, w, h, 356, card ? '小橘寄来的明信片' : '压在石头下的纸条', 'roam_close_note', close);
  const x = box.x + 20;
  const msg = card ? readRoamPostcard(card) : town ? `我去${town.town}逛一逛。饭点前后就回来！——小橘` : '小橘已经回到院子里了。';
  if (town) host.brush.drawNpcHead(c, town.host, x + 18, box.y + 84, 32);
  paintText(c, town?.town ?? '喵村小院', x + 42, box.y + 84, 14, '#415a49', 'left', 700);
  if (card) {
    const skies = { clear: '晴', cloudy: '多云', fog: '雾', rain: '雨', snow: '雪' };
    const posted = new Date(card.receivedAtMs + 8 * 3600000);
    paintText(c, `${posted.getUTCMonth() + 1}月${posted.getUTCDate()}日 · ${skies[card.weather]}`, box.x + box.w - 20, box.y + 84, 12, '#a34f36', 'right');
  }
  wrapChineseLines(c, msg, box.w - 40, 13).forEach((line, i) => paintText(c, line, x, box.y + 129 + i * 21, 13, '#463b32', 'left'));
  if (card && town) paintText(c, card.claimed ? '赴约回忆 · 礼物已收到' : `赴约：去${town.town}找${NPC_RESIDENTS_CATALOG[town.host].name}`, x, box.y + 238, 12, '#58734c', 'left', 600);
  const cards = state.roaming?.cards ?? [];
  if (cards.length > (card ? 1 : 0)) {
    host.drawBtn(c, 'roam_next_mail', card ? '翻一张明信片' : '打开信箱',
      { x: box.x + 16, y: box.y + box.h - 64, w: box.w - 32, h: 44 }, 'accent_green', 'day', () => {
        const index = card ? (cards.findIndex(c => c.id === card.id) + 1) % cards.length : cards.length - 1;
        flip(cards[index].id); return 'paperTap';
      }, 13);
  }
}

export function renderRoamPromise(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number,
  card: RoamCard, favor: RoamFavor, close: () => void, chat: () => void): void {
  const town = ROAM_TOWNS[card.townId];
  const npc = NPC_RESIDENTS_CATALOG[town.host];
  const local = card.townId === 'wheatfield' || card.townId === 'bambooshade' || card.townId === 'breezeport'
    ? LOCAL_FAVORS[card.townId] : undefined;
  if (local && favor.playing) {
    const box = host.drawModalSheet(c, w, h, 390, local.title, 'roam_close_help', () => { favor.playing = false; });
    const solved = favor.choice === local.correct;
    const message = solved ? local.thanks : favor.choice === null ? local.question : local.retry;
    host.brush.drawNpcHead(c, town.host, box.x + 42, box.y + 86, 50);
    paintText(c, npc.name, box.x + 76, box.y + 88, 14, '#315343', 'left', 700);
    wrapChineseLines(c, message, box.w - 40, 13).forEach((line, i) =>
      paintText(c, line, box.x + 20, box.y + 137 + i * 21, 13, '#54452e', 'left'));
    if (solved) {
      host.drawBtn(c, 'roam_finish_help', '跟' + npc.name + '道别', {x: box.x + 16, y: box.y + 315, w: box.w - 32, h: 48},
        'primary', 'day', () => {close(); return 'paperTap';}, 13);
    } else {
      local.choices.forEach((label, i) => host.drawBtn(c, 'roam_help_choice_' + i, label,
        {x: box.x + 16, y: box.y + 214 + i * 51, w: box.w - 32, h: 44},
        favor.choice === i ? 'secondary' : 'ghost', 'day', () => {
          favor.choice = i; return i === local.correct ? 'stampChord' : 'woodKnock';
        }, 13));
    }
    return;
  }
  const box = host.drawModalSheet(c, w, h, 390, town.gift, 'roam_close_promise', close);
  host.brush.drawNpcHead(c, town.host, box.x + 43, box.y + 86, 50);
  paintText(c, npc.name + '留给你的', box.x + 79, box.y + 86, 15, '#315343', 'left', 700);
  wrapChineseLines(c, town.welcome, box.w - 40, 14).forEach((line, i) =>
    paintText(c, line, box.x + 20, box.y + 145 + i * 22, 14, '#54452e', 'left'));
  if (!card.claimed || card.parcelQty) {
    host.drawBtn(c, 'roam_claim_gift', card.claimed ? '取回暂存的物产' : '打开' + town.gift,
      { x: box.x + 16, y: box.y + 221, w: box.w - 32, h: 48 }, 'primary', 'day', () => {
        host.showToast(host.engine.collectRoamGift(card.id, town.host)); host.save(); return 'stampChord';
      }, 14);
  } else {
    paintText(c, `已收到${ITEMS_CATALOG[roamGiftItem(card)].name} · 赴约回忆已收好`, box.x + 20, box.y + 244, 12, '#426a47', 'left', 600);
  }
  if (card.claimed && npc.minigameTheme) {
    const theme = npc.minigameTheme;
    const title = theme === 'riverbend_boat' ? '有空，帮阿噗排船货' : theme === 'mistsong_lantern' ? '帮灯影记一串灯' : '陪星枝看看星图';
    host.drawBtn(c, 'roam_optional_game', title, { x: box.x + 16, y: box.y + 280, w: box.w - 32, h: 44 },
      'accent_green', 'day', () => {host.openMinigameFromNpc(theme); return 'woodKnock';}, 12);
  } else if (card.claimed && local) {
    host.drawBtn(c, 'roam_optional_help', local.title, { x: box.x + 16, y: box.y + 280, w: box.w - 32, h: 44 },
      'accent_green', 'day', () => { favor.playing = true; favor.choice = null; return 'paperTap'; }, 12);
  }
  host.drawBtn(c, 'roam_chat', '和' + npc.name + '聊聊', { x: box.x + 16, y: box.y + 332, w: box.w - 32, h: 44 },
    'ghost', 'day', () => {chat(); return 'paperTap';}, 12);
}
