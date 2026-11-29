import { NPC_RESIDENTS_CATALOG, type NpcId } from '../content/npcs.ts';
import { ITEMS_CATALOG } from '../content/open-world.ts';
import { getBeijingClockParts, resolveRealTimePeriod, type WeatherKind } from './weather.ts';
import type { DestinationTownId, SaveState } from './types.ts';

interface TownPromise {
  town: string;
  host: NpcId;
  gift: string;
  item: string;
  meeting: string;
  letter: string;
  welcome: string;
}

export const ROAM_TOWNS: Record<DestinationTownId, TownPromise> = {
  riverbend: { town: '河湾镇', host: 'npc_otter', gift: '渡口木箱', item: 'river_shrimp', meeting: '阿噗说，晴羽缝的篷布连小雨都钻不进。你看，他正借我的尾巴量布呢！', letter: '阿噗把手伸进河里，真的捞起一把青虾。他在渡口给你留了只木箱。', welcome: '绳结还认得吧？小橘帮我打的。掀开看看，河虾正鲜。' },
  wheatfield: { town: '麦穗镇', host: 'npc_rabbit', gift: '风车余温面包篮', item: 'dish_honey_toast', meeting: '麦朵让我听烤炉，听见脆皮裂开的声音就叫她。', letter: '麦朵教我敲面包底听响声。敲得最响的那只，她装进篮子，放在风车下等你。', welcome: '我用布把篮子裹了两层，你摸摸底，麦饼还有余温。' },
  bambooshade: { town: '竹影镇', host: 'npc_panda', gift: '竹叶冷泡茶匣', item: 'spring_bamboo', meeting: '青团说这壶茶得等竹影挪过杯沿才能喝。你坐一会儿？', letter: '青团把茶匣用细竹叶扎起来了。我在结上留了个爪印，你去茶铺就认得。', welcome: '爪印朝上，轻轻解开。最嫩的笋尖在第二层。' },
  mistsong: { town: '雾松镇', host: 'npc_fox', gift: '松林小提灯纸盒', item: 'night_matsutake', meeting: '轻点儿，灯影正找哪一朵松茸会发光。你看树根那儿！', letter: '灯影让我挑了一朵会发光的松茸。她把它藏在小提灯纸盒里，说是专给你的。', welcome: '用手挡一挡光，盒缝是不是亮了？它在等你呢。' },
  breezeport: { town: '晚风港', host: 'npc_raccoon', gift: '海风旧铁盒', item: 'sea_bream', meeting: '铜铃让我按着铁盒盖，海风老想替我们打开它。', letter: '铜铃说旧铁盒才盖得住海味。他把一份海产和几枚喵币都留给你了。', welcome: '别被这锈盖子骗了，里面的海鲷可是今天靠岸的。' },
  starhill: { town: '星坡镇', host: 'npc_deer', gift: '天文台星图木匣', item: 'wild_honey', meeting: '星枝说星图缺了一颗星，我在找掉到草里的蜜滴。', letter: '星枝用一小罐野蜜压住星图，把它们一起装进木匣。去天文台，报我的名字。', welcome: '来得正好。蜜罐盖上这颗星，是小橘照着星图画的。' },
};

export interface RoamCard {
  id: string;
  townId: DestinationTownId;
  weather: WeatherKind;
  food: string | null;
  receivedAtMs: number;
  read: boolean;
  claimed: boolean;
  parcelQty: number;
}

export interface RoamingState {
  seenAtMs: number;
  periodKey: string;
  serial: number;
  food: string | null;
  active: { card: RoamCard; startsAt: number; endsAt: number; met: boolean } | null;
  cards: RoamCard[];
}

const MINUTE = 60_000;
const TOWNS = Object.keys(ROAM_TOWNS) as DestinationTownId[];
const WEATHER_TOWN: Record<WeatherKind, DestinationTownId> = {
  clear: 'starhill', cloudy: 'wheatfield', fog: 'mistsong', rain: 'riverbend', snow: 'bambooshade',
};
const SPECIALTIES: Record<DestinationTownId, string> = {
  riverbend: 'golden_koi', wheatfield: 'dish_chestnut_honey_tart', bambooshade: 'dish_tea_bamboo_rice',
  mistsong: 'dish_matsutake_steam', breezeport: 'dish_salt_sea_bream', starhill: 'dish_honey_milk_tea',
};

export function roamGiftItem(card: RoamCard): string {
  return card.food ? SPECIALTIES[card.townId] : ROAM_TOWNS[card.townId].item;
}

function periodKey(now: number) {
  const clock = getBeijingClockParts(now);
  return clock.dayKey + resolveRealTimePeriod(clock.hour);
}

