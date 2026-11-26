// 《喵村来信》微信小游戏平台适配器（本地存储 + paper 分包加载 + 背景乐联动）
import { MeowVillageEngine } from '../core/engine.ts';
import { sanitizeViewport, type ValidViewport } from '../core/slice.ts';
import { PilotAppRenderer } from '../render/pilot-app.ts';
import { loadWechatSliceAssets } from './assets.ts';
import { createSliceAudio } from './audio.ts';
import { loadSaveState, saveStateToStore, type KeyValueStore } from './storage.ts';

declare const wx: {
  createCanvas(): HTMLCanvasElement;
  createImage(): HTMLImageElement;
  loadSubpackage?: (opts: { name: string; success?: () => void; fail?: () => void }) => void;
  getStorageSync?: (key: string) => string;
  setStorageSync?: (key: string, data: string) => void;
  getSystemInfoSync(): {
    windowWidth: number;
    windowHeight: number;
    pixelRatio?: number;
  };
  onTouchStart(cb: (ev: { touches: Array<{ clientX: number; clientY: number }> }) => void): void;
  onTouchEnd(cb: (ev: { changedTouches: Array<{ clientX: number; clientY: number }> }) => void): void;
  createWebAudioContext?: () => AudioContext;
};

export function bootWechatPilot(): void {
  if (typeof wx === 'undefined') return;
  const canvas = wx.createCanvas();
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const info = wx.getSystemInfoSync();
  const dpr = Math.min(2, Math.max(1, info.pixelRatio || 1));
  let vp: ValidViewport = sanitizeViewport(info.windowWidth, info.windowHeight, {
    width: 390,
    height: 844,
  });
  canvas.width = Math.round(vp.width * dpr);
  canvas.height = Math.round(vp.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const wxStore: KeyValueStore = {
    getItem(key: string) {
      try {
        const val = wx.getStorageSync?.(key);
        return typeof val === 'string' && val.length > 0 ? val : null;
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string) {
      try {
        wx.setStorageSync?.(key, value);
      } catch {
        // 忽略存储写入异常，保留内存态继续游玩
      }
    },
  };

  let clockOffsetMs = 0;
  const clock = { nowMs: () => Date.now() + clockOffsetMs };
  const loaded = loadSaveState(wxStore, clock.nowMs());
  const engine = new MeowVillageEngine(clock, loaded.state);
  if (engine.recoverPendingAdRewards() > 0) {
    saveStateToStore(wxStore, engine.state);
  }

  const audio = createSliceAudio(() => wx.createWebAudioContext?.());
  const syncAudio = () => {
    audio.setMuted(engine.state.settings.muted);
    audio.setBgmMuted(engine.state.settings.bgmMuted);
  };
  syncAudio();

  const app = new PilotAppRenderer(
    engine,
    (w, h) => {
      const off = wx.createCanvas();
      off.width = w;
      off.height = h;
      const oc = off.getContext('2d')!;
      return { image: off, ctx: oc };
    },
    {
      startScreen: 'title_home',
      onAdvanceClock: (deltaMs) => {
        clockOffsetMs += Math.max(0, deltaMs);
      },
      onResetClock: () => {
        clockOffsetMs = 0;
      },
      onPersist: () => {
        saveStateToStore(wxStore, engine.state);
      },
      onSyncAudio: syncAudio,
    }
  );

  let lastTs = Date.now();
  let clockSec = 0;
  let scheduled = false;

  function scheduleNext(): void {
    if (scheduled) return;
    scheduled = true;
    const req =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : (fn: (t: number) => void) => setTimeout(() => fn(Date.now()), 16);
    req(frame);
  }

  function frame(): void {
    scheduled = false;
    const now = Date.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    clockSec += dt;

    const animActive = app.step(dt);
    const tripActive = engine.getTripPhase() === 'traveling';
    if (animActive || tripActive || !engine.state.settings.reducedMotion) {
      scheduleNext();
    }

    try {
      vp = app.render(ctx!, vp.width, vp.height, clockSec, clock.nowMs());
    } catch (err) {
      console.error('[wechat-pilot]', err);
    }
  }

  const assets = loadWechatSliceAssets(
    wx,
    'paper/',
    () => scheduleNext(),
    () => scheduleNext()
  );
  app.setAssets(assets);

  let pressedId: string | null = null;
  wx.onTouchStart((ev) => {
    const t = ev.touches[0];
    if (!t) return;
    const hit = app.findButtonAt(t.clientX, t.clientY);
    pressedId = hit ? hit.id : null;
    app.setPressedId(pressedId);
    scheduleNext();
  });

  wx.onTouchEnd((ev) => {
    const t = ev.changedTouches[0];
    const was = pressedId;
    pressedId = null;
    app.setPressedId(null);
    if (!t) return;

    if (was) {
      const hit = app.findButtonAt(t.clientX, t.clientY);
      if (hit && hit.id === was) {
        const cue = hit.run();
        syncAudio();
        audio.unlockBgm();
        audio.play(cue, app.nextToneStep());
      }
    }
    scheduleNext();
  });

  scheduleNext();
}

bootWechatPilot();
