import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { auditWechatPackage, WX_PLATFORM_MAIN_LIMIT, WX_PLATFORM_SUBPACKAGE_LIMIT } from './wechat-audit.mjs';

export const NO_WECHAT_CLI_HINT =
  '请安装微信开发者工具并开启「设置 → 安全设置 → 服务端口」，或配置 WECHAT_UPLOAD_KEY_PATH 使用 miniprogram-ci 上传。';

export function findWechatCli(configuredPath) {
  if (configuredPath) {
    if (!existsSync(configuredPath)) return null;
    const lower = basename(configuredPath).toLowerCase();
    return { bin: configuredPath, flavor: lower.includes('wechatide') ? 'wechatide' : 'devtools-cli' };
  }

  const wechatIdePaths =
    process.platform === 'darwin'
      ? ['/Applications/wechatwebdevtools.app/Contents/MacOS/wechatide']
      : process.platform === 'win32'
        ? [
            'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\wechatide.bat',
            'C:\\Program Files\\Tencent\\微信web开发者工具\\wechatide.bat',
          ]
        : [];
  for (const bin of wechatIdePaths) {
    if (existsSync(bin)) return { bin, flavor: 'wechatide' };
  }
  for (const bin of ['wechatide', '/opt/homebrew/bin/wechatide', '/usr/local/bin/wechatide']) {
    const check = spawnSync(bin, ['--help'], { stdio: 'ignore', timeout: 4000 });
    if (check.status === 0) return { bin, flavor: 'wechatide' };
  }

  const devToolsCandidates =
    process.platform === 'darwin'
      ? ['/Applications/wechatwebdevtools.app/Contents/MacOS/cli']
      : process.platform === 'win32'
        ? [
            'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\cli.bat',
            'C:\\Program Files\\Tencent\\微信web开发者工具\\cli.bat',
          ]
        : [];
  for (const bin of devToolsCandidates) {
    if (existsSync(bin)) return { bin, flavor: 'devtools-cli' };
  }
  return null;
}

function tryLoadMiniprogramCi(projectDir) {
  const candidates = [
    resolve(projectDir, 'package.json'),
    resolve(projectDir, '..', 'package.json'),
    resolve(process.cwd(), 'package.json'),
  ];
  for (const pkgPath of candidates) {
    if (!existsSync(pkgPath)) continue;
    try {
      const req = createRequire(pkgPath);
      const ci = req('miniprogram-ci');
      if (ci?.Project) return ci;
    } catch {
      // 继续尝试下一个搜索路径
    }
  }
  return null;
}

function resolvePackageLayout(projectDirInput) {
  const inputDir = resolve(projectDirInput);
  const directCfgPath = join(inputDir, 'project.config.json');
  const parentCfgPath = resolve(inputDir, '..', 'project.config.json');

  if (existsSync(directCfgPath)) {
    return { configPath: directCfgPath, inputDir };
  }
  if (existsSync(parentCfgPath)) {
    return { configPath: parentCfgPath, inputDir };
  }
  throw new Error(`未找到 project.config.json：请先构建微信包（检查 ${inputDir}）`);
}

/**
 * 双通道微信小游戏体验版上传（支持免私钥开发者工具 CLI 与 miniprogram-ci 私钥通道）。
 */
