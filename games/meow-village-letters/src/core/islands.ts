import type { BeijingClockParts, WeatherSnapshot } from './weather.ts';

export const ISLANDS = {
  island_coral: {
    name: '珊瑚蜜瓜岛', specialtyId: 'island_coral_melon', fishId: 'island_coral_wrasse',
    storyTitle: '咚咚响应的瓜', storyText: '一只小螃蟹急匆匆从瓜叶下探出钳子。你顺着它敲壳的声音轻拍瓜皮，两边一来一回，整片瓜田像在对暗号。',
  },
  island_lotus: {
    name: '荷塘青蛙岛', specialtyId: 'island_lotus_seed', fishId: 'island_lotus_perch',
    storyTitle: '荷叶上的雨点谱', storyText: '远处先响一声，再响两声。船主把桨放下，你才听清一群青蛙正在不同的荷叶底下，跟着滴落的雨珠接唱。',
  },
  island_onsen: {
    name: '温泉暖橘岛', specialtyId: 'island_onsen_orange', fishId: 'island_onsen_char',
    storyTitle: '暖泉中的一圈橘皮', storyText: '冷风把半圈橘皮吹进泉眼。它裹着热雾慢慢转了一圈，停在一排小石头旁。原来岛上的猫每天都来这里暖爪。',
  },
} as const;

export type IslandId = keyof typeof ISLANDS;
export type IslandFind = 'specialty' | 'fish' | 'story';
export type IslandVisit = Record<IslandFind, boolean> & {id: string; dayKey: string; islandId: IslandId};
export interface IslandState {
  tickets: number;
  day: {key: string; islandId: IslandId; visits: number; usedSpeedboat: boolean} | null;
  active: IslandVisit | null;
  reserved: IslandVisit | null;
  stories: IslandId[];
  onsenPawStamp?: boolean;
  lotusChorusStamp?: boolean;
  coralClawStamp?: boolean;
  parcel: Record<string, number>;
}

export const ISLAND_TICKET_PRICE = 40;
export const ISLAND_DAILY_LIMIT = 2;
export function newIslandState(completedQuests: readonly string[] = []): IslandState {
  return {tickets: new Set(completedQuests).size, day: null, active: null, reserved: null, stories: [], parcel: {}};
}

function chooseIsland(clock: BeijingClockParts, weather: WeatherSnapshot): IslandId {
  if (weather.kind === 'snow' || ((clock.hour < 7 || clock.hour >= 19) && weather.tempC <= 8)) return 'island_onsen';
  if (weather.kind === 'rain') return 'island_lotus';
  if (weather.kind === 'clear') return 'island_coral';
  const day = Math.floor(Date.parse(clock.dayKey + 'T00:00:00Z') / 86400000);
  return (day + (weather.kind === 'fog' ? 1 : 0)) % 2 === 0 ? 'island_coral' : 'island_lotus';
}

export function islandForecast(islands: IslandState, clock: BeijingClockParts, weather: WeatherSnapshot) {
  if (!islands.day || clock.dayKey > islands.day.key) {
    // 当天首次发布航线后，天气更新不会改写已经看过的预报。
    islands.day = {key: clock.dayKey, islandId: chooseIsland(clock, weather), visits: 0, usedSpeedboat: false};
  }
  const day = islands.day;
  const h = clock.hour;
  const tideLabel = h >= 7 && h < 11 ? '早潮' : h >= 12 && h < 17 ? '午潮' : h >= 19 ? '夜潮' : '退潮';
  const nextDeparture = h < 7 ? '今日 07:00' : h < 12 ? '今日 12:00' : h < 19 ? '今日 19:00' : '明日 07:00';
  const open = tideLabel !== '退潮' && clock.dayKey === day.key;
  const visitsLeft = clock.dayKey === day.key ? ISLAND_DAILY_LIMIT - day.visits : 0;
  return {dayKey: day.key, islandId: day.islandId, islandName: ISLANDS[day.islandId].name, tideLabel, open, nextDeparture,
    price: ISLAND_TICKET_PRICE, tickets: islands.tickets, visitsLeft, active: islands.active,
    speedboatAvailable: !open && visitsLeft > 0 && !day.usedSpeedboat && !islands.active && !islands.reserved,
    parcelCount: Object.values(islands.parcel).reduce((sum, n) => sum + n, 0)};
}

// 一旦扣票或成功看完快艇视频，先占当日航次，再把对应的行程交给玩家。
export function beginIslandVisit(islands: IslandState, speedboat: boolean): IslandVisit {
  const day = islands.day!;
  if (speedboat) day.usedSpeedboat = true;
  else islands.tickets--;
  day.visits++;
  return {id: day.key + '/' + day.visits, islandId: day.islandId, dayKey: day.key,
    specialty: false, fish: false, story: false};
}
