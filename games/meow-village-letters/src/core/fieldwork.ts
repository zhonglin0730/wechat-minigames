import { ITEMS_CATALOG } from '../content/open-world.ts';
import type { DestinationTownId, OpenWorldState, RealTimePeriod, WeatherKind } from './types.ts';

export const MEALS = {
  fishing: { item: 'dish_scallion_fish_soup', name: '钓手汤', effect: '接下来三竿，金色区间加宽' },
  breeze: { item: 'dish_tea_bamboo_rice', name: '清风茶', effect: '接下来三次探险少用两点体力' },
  lantern: { item: 'dish_matsutake_steam', name: '夜光炖菜', effect: '接下来三次探险更易找到稀货' },
  fortune: { item: 'dish_koi_banquet', name: '福气锅', effect: '接下来三份摊货售价提高两成' },
} as const;
export type MealBuff = keyof typeof MEALS;
export const mealKinds = Object.keys(MEALS) as MealBuff[];
export interface SpecimenRecord { best: number; count: number; donated: boolean }
export interface FieldworkState {
  records: Record<string, SpecimenRecord>;
  discoveries: string[];
  touches: Record<string, number>;
  buffs: Record<MealBuff, number>;
}
export function newFieldwork(): FieldworkState {
  return { records: {}, discoveries: [], touches: {}, buffs: { fishing: 0, breeze: 0, lantern: 0, fortune: 0 } };
}

const LENGTHS: Record<string, [number, number]> = {
  crucian_carp: [8, 37], river_shrimp: [3, 12], golden_koi: [24, 98], sea_bream: [17, 73], stream_trout: [14, 60],
  island_coral_wrasse: [16, 58], island_lotus_perch: [24, 82], island_onsen_char: [21, 67],
};
export const specimenIds = [...Object.keys(LENGTHS), 'wild_chestnut', 'night_matsutake', 'wild_honey',
  'star_berry', 'farm_egg', 'wheat_flour', 'otter_watch', 'tide_chest', 'island_coral_melon', 'island_lotus_seed', 'island_onsen_orange'];
export function specimenMeasure(itemId: string, value: number): string {
  return LENGTHS[itemId] ? value.toFixed(1) + ' 厘米' : '品相 ' + value + ' 分';
}
export function recordSpecimen(field: FieldworkState, itemId: string, seed: number, count = 1) {
  if (!specimenIds.includes(itemId) || count <= 0) return null;
  const range = LENGTHS[itemId];
  const value = range ? range[0] + (seed % ((range[1] - range[0]) * 10 + 1)) / 10 : 55 + seed % 46;
  const row = field.records[itemId] ??= { best: 0, count: 0, donated: false };
  const improved = value > row.best;
  row.best = Math.max(row.best, value);
  row.count += count;
  return { improved, value, label: specimenMeasure(itemId, value) };
}

const museumGifts = [
  { count: 3, name: '河贝标本框', caption: '三枚河贝排成一扇小窗。', paper: 12 },
  { count: 8, name: '六镇量鱼尺', caption: '木尺的背面刻满第一次捐赠的日期。', paper: 24 },
  { count: 13, name: '喵村博物壁柜', caption: '柜门上的铜牌记着六镇的风物。', paper: 48 },
];
export function donateSpecimen(world: OpenWorldState, itemId: string) {
  const row = world.fieldwork.records[itemId];
  if (!row || row.donated || !(world.inventory[itemId] > 0)) return { ok: false, paper: 0, message: row?.donated ? '这一页已经点亮了' : '带一件亲手找到的实物来吧' };
  if (--world.inventory[itemId] === 0) delete world.inventory[itemId];
  row.donated = true;
  const count = Object.values(world.fieldwork.records).filter((r) => r.donated).length;
  const gift = museumGifts.find((g) => g.count === count);
  return { ok: true, paper: gift?.paper ?? 0, message: gift ? '点亮第' + count + '页，获' + gift.name + '和彩纸×' + gift.paper : '已把' + ITEMS_CATALOG[itemId].name + '收入博物手账' };
}
export function listMuseumDisplays(world: OpenWorldState) {
  const field = world.fieldwork;
  const displays: Array<{ id: string; name: string; caption: string; kind: 'fish' | 'keepsake' }> = [];
  for (const [id, row] of Object.entries(field.records)) {
    if (LENGTHS[id]) displays.push({ id: 'specimen_' + id, name: ITEMS_CATALOG[id].name + '标本', caption: '个人纪录 · ' + specimenMeasure(id, row.best), kind: 'fish' });
  }
  const donated = Object.values(field.records).filter((r) => r.donated).length;
  for (const g of museumGifts.filter((v) => donated >= v.count)) displays.push({ id: 'museum_' + g.count, name: g.name, caption: g.caption, kind: 'keepsake' });
  for (const g of secretPrizes.filter((v) => field.discoveries.length >= v.count)) {
    displays.push({ id: 'field_' + g.count, name: g.gift, caption: '六镇秘密 · ' + g.title, kind: 'keepsake' });
  }
  return displays;
}

