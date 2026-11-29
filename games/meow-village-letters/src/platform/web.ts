// 《喵村来信》Web 平台适配器、无障碍热区同步与背景乐手势解锁
import { MeowVillageEngine } from '../core/engine.ts';
import { sanitizeViewport, type ValidViewport } from '../core/slice.ts';
import type { SaveState, WeatherSnapshot } from '../core/types.ts';
import { isWeatherKind } from '../core/weather.ts';
import { PilotAppRenderer, type UiButton, type UiScreen } from '../render/pilot-app.ts';
import { loadWebSliceAssets } from './assets.ts';
import { createSliceAudio } from './audio.ts';
import { loadSaveState, saveStateToStore, type KeyValueStore } from './storage.ts';
import { createHangzhouWeatherService, createWebWeatherFetcher } from './weather-service.ts';

export interface PilotDebugHandle {
  getOrangeFloat(): ReturnType<PilotAppRenderer['orangeFloatSnapshot']>;
  getFrogChorus(): ReturnType<PilotAppRenderer['frogChorusSnapshot']>;
  getScreen(): UiScreen;
  getState(): SaveState;
  getButtons(): Array<{ id: string; label: string; x: number; y: number; w: number; h: number }>;
  advanceClock(deltaMs: number): void;
  clickControl(id: string): boolean;
}

declare global {
  interface Window {
    __MVL_BOOTED__?: boolean;
    __MVL_ASSETS_READY__?: boolean;
    __MVL_ASSET_BASE__?: string;
    __MVL_PILOT__?: PilotDebugHandle;
  }
}

function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

