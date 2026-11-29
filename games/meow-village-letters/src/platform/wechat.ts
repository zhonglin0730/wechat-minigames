// 《喵村来信》微信小游戏平台适配器（本地存储 + paper 分包加载 + 背景乐联动）
import { installWxBootErrorGuard, patchCanvas2DCompat, readWechatViewport } from '../../../../shared/wechat-compat.ts';
import { createSharedRewardedAd } from '../../../../shared/wechat-rewarded-ad.ts';
import { MeowVillageEngine } from '../core/engine.ts';
import { sanitizeViewport, type ValidViewport } from '../core/slice.ts';
import type { AdSlot, WeatherSnapshot } from '../core/types.ts';
import { PilotAppRenderer, type UiButton } from '../render/pilot-app.ts';
import { loadWechatSliceAssets } from './assets.ts';
import { createSliceAudio } from './audio.ts';
import { loadSaveState, saveStateToStore, type KeyValueStore } from './storage.ts';
import { createHangzhouWeatherService, createWechatWeatherFetcher } from './weather-service.ts';

type TouchPoint = {identifier?: number; clientX: number; clientY: number};
type ActiveTouches = {touches: TouchPoint[]; changedTouches?: TouchPoint[]};
declare const wx: {
  createCanvas(): HTMLCanvasElement;
  createImage(): HTMLImageElement;
  loadSubpackage?: (opts: { name: string; success?: () => void; fail?: () => void }) => void;
  getStorageSync?: (key: string) => string;
  setStorageSync?: (key: string, data: string) => void;
  getWindowInfo?: () => { windowWidth: number; windowHeight: number; pixelRatio?: number; safeArea?: { top?: number; bottom?: number } };
  getMenuButtonBoundingClientRect?: () => { top: number; bottom: number; left: number; right: number; width: number; height: number };
  getSystemInfoSync(): {
    windowWidth: number;
    windowHeight: number;
    pixelRatio?: number;
  };
  onWindowResize?: (cb: () => void) => void;
  onShow?: (cb: () => void) => void;
  onHide?: (cb: () => void) => void;
  onError?: (cb: (err: unknown) => void) => void;
  showModal?: (opts: { title: string; content: string; showCancel?: boolean }) => void;
  showToast?: (opts: { title: string; icon?: string; duration?: number }) => void;
  onTouchStart(cb: (ev: ActiveTouches) => void): void;
  onTouchMove?(cb: (ev: ActiveTouches) => void): void;
  onTouchCancel?(cb: (ev: { changedTouches: TouchPoint[] }) => void): void;
  onTouchEnd(cb: (ev: { changedTouches: TouchPoint[] }) => void): void;
  createWebAudioContext?: () => AudioContext;
  createRewardedVideoAd?: (opts: { adUnitId: string }) => unknown;
  request?: (opts: {
    url: string;
    method?: 'GET' | 'POST';
    timeout?: number;
    success?: (res: { statusCode?: number; data?: unknown }) => void;
    fail?: (err: unknown) => void;
  }) => void;
};

let wechatPilotBooted = false;

