import { readFile, writeFile, mkdir, readdir, stat, cp, unlink } from 'node:fs/promises';
import { resolve, posix } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { auditWechatPackage } from '../../../shared/wechat-audit.mjs';

const root = resolve(import.meta.dirname, '..');
const assetSrcDir = resolve(root, 'public/assets/paper');
const distDir = resolve(root, 'dist');
const wxDir = resolve(root, 'dist-wechat');
const wxStageDir = resolve(wxDir, 'stage');
const wxPaperDir = resolve(wxDir, 'paper');
const wxTownsDir = resolve(wxDir, 'paper-towns');
const wxDistantDir = resolve(wxDir, 'paper-towns-2');

const MAIN_BUDGET_BYTES = 256 * 1024;
const SUBPACKAGE_BUDGET_BYTES = 2 * 1024 * 1024;

const TOWN_SUBPACKAGE_FILES = new Set([
  'bento-parcels.webp',
  'kitchen-stove.webp', 'kitchen-food.webp', 'stall-trays.webp', 'fishing-bank.webp', 'museum-fish-prints.webp', 'museum-field-prints.webp',
  'visitor-porch.webp', 'visitor-rowboat.webp', 'visitor-handoff.webp',
  'riverbend-diorama.webp',
  'mistsong-diorama.webp',
  'wheatfield-diorama.webp',
  'bambooshade-diorama.webp',
  'breezeport-diorama.webp',
  'starhill-diorama.webp',
  'island-coral.webp',
  'island-lotus.webp',
  'island-onsen.webp',
]);

// 1. 校验资源清单存在与完整性
const manifestRaw = await readFile(resolve(assetSrcDir, 'manifest.json'), 'utf8');
const manifest = JSON.parse(manifestRaw);
const assetFiles = manifest.assets.map((a) => a.file);
for (const file of assetFiles) {
  await stat(resolve(assetSrcDir, file));
}

function transpileToCjs(tsSource) {
  const stripped = stripTypeScriptTypes(tsSource, { mode: 'strip' });
  const lines = stripped.split(/\r?\n/);
  const out = [];
  let inImport = false;
  let importBuf = '';

  function emitImport(stmt) {
    const m = stmt.match(/import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]\s*;?/);
    if (!m) return '';
    const spec = m[1].trim();
    const target = m[2].replace(/\.tsx?$/, '');
    if (spec.startsWith('{')) {
      const cleaned = spec.replace(/\btype\s+/g, '').replace(/\s+as\s+/g, ': ');
      return `const ${cleaned} = require('${target}');`;
    }
    return `const ${spec} = require('${target}');`;
  }

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (inImport) {
      importBuf += ' ' + line.trim();
      if (/from\s+['"][^'"]+['"]\s*;?/.test(importBuf)) {
        out.push(emitImport(importBuf));
        inImport = false;
        importBuf = '';
      }
      continue;
    }

    const trimmed = line.trim();
    if (/^import\s+/.test(trimmed)) {
      if (/^import\s+type\b/.test(trimmed)) {
        continue;
      }
      if (/from\s+['"][^'"]+['"]\s*;?/.test(trimmed)) {
        out.push(emitImport(trimmed));
      } else {
        inImport = true;
        importBuf = trimmed;
      }
      continue;
    }

    if (/^declare\s+/.test(trimmed)) continue;

    line = line
      .replace(/^export\s+async\s+function\s+([A-Za-z0-9_$]+)/, (_, fn) => {
        return `var ${fn} = exports.${fn} = async function ${fn}`;
      })
      .replace(/^export\s+function\s+([A-Za-z0-9_$]+)/, (_, fn) => {
        return `var ${fn} = exports.${fn} = function ${fn}`;
      })
      .replace(/^export\s+const\s+([A-Za-z0-9_$]+)/, (_, name) => {
        return `const ${name} = exports.${name}`;
      })
      .replace(/^export\s+class\s+([A-Za-z0-9_$]+)/, (_, cls) => {
        return `const ${cls} = exports.${cls} = class ${cls}`;
      });

    // 剥除 stripTypeScriptTypes 残留空行与整行注释，压缩脚本体积
    if (/^\s*$/.test(line) || /^\s*\/\/.*/.test(line)) {
      continue;
    }

    out.push(line);
  }
  return out.join('\n');
}