export function mountWebPilot(
  canvas: HTMLCanvasElement,
  controlsHost: HTMLElement,
  statusEl: HTMLElement
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法获取 Canvas 2D 上下文');

  const params = new URLSearchParams(window.location.search);
  const island = params.get('island');
  const mapPreview = params.get('map') === '1';
  const letterPreview = params.get('letter') === '1';
  let packingPreview = params.get('packing') === '1';
  const preview = island === 'coral' ? {hour: '8', weather: 'clear'}
    : island === 'lotus' ? {hour: '14', weather: 'rain'}
    : island === 'onsen' ? {hour: '20', weather: 'snow'} : null;
  const isFreshSession = preview !== null || mapPreview || letterPreview || packingPreview || params.get('fresh') === '1';
  const skipTitle = params.get('skipTitle') === '1';
  const meteorPreview = params.get('meteor') === '1';
  const debugHourRaw = preview?.hour ?? params.get('hour') ?? (meteorPreview ? '21' : null);
  const debugHour =
    debugHourRaw !== null && debugHourRaw.trim() !== '' && Number.isFinite(Number(debugHourRaw))
      ? ((Math.floor(Number(debugHourRaw)) % 24) + 24) % 24
      : null;
  const debugWeatherRaw = preview?.weather ?? params.get('weather') ?? (meteorPreview ? 'clear' : null);
  const debugWeather = isWeatherKind(debugWeatherRaw) ? debugWeatherRaw : null;
  const store: KeyValueStore = isFreshSession
    ? createMemoryStore()
    : (() => {
        try {
          return window.localStorage;
        } catch {
          return createMemoryStore();
        }
      })();

  let clockOffsetMs = 0;
  const clock = {
    nowMs: () => Date.now() + clockOffsetMs,
  };

  const loaded = loadSaveState(store, clock.nowMs());
  const engine = new MeowVillageEngine(clock, loaded.state);
  engine.meteorPreview = meteorPreview;
  if (debugHour !== null) {
    engine.setDebugHourOverride(debugHour);
  } else {
    engine.syncMoodToRealTime(clock.nowMs());
  }
  const recovered = engine.recoverPendingAdRewards();
  if (recovered > 0) {
    saveStateToStore(store, engine.state);
  }

  const audio = createSliceAudio();
  const syncAudio = () => {
    audio.setMuted(engine.state.settings.muted);
    audio.setBgmMuted(engine.state.settings.bgmMuted);
    audio.setWeatherAmbient(engine.getWeatherSnapshot().kind);
  };
  syncAudio();

  const weatherService = createHangzhouWeatherService({
    store,
    fetcher: createWebWeatherFetcher(),
    nowMs: () => clock.nowMs(),
    overrideKind: debugWeather,
    onUpdate: (snap) => {
      engine.setWeatherSnapshot(snap);
      audio.setWeatherAmbient(snap.kind);
      wake();
    },
  });
  engine.setWeatherSnapshot(weatherService.getCurrent());
  if (preview) {
    engine.buyIslandTicket();
    engine.boardIsland();
  }

  if (letterPreview || packingPreview) {
    engine.selectOrSwitchCat('xiaoju');
    engine.startTrip();
    clockOffsetMs += 95_000;
    engine.settleActiveTrip();
  }
  if (letterPreview) {
    engine.startTrip({townId: 'riverbend', durationHours: 2});
    clockOffsetMs += 2 * 3_600_000 + 1000;
    engine.settleActiveTrip();
  }
  const initialScreen: UiScreen = letterPreview ? 'letter_modal' : skipTitle ? 'courtyard' : 'title_home';

  const app = new PilotAppRenderer(
    engine,
    (w, h) => {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const oc = off.getContext('2d');
      if (!oc) throw new Error('无法创建离屏画布');
      return { image: off, ctx: oc };
    },
    {
      startScreen: initialScreen,
      topInset: Math.max(
        0,
        Math.round(((window as { __wxSafeArea?: { topHudY?: number } }).__wxSafeArea?.topHudY) ?? 0)
      ),
      onAdvanceClock: (deltaMs) => {
        clockOffsetMs += Math.max(0, deltaMs);
      },
      onResetClock: () => {
        clockOffsetMs = 0;
      },
      onPersist: () => {
        saveStateToStore(store, engine.state);
      },
      onSyncAudio: syncAudio,
      onCatchOrange: () => audio.play('lanternChime',2),
      onFrogVoice: audio.playFrogVoice,
      onListeningScene: audio.setListeningScene,
      onMelonKnock: audio.playMelonKnock,
      onRefreshWeather: (onDone?: (res: { ok: boolean; message: string; snapshot: WeatherSnapshot }) => void) => {
        void weatherService.refresh(true).then((res) => {
          const msg =
            res.snapshot.source === 'override'
              ? `当前为预览天气：${res.snapshot.conditionLabel}`
              : res.ok
                ? `已更新杭州实况：${res.snapshot.conditionLabel} ${Math.round(res.snapshot.tempC)}℃`
                : `网络暂不可用，已切换杭州推演：${res.snapshot.conditionLabel}`;
          if (onDone) {
            onDone({ ok: res.ok, message: msg, snapshot: res.snapshot });
          } else {
            app.showToast(msg);
          }
          wake();
        });
      },
    } as ConstructorParameters<typeof PilotAppRenderer>[2]
  );

  if (loaded.versionWarning) {
    app.showToast(loaded.versionWarning);
  }
  if (mapPreview && !preview) app.openWorldMapPreview();
  if (packingPreview) app.openRiverbendPackingPreview();
  if (island === 'onsen' && params.get('play') === 'orange') app.openOrangeFloat();
  if (island === 'lotus' && params.get('play') === 'chorus') app.openFrogChorus();
  if (island === 'coral' && params.get('play') === 'melon') app.openMelonKnock();

  let lastValidVp: ValidViewport = { width: 390, height: 844 };
  let rafId = 0;
  let lastTs = 0;
  let clockSec = 0;
  let controlsSignature = '';

  function announce(msg: string): void {
    statusEl.textContent = msg;
  }

  function resizeCanvas(): ValidViewport {
    const parent = canvas.parentElement;
    const rawW = parent ? parent.clientWidth : window.innerWidth;
    const rawH = parent ? parent.clientHeight : window.innerHeight;
    const vp = sanitizeViewport(rawW, rawH, lastValidVp);
    lastValidVp = vp;

    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const targetW = Math.round(vp.width * dpr);
    const targetH = Math.round(vp.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    return vp;
  }

  function runButton(btn: UiButton): void {
    if (btn.activateOnPress) {
      // 把两帧之间的时间计入按下判定，下一帧从这次按下继续。
      const now = performance.now();
      if (lastTs) app.step(Math.max(0,(now - lastTs) / 1000));
      lastTs = now;
      const cue = btn.run();
      if (cue) audio.play(cue, app.nextToneStep());
      wake();
      return;
    }
    const cue = btn.run();
    syncAudio();
    audio.unlockBgm();
    audio.play(cue, app.nextToneStep());
    announce(btn.label);
    wake();
  }

  function syncDomControls(buttons: UiButton[]): void {
    const sig = buttons
      .map(
        (b) =>
          `${b.id}:${b.label}:${Math.round(b.rect.x)},${Math.round(b.rect.y)},${Math.round(b.rect.w)},${Math.round(b.rect.h)}`
      )
      .join('|');
    if (sig === controlsSignature) return;
    controlsSignature = sig;

    const focused = document.activeElement;
    const focusedId = focused instanceof HTMLButtonElement && controlsHost.contains(focused) ? focused.dataset.controlId : null;
    controlsHost.innerHTML = '';
    for (const b of buttons) {
      const el = document.createElement('button');
      el.type = 'button';
      el.dataset.controlId = b.id;
      el.setAttribute('aria-label', b.label);
      el.style.left = `${Math.round(b.rect.x)}px`;
      el.style.top = `${Math.round(b.rect.y)}px`;
      el.style.width = `${Math.round(b.rect.w)}px`;
      el.style.height = `${Math.round(b.rect.h)}px`;
      el.addEventListener('click', () => {
        const live = app.getButtons().find((item) => item.id === b.id) ?? b;
        runButton(live);
      });
      controlsHost.appendChild(el);
      if (b.id === focusedId) el.focus({preventScroll:true});
    }
  }

  function wake(): void {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function frame(ts: number): void {
    rafId = 0;
    const dt = lastTs ? Math.max(0, Math.min(0.1, (ts - lastTs) / 1000)) : 0.016;
    lastTs = Math.max(ts,lastTs);
    const isHidden = typeof document !== 'undefined' && document.hidden;
    if (!isHidden) clockSec += dt;

    const animActive = app.step(isHidden ? 0 : dt);
    if (packingPreview && app.screen === 'courtyard' && engine.state.activeTrip && !isHidden) {
      clockOffsetMs += Math.max(0, engine.state.activeTrip.returnAtMs - clock.nowMs()) + 1;
      app.collectReturnLetter();
      packingPreview = false;
    }
    const tripActive = engine.getTripPhase() === 'traveling';
    if (animActive || tripActive || !engine.state.settings.reducedMotion) {
      rafId = requestAnimationFrame(frame);
    }

    try {
      const vp = resizeCanvas();
      app.render(ctx!, vp.width, vp.height, clockSec, clock.nowMs());
      syncDomControls(app.getButtons());
    } catch (err) {
      console.error('[meow-village-pilot] render error:', err);
    }
  }

  function canvasPoint(ev: MouseEvent): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  let downBtnId: string | null = null;
  let orangePointer: number | null = null;
  const mapPointers = new Set<number>();

  function cancelInput(): void {
    app.cancelMapGesture();
    mapPointers.clear();
    app.cancelOrangeTouch();
    orangePointer = null;
    downBtnId = null;
    app.setPressedId(null);
  }

  window.addEventListener('keydown', ev => {
    if (app.screen !== 'frog_chorus' || (ev.key !== ' ' && ev.key !== 'Enter')) return;
    const focused = document.activeElement;
    if (focused instanceof HTMLButtonElement && focused.dataset.controlId !== 'chorus_beat') return;
    const beat = app.getButtons().find(item => item.id === 'chorus_beat');
    if (!beat) return;
    ev.preventDefault();
    if (!ev.repeat) runButton(beat);
  });
  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (!ev.isPrimary && !mapPointers.size) return;
    const pt = canvasPoint(ev);
    if (app.mapPointerDown(ev.pointerId,pt.x,pt.y)) {
      mapPointers.add(ev.pointerId);
      canvas.setPointerCapture(ev.pointerId);
      wake();
      return;
    }
    if (!ev.isPrimary || mapPointers.size) return;
    if (app.beginOrangeTouch(pt.x,pt.y)) {
      orangePointer = ev.pointerId;
      canvas.setPointerCapture(ev.pointerId);
      wake();
      return;
    }
    const hit = app.findButtonAt(pt.x, pt.y);
    if (hit?.activateOnPress) {
      downBtnId = null;
      runButton(hit);
      return;
    }
    downBtnId = hit ? hit.id : null;
    app.setPressedId(downBtnId);
    wake();
  });

  canvas.addEventListener('pointermove', (ev) => {
    if (mapPointers.has(ev.pointerId)) {
      const pt = canvasPoint(ev);
      app.mapPointerMove(ev.pointerId,pt.x,pt.y);
      wake();
      return;
    }
    if (ev.pointerId !== orangePointer) return;
    const pt = canvasPoint(ev);
    app.moveOrangeTouch(pt.x,pt.y,ev.timeStamp);
    wake();
  });
  window.addEventListener('pointerup', (ev) => {
    if (mapPointers.delete(ev.pointerId)) {
      const pt = canvasPoint(ev);
      app.mapPointerUp(ev.pointerId,pt.x,pt.y,runButton);
      wake();
      return;
    }
    if (!ev.isPrimary) return;
    const pt = canvasPoint(ev);
    if (ev.pointerId === orangePointer) {
      orangePointer = null;
      if (app.endOrangeTouch(pt.x,pt.y,ev.timeStamp)) {
        audio.unlockBgm();
        audio.play('ripple',app.nextToneStep());
      }
      wake();
      return;
    }
    const wasPressed = downBtnId;
    downBtnId = null;
    app.setPressedId(null);

    if (wasPressed) {
      const hit = app.findButtonAt(pt.x, pt.y);
      if (hit && hit.id === wasPressed) {
        runButton(hit);
        return;
      }
    }
    wake();
  });

  window.addEventListener('pointercancel', ev => {
    if (!ev.isPrimary && !mapPointers.has(ev.pointerId)) return;
    cancelInput();
    wake();
  });

  canvas.addEventListener('lostpointercapture', ev => {
    if (!mapPointers.has(ev.pointerId)) return;
    cancelInput();
    wake();
  });
  canvas.addEventListener('wheel', ev => {
    if (app.screen !== 'world_map') return;
    const pt = canvasPoint(ev);
    const unit = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? lastValidVp.height : 1;
    if (app.mapWheel(pt.x,pt.y,ev.deltaY*unit)) {
      ev.preventDefault();
      wake();
    }
  }, {passive:false});
  window.addEventListener('blur', cancelInput);
  window.addEventListener('resize', () => {
    cancelInput();
    wake();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelInput();
    }
    if (!document.hidden) {
      lastTs = 0;
      app.resumeRoaming();
      wake();
    }
  });

  window.__MVL_PILOT__ = {
    getFrogChorus: () => app.frogChorusSnapshot(),
    getOrangeFloat: () => app.orangeFloatSnapshot(),
    getScreen: () => app.screen,
    getState: () => engine.state,
    getButtons: () =>
      app.getButtons().map((b) => ({
        id: b.id,
        label: b.label,
        x: b.rect.x,
        y: b.rect.y,
        w: b.rect.w,
        h: b.rect.h,
      })),
    advanceClock: (deltaMs: number) => {
      clockOffsetMs += Math.max(0, deltaMs);
      saveStateToStore(store, engine.state);
      wake();
    },
    clickControl: (id: string) => {
      const target = app.getButtons().find((b) => b.id === id);
      if (!target) return false;
      runButton(target);
      return true;
    },
  };

  window.__MVL_ASSETS_READY__ = false;
  const assets = loadWebSliceAssets(
    window.__MVL_ASSET_BASE__ ?? './public/assets/paper/',
    () => wake(),
    () => {
      window.__MVL_ASSETS_READY__ = true;
      wake();
    }
  );
  app.setAssets(assets);
  void weatherService.init();
  weatherService.startAutoRefresh();
  wake();
}

if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game') as HTMLCanvasElement | null;
  const controls = document.getElementById('controls');
  const status = document.getElementById('status');
  if (canvas && controls && status) {
    mountWebPilot(canvas, controls, status);
    window.__MVL_BOOTED__ = true;
  }
}
