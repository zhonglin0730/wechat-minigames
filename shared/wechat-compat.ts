/**
 * 微信小游戏轻量运行时兼容补丁（供多款游戏共用，纯平台无关 TS，不依赖 DOM 全局标识符）。
 */

export interface WechatViewportMetrics {
  valid: boolean;
  width: number;
  height: number;
  dpr: number;
  top: number;
  bottom: number;
  capsule: {
    top: number;
    bottom: number;
    left: number;
    right: number;
    width: number;
    height: number;
  } | null;
}

export interface WechatViewportOptions {
  fallbackWidth?: number;
  fallbackHeight?: number;
  minTop?: number;
  minBottom?: number;
  maxDpr?: number;
  capsuleGap?: number;
}

export interface WxBootErrorGuard {
  markBootOk(): void;
  report(prefix: string, err: unknown): void;
}

/**
 * 幂等为微信 Canvas 2D 上下文补齐 roundRect 与 ellipse，避免老版本基础库报未定义。
 */
export function patchCanvas2DCompat<T>(ctx: T): T {
  const g = ctx as Record<string, any> | null | undefined;
  if (!g || typeof g !== 'object' || g.__sharedWx2dPatched) return ctx;
  g.__sharedWx2dPatched = true;

  if (typeof g.roundRect !== 'function') {
    g.roundRect = function (rx: number, ry: number, rw: number, rh: number, radii?: number | number[]) {
      const raw = Array.isArray(radii) ? Number(radii[0] || 0) : Number(radii || 0);
      const r = Math.max(0, Math.min(raw, Math.abs(rw) * 0.5, Math.abs(rh) * 0.5));
      g.moveTo(rx + r, ry);
      g.lineTo(rx + rw - r, ry);
      g.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
      g.lineTo(rx + rw, ry + rh - r);
      g.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
      g.lineTo(rx + r, ry + rh);
      g.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
      g.lineTo(rx, ry + r);
      g.quadraticCurveTo(rx, ry, rx + r, ry);
      g.closePath();
    };
  }

  if (typeof g.ellipse !== 'function') {
    g.ellipse = function (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      rot: number,
      startA?: number,
      endA?: number,
      ccw?: boolean
    ) {
      g.save();
      g.translate(cx, cy);
      if (rot) g.rotate(rot);
      g.scale(rx || 1, ry || 1);
      g.arc(0, 0, 1, startA || 0, endA === undefined ? Math.PI * 2 : endA, !!ccw);
      g.restore();
    };
  }

  return ctx;
}

/**
 * 统一读取微信窗口尺寸、DPR 与右上角胶囊安全区（优先 wx.getWindowInfo，降级 getSystemInfoSync）。
 */