async function bundleFrom(entryRel) {
  const visited = new Map();

  async function loadModule(relPath) {
    const normalized = relPath.replace(/\.tsx?$/, '');
    if (visited.has(normalized)) return;
    const abs = resolve(root, normalized + '.ts');
    const raw = await readFile(abs, 'utf8');
    const cjs = transpileToCjs(raw);
    const deps = [];
    const reqRe = /require\(['"]([^'"]+)['"]\)/g;
    let m;
    while ((m = reqRe.exec(cjs)) !== null) {
      const target = m[1];
      const baseDir = posix.dirname(normalized);
      const depPath = posix.normalize(posix.join(baseDir, target));
      deps.push([target, depPath]);
    }
    let rewritten = cjs;
    for (const [rawSpec, depPath] of deps) {
      rewritten = rewritten.replaceAll(`require('${rawSpec}')`, `require('${depPath}')`);
    }
    visited.set(normalized, rewritten);
    for (const [, depPath] of deps) {
      await loadModule(depPath);
    }
  }

  await loadModule(entryRel);

  const entries = Array.from(visited.entries())
    .map(([id, code]) => `${JSON.stringify(id)}: function(module, exports, require) {\n${code}\n}`)
    .join(',\n');

  return `(function() {
  var modules = {
${entries}
  };
  var cache = {};
  function require(id) {
    if (!cache[id]) {
      var mod = { exports: {} };
      cache[id] = mod;
      if (!modules[id]) throw new Error('Module not found: ' + id);
      modules[id](mod, mod.exports, require);
    }
    return cache[id].exports;
  }
  require(${JSON.stringify(entryRel.replace(/\.tsx?$/, ''))});
})();\n`;
}

function makeWechatBootEntry() {
  return `(function() {
  globalThis.__MVL_HOST_BOOTLOADER__ = true;
  if (typeof wx === 'undefined') return;
  if (typeof wx.onError === 'function') {
    wx.onError(function(err) {
      if (globalThis.__MVL_BOOT_OK__ || globalThis.__MVL_BOOT_ERR_SHOWN__) return;
      globalThis.__MVL_BOOT_ERR_SHOWN__ = true;
      var msg = (err && err.message) ? err.message : String(err || '未知异常');
      if (typeof wx.showModal === 'function') {
        try { wx.showModal({ title: '喵村来信启动诊断', content: String(msg).slice(0, 300), showCancel: false }); } catch (e) {}
      }
    });
  }
  try {
    var canvas = globalThis.__MVL_MAIN_CANVAS__ || wx.createCanvas();
    globalThis.__MVL_MAIN_CANVAS__ = canvas;
    var ctx = canvas.getContext('2d');
    var info = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
    var dpr = Math.min(2, Math.max(1, info.pixelRatio || 1));
    var w = info.windowWidth || 390;
    var h = info.windowHeight || 844;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#faf3e4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e4637';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 22px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('喵村来信 · 旅人小院', w / 2, h / 2 - 14);
    ctx.fillStyle = '#786b56';
    ctx.font = '500 13px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('正在铺开喵村信笺…', w / 2, h / 2 + 18);
  } catch (e) {}
  function startStage() {
    if (typeof globalThis.__MVL_START_STAGE__ === 'function') {
      globalThis.__MVL_START_STAGE__();
      return;
    }
    try {
      require('./stage/game.js');
      if (typeof globalThis.__MVL_START_STAGE__ === 'function') {
        globalThis.__MVL_START_STAGE__();
      }
    } catch (err) {
      console.error('[wechat-boot]', err);
    }
  }
  if (typeof wx.loadSubpackage === 'function') {
    wx.loadSubpackage({
      name: 'stage',
      success: startStage,
      fail: startStage,
    });
  } else {
    startStage();
  }
})();\n`;
}

