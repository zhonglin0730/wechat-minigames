import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import http from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const WX_CAPSULE_PORTRAIT = { top: 51, bottom: 83, left: 291, right: 378, width: 87, height: 32 };
export const WX_CAPSULE_LANDSCAPE = { top: 12, bottom: 44, left: 745, right: 832, width: 87, height: 32 };

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

/**
 * 检查控件矩形是否与微信右上角胶囊安全区重叠。
 */
export function checkControlsClearCapsule(controls, capsuleRect = WX_CAPSULE_PORTRAIT) {
  const collisions = [];
  for (const ctrl of controls || []) {
    if (!ctrl || !(ctrl.w > 0 && ctrl.h > 0)) continue;
    const x1 = Number(ctrl.x);
    const y1 = Number(ctrl.y);
    const x2 = x1 + Number(ctrl.w);
    const y2 = y1 + Number(ctrl.h);
    const overlap =
      x1 < capsuleRect.right &&
      x2 > capsuleRect.left &&
      y1 < capsuleRect.bottom &&
      y2 > capsuleRect.top;
    if (overlap) {
      collisions.push({
        id: ctrl.id || '',
        label: ctrl.label || '',
        rect: { x: x1, y: y1, w: Number(ctrl.w), h: Number(ctrl.h) },
      });
    }
  }
  return collisions;
}

/**
 * 为 Playwright 上下文与页面挂载微信胶囊视觉仿真、安全区注入与零外网请求审计。
 */
export async function attachWechatBrowserSim(context, page, options = {}) {
  const orientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
  const cap = orientation === 'landscape' ? WX_CAPSULE_LANDSCAPE : WX_CAPSULE_PORTRAIT;
  const vw = options.width ?? (orientation === 'landscape' ? 844 : 390);
  const vh = options.height ?? (orientation === 'landscape' ? 390 : 844);
  const bottomInset = orientation === 'landscape' ? 21 : 34;

  await context.addInitScript(
    ({ capRect, width, height, bottomPad }) => {
      const topHudY = capRect.bottom + 8;
      const safeArea = {
        top: capRect.top,
        bottom: height - bottomPad,
        left: 0,
        right: width,
        width,
        height: height - capRect.top - bottomPad,
        capsule: { ...capRect },
        topHudY,
      };
      window.__wxSafeArea = safeArea;

      const applySafeVars = () => {
        const rootEl = document.documentElement;
        if (rootEl && rootEl.style) {
          rootEl.style.setProperty('--safe-top', `${topHudY}px`, 'important');
          rootEl.style.setProperty('--safe-bottom', `${bottomPad}px`, 'important');
        }
      };
      applySafeVars();
      document.addEventListener('readystatechange', applySafeVars);

      if (!window.wx) {
        const storage = new Map();
        const winInfo = {
          windowWidth: width,
          windowHeight: height,
          screenWidth: width,
          screenHeight: height,
          pixelRatio: 2,
          statusBarHeight: height > width ? 47 : 0,
          safeArea: {
            top: safeArea.top,
            bottom: safeArea.bottom,
            left: 0,
            right: width,
            width,
            height: safeArea.height,
          },
        };
        window.wx = {
          getWindowInfo: () => ({ ...winInfo }),
          getSystemInfoSync: () => ({ ...winInfo, platform: 'devtools', brand: 'iPhone', model: 'iPhone 15' }),
          getDeviceInfo: () => ({ platform: 'devtools', brand: 'iPhone', model: 'iPhone 15' }),
          getMenuButtonBoundingClientRect: () => ({ ...capRect }),
          getStorageSync: (k) => storage.get(String(k)) ?? '',
          setStorageSync: (k, v) => { storage.set(String(k), String(v)); },
        };
      }

      const mountOverlay = () => {
        applySafeVars();
        if (document.getElementById('__shared-wx-capsule-overlay')) return;
        const host = document.body || document.documentElement;
        if (!host) return;
        const pill = document.createElement('div');
        pill.id = '__shared-wx-capsule-overlay';
        pill.style.cssText =
          `position:fixed;left:${capRect.left}px;top:${capRect.top}px;width:${capRect.width}px;height:${capRect.height}px;` +
          'border-radius:16px;background:rgba(0,0,0,0.62);border:1px solid rgba(255,255,255,0.34);' +
          'display:flex;align-items:center;justify-content:space-around;box-sizing:border-box;padding:0 8px;' +
          'pointer-events:none;z-index:2147483647;color:#fff;font:700 13px/1 -apple-system,sans-serif;';
        pill.innerHTML =
          '<span style="letter-spacing:1.5px">•••</span>' +
          '<span style="width:1px;height:16px;background:rgba(255,255,255,0.28)"></span>' +
          '<span style="font-size:15px">◎</span>';
        host.appendChild(pill);
        try { window.dispatchEvent(new Event('resize')); } catch {}
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountOverlay, { once: true });
      } else {
        mountOverlay();
      }
      window.addEventListener('load', () => {
        applySafeVars();
        try { window.dispatchEvent(new Event('resize')); } catch {}
      }, { once: true });
    },
    { capRect: cap, width: vw, height: vh, bottomPad: bottomInset }
  );

  const errors = [];
  const externalRequests = [];
  const allowedOrigin = options.allowedOrigin || '';

  page.on('pageerror', (err) => errors.push(String(err?.message || err).slice(0, 300)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 300));
  });
  page.on('request', (req) => {
    const url = req.url();
    if (url.startsWith('file://') || url.startsWith('data:') || url.startsWith('blob:')) return;
    if (allowedOrigin && url.startsWith(allowedOrigin)) return;
    if (/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\//i.test(url)) return;
    externalRequests.push(url.slice(0, 200));
  });

  return {
    capsuleRect: cap,
    getReport() {
      return { errors: [...errors], externalRequests: [...externalRequests] };
    },
  };
}

