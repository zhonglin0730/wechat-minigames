// 《喵村来信》杭州实时天气拉取与 30 分钟本地缓存服务（支持 Web fetch 与微信 wx.request）
import {
  buildHangzhouFallbackWeather,
  buildWeatherOverrideSnapshot,
  getBeijingClockParts,
  mapWmoCodeToWeather,
  type HourlyWeatherPoint,
  type WeatherKind,
  type WeatherSnapshot,
} from '../core/weather.ts';
import type { KeyValueStore } from './storage.ts';

export const HANGZHOU_OPEN_METEO_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=30.2741&longitude=120.1551&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code&hourly=temperature_2m,weather_code&timezone=Asia%2FShanghai&forecast_hours=8';

export const WEATHER_CACHE_KEY = 'mvl_hz_weather_cache_v1';
export const WEATHER_CACHE_TTL_MS = 30 * 60 * 1000;

export type WeatherJsonFetcher = (url: string, timeoutMs: number) => Promise<unknown>;

export interface WxRequestLike {
  (opts: {
    url: string;
    method?: 'GET' | 'POST';
    timeout?: number;
    success?: (res: { statusCode?: number; data?: unknown }) => void;
    fail?: (err: unknown) => void;
  }): void;
}

export interface HangzhouWeatherServiceOptions {
  store: KeyValueStore;
  fetcher?: WeatherJsonFetcher;
  nowMs?: () => number;
  overrideKind?: WeatherKind | null;
  onUpdate?: (snap: WeatherSnapshot) => void;
}

export interface HangzhouWeatherService {
  getCurrent(): WeatherSnapshot;
  init(): Promise<WeatherSnapshot>;
  refresh(force?: boolean): Promise<{ ok: boolean; snapshot: WeatherSnapshot; fromCache: boolean }>;
  setOverrideKind(kind: WeatherKind | null): WeatherSnapshot;
  startAutoRefresh(intervalMs?: number): () => void;
}