export function bootWechatPilot(): void {
  if (typeof wx === 'undefined' || wechatPilotBooted) return;
  wechatPilotBooted = true;
  const bootGuard = installWxBootErrorGuard(wx, '喵村来信启动诊断');
  const wxGlobal = globalThis as { __MVL_MAIN_CANVAS__?: HTMLCanvasElement; __MVL_BOOT_OK__?: boolean };
  const canvas = wxGlobal.__MVL_MAIN_CANVAS__ ?? wx.createCanvas();
  wxGlobal.__MVL_MAIN_CANVAS__ = canvas;
  const ctx = patchCanvas2DCompat(canvas.getContext('2d'));
  if (!ctx) return;

  let wxMetrics = readWechatViewport(wx, { minTop: 0, minBottom: 0, capsuleGap: 8 });
  let vp: ValidViewport = sanitizeViewport(wxMetrics.width, wxMetrics.height, {
    width: 390,
    height: 844,
  });
  const applyCanvasSize = () => {
    wxMetrics = readWechatViewport(wx, { minTop: 0, minBottom: 0, capsuleGap: 8 });
    vp = sanitizeViewport(wxMetrics.width, wxMetrics.height, vp);
    canvas.width = Math.round(vp.width * wxMetrics.dpr);
    canvas.height = Math.round(vp.height * wxMetrics.dpr);
    ctx.setTransform(wxMetrics.dpr, 0, 0, wxMetrics.dpr, 0, 0);
  };
  applyCanvasSize();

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
  engine.syncMoodToRealTime(clock.nowMs());
  if (engine.recoverPendingAdRewards() > 0) {
    saveStateToStore(wxStore, engine.state);
  }

  const audio = createSliceAudio(() => wx.createWebAudioContext?.());
  const syncAudio = () => {
    audio.setMuted(engine.state.settings.muted);
    audio.setBgmMuted(engine.state.settings.bgmMuted);
    audio.setWeatherAmbient(engine.getWeatherSnapshot().kind);
  };
  syncAudio();

  const weatherService = createHangzhouWeatherService({
    store: wxStore,
    fetcher: createWechatWeatherFetcher(wx.request),
    nowMs: () => clock.nowMs(),
    onUpdate: (snap) => {
      engine.setWeatherSnapshot(snap);
      audio.setWeatherAmbient(snap.kind);
      scheduleNext();
    },
  });
  engine.setWeatherSnapshot(weatherService.getCurrent());

  const app = new PilotAppRenderer(
    engine,
    (w, h) => {
      const off = wx.createCanvas();
      off.width = w;
      off.height = h;
      const oc = patchCanvas2DCompat(off.getContext('2d')!);
      return { image: off, ctx: oc };
    },
    {
      startScreen: 'title_home',
      topInset: wxMetrics.top,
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
      onCatchOrange: () => audio.play('lanternChime',2),
      onFrogVoice: audio.playFrogVoice,
      onListeningScene: audio.setListeningScene,
      onMelonKnock: audio.playMelonKnock,
      onRefreshWeather: (onDone?: (res: { ok: boolean; message: string; snapshot: WeatherSnapshot }) => void) => {
        void weatherService.refresh(true).then((res) => {
          const msg = res.ok
            ? `已更新杭州实况：${res.snapshot.conditionLabel} ${Math.round(res.snapshot.tempC)}℃`
            : `网络暂不可用，已切换杭州推演：${res.snapshot.conditionLabel}`;
          if (onDone) {
            onDone({ ok: res.ok, message: msg, snapshot: res.snapshot });
          } else {
            app.showToast(msg);
          }
          scheduleNext();
        });
      },
      ferryAdsSupported: Boolean(String((globalThis as { __MVL_WX_AD_UNIT_ID__?: string }).__MVL_WX_AD_UNIT_ID__ ?? '').trim() &&
        typeof wx.createRewardedVideoAd === 'function'),
      onRequestRewardedAd: (slot: AdSlot, opts, onDone) => {
        const adUnitId = String((globalThis as { __MVL_WX_AD_UNIT_ID__?: string }).__MVL_WX_AD_UNIT_ID__ ?? '');
        const rewardedAd = createSharedRewardedAd({
          adUnitId,
          wxApi: wx,
          noAdFallbackMode: slot === 'island_ticket' || slot === 'island_speedboat' ? 'unavailable' : 'free',
          freeToastText: '首发限免已发放',
          fallbackOnLoadError: false,
          onOpen: () => {
            audio.setBgmMuted(true);
          },
          onClose: () => {
            syncAudio();
          },
        });
        void rewardedAd.show().catch(() => 'unavailable' as const).then((outcome) => {
          const mapped = outcome === 'completed' || outcome === 'free'
            ? 'completed'
            : outcome === 'dismissed'
              ? 'cancelled'
              : 'load_failed';
          onDone(engine.performSimulatedAd(slot, mapped, opts));
        });
      },
    } as ConstructorParameters<typeof PilotAppRenderer>[2]
  );
  const mapFingers = new Set<number>();
  let pressedId: string | null = null;
  let buttonFinger: number | null = null;
  let orangeFinger: number | null = null;
  function cancelInput(): void {
    app.cancelMapGesture();
    mapFingers.clear();
    app.cancelOrangeTouch();
    orangeFinger = null;
    buttonFinger = null;
    pressedId = null;
    app.setPressedId(null);
  }

  wx.onWindowResize?.(() => {
    cancelInput();
    applyCanvasSize();
    app.setTopInset(wxMetrics.top);
    scheduleNext();
  });

  let lastTs = Date.now();
  let clockSec = 0;
  let scheduled = false;
  let hidden = false;

  wx.onHide?.(() => { hidden = true; cancelInput(); });
  wx.onShow?.(() => {
    hidden = false;
    lastTs = Date.now();
    app.resumeRoaming();
    scheduleNext();
  });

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
    if (hidden) return;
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
      bootGuard.markBootOk();
      wxGlobal.__MVL_BOOT_OK__ = true;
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
  void weatherService.init();
  weatherService.startAutoRefresh();

  function runButton(button: UiButton): void {
    const cue = button.run();
    syncAudio();
    audio.unlockBgm();
    audio.play(cue, app.nextToneStep());
  }
  wx.onTouchStart((ev) => {
    if (orangeFinger !== null || buttonFinger !== null) return;
    if (app.screen === 'world_map') {
      // 部分适配器只给 touches，已接管的 identifier 不再登记。
      for (const touch of ev.changedTouches ?? ev.touches) {
        const id = touch.identifier ?? 0;
        if (!mapFingers.has(id) && app.mapPointerDown(id,touch.clientX,touch.clientY)) {
          mapFingers.add(id);
        }
      }
      if (mapFingers.size) { scheduleNext(); return; }
    }
    if (ev.touches.length !== 1) return;
    const t = ev.touches[0];
    if (!t) return;
    if (app.beginOrangeTouch(t.clientX,t.clientY)) {
      orangeFinger = t.identifier ?? 0;
      scheduleNext();
      return;
    }
    buttonFinger = t.identifier ?? 0;
    const hit = app.findButtonAt(t.clientX, t.clientY);
    if (hit?.activateOnPress) {
      pressedId = null;
      const now = Date.now();
      app.step(Math.max(0,(now - lastTs) / 1000));
      lastTs = now;
      const cue = hit.run();
      if (cue) audio.play(cue, app.nextToneStep());
      scheduleNext();
      return;
    }
    pressedId = hit ? hit.id : null;
    app.setPressedId(pressedId);
    scheduleNext();
  });

  wx.onTouchMove?.(ev => {
    if (mapFingers.size) {
      for (const touch of ev.changedTouches ?? ev.touches) {
        const id = touch.identifier ?? 0;
        if (mapFingers.has(id)) app.mapPointerMove(id,touch.clientX,touch.clientY);
      }
      scheduleNext();
      return;
    }
    const finger = ev.touches.find(t => (t.identifier ?? 0) === orangeFinger);
    if (finger) { app.moveOrangeTouch(finger.clientX,finger.clientY,Date.now()); scheduleNext(); }
  });
  wx.onTouchCancel?.(() => {
    cancelInput();
    scheduleNext();
  });
  wx.onTouchEnd((ev) => {
    if (mapFingers.size) {
      for (const touch of ev.changedTouches) {
        const id = touch.identifier ?? 0;
        if (mapFingers.delete(id)) app.mapPointerUp(id,touch.clientX,touch.clientY,runButton);
      }
      scheduleNext();
      return;
    }
    if (orangeFinger !== null) {
      const finger = ev.changedTouches.find(t => (t.identifier ?? 0) === orangeFinger);
      if (!finger) return;
      orangeFinger = null;
      if (app.endOrangeTouch(finger.clientX,finger.clientY,Date.now())) {
        audio.unlockBgm();
        audio.play('ripple',app.nextToneStep());
      }
      scheduleNext();
      return;
    }
    const t = ev.changedTouches.find(t => (t.identifier ?? 0) === buttonFinger);
    if (!t) return;
    buttonFinger = null;
    const was = pressedId;
    pressedId = null;
    app.setPressedId(null);

    if (was) {
      const hit = app.findButtonAt(t.clientX, t.clientY);
      if (hit && hit.id === was) runButton(hit);
    }
    scheduleNext();
  });

  scheduleNext();
}

const hostGlobal = globalThis as {
  __MVL_HOST_BOOTLOADER__?: boolean;
  __MVL_START_STAGE__?: () => void;
};
hostGlobal.__MVL_START_STAGE__ = bootWechatPilot;
if (!hostGlobal.__MVL_HOST_BOOTLOADER__) {
  bootWechatPilot();
}
