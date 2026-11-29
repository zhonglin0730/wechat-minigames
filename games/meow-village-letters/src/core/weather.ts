// 《喵村来信》现实 6 时段（北京时间 UTC+8）与杭州实时天气领域模块
// 严格纯规则层：零平台环境与渲染接口引用
import type { TimeMood } from './types.ts';

export type RealTimePeriod =
  | 'early_morning'
  | 'noon'
  | 'afternoon'
  | 'dusk'
  | 'evening'
  | 'midnight';

export type WeatherKind = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow';

export interface HourlyWeatherPoint {
  hour: number;
  label: string;
  kind: WeatherKind;
  tempC: number;
  conditionLabel: string;
}

export interface WeatherSnapshot {
  city: string;
  kind: WeatherKind;
  wmoCode: number;
  tempC: number;
  apparentTempC: number;
  humidityPct: number;
  conditionLabel: string;
  source: 'live' | 'fallback' | 'override';
  updatedAtMs: number;
  hourly: HourlyWeatherPoint[];
}

export interface BeijingClockParts {
  hour: number;
  minute: number;
  timeText: string;
  dayKey: string;
  month: number;
  day: number;
}

export interface PeriodMeta {
  period: RealTimePeriod;
  label: string;
  icon: string;
  ambiance: string;
}

export interface WeatherEcoBonusItem {
  id: string;
  icon: string;
  title: string;
  detail: string;
}

export interface WeatherEcoBonuses {
  fishingRareBonusPct: number;
  umbrellaRainPaperBonus: number;
  nightRareBonusPct: number;
  nightForageBonusChancePct: number;
  items: WeatherEcoBonusItem[];
}

const PERIOD_META_MAP: Record<RealTimePeriod, PeriodMeta> = {
  early_morning: {
    period: 'early_morning',
    label: '清晨',
    icon: '🌅',
    ambiance: '晨露微凉，炊烟刚从瓦檐升起',
  },
  noon: {
    period: 'noon',
    label: '中午',
    icon: '☀️',
    ambiance: '日头正暖，青石板晒得暖烘烘',
  },
  afternoon: {
    period: 'afternoon',
    label: '下午',
    icon: '🌤️',
    ambiance: '午后慵懒，风铃在廊下轻轻晃',
  },
  dusk: {
    period: 'dusk',
    label: '黄昏',
    icon: '🌇',
    ambiance: '晚霞染红屋脊，归鸟掠过河湾',
  },
  evening: {
    period: 'evening',
    label: '晚上',
    icon: '🏮',
    ambiance: '纸灯次第亮起，村道暖意融融',
  },
  midnight: {
    period: 'midnight',
    label: '凌晨',
    icon: '🌙',
    ambiance: '万籁俱寂，星光落满小院石阶',
  },
};

// 杭州各月气候基准（1-12月：日均温、日较差半幅、基础湿度、主导天气倾向）
interface HangzhouMonthClimate {
  baseTempC: number;
  diurnalAmpC: number;
  baseHumidity: number;
  rainBias: number;
  fogBias: number;
  snowChance: boolean;
}

const HANGZHOU_CLIMATE_BY_MONTH: Record<number, HangzhouMonthClimate> = {
  1: { baseTempC: 5, diurnalAmpC: 4, baseHumidity: 74, rainBias: 2, fogBias: 2, snowChance: true },
  2: { baseTempC: 7, diurnalAmpC: 4.5, baseHumidity: 75, rainBias: 3, fogBias: 2, snowChance: true },
  3: { baseTempC: 12, diurnalAmpC: 5, baseHumidity: 76, rainBias: 4, fogBias: 2, snowChance: false },
  4: { baseTempC: 17, diurnalAmpC: 5.5, baseHumidity: 75, rainBias: 4, fogBias: 1, snowChance: false },
  5: { baseTempC: 22, diurnalAmpC: 5, baseHumidity: 77, rainBias: 4, fogBias: 1, snowChance: false },
  6: { baseTempC: 26, diurnalAmpC: 4, baseHumidity: 83, rainBias: 6, fogBias: 1, snowChance: false },
  7: { baseTempC: 30, diurnalAmpC: 5, baseHumidity: 76, rainBias: 3, fogBias: 0, snowChance: false },
  8: { baseTempC: 29, diurnalAmpC: 5, baseHumidity: 78, rainBias: 3, fogBias: 0, snowChance: false },
  9: { baseTempC: 25, diurnalAmpC: 4.5, baseHumidity: 79, rainBias: 3, fogBias: 1, snowChance: false },
  10: { baseTempC: 19, diurnalAmpC: 5, baseHumidity: 74, rainBias: 2, fogBias: 2, snowChance: false },
  11: { baseTempC: 13, diurnalAmpC: 5, baseHumidity: 73, rainBias: 2, fogBias: 3, snowChance: false },
  12: { baseTempC: 7, diurnalAmpC: 4.5, baseHumidity: 72, rainBias: 2, fogBias: 2, snowChance: true },
};

