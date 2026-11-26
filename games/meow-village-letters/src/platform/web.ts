// 《喵村来信》Web 平台适配器、无障碍热区同步与背景乐手势解锁
import { MeowVillageEngine } from '../core/engine.ts';
import { sanitizeViewport, type ValidViewport } from '../core/slice.ts';
import type { SaveState } from '../core/types.ts';
import { PilotAppRenderer, type UiButton, type UiScreen } from '../render/pilot-app.ts';
import { loadWebSliceAssets } from './assets.ts';
import { createSliceAudio } from './audio.ts';
import { loadSaveState, saveStateToStore, type KeyValueStore } from './storage.ts';

export interface PilotDebugHandle {
  getScreen(): UiScreen;
  getState(): SaveState;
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
  const isFreshSession = params.get('fresh') === '1';
  const skipTitle = params.get('skipTitle') === '1';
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
  const recovered = engine.recoverPendingAdRewards();
  if (recovered > 0) {
    saveStateToStore(store, engine.state);
  }

  const audio = createSliceAudio();
  const syncAudio = () => {
    audio.setMuted(engine.state.settings.muted);
    audio.setBgmMuted(engine.state.settings.bgmMuted);
  };
  syncAudio();

  const initialScreen: UiScreen = skipTitle
    ? engine.state.activeCatId
      ? 'courtyard'
      : 'cat_roster'
    : 'title_home';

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
    }
  );

  if (loaded.versionWarning) {
    app.showToast(loaded.versionWarning);
  }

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
    const dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    clockSec += dt;

    const animActive = app.step(dt);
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

  function canvasPoint(ev: PointerEvent): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  let downBtnId: string | null = null;
  canvas.addEventListener('pointerdown', (ev) => {
    const pt = canvasPoint(ev);
    const hit = app.findButtonAt(pt.x, pt.y);
    downBtnId = hit ? hit.id : null;
    app.setPressedId(downBtnId);
    wake();
  });

  window.addEventListener('pointerup', (ev) => {
    const pt = canvasPoint(ev);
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

  window.addEventListener('pointercancel', () => {
    downBtnId = null;
    app.setPressedId(null);
    wake();
  });

  window.addEventListener('resize', () => {
    wake();
  });

  window.__MVL_PILOT__ = {
    getScreen: () => app.screen,
    getState: () => engine.state,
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