function makeHtml(bundleCode, assetBase) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" href="data:,">
<title>喵村来信 · 旅人小院</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#e4dccb;font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif}
  body{display:flex;justify-content:center;align-items:center}
  #app{position:relative;width:min(100%,440px);height:100vh;max-height:940px;height:min(100dvh,940px);background:#dfe6de;touch-action:none;user-select:none;box-shadow:0 8px 42px rgba(48,42,30,0.16);overflow:hidden}
  canvas{display:block;width:100%;height:100%}
  #controls{position:absolute;inset:0;pointer-events:none}
  #controls button{position:absolute;opacity:0;pointer-events:none;border:0;padding:0;background:transparent}
  #controls button:focus-visible{opacity:1;outline:2px solid #c84b31;border-radius:22px}
  #status{position:fixed;top:0;left:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
</style>
</head>
<body>
<main id="app" aria-label="喵村来信">
  <canvas id="game" aria-label="喵村来信旅人小院"></canvas>
  <div id="controls"></div>
  <p id="status" role="status" aria-live="polite"></p>
</main>
<script>window.__MVL_ASSET_BASE__=${JSON.stringify(assetBase)};</script>
<script>
${bundleCode}
</script>
</body>
</html>
`;
}

const webBundle = await bundleFrom('src/platform/web');
const wechatStageBundle = await bundleFrom('src/platform/wechat');
const wechatBootEntry = makeWechatBootEntry();
new vm.Script(webBundle);
new vm.Script(wechatStageBundle);
new vm.Script(wechatBootEntry);

// 输出根目录直开 HTML（资源指向 ./public/assets/paper/，同时生成 play.html 与 toy-slice.html 兼容旧预览链接）
const rootHtml = makeHtml(webBundle, './public/assets/paper/');
await writeFile(resolve(root, 'play.html'), rootHtml, 'utf8');
await writeFile(resolve(root, 'toy-slice.html'), rootHtml, 'utf8');

// 输出标准 Web dist/
const distAssetsDir = resolve(distDir, 'assets/paper');
await mkdir(distAssetsDir, { recursive: true });
for (const existing of await readdir(distAssetsDir)) {
  if (existing.endsWith('.webp') && !assetFiles.includes(existing)) {
    await unlink(resolve(distAssetsDir, existing));
  }
}
for (const file of assetFiles) {
  await cp(resolve(assetSrcDir, file), resolve(distAssetsDir, file));
}
await writeFile(resolve(distDir, 'index.html'), makeHtml(webBundle, './assets/paper/'), 'utf8');

// 输出微信极简引导主包 + stage 代码分包 + paper / paper-towns 双美术分包
await mkdir(wxDir, { recursive: true });
await mkdir(wxStageDir, { recursive: true });
await mkdir(wxPaperDir, { recursive: true });
await mkdir(wxTownsDir, { recursive: true });
await mkdir(wxDistantDir, { recursive: true });

const corePaperFiles = assetFiles.filter((f) => !TOWN_SUBPACKAGE_FILES.has(f) && f!=='tea-jar.webp');
const townPaperFiles = assetFiles.filter((f) => TOWN_SUBPACKAGE_FILES.has(f));

for (const existing of await readdir(wxPaperDir)) {
  if (existing.endsWith('.webp') && !corePaperFiles.includes(existing)) {
    await unlink(resolve(wxPaperDir, existing));
  }
}
for (const existing of await readdir(wxTownsDir)) {
  if (existing.endsWith('.webp') && !townPaperFiles.includes(existing)) {
    await unlink(resolve(wxTownsDir, existing));
  }
}
for (const file of corePaperFiles) {
  await cp(resolve(assetSrcDir, file), resolve(wxPaperDir, file));
}
for (const file of townPaperFiles) {
  await cp(resolve(assetSrcDir, file), resolve(wxTownsDir, file));
}

await writeFile(resolve(wxStageDir, 'game.js'), wechatStageBundle, 'utf8');
await writeFile(resolve(wxPaperDir, 'game.js'), '// 喵村来信核心庭院与角色纸艺分包\n', 'utf8');
await writeFile(resolve(wxTownsDir, 'game.js'), '// 喵村来信外镇微缩箱庭纸艺分包\n', 'utf8');
await cp(resolve(assetSrcDir,'tea-jar.webp'),resolve(wxDistantDir,'tea-jar.webp'));
await writeFile(resolve(wxDistantDir, 'game.js'), '// 外镇柜台美术\n', 'utf8');
await writeFile(resolve(wxDir, 'game.js'), wechatBootEntry, 'utf8');
await writeFile(
  resolve(wxDir, 'game.json'),
  JSON.stringify(
    {
      deviceOrientation: 'portrait',
      subpackages: [
        { name: 'stage', root: 'stage/' },
        { name: 'paper', root: 'paper/' },
        { name: 'paper-towns', root: 'paper-towns/' },
        { name: 'paper-towns-2', root: 'paper-towns-2/' },
      ],
    },
    null,
    2
  ),
  'utf8'
);
const appid = process.env.MEOW_VILLAGE_APP_ID || process.env.WECHAT_APPID || 'touristappid';
await writeFile(
  resolve(wxDir, 'project.config.json'),
  JSON.stringify(
    {
      description: '喵村来信 · 微信小游戏',
      appid,
      projectname: 'meow-village-letters',
      compileType: 'game',
      miniprogramRoot: './',
      setting: { es6: true, minified: true },
      packOptions: { ignore: [{ type: 'glob', value: '**/*.md' }] },
    },
    null,
    2
  ),
  'utf8'
);

async function dirSize(dir) {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.toLowerCase().endsWith('.md')) continue;
    const p = resolve(dir, entry.name);
    total += entry.isDirectory() ? await dirSize(p) : (await stat(p)).size;
  }
  return total;
}

const stageBytes = await dirSize(wxStageDir);
const paperBytes = await dirSize(wxPaperDir);
const paperTownsBytes = await dirSize(wxTownsDir);
const distantBytes = await dirSize(wxDistantDir);
const totalWxBytes = await dirSize(wxDir);
const mainBytes = totalWxBytes - stageBytes - paperBytes - paperTownsBytes - distantBytes;

if (mainBytes > MAIN_BUDGET_BYTES) {
  throw new Error(`微信主包超出预算: ${mainBytes} > ${MAIN_BUDGET_BYTES} 字节`);
}
for (const [pkgName, pkgBytes] of [
  ['stage', stageBytes],
  ['paper', paperBytes],
  ['paper-towns', paperTownsBytes],
  ['paper-towns-2', distantBytes],
]) {
  if (pkgBytes > SUBPACKAGE_BUDGET_BYTES) {
    throw new Error(`微信 ${pkgName} 分包超出预算: ${pkgBytes} > ${SUBPACKAGE_BUDGET_BYTES} 字节`);
  }
}

await auditWechatPackage({
  distDir: wxDir,
  title: '喵村来信',
  gameKey: 'meow-village-letters',
  orientation: 'portrait',
  mainBudgetBytes: MAIN_BUDGET_BYTES,
  subpackageBudgetBytes: SUBPACKAGE_BUDGET_BYTES,
});

console.log(
  JSON.stringify(
    {
      webHtml: 'play.html',
      compatHtml: 'toy-slice.html',
      webBytes: Buffer.byteLength(rootHtml, 'utf8'),
      wechatMainBytes: mainBytes,
      mainBudgetBytes: MAIN_BUDGET_BYTES,
      mainUsagePct: Number(((mainBytes / MAIN_BUDGET_BYTES) * 100).toFixed(2)),
      stageSubpackageBytes: stageBytes,
      stageUsagePct: Number(((stageBytes / SUBPACKAGE_BUDGET_BYTES) * 100).toFixed(2)),
      paperSubpackageBytes: paperBytes,
      paperUsagePct: Number(((paperBytes / SUBPACKAGE_BUDGET_BYTES) * 100).toFixed(2)),
      paperTownsSubpackageBytes: paperTownsBytes,
      distantSubpackageBytes: distantBytes,
      paperTownsUsagePct: Number(((paperTownsBytes / SUBPACKAGE_BUDGET_BYTES) * 100).toFixed(2)),
      subpackageBudgetBytes: SUBPACKAGE_BUDGET_BYTES,
    },
    null,
    2
  )
);