type SecretCondition = 'tap' | 'rain' | 'night' | 'knock';
export type Secret = [object: string, condition: SecretCondition, scene: string];
export const TOWN_SECRETS: Record<DestinationTownId, Secret[]> = {
  riverbend: [['芦花','tap','芦叶翻开，露出一只纸折的小渡船。'],['石墩','rain','小河蟹从湿漉漉的石缝里横着爬了出来。'],['缆绳','knock','绳结里叮的一声，掉下一枚旧船铃。']],
  wheatfield: [['风车','knock','风车转过三圈，一颗板栗滚进了你的手心。'],['草垛','tap','草影里藏着一枚麦穗编的小戒指。'],['石磨','night','磨盘边的萤火绕成一圈小月亮。']],
  bambooshade: [['竹节','knock','三声竹响引来一只歪着头的小雀。'],['茶篓','tap','篓底的茶叶下压着一张竹纹画。'],['笋尖','rain','雨珠滑下，嫩笋旁探出一朵白伞菇。']],
  mistsong: [['松灯','night','灯笼亮起，彩纸精灵抖开一对薄翅。'],['落果','tap','松果的鳞片底下藏着狐狸的印章。'],['树根','knock','树洞里响起三声回音，板栗壳开成小船。']],
  breezeport: [['贝壳','tap','空贝壳里卷着一张海鸟画的潮汐表。'],['盐池','rain','石槽里浮起一颗海蓝的玻璃珠。'],['木桶','knock','木桶底下，一群寄居蟹齐齐换了壳。']],
  starhill: [['星盘','night','星盘的缺口正好框住了一颗亮星。'],['矮树','tap','一枝细枝挂着用蓝果染过的小纸旗。'],['古碑','knock','石缝弹出一块双星形状的石片。']],
};
const secretPrizes = [
  { count: 3, title: '寻迹客', gift: '芦叶折舟', paper: 10 },
  { count: 9, title: '六镇听风人', gift: '竹节风铃', paper: 25 },
  { count: 18, title: '喵村拾光者', gift: '六镇寻踪灯', paper: 60 },
];
export function secretTitle(field: FieldworkState) {
  return secretPrizes.filter((p) => p.count <= field.discoveries.length).at(-1)?.title ?? '';
}
export function touchSecret(field: FieldworkState, town: DestinationTownId, index: number, weather: WeatherKind, period: RealTimePeriod) {
  const id = town + '_' + index;
  const [object, condition, scene] = TOWN_SECRETS[town][index];
  const result = (ok: boolean, message: string, paper = 0) => ({ ok, message, paper });
  if (field.discoveries.includes(id)) return result(false, scene);
  if (condition === 'rain' && weather !== 'rain') return result(false, object + '上留下了水痕。下雨时再轻轻碰它。');
  if (condition === 'night' && !['dusk', 'evening', 'midnight'].includes(period)) return result(false, object + '的影子指向西边，等天暗再来看看。');
  if (condition === 'knock') {
    field.touches[id] = (field.touches[id] ?? 0) + 1;
    if (field.touches[id] < 3) return result(false, object + '晃了一下，里面好像还有动静。');
  }
  delete field.touches[id];
  field.discoveries.push(id);
  const prize = secretPrizes.find((p) => p.count === field.discoveries.length);
  const paper = 3 + (prize?.paper ?? 0);
  const message = prize ? '获「' + prize.gift + '」与称号「' + prize.title + '」 · ' + scene : scene;
  return result(true, message + ' 彩纸+' + paper, paper);
}