export function createWebWeatherFetcher(): WeatherJsonFetcher {
  return async (url: string, timeoutMs: number) => {
    if (typeof fetch !== 'function') {
      throw new Error('当前环境不支持 fetch');
    }
    const ctrl = typeof AbortController === 'function' ? new AbortController() : undefined;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : undefined;
    try {
      const resp = await fetch(url, {
        method: 'GET',
        signal: ctrl?.signal,
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      return await resp.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
}

export function createWechatWeatherFetcher(wxRequest?: WxRequestLike): WeatherJsonFetcher {
  return (url: string, timeoutMs: number) =>
    new Promise((resolve, reject) => {
      if (!wxRequest) {
        reject(new Error('wx.request 不可用'));
        return;
      }
      wxRequest({
        url,
        method: 'GET',
        timeout: timeoutMs,
        success: (res) => {
          const code = res?.statusCode ?? 200;
          if (code >= 200 && code < 300 && res?.data) {
            if (typeof res.data === 'string') {
              try {
                resolve(JSON.parse(res.data));
              } catch (err) {
                reject(err);
              }
            } else {
              resolve(res.data);
            }
          } else {
            reject(new Error(`wx.request status ${code}`));
          }
        },
        fail: (err) => reject(err),
      });
    });
}

function parseIsoHour(isoTime: unknown): number | null {
  if (typeof isoTime !== 'string') return null;
  const match = /T(\d{2}):/.exec(isoTime);
  if (!match) return null;
  const h = Number(match[1]);
  return Number.isFinite(h) && h >= 0 && h <= 23 ? h : null;
}

/**
 * 解析 Open-Meteo 杭州实况与未来 6 小时预报响应；格式异常时返回 null
 */
export function parseOpenMeteoHangzhouPayload(payload: unknown, nowMs: number): WeatherSnapshot | null {
  if (!payload || typeof payload !== 'object') return null;
  const data = payload as {
    current?: {
      temperature_2m?: unknown;
      apparent_temperature?: unknown;
      relative_humidity_2m?: unknown;
      weather_code?: unknown;
    };
    hourly?: {
      time?: unknown[];
      temperature_2m?: unknown[];
      weather_code?: unknown[];
    };
  };

  const cur = data.current;
  if (!cur) return null;
  const tempC = Number(cur.temperature_2m);
  const wmoCode = Number(cur.weather_code);
  if (!Number.isFinite(tempC) || !Number.isFinite(wmoCode)) return null;

  const apparentRaw = Number(cur.apparent_temperature);
  const humidityRaw = Number(cur.relative_humidity_2m);
  const apparentTempC = Number.isFinite(apparentRaw) ? Math.round(apparentRaw * 10) / 10 : Math.round(tempC * 10) / 10;
  const humidityPct = Number.isFinite(humidityRaw) ? Math.max(0, Math.min(100, Math.round(humidityRaw))) : 72;
  const mapped = mapWmoCodeToWeather(wmoCode);

  const fallback = buildHangzhouFallbackWeather(nowMs);
  const curHour = getBeijingClockParts(nowMs).hour;
  const hourly: HourlyWeatherPoint[] = [];

  const times = Array.isArray(data.hourly?.time) ? data.hourly!.time : [];
  const temps = Array.isArray(data.hourly?.temperature_2m) ? data.hourly!.temperature_2m : [];
  const codes = Array.isArray(data.hourly?.weather_code) ? data.hourly!.weather_code : [];

  // Open-Meteo 的 forecast_hours=8 第一项通常为当前小时，优先跳过当前小时取未来 6 小时
  let startIdx = 0;
  if (times.length > 6 && parseIsoHour(times[0]) === curHour) {
    startIdx = 1;
  }

  for (let i = startIdx; i < times.length && hourly.length < 6; i++) {
    const h = parseIsoHour(times[i]);
    const t = Number(temps[i]);
    const c = Number(codes[i]);
    if (h === null || !Number.isFinite(t) || !Number.isFinite(c)) continue;
    const hm = mapWmoCodeToWeather(c);
    hourly.push({
      hour: h,
      label: `${String(h).padStart(2, '0')}时`,
      kind: hm.kind,
      tempC: Math.round(t * 10) / 10,
      conditionLabel: hm.label,
    });
  }

  while (hourly.length < 6) {
    hourly.push(fallback.hourly[hourly.length]);
  }

  return {
    city: '杭州',
    kind: mapped.kind,
    wmoCode: Math.round(wmoCode),
    tempC: Math.round(tempC * 10) / 10,
    apparentTempC,
    humidityPct,
    conditionLabel: mapped.label,
    source: 'live',
    updatedAtMs: nowMs,
    hourly,
  };
}

function readCachedWeather(store: KeyValueStore, nowMs: number): WeatherSnapshot | null {
  try {
    const raw = store.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherSnapshot;
    if (!parsed || parsed.city !== '杭州' || !Array.isArray(parsed.hourly) || parsed.hourly.length < 6) {
      return null;
    }
    if (!Number.isFinite(parsed.updatedAtMs) || nowMs - parsed.updatedAtMs > WEATHER_CACHE_TTL_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCachedWeather(store: KeyValueStore, snap: WeatherSnapshot): void {
  try {
    if (snap.source === 'live') {
      store.setItem(WEATHER_CACHE_KEY, JSON.stringify(snap));
    }
  } catch {
    // 忽略本地存储配额异常
  }
}

export function createHangzhouWeatherService(opts: HangzhouWeatherServiceOptions): HangzhouWeatherService {
  const nowFn = opts.nowMs ?? (() => Date.now());
  let overrideKind: WeatherKind | null = opts.overrideKind ?? null;
  let current: WeatherSnapshot = overrideKind
    ? buildWeatherOverrideSnapshot(overrideKind, nowFn())
    : readCachedWeather(opts.store, nowFn()) ?? buildHangzhouFallbackWeather(nowFn());

  function publish(next: WeatherSnapshot): WeatherSnapshot {
    current = next;
    opts.onUpdate?.(next);
    return next;
  }

  async function refresh(force = true): Promise<{ ok: boolean; snapshot: WeatherSnapshot; fromCache: boolean }> {
    const now = nowFn();
    if (overrideKind) {
      const snap = publish(buildWeatherOverrideSnapshot(overrideKind, now));
      return { ok: true, snapshot: snap, fromCache: false };
    }

    if (!force) {
      const cached = readCachedWeather(opts.store, now);
      if (cached) {
        publish(cached);
        return { ok: true, snapshot: cached, fromCache: true };
      }
    }

    if (!opts.fetcher) {
      const fallback = publish(buildHangzhouFallbackWeather(now));
      return { ok: false, snapshot: fallback, fromCache: false };
    }

    try {
      const payload = await opts.fetcher(HANGZHOU_OPEN_METEO_URL, 8000);
      const parsed = parseOpenMeteoHangzhouPayload(payload, now);
      if (parsed) {
        writeCachedWeather(opts.store, parsed);
        publish(parsed);
        return { ok: true, snapshot: parsed, fromCache: false };
      }
    } catch {
      // 网络失败或域名未配置时无缝降级至杭州季节确定性推演
    }

    const fallback = publish(buildHangzhouFallbackWeather(now));
    return { ok: false, snapshot: fallback, fromCache: false };
  }

  return {
    getCurrent() {
      return current;
    },
    async init() {
      publish(current);
      if (overrideKind) return current;
      const res = await refresh(false);
      return res.snapshot;
    },
    refresh,
    setOverrideKind(kind: WeatherKind | null) {
      overrideKind = kind;
      const now = nowFn();
      if (overrideKind) {
        return publish(buildWeatherOverrideSnapshot(overrideKind, now));
      }
      const cached = readCachedWeather(opts.store, now);
      return publish(cached ?? buildHangzhouFallbackWeather(now));
    },
    startAutoRefresh(intervalMs = WEATHER_CACHE_TTL_MS) {
      const timer = setInterval(() => {
        if (!overrideKind) {
          void refresh(false);
        }
      }, Math.max(60_000, intervalMs));
      return () => clearInterval(timer);
    },
  };
}