/**
 * 将时间戳转换为北京时间（UTC+8）钟表分解字段
 */
export function getBeijingClockParts(nowMs: number): BeijingClockParts {
  const bjt = new Date(nowMs + 8 * 3600 * 1000);
  const year = bjt.getUTCFullYear();
  const month = bjt.getUTCMonth() + 1;
  const day = bjt.getUTCDate();
  const hour = bjt.getUTCHours();
  const minute = bjt.getUTCMinutes();
  const mStr = String(month).padStart(2, '0');
  const dStr = String(day).padStart(2, '0');
  const hStr = String(hour).padStart(2, '0');
  const minStr = String(minute).padStart(2, '0');
  return {
    hour,
    minute,
    timeText: `${hStr}:${minStr}`,
    dayKey: `${year}-${mStr}-${dStr}`,
    month,
    day,
  };
}

/**
 * 按北京时间小时映射 6 个现实生活时段
 * 05-08 清晨 | 09-13 中午 | 14-16 下午 | 17-18 黄昏 | 19-22 晚上 | 23-04 凌晨
 */
export function resolveRealTimePeriod(hour: number): RealTimePeriod {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 5 && h <= 8) return 'early_morning';
  if (h >= 9 && h <= 13) return 'noon';
  if (h >= 14 && h <= 16) return 'afternoon';
  if (h >= 17 && h <= 18) return 'dusk';
  if (h >= 19 && h <= 22) return 'evening';
  return 'midnight';
}

export function getPeriodMeta(period: RealTimePeriod): PeriodMeta {
  return PERIOD_META_MAP[period];
}

/**
 * 6 时段向旧 3 昼夜（TimeMood）兼容映射
 */
export function periodToLegacyMood(period: RealTimePeriod): TimeMood {
  if (period === 'early_morning' || period === 'dusk') return 'dawn';
  if (period === 'noon' || period === 'afternoon') return 'day';
  return 'night';
}

/**
 * 将 Open-Meteo WMO 天气码映射为 5 类天气与简明中文文案
 */
export function mapWmoCodeToWeather(code: number): { kind: WeatherKind; label: string } {
  const c = Math.round(code);
  if (c === 0) return { kind: 'clear', label: '晴朗' };
  if (c === 1) return { kind: 'clear', label: '大部晴朗' };
  if (c === 2) return { kind: 'cloudy', label: '多云' };
  if (c === 3) return { kind: 'cloudy', label: '阴天' };
  if (c === 45) return { kind: 'fog', label: '薄雾' };
  if (c === 48) return { kind: 'fog', label: '冻雾' };
  if (c === 51 || c === 53 || c === 55) return { kind: 'rain', label: '细雨' };
  if (c === 56 || c === 57) return { kind: 'rain', label: '冻毛毛雨' };
  if (c === 61) return { kind: 'rain', label: '小雨' };
  if (c === 63) return { kind: 'rain', label: '中雨' };
  if (c === 65) return { kind: 'rain', label: '大雨' };
  if (c === 66 || c === 67) return { kind: 'rain', label: '冻雨' };
  if (c === 71 || c === 77) return { kind: 'snow', label: '小雪' };
  if (c === 73) return { kind: 'snow', label: '中雪' };
  if (c === 75) return { kind: 'snow', label: '大雪' };
  if (c === 80 || c === 81 || c === 82) return { kind: 'rain', label: '阵雨' };
  if (c === 85 || c === 86) return { kind: 'snow', label: '阵雪' };
  if (c === 95 || c === 96 || c === 99) return { kind: 'rain', label: '雷阵雨' };
  return { kind: 'cloudy', label: '多云' };
}

function defaultWmoForKind(kind: WeatherKind): number {
  if (kind === 'clear') return 0;
  if (kind === 'cloudy') return 2;
  if (kind === 'fog') return 45;
  if (kind === 'rain') return 61;
  return 71;
}