export function newRoamingState(now: number): RoamingState {
  return { seenAtMs: now, periodKey: periodKey(now), serial: 0, food: null, active: null, cards: [] };
}

export function getRoamingArchive(state: SaveState): readonly RoamCard[] {
  return state.roaming?.cards ?? [];
}

function chooseTown(s: RoamingState, weather: WeatherKind): DestinationTownId {
  if (!s.serial) return 'riverbend';
  const candidates = [...TOWNS, WEATHER_TOWN[weather], WEATHER_TOWN[weather]];
  if (s.food) {
    for (const town of TOWNS) {
      if (NPC_RESIDENTS_CATALOG[ROAM_TOWNS[town].host].favoriteItems.includes(s.food)) {
        candidates.push(town, town, town, town);
      }
    }
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

// 每次离线至多补一趟，短笺和归家按实际出门时间结算。时钟回退不会重开旧行程。
export function updateRoaming(state: SaveState, now: number, weather: WeatherKind, resumed = false): boolean {
  if (!state.roaming) {
    state.roaming = newRoamingState(now);
    return true;
  }
  const s = state.roaming;
  if (now < s.seenAtMs) return false;
  const period = periodKey(now);
  const elapsed = now - s.seenAtMs;
  const wasAway = !!s.active;
  let changed = false;
  if (!wasAway && !state.activeTrip && !(state.activeVisit && !state.activeVisit.completed) && (elapsed >= 15 * MINUTE || period !== s.periodKey)) {
    const startsAt = elapsed >= 15 * MINUTE ? s.seenAtMs + 15 * MINUTE : now;
    const townId = chooseTown(s, weather);
    const card: RoamCard = {
      id: 'walk-' + ++s.serial, townId, weather, food: s.food, read: false, claimed: false,
      receivedAtMs: startsAt + (15 + s.serial % 16) * MINUTE, parcelQty: 0,
    };
    s.active = { card, startsAt, endsAt: startsAt + 120 * MINUTE, met: false };
    s.food = null;
    changed = true;
  }
  const walk = s.active;
  if (walk) {
    if (resumed && wasAway) walk.card.receivedAtMs = Math.min(walk.card.receivedAtMs, now);
    if (now >= walk.card.receivedAtMs && !s.cards.some(card => card.id === walk.card.id)) {
      s.cards.push({ ...walk.card });
      changed = true;
    }
    if (now >= walk.endsAt) {
      s.active = null;
      changed = true;
    }
  }
  if (changed || elapsed >= 5 * MINUTE || period !== s.periodKey) {
    s.seenAtMs = now;
    s.periodKey = period;
    return true;
  }
  return false;
}

export function packRoamDish(state: SaveState, id: string): boolean {
  const s = state.roaming;
  const bag = state.world.inventory;
  if (!s || ITEMS_CATALOG[id]?.category !== 'dish' || !(bag[id] > 0)) return false;
  if (--bag[id] === 0) delete bag[id];
  if (s.food) bag[s.food] = (bag[s.food] ?? 0) + 1;
  s.food = id;
  return true;
}

export function readRoamPostcard(card: RoamCard): string {
  const town = ROAM_TOWNS[card.townId];
  const food = card.food ? `你做的${ITEMS_CATALOG[card.food].name}好香，我跟${NPC_RESIDENTS_CATALOG[town.host].name}分着吃了。` : '';
  return `${town.letter}${food} ——小橘`;
}

export function claimRoamGift(state: SaveState, id: string, host: NpcId, put: (item: string, n: number) => number): string {
  const card = state.roaming?.cards.find(c => c.id === id);
  if (!card || ROAM_TOWNS[card.townId].host !== host) return '';
  const firstClaim = !card.claimed;
  const coins = card.townId === 'breezeport';
  const money = card.food ? 15 : 10;
  if (firstClaim) {
    card.claimed = true;
    card.parcelQty = card.food ? 2 : 1;
    if (coins) state.world.coins += money;
    else state.paperBalance += money;
    const bond = state.world.npcs[host];
    bond.affinity = Math.min(100, bond.affinity + 4);
  }
  const itemId = roamGiftItem(card);
  const added = card.parcelQty ? put(itemId, card.parcelQty) : 0;
  card.parcelQty -= added;
  const item = ITEMS_CATALOG[itemId].name;
  const payment = firstClaim ? ` · ${coins ? '喵币' : '彩纸'} +${money} · 好感 +4` : '';
  return (added ? `${item} ×${added}` : '箱子已收好') + payment +
    (card.parcelQty ? `（${item} ×${card.parcelQty} 暂寄在街坊家）` : '');
}