function loadPlaywright() {
  const roots = [
    resolve(process.cwd(), 'package.json'),
    resolve(import.meta.dirname, '..', 'games', 'roll-it-clean', 'package.json'),
    resolve(import.meta.dirname, '..', 'games', 'link-the-cats', 'package.json'),
  ];
  for (const pkgPath of roots) {
    if (!existsSync(pkgPath)) continue;
    const req = createRequire(pkgPath);
    for (const mod of ['@playwright/test', 'playwright-core']) {
      try {
        const pw = req(mod);
        if (pw?.chromium) return pw;
      } catch {
        // 继续尝试
      }
    }
  }
  throw new Error('未找到 @playwright/test 或 playwright-core，无法启动微信胶囊视觉检查浏览器。');
}

async function startStaticServer(rootDir) {
  const absRoot = resolve(rootDir);
  const server = http.createServer(async (req, res) => {
    try {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const fullPath = resolve(absRoot, rel);
      if (!fullPath.startsWith(absRoot)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      const data = await readFile(fullPath);
      const mime = MIME_TYPES[extname(fullPath).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime });
      res.end(data);
    } catch {
      if ((req.url || '').split('?')[0] === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      res.writeHead(404);
      res.end('Not found');
    }
  });
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
  const addr = server.address();
  return {
    url: `http://127.0.0.1:${addr.port}/`,
    close: () => new Promise((resolveClose) => server.close(resolveClose)),
  };
}

async function launchLocalBrowser(chromium) {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch {
      // 尝试下一个本机浏览器
    }
  }
  return await chromium.launch({ headless: true });
}

function parseCliArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      out[key] = next;
      i++;
    } else {
      out[key] = true;
    }
  }
  return out;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const args = parseCliArgs(process.argv.slice(2));
  const orientation = args.orientation === 'landscape' ? 'landscape' : 'portrait';
  const cap = orientation === 'landscape' ? WX_CAPSULE_LANDSCAPE : WX_CAPSULE_PORTRAIT;
  const vw = orientation === 'landscape' ? 844 : 390;
  const vh = orientation === 'landscape' ? 390 : 844;
  const outPath = resolve(args.out || 'artifacts/wechat-capsule-390.png');
  const waitMs = Number(args['wait-ms'] || 1400);

  let server = null;
  let browser = null;
  try {
    let targetUrl = '';
    if (args['serve-dir']) {
      server = await startStaticServer(args['serve-dir']);
      targetUrl = args.entry ? new URL(String(args.entry).replace(/^\/+/, ''), server.url).href : server.url;
    } else if (args.entry) {
      const str = String(args.entry);
      targetUrl = /^https?:\/\//i.test(str) ? str : pathToFileURL(resolve(str)).href;
    } else {
      throw new Error('请传入 --serve-dir 或 --entry');
    }

    const { chromium } = loadPlaywright();
    browser = await launchLocalBrowser(chromium);
    const context = await browser.newContext({
      viewport: { width: vw, height: vh },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    const sim = await attachWechatBrowserSim(context, page, {
      orientation,
      width: vw,
      height: vh,
      allowedOrigin: server ? server.url : '',
    });

    await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(waitMs);

    const controls = await page.evaluate((customExpr) => {
      if (customExpr) {
        try {
          const val = (0, eval)(customExpr);
          if (Array.isArray(val)) return val;
        } catch {
          return [];
        }
      }
      return Array.from(document.querySelectorAll('#controls button, button'))
        .map((btn, idx) => {
          const r = btn.getBoundingClientRect();
          return {
            id: btn.id || btn.dataset?.controlId || btn.dataset?.action || `btn-${idx}`,
            label: (btn.textContent || btn.getAttribute('aria-label') || '').trim(),
            x: r.x,
            y: r.y,
            w: r.width,
            h: r.height,
          };
        })
        .filter((item) => item.w > 0 && item.h > 0);
    }, typeof args['controls-expr'] === 'string' ? args['controls-expr'] : '');

    const collisions = checkControlsClearCapsule(controls, cap);
    await mkdir(resolve(outPath, '..'), { recursive: true });
    await page.screenshot({ path: outPath, type: 'png' });

    const simReport = sim.getReport();
    const passed =
      collisions.length === 0 &&
      simReport.errors.length === 0 &&
      simReport.externalRequests.length === 0;

    const summary = {
      passed,
      url: targetUrl,
      viewport: { width: vw, height: vh },
      capsuleRect: cap,
      screenshot: outPath,
      controlsChecked: controls.length,
      collisions,
      errors: simReport.errors,
      externalRequests: simReport.externalRequests,
    };
    console.log(JSON.stringify(summary, null, 2));
    if (!passed) process.exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await server.close().catch(() => {});
  }
}