function deterministicHash(a: number, b: number, c: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) >>> 0;
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function pickHangzhouWmoDeterministic(month: number, day: number, hour: number): number {
  const climate = HANGZHOU_CLIMATE_BY_MONTH[month] ?? HANGZHOU_CLIMATE_BY_MONTH[4];
  // 以 3 小时为一个平滑块，避免每小时天气剧烈跳变
  const block = Math.floor(hour / 3);
  const bucket = deterministicHash(month, day, block) % 10;

  // 清晨与凌晨在秋冬春更易起轻雾
  const earlyFogBoost = (hour >= 4 && hour <= 8) ? 1 : 0;
  if (climate.snowChance && bucket === 9 && (hour <= 8 || hour >= 21)) {
    return 71;
  }
  if (bucket < climate.rainBias) {
    return bucket === 0 ? 51 : 61;
  }
  if (bucket < climate.rainBias + climate.fogBias + earlyFogBoost) {
    return 45;
  }
  if (bucket < climate.rainBias + climate.fogBias + earlyFogBoost + 3) {
    return 2;
  }
  return 0;
}

function estimateHangzhouTempC(month: number, hour: number, kind: WeatherKind): number {
  const climate = HANGZHOU_CLIMATE_BY_MONTH[month] ?? HANGZHOU_CLIMATE_BY_MONTH[4];
  // 14 点前后最高温，凌晨 4-5 点最低温
  const rad = ((hour - 8) / 24) * Math.PI * 2;
  let temp = climate.baseTempC + Math.sin(rad) * climate.diurnalAmpC;
  if (kind === 'rain') temp -= 1.8;
  else if (kind === 'snow') temp -= 3.5;
  else if (kind === 'fog') temp -= 1.0;
  else if (kind === 'clear' && hour >= 11 && hour <= 16) temp += 1.2;
  return Math.round(temp * 10) / 10;
}

/**
 * 按杭州当月季节与日期小时确定性推演离线天气与未来 6 小时预报（零随机数）
 */
export function buildHangzhouFallbackWeather(nowMs: number): WeatherSnapshot {
  const parts = getBeijingClockParts(nowMs);
  const climate = HANGZHOU_CLIMATE_BY_MONTH[parts.month] ?? HANGZHOU_CLIMATE_BY_MONTH[4];
  const wmoCode = pickHangzhouWmoDeterministic(parts.month, parts.day, parts.hour);
  const mapped = mapWmoCodeToWeather(wmoCode);
  const tempC = estimateHangzhouTempC(parts.month, parts.hour, mapped.kind);
  const humidityDelta =
    mapped.kind === 'rain' ? 14 : mapped.kind === 'fog' ? 12 : mapped.kind === 'snow' ? 8 : mapped.kind === 'clear' ? -8 : 0;
  const humidityPct = Math.max(42, Math.min(96, Math.round(climate.baseHumidity + humidityDelta)));
  const apparentTempC = Math.round((tempC + (humidityPct >= 80 ? -0.6 : 0.4)) * 10) / 10;

  const hourly: HourlyWeatherPoint[] = [];
  for (let offset = 1; offset <= 6; offset++) {
    const futureParts = getBeijingClockParts(nowMs + offset * 3600 * 1000);
    const futureCode = pickHangzhouWmoDeterministic(futureParts.month, futureParts.day, futureParts.hour);
    const futureMapped = mapWmoCodeToWeather(futureCode);
    const futureTemp = estimateHangzhouTempC(futureParts.month, futureParts.hour, futureMapped.kind);
    hourly.push({
      hour: futureParts.hour,
      label: `${String(futureParts.hour).padStart(2, '0')}时`,
      kind: futureMapped.kind,
      tempC: futureTemp,
      conditionLabel: futureMapped.label,
    });
  }

  return {
    city: '杭州',
    kind: mapped.kind,
    wmoCode,
    tempC,
    apparentTempC,
    humidityPct,
    conditionLabel: mapped.label,
    source: 'fallback',
    updatedAtMs: nowMs,
    hourly,
  };
}

/**
 * 构造本地调试预览用的天气覆盖快照
 */
export function buildWeatherOverrideSnapshot(kind: WeatherKind, nowMs: number): WeatherSnapshot {
  const base = buildHangzhouFallbackWeather(nowMs);
  const wmoCode = defaultWmoForKind(kind);
  const mapped = mapWmoCodeToWeather(wmoCode);
  const parts = getBeijingClockParts(nowMs);
  const tempC = estimateHangzhouTempC(parts.month, parts.hour, kind);
  const hourly = base.hourly.map((pt, idx) => ({
    ...pt,
    kind: idx < 4 ? kind : pt.kind,
    conditionLabel: idx < 4 ? mapped.label : pt.conditionLabel,
    tempC: idx < 4 ? Math.round((tempC + (idx - 1) * 0.5) * 10) / 10 : pt.tempC,
  }));

  return {
    ...base,
    kind,
    wmoCode,
    tempC,
    apparentTempC: Math.round((tempC - (kind === 'rain' || kind === 'snow' ? 1.2 : 0)) * 10) / 10,
    humidityPct: kind === 'rain' ? 88 : kind === 'fog' ? 90 : kind === 'snow' ? 82 : kind === 'clear' ? 58 : 72,
    conditionLabel: mapped.label,
    source: 'override',
    updatedAtMs: nowMs,
    hourly,
  };
}