export function readWechatViewport(wxApi: any, opts: WechatViewportOptions = {}): WechatViewportMetrics {
  const fallbackWidth = opts.fallbackWidth ?? 390;
  const fallbackHeight = opts.fallbackHeight ?? 844;
  const minTop = opts.minTop ?? 8;
  const minBottom = opts.minBottom ?? 8;
  const maxDpr = opts.maxDpr ?? 2;
  const capsuleGap = opts.capsuleGap ?? 8;

  let info: any = null;
  try {
    info = typeof wxApi?.getWindowInfo === 'function' ? wxApi.getWindowInfo() : wxApi?.getSystemInfoSync?.();
  } catch {
    info = null;
  }

  const rawW = Number(info?.windowWidth ?? info?.screenWidth ?? 0);
  const rawH = Number(info?.windowHeight ?? info?.screenHeight ?? 0);
  const valid = Number.isFinite(rawW) && rawW > 0 && Number.isFinite(rawH) && rawH > 0;
  const width = valid ? rawW : fallbackWidth;
  const height = valid ? rawH : fallbackHeight;

  const rawDpr = Number(info?.pixelRatio || 1);
  const dpr = Math.min(maxDpr, Math.max(1, Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1));

  let capsule: WechatViewportMetrics['capsule'] = null;
  try {
    const rect = typeof wxApi?.getMenuButtonBoundingClientRect === 'function'
      ? wxApi.getMenuButtonBoundingClientRect()
      : null;
    if (rect && Number(rect.bottom) > 0) {
      const capTop = Number(rect.top || 0);
      const capBottom = Number(rect.bottom || 0);
      const capWidth = Number(rect.width || 87);
      const capRight = Number(rect.right || Math.max(0, width - 12));
      const capLeft = Number(rect.left ?? Math.max(0, capRight - capWidth));
      capsule = {
        top: capTop,
        bottom: capBottom,
        left: capLeft,
        right: capRight,
        width: capWidth,
        height: Number(rect.height || Math.max(0, capBottom - capTop)),
      };
    }
  } catch {
    capsule = null;
  }

  const safeTop = Number(info?.safeArea?.top ?? 0);
  const safeBottom = Number(info?.safeArea?.bottom ?? height);
  const capsuleBottom = capsule ? capsule.bottom : 0;
  const top = Math.max(
    minTop,
    Number.isFinite(safeTop) ? safeTop : 0,
    capsuleBottom > 0 ? capsuleBottom + capsuleGap : 0
  );
  const bottom = Math.max(minBottom, Number.isFinite(safeBottom) ? height - safeBottom : 0);

  return { valid, width, height, dpr, top, bottom, capsule };
}

/**
 * 归一化 wx.getPerformance().now()，兼容部分真机返回微秒（> 1e13）导致 dt 爆炸的问题。
 */
export function normalizeWxPerfNow(wxApi: any): number {
  try {
    const perfObj = typeof wxApi?.getPerformance === 'function' ? wxApi.getPerformance() : null;
    const rawTs = typeof perfObj?.now === 'function' ? Number(perfObj.now()) : NaN;
    if (Number.isFinite(rawTs) && rawTs >= 0) {
      return rawTs > 1e13 ? rawTs * 0.001 : rawTs;
    }
  } catch {
    // 忽略读取异常，回退 Date.now()
  }
  return Date.now();
}

/**
 * 弹出一次性启动异常诊断提示，避免真机体验版白屏无法定位问题。
 */
export function showWxBootError(wxApi: any, prefix: string, err: unknown, title = '启动异常诊断'): void {
  const detail = err && typeof err === 'object' && 'message' in err
    ? String((err as { message?: unknown }).message ?? err)
    : String(err ?? '未知异常');
  const msg = `${prefix}: ${detail}`;
  try {
    console.error('[wx-boot-error]', err);
  } catch {
    // 忽略控制台输出异常
  }
  if (wxApi && typeof wxApi.showModal === 'function') {
    try {
      wxApi.showModal({
        title,
        content: msg.slice(0, 300),
        showCancel: false,
      });
    } catch {
      // 忽略弹窗异常
    }
  }
}

/**
 * 安装启动期 wx.onError 诊断守护；首帧就绪后调用 markBootOk() 关闭弹窗以免打扰游玩。
 */
export function installWxBootErrorGuard(wxApi: any, title = '启动异常诊断'): WxBootErrorGuard {
  let bootOk = false;
  let modalShown = false;

  const report = (prefix: string, err: unknown) => {
    if (modalShown) {
      try { console.error('[wx-runtime-error]', prefix, err); } catch { /* ignore */ }
      return;
    }
    modalShown = true;
    showWxBootError(wxApi, prefix, err, title);
  };

  if (wxApi && typeof wxApi.onError === 'function') {
    try {
      wxApi.onError((err: unknown) => {
        if (!bootOk) {
          report('运行时异常', err);
        } else {
          try { console.error('[wx-runtime-error]', err); } catch { /* ignore */ }
        }
      });
    } catch {
      // 忽略监听注册异常
    }
  }

  return {
    markBootOk() {
      bootOk = true;
    },
    report,
  };
}
