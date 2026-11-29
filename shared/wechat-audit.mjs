import { existsSync } from 'node:fs';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

export const WX_PLATFORM_MAIN_LIMIT = 4 * 1024 * 1024;
export const WX_PLATFORM_SUBPACKAGE_LIMIT = 4 * 1024 * 1024;
export const WX_PLATFORM_TOTAL_LIMIT = 30 * 1024 * 1024;

function emptyBreakdown() {
  return { codeBytes: 0, imageBytes: 0, audioBytes: 0, otherBytes: 0, totalBytes: 0, files: [] };
}

async function scanPackageBytes(rootDir, excludedRoots, relPrefix = '', bucket = emptyBreakdown()) {
  const entries = await readdir(rootDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.DS_Store') continue;
    if (entry.name.toLowerCase().endsWith('.md')) continue;
    const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    if (excludedRoots.includes(rel)) continue;
    const full = join(rootDir, entry.name);
    if (entry.isDirectory()) {
      await scanPackageBytes(full, excludedRoots, rel, bucket);
      continue;
    }
    if (!entry.isFile()) continue;
    const size = (await stat(full)).size;
    const ext = extname(entry.name).toLowerCase();
    if (ext === '.js' || ext === '.json') bucket.codeBytes += size;
    else if (['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext)) bucket.imageBytes += size;
    else if (['.mp3', '.wav', '.ogg', '.m4a', '.aac'].includes(ext)) bucket.audioBytes += size;
    else bucket.otherBytes += size;
    bucket.totalBytes += size;
    bucket.files.push({ rel, ext, size });
  }
  return bucket;
}

function formatSystemItem(entry, defaultLabel) {
  if (entry && typeof entry === 'object' && 'text' in entry) {
    return `**${entry.label || defaultLabel}**：${entry.text}`;
  }
  return `**${defaultLabel}**：${entry}`;
}

function buildSubmissionDraft({
  title,
  appid,
  orientation,
  intro,
  releaseNotes,
  reviewNotes,
  monetization = '纯激励视频广告（IAA），无任何内购、强制插屏或底部横幅广告',
  privacySummary,
  systems,
  screenshotChecklist,
}) {
  const orientationZh = orientation === 'landscape' ? '横屏' : '竖屏';
  const sys = {
    currency: '游戏内仅设正常游玩关卡/任务免费产出的虚拟积分或代币，不支持任何人民币充值购买或反向兑换。',
    props: '游戏内辅助道具（如提示、重排、撤回等）仅用于单局解围，均通过免费途径或自愿激励视频获取，无现金付费道具。',
    settings: '支持玩家随时独立开关背景音乐、音效及震动反馈（如适用），并提供清晰的主界面返回与重置/重开入口。',
    workshop: '收集与装饰系统仅消耗游玩产出的免费虚拟资源解锁外观，无现金购买入口。',
    custom: '纯单机/轻量存档玩法，无玩家自由输入昵称签名、无公屏聊天、无自定义图片上传等 UGC 内容。',
    ...(systems || {}),
  };

  const introText =
    intro ||
    `《${title}》是一款轻松上手的原创${orientationZh}休闲小游戏，随时开局、节奏明快，适合碎片时间放松体验。`;
  const notesList = Array.isArray(releaseNotes) && releaseNotes.length > 0
    ? releaseNotes
    : [
        `《${title}》版本体验优化，完善核心玩法与触控手感反馈；`,
        '适配微信右上角胶囊安全区与不同分辨率机型显示；',
        '完善音效设置开关、存档恢复及健康游戏忠告提示。',
      ];
  const releaseNotesBlock = notesList.map((line, i) => `  > ${i + 1}. ${line}`).join('\n');
  const reviewNoteText =
    reviewNotes ||
    '纯单机休闲小游戏，无需登录、无任何内购或充值入口，打开即可直接体验核心玩法。';
  const privacyText =
    privacySummary ||
    '当前版本仅使用微信本地缓存保存关卡与设置进度，不采集手机号、头像昵称、位置或相册等任何用户隐私信息。';
  const shotsBlock = Array.isArray(screenshotChecklist) && screenshotChecklist.length > 0
    ? screenshotChecklist.map((item) => `- ${item}`).join('\n')
    : `- **图 01（启动页适龄提示）**：必须截取微信原生启动页自带的官方绿色 \`CADPA 8+ / 12+\` 适龄角标，严禁在 Canvas 内自绘绿色适龄胶囊。\n` +
      `- **右上角胶囊避让**：运行 \`npm run verify:wechat-capsule\`，确认右上角 \`••• | ◎\` 胶囊区域不遮挡任何按钮或关键数值。\n` +
      `- **100 UV 流量主前无死链**：未填正式 \`adUnitId\` 时走首发限免或按规则隐藏占位按钮，避免审核员点出「广告加载失败」弹窗被驳回。\n` +
      `- **健康游戏忠告**：确认首页/启动合规区域已展示完整健康游戏忠告。`;

  return `# 《${title}》微信小游戏提审与资质审核材料草案

> 由 \`shared/wechat-audit.mjs\` 自动生成（\`project.config.json\` 已配置忽略 \`**/*.md\`，不会计入微信包体）。提交至 \`mp.weixin.qq.com\` 前请对照游戏内实际文案核对。

## 一、基础信息核对
- **游戏名称**：\`${title}\`（须保证后台注册名、软著/自审材料、启动页及首页标题**一字不差**，纯简体中文）
- **AppID**：\`${appid}\`
- **屏幕方向**：${orientationZh}（\`game.json\` -> \`deviceOrientation: "${orientation}"\`）
- **服务类目**：\`游戏 > 休闲游戏\`
- **广告与变现**：${monetization}

## 二、小程序介绍与版本更新说明（可直接复制）
- **小程序介绍（<=120字，当前 ${introText.length} 字）**：
  > ${introText}
- **版本更新说明（提交审核用，严禁出现 git commit 术语或英文缩写）**：
${releaseNotesBlock}

## 三、微信「资质审核」五大系统功能说明模板
1. ${formatSystemItem(sys.currency, '货币系统')}
2. ${formatSystemItem(sys.props, '道具系统')}
3. ${formatSystemItem(sys.settings, '设置系统')}
4. ${formatSystemItem(sys.workshop, '商城/收集系统')}
5. ${formatSystemItem(sys.custom, '自定义系统')}

## 四、提交审核备注与隐私保护指引参考
- **提交审核备注**：
  > ${reviewNoteText}
- **隐私保护指引说明**：
  > ${privacyText}

## 五、提审前真机与截图必查清单
${shotsBlock}
`;
}

/**
 * 审计微信小游戏构建产物：统计主包与各分包分项字节、校验预算上限、静态检查红线并生成提审草案。
 */
export async function auditWechatPackage(options) {
  const distDir = resolve(options.distDir);
  const title = options.title || options.gameKey || '未命名小游戏';
  const mainBudgetBytes = Math.min(options.mainBudgetBytes ?? WX_PLATFORM_MAIN_LIMIT, WX_PLATFORM_MAIN_LIMIT);
  const subpackageBudgetBytes = Math.min(options.subpackageBudgetBytes ?? WX_PLATFORM_SUBPACKAGE_LIMIT, WX_PLATFORM_SUBPACKAGE_LIMIT);
  const totalBudgetBytes = Math.min(options.totalBudgetBytes ?? WX_PLATFORM_TOTAL_LIMIT, WX_PLATFORM_TOTAL_LIMIT);

  const gameJsonPath = join(distDir, 'game.json');
  const gameJson = JSON.parse(await readFile(gameJsonPath, 'utf8'));
  const subpackageSpecs = Array.isArray(gameJson.subpackages) ? gameJson.subpackages : [];
  const subRoots = subpackageSpecs.map((s) => String(s.root || '').replace(/\/+$/, '')).filter(Boolean);

  const main = await scanPackageBytes(distDir, subRoots);
  const subpackages = [];
  for (const spec of subpackageSpecs) {
    const root = String(spec.root || '').replace(/\/+$/, '');
    if (!root) continue;
    const subDir = join(distDir, root);
    const stats = existsSync(subDir) ? await scanPackageBytes(subDir, []) : emptyBreakdown();
    subpackages.push({ name: spec.name || root, root, ...stats });
  }

  const totalBytes = main.totalBytes + subpackages.reduce((acc, s) => acc + s.totalBytes, 0);

  if (main.totalBytes > mainBudgetBytes) {
    throw new Error(
      `微信主包超出预算：${main.totalBytes} B > ${mainBudgetBytes} B（代码 ${main.codeBytes} B，图片 ${main.imageBytes} B，音频 ${main.audioBytes} B）`
    );
  }
  for (const sub of subpackages) {
    if (sub.totalBytes > subpackageBudgetBytes) {
      throw new Error(
        `微信分包 ${sub.name} 超出预算：${sub.totalBytes} B > ${subpackageBudgetBytes} B（代码 ${sub.codeBytes} B，图片 ${sub.imageBytes} B，音频 ${sub.audioBytes} B）`
      );
    }
  }
  if (totalBytes > totalBudgetBytes) {
    throw new Error(`微信整包超出平台上限：${totalBytes} B > ${totalBudgetBytes} B`);
  }

  const warnings = [];
  if (/[A-Za-z]/.test(title)) {
    warnings.push(`游戏名称 "${title}" 含英文字符，个人主体微信小游戏需纯简体中文名称。`);
  }
  const orientation = gameJson.deviceOrientation || options.orientation || 'portrait';
  if (!['portrait', 'landscape'].includes(gameJson.deviceOrientation)) {
    warnings.push('game.json 缺少有效的 deviceOrientation（portrait 或 landscape）。');
  }

  const allFiles = [...main.files, ...subpackages.flatMap((s) => s.files)];
  const svgFiles = allFiles.filter((f) => f.ext === '.svg').map((f) => f.rel);
  if (svgFiles.length > 0) {
    warnings.push(`检测到 ${svgFiles.length} 个 .svg 资源（${svgFiles.slice(0, 3).join(', ')}），真机 wx.createImage 可能不兼容，建议转为 PNG/WebP。`);
  }

  const projectConfigPath = options.projectConfigPath
    ? resolve(options.projectConfigPath)
    : join(distDir, 'project.config.json');
  let appid = 'touristappid';
  if (!existsSync(projectConfigPath)) {
    warnings.push(`未找到 project.config.json（期望位于 ${projectConfigPath}）。`);
  } else {
    const cfg = JSON.parse(await readFile(projectConfigPath, 'utf8'));
    appid = String(cfg.appid || 'touristappid').trim() || 'touristappid';
    if (appid === 'touristappid') {
      warnings.push('当前 AppID 为 touristappid（仅限本地工具预览），提审与上传体验版前需写入真实 wx... AppID。');
    }
    const ignores = cfg.packOptions?.ignore;
    const ignoresMd = Array.isArray(ignores) && ignores.some((rule) => String(rule?.value || '').includes('.md'));
    if (!ignoresMd) {
      warnings.push('project.config.json 未配置 packOptions.ignore 忽略 **/*.md，文档可能被打进体验版包体。');
    }
  }

  const jsFiles = allFiles.filter((f) => f.ext === '.js');
  for (const jf of jsFiles) {
    const p = main.files.includes(jf)
      ? join(distDir, jf.rel)
      : join(distDir, subpackages.find((s) => s.files.includes(jf)).root, jf.rel);
    const code = await readFile(p, 'utf8');
    if (/\bcreateElement\s*\(\s*['"](?:div|span|button|section|h[1-6])['"]\s*\)/.test(code)) {
      warnings.push(`${jf.rel} 含 HTML DOM 元素创建调用（div/span/button），微信小游戏真机不渲染 DOM。`);
    }
  }

  const writeDraft = options.writeSubmissionDraft !== false;
  const draftPath = options.draftPath ? resolve(options.draftPath) : join(distDir, 'WECHAT_SUBMISSION_DRAFT.md');
  if (writeDraft) {
    await writeFile(
      draftPath,
      buildSubmissionDraft({
        title,
        appid,
        orientation,
        intro: options.intro,
        releaseNotes: options.releaseNotes,
        reviewNotes: options.reviewNotes,
        monetization: options.monetization,
        privacySummary: options.privacySummary,
        systems: options.systems,
        screenshotChecklist: options.screenshotChecklist,
      }),
      'utf8'
    );
  }

  if (!options.quiet) {
    const subSummary = subpackages.length
      ? subpackages.map((s) => `${s.name}=${s.totalBytes}B`).join(', ')
      : '无分包';
    console.log(
      `[微信审计] 《${title}》主包 ${main.totalBytes}/${mainBudgetBytes} B（代码 ${main.codeBytes}B / 图 ${main.imageBytes}B / 音 ${main.audioBytes}B），分包 [${subSummary}]，总包 ${totalBytes} B`
    );
    for (const w of warnings) {
      console.warn(`[微信审计提示] ${w}`);
    }
  }

  return {
    title,
    appid,
    orientation,
    main,
    subpackages,
    totalBytes,
    mainBudgetBytes,
    subpackageBudgetBytes,
    warnings,
    draftPath: writeDraft ? draftPath : null,
  };
}