export async function uploadWechatGame(options) {
  const { configPath, inputDir } = resolvePackageLayout(options.projectDir);
  const cfg = JSON.parse(await readFile(configPath, 'utf8'));

  // 解析实际包体目录（支持 miniprogramRoot 指向子目录的场景）
  let distDir = inputDir;
  if (existsSync(join(inputDir, 'game.json'))) {
    distDir = inputDir;
  } else if (cfg.miniprogramRoot) {
    distDir = resolve(resolve(configPath, '..'), cfg.miniprogramRoot);
  }
  if (!existsSync(join(distDir, 'game.js'))) {
    throw new Error(`未找到微信入口 ${join(distDir, 'game.js')}，请先执行 npm run build:wechat`);
  }

  if (options.appid && String(options.appid).trim()) {
    const cleanAppid = String(options.appid).trim();
    if (/\s/.test(cleanAppid)) throw new Error(`无效的微信 AppID: "${options.appid}"`);
    cfg.appid = cleanAppid;
    await writeFile(configPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  }

  const appid = String(cfg.appid || '').trim();
  if (!appid || appid === 'touristappid') {
    throw new Error('不能使用游客占位 AppID "touristappid" 上传微信体验版；请通过 --appid 或 WECHAT_APPID 传入真实 wx... AppID。');
  }

  const version = String(options.version || process.env.WECHAT_VERSION || '').trim();
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
    throw new Error(`版本号必须符合 semver 格式（例如 1.0.0），当前为 "${version}"`);
  }

  const title = options.title || cfg.projectname || basename(distDir);
  const desc = String(options.desc || process.env.WECHAT_DESC || `《${title}》v${version} 体验优化与内容更新`).trim().slice(0, 200);
  if (!desc) {
    throw new Error('版本说明 desc 不能为空');
  }

  const warnings = [];
  if (/\b(?:feat|fix|chore|refactor|merge|commit)\s*[:(]/i.test(desc)) {
    warnings.push('版本更新说明包含 git commit 术语，微信审核员会阅读该字段，建议改用玩家可读的简体中文。');
  }

  const audit = await auditWechatPackage({
    distDir,
    title,
    orientation: options.orientation,
    mainBudgetBytes: options.mainBudgetBytes ?? WX_PLATFORM_MAIN_LIMIT,
    subpackageBudgetBytes: options.subpackageBudgetBytes ?? WX_PLATFORM_SUBPACKAGE_LIMIT,
    projectConfigPath: configPath,
    writeSubmissionDraft: false,
    quiet: true,
  });
  warnings.push(...audit.warnings);

  const privateKeyPath = options.privateKeyPath || process.env.WECHAT_UPLOAD_KEY_PATH || '';
  const requestedMode = options.mode || 'auto';
  const ci = tryLoadMiniprogramCi(distDir);
  const cliInfo = findWechatCli(options.cliPath);

  let channel = 'cli';
  if (requestedMode === 'ci') {
    channel = 'ci';
  } else if (requestedMode === 'cli') {
    channel = 'cli';
  } else if (privateKeyPath && existsSync(privateKeyPath) && ci) {
    channel = 'ci';
  }

  if (options.dryRun) {
    return {
      status: 'dry_run',
      channel,
      appid,
      title,
      version,
      desc,
      distDir,
      configPath,
      mainBytes: audit.main.totalBytes,
      totalBytes: audit.totalBytes,
      ciAvailable: Boolean(ci),
      hasPrivateKey: Boolean(privateKeyPath && existsSync(privateKeyPath)),
      cli: cliInfo?.bin ?? null,
      cliFlavor: cliInfo?.flavor ?? null,
      warnings,
    };
  }

  if (channel === 'ci') {
    if (!privateKeyPath || !existsSync(privateKeyPath)) {
      throw new Error('CI 上传模式需要有效的 WECHAT_UPLOAD_KEY_PATH 私钥文件路径。');
    }
    if (!ci) {
      throw new Error('未找到 miniprogram-ci 依赖，请改用 --mode cli 通过微信开发者工具上传。');
    }
    const project = new ci.Project({
      appid,
      type: 'miniGame',
      projectPath: distDir,
      privateKeyPath: resolve(privateKeyPath),
      ignores: ['node_modules/**/*', '**/*.md'],
    });
    const ciOpts = {
      project,
      version,
      desc,
      setting: { es6: true, minify: true },
      onProgressUpdate: options.quiet ? undefined : console.log,
    };
    if (options.preview) {
      const qrDest = resolve(options.qrcodeOut || join(distDir, '..', 'artifacts', 'wechat-preview.jpg'));
      mkdirSync(resolve(qrDest, '..'), { recursive: true });
      await ci.preview({ ...ciOpts, qrcodeFormat: 'image', qrcodeOutputDest: qrDest });
      return {
        status: 'preview_ready',
        channel: 'ci',
        appid,
        version,
        desc,
        distDir,
        qrcodePath: qrDest,
        mainBytes: audit.main.totalBytes,
        totalBytes: audit.totalBytes,
        warnings,
      };
    }
    await ci.upload(ciOpts);
    return {
      status: 'uploaded',
      channel: 'ci',
      appid,
      version,
      desc,
      distDir,
      mainBytes: audit.main.totalBytes,
      totalBytes: audit.totalBytes,
      warnings,
      next: '请前往 mp.weixin.qq.com -> 管理 -> 版本管理，将该开发版选为体验版或提交审核。',
    };
  }

  if (!cliInfo) {
    throw new Error(`未在本机检测到微信开发者工具 CLI。${NO_WECHAT_CLI_HINT}`);
  }

  const cliArgs =
    cliInfo.flavor === 'wechatide'
      ? options.confirmToken
        ? ['-c', 'wechat-minigames', 'polling_task_result', '--task-id', options.confirmToken]
        : ['-c', 'wechat-minigames', 'upload', '--project', distDir, '--upload-version', version, '--desc', desc]
      : ['upload', '--project', distDir, '-v', version, '-d', desc];

  const runResult = await new Promise((resolveRun, rejectRun) => {
    const child = spawn(cliInfo.bin, cliArgs, {
      cwd: distDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32' && cliInfo.bin.toLowerCase().endsWith('.bat'),
    });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      rejectRun(new Error('微信开发者工具 CLI 上传超时（90s）。'));
    }, 90_000);
    child.stdout.on('data', (chunk) => { stdout += String(chunk); });
    child.stderr.on('data', (chunk) => { stderr += String(chunk); });
    child.on('error', (err) => {
      clearTimeout(timer);
      rejectRun(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolveRun({ code, stdout, stderr });
    });
  });

  const combined = `${runResult.stdout}\n${runResult.stderr}`.trim();
  const tokenMatch = combined.match(/\b(confirmation_upload_[0-9a-zA-Z-]+)\b/);
  if (tokenMatch && (!options.confirmToken || /\bpending\b|\bwaiting\b|待确认/i.test(combined))) {
    return {
      status: 'confirmation_required',
      channel: 'cli',
      confirmationToken: tokenMatch[1],
      cli: cliInfo.bin,
      appid,
      version,
      desc,
      distDir,
      mainBytes: audit.main.totalBytes,
      totalBytes: audit.totalBytes,
      warnings,
      output: combined.slice(0, 2000),
      next: `请在微信开发者工具弹窗中点击确认，然后附带 --confirm-token ${tokenMatch[1]} 重新执行。`,
    };
  }

  if (runResult.code !== 0) {
    throw new Error(`微信 CLI 上传失败（退出码 ${runResult.code}）：${combined.slice(0, 800) || '无输出'}。${NO_WECHAT_CLI_HINT}`);
  }

  return {
    status: 'uploaded',
    channel: 'cli',
    cli: cliInfo.bin,
    appid,
    version,
    desc,
    distDir,
    mainBytes: audit.main.totalBytes,
    totalBytes: audit.totalBytes,
    warnings,
    output: combined.slice(0, 2000),
    next: '请前往 mp.weixin.qq.com -> 管理 -> 版本管理，将该开发版选为体验版或提交审核。',
  };
}

function parseCliArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    if (['dry-run', 'preview', 'quiet'].includes(key)) {
      out[key] = true;
      continue;
    }
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      out[key] = next;
      i++;
    }
  }
  return out;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const args = parseCliArgs(process.argv.slice(2));
  uploadWechatGame({
    projectDir: args.project || 'dist-wechat',
    title: args.title,
    version: args.version || process.env.WECHAT_VERSION || '1.0.0',
    desc: args.desc,
    appid: args.appid || process.env.WECHAT_APPID,
    mode: args.mode || 'auto',
    preview: Boolean(args.preview),
    confirmToken: args['confirm-token'],
    cliPath: args.cli,
    mainBudgetBytes: args['main-budget'] ? Number(args['main-budget']) : undefined,
    subpackageBudgetBytes: args['subpackage-budget'] ? Number(args['subpackage-budget']) : undefined,
    dryRun: Boolean(args['dry-run']),
    quiet: Boolean(args.quiet),
  })
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
    })
    .catch((err) => {
      console.error(`[wechat-upload] ${err instanceof Error ? err.message : String(err)}`);
      process.exitCode = 1;
    });
}
