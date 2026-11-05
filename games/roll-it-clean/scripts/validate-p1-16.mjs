import {spawn, execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {mkdirSync, writeFileSync, readFileSync, existsSync, mkdtempSync, rmSync, copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const root = 'artifacts/commercial/P1-16', directory = `${root}/validation`;
mkdirSync(directory, {recursive: true});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const output = (name, value) => writeFileSync(`${root}/${name}`, JSON.stringify(value, null, 2) + '\n');
const files = () => execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {encoding: 'utf8'}).split('\0').filter(Boolean);
if (!existsSync(`${root}/baseline.json`)) output('baseline.json', {
  head: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), gameJSBytesOnDisk: readFileSync('dist-wechat/game.js').length,
  protectedFiles: Object.fromEntries(files().filter(f => /^(src|docs|artifacts|dist-wechat|public)\//.test(f) && !f.startsWith(`${root}/`)).map(f => [f, sha(readFileSync(f))])),
});
const baseline = JSON.parse(readFileSync(`${root}/baseline.json`, 'utf8'));
const generated = ['dist-wechat/game.js', 'artifacts/clay-package.json'].map(path => ({path, bytes: readFileSync(path)}));
const jobs = [
  ['npm-test', 'npm', ['test']], ['tsc', 'npx', ['tsc', '--noEmit']], ['check', 'npm', ['run', 'check']],
  ['levels', 'npm', ['run', 'check:levels']], ['build-wechat', 'npm', ['run', 'build:wechat']],
  ['wechat', 'npm', ['run', 'test:wechat']], ['browser-regression', 'npm', ['run', 'test:browser']],
  ['samples', 'node', ['scripts/check-samples-v1.mjs']], ['build', 'npm', ['run', 'build']],
  ...[11, 12, 13, 14, 15].map(id => [`browser-p1-${id}`, 'node', [`scripts/verify-p1-${id}.mjs`]]),
];
const results = [];
try {
  for (const [id, binary, args] of jobs) {
    const temporary = mkdtempSync(join(tmpdir(), 'roll-p116-regression-'));
    const command = [binary, ...args].join(' '), startedAt = new Date().toISOString();
    let logText = ''; console.log(`执行：${command}`);
    try {
      const exitCode = await new Promise((resolve, reject) => {
        const child = spawn(binary, args, {env: {...process.env, NO_COLOR: '1', ROLL_IT_CLEAN_SCREENSHOTS: '0',
          ROLL_IT_CLEAN_BROWSER_OUT: `${temporary}/general`, ROLL_IT_CLEAN_WECHAT_OUT: `${temporary}/general`,
          ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS: `${root}/diagnostics`, ROLL_IT_CLEAN_PREVIEW: '1',
          ...Object.fromEntries([11, 12, 13, 14, 15].map(task => [`ROLL_IT_CLEAN_P1_${task}_OUT`, `${temporary}/p1${task}`])),
        }});
        child.stdout.on('data', chunk => logText += chunk); child.stderr.on('data', chunk => logText += chunk);
        child.once('error', reject); child.once('close', resolve);
      });
      const log = `${directory}/${id}.log`; writeFileSync(log, `$ ${command}\n${logText}\n退出码：${exitCode}\n`);
      let summary;
      if (exitCode === 0 && /^browser-p1-1[1-5]$/.test(id)) {
        const old = JSON.parse(readFileSync(`${temporary}/p1${id.slice(-2)}/browser-result.json`, 'utf8'));
        summary = {source: old.source, runs: old.runs.map(run => ({sample: run.sample, viewport: run.viewport, screen: run.completed.screen,
          errors: run.completed.mistakes.errors, officialStorageUnchanged: run.officialStorageUnchanged, recordingBytes: run.recording.bytes})),
          pageErrors: old.pageErrors, artifacts: '临时证据已删除，仅保留命令日志与结果摘要'};
      }
      if (exitCode === 0 && id === 'build-wechat') output('wechat-build.json', {
        gameJSBytes: readFileSync('dist-wechat/game.js').length, baselineGameJSBytes: 61764, sha256: sha(readFileSync('dist-wechat/game.js')),
        ...JSON.parse(readFileSync('artifacts/clay-package.json', 'utf8')),
        artifactPolicy: '验证期间使用本次构建，结束恢复原已跟踪产物；本文件保留本次包体证据。',
      });
      results.push({command, startedAt, exitCode, log, ...(summary ? {summary} : {})}); output('validation/result.json', results);
      console.log(logText.trim().split('\n').slice(-8).join('\n')); console.log(`退出码：${exitCode}`);
      if (exitCode !== 0) {
        copyFileSync(log, `${directory}/${id}-failed-${Date.now()}.log`);
        process.exitCode = exitCode || 1; break;
      }
    } finally {rmSync(temporary, {recursive: true, force: true});}
  }
} finally {for (const item of generated) writeFileSync(item.path, item.bytes);}

const protectedFiles = Object.entries(baseline.protectedFiles).map(([path, before]) => ({path, before, after: existsSync(path) ? sha(readFileSync(path)) : null}));
const changed = protectedFiles.filter(file => file.before !== file.after);
const extraOldArtifacts = files().filter(f => /^(artifacts|dist-wechat)\//.test(f) && !f.startsWith(`${root}/`) && !(f in baseline.protectedFiles));
const compiled = await build({entryPoints: ['src/platform/wechat/index.ts'], write: false, bundle: true, metafile: true, format: 'iife', platform: 'neutral', target: 'es2020', minify: true});
const inputs = Object.keys(compiled.metafile.inputs), offlineExcluded = inputs.every(p => !/analysis\/|diagnostics\/|samples\.ts/.test(p));
const packageMatches = sha(compiled.outputFiles[0].contents) === sha(readFileSync('dist-wechat/game.js'));
output('scope-comparison.json', {reference: baseline.head, protectedFiles: protectedFiles.length, oldArtifacts: protectedFiles.filter(f => f.path.startsWith('artifacts/')).length,
  unchanged: changed.length === 0, changed, extraOldArtifacts, wechatInputs: inputs, offlineExcluded, packageMatches,
  gameJSBytes: readFileSync('dist-wechat/game.js').length, oldRegressionArtifacts: '所有旧专项重定向临时目录，结束清理；原有未跟踪文件也纳入开工指纹'});
if (changed.length || extraOldArtifacts.length || !offlineExcluded || !packageMatches) throw Error('旧产物保护或微信依赖图检查失败，见scope-comparison.json');
console.log(`保护检查：${protectedFiles.length}份原文件字节不变；旧产物新增0；默认微信包未引入离线分析，game.js ${readFileSync('dist-wechat/game.js').length}字节。`);