export function isWeatherKind(value: string | null | undefined): value is WeatherKind {
  return value === 'clear' || value === 'cloudy' || value === 'fog' || value === 'rain' || value === 'snow';
}

/**
 * 计算当前 6 时段 ＋ 杭州实时天气的正向生态加成（绝不惩罚玩家）
 */
export function getWeatherEcoBonuses(
  period: RealTimePeriod,
  kind: WeatherKind,
  hasUmbrella: boolean
): WeatherEcoBonuses {
  const items: WeatherEcoBonusItem[] = [];
  let fishingRareBonusPct = 0;
  let umbrellaRainPaperBonus = 0;
  let nightRareBonusPct = 0;
  let nightForageBonusChancePct = 0;

  if (kind === 'rain') {
    fishingRareBonusPct = 15;
    items.push({
      id: 'rain_fishing',
      icon: '🎣',
      title: '雨天垂钓稀货率 +15%',
      detail: '细雨打水面，罕见河鲜与金锦鲤更愿靠岸咬钩',
    });
    if (hasUmbrella) {
      umbrellaRainPaperBonus = 4;
      items.push({
        id: 'rain_umbrella',
        icon: '☂',
        title: '油布小伞 · 雨中暖心彩蛋',
        detail: '带伞外出探险额外获赠 +4 彩纸并触发雨中暖心旁白',
      });
    }
  }

  if (period === 'dusk' || period === 'evening' || period === 'midnight') {
    nightRareBonusPct = 12;
    nightForageBonusChancePct = 18;
    items.push({
      id: 'night_forage',
      icon: '✨',
      title: '夜色寻珍 · 夜光风物几率↑',
      detail: '黄昏至凌晨探险采集更易偶遇夜光肥松茸与星露蜜露',
    });
  }

  if (items.length === 0) {
    const gentleDesc =
      kind === 'snow'
        ? '雪落屋檐暖炉正香，街坊们闲聊格外热络'
        : kind === 'fog'
          ? '水乡薄雾轻绕，适合慢逛六镇听街坊讲故事'
          : '天色清朗舒爽，各镇渔获与物产照常丰收';
    items.push({
      id: 'calm_weather',
      icon: kind === 'snow' ? '❄️' : kind === 'fog' ? '🌫️' : '🌿',
      title: '天色宜人 · 轻松漫游',
      detail: gentleDesc,
    });
  }

  return {
    fishingRareBonusPct,
    umbrellaRainPaperBonus,
    nightRareBonusPct,
    nightForageBonusChancePct,
    items,
  };
}

/**
 * 生成 12 位街坊结合当前 6 时段与杭州实时天气的应景闲聊问候
 */
export function buildWeatherPeriodNpcGreeting(
  period: RealTimePeriod,
  kind: WeatherKind,
  npcName: string
): string {
  if (kind === 'rain') {
    if (period === 'midnight' || period === 'evening') {
      return `「外头雨点敲瓦声可密了，小猫出门千万撑好《油布小伞》，别淋湿爪垫呀！」——${npcName}递来干毛巾`;
    }
    return `「杭州这边落起雨来啦！带把《油布小伞》逛镇最稳妥，雨天甩竿还能多碰着稀罕鱼呢。」`;
  }
  if (kind === 'snow') {
    return `「飘雪天最衬屋里暖炉香了！快凑到炭盆边烤烤爪子，喝口热汤再出门吧。」`;
  }
  if (kind === 'fog') {
    return `「今天水汽重、雾蒙蒙的，过桥走石阶慢些脚下，${npcName}这儿刚沏好热茶醒神呢。」`;
  }
  if (period === 'midnight') {
    return `「都凌晨啦还没歇息呀？夜深露重，逛完这会儿记得早些回小院钻进被窝喔。」`;
  }
  if (period === 'early_morning') {
    return `「清晨风里还带着露水甜气，起这么早逛街坊，精神头真足呀！」`;
  }
  if (period === 'dusk') {
    return `「快看这满天黄昏晚霞！忙活了一天，傍晚正是吹吹风、收收好物的好时候。」`;
  }
  if (period === 'evening') {
    return `「晚风习习灯火正暖，夜里去林坡转转，没准能碰着泛微光的夜色风物呢。」`;
  }
  if (period === 'afternoon') {
    return `「下午茶钟点到啦，外头云影慢悠悠晃着，陪${npcName}唠两句家常正好。」`;
  }
  return `「中午日头照得石板暖融融的，趁好天色多去周边几个镇子串串门吧！」`;
}
