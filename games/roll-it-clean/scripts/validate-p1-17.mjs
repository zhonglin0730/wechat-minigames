import {spawn, execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {mkdirSync, writeFileSync, readFileSync, existsSync, mkdtempSync, rmSync, copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {snapshotEvidence, restoreEvidence, sha256} from './p1-17-evidence.mjs';

const gameRoot = fileURLToPath(new URL('..', import.meta.url));
process.chdir(gameRoot);
const root = 'artifacts/commercial/P1-17', directory = `${root}/validation`;
mkdirSync(directory, {recursive: true});
const output = (name, value) => writeFileSync(`${root}/${name}`, JSON.stringify(value, null, 2) + '\n');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const requireEvidence = (ok, message) => {if (!ok) throw Error(message);};
const requiredJobs = [
  ['npm-test', 'npm', ['test']], ['tsc', 'npx', ['tsc', '--noEmit']], ['check', 'npm', ['run', 'check']],
  ['levels', 'npm', ['run', 'check:levels']], ['build', 'npm', ['run', 'build']],
  ['build-wechat', 'npm', ['run', 'build:wechat']], ['wechat', 'npm', ['run', 'test:wechat']],
  ['browser-regression', 'npm', ['run', 'test:browser']], ['samples', 'node', ['scripts/check-samples-v1.mjs']],
  ['prototype', 'npm', ['run', 'report:prototype', '--', '--set', 'revision-1.1']],
  ...[11, 12, 13, 14, 15, 16].map(id => [`verify-p1-${id}`, 'node', [`scripts/verify-p1-${id}.mjs`]]),
];
const result = {schemaVersion: 1, task: 'P1-17', status: 'running', startedAt: new Date().toISOString(), completedAt: null,
  requiredOrder: requiredJobs.map(([id]) => id), jobs: [], errors: [], humanStatus: '待真人', deviceStatus: '待真机'};
const save = () => output('validation/result.json', result);
save();

async function runJob([id, binary, baseArgs]) {
  const temporary = mkdtempSync(join(tmpdir(), 'roll-p117-job-'));
  const args = id === 'prototype' ? [...baseArgs, '--out', `${temporary}/prototype`] : baseArgs;
  const command = [binary, ...args].join(' '), startedAt = new Date().toISOString();
  const log = `${directory}/${id}.log`;
  let logText = '', exitCode = 1, summary;
  console.log(`执行：${command}`);
  try {
    exitCode = await new Promise((resolve, reject) => {
      const child = spawn(binary, args, {env: {...process.env, NO_COLOR: '1', ROLL_IT_CLEAN_SCREENSHOTS: '0',
        ROLL_IT_CLEAN_BROWSER_OUT: `${temporary}/general`, ROLL_IT_CLEAN_WECHAT_OUT: `${temporary}/general`,
        ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS: `${root}/diagnostics`, ROLL_IT_CLEAN_PREVIEW: '1',
        ...Object.fromEntries([11, 12, 13, 14, 15, 16].map(task => [`ROLL_IT_CLEAN_P1_${task}_OUT`, `${temporary}/p1${task}`])),
      }});
      child.stdout.on('data', chunk => logText += chunk); child.stderr.on('data', chunk => logText += chunk);
      child.once('error', reject); child.once('close', code => resolve(code ?? 1));
    });
    requireEvidence(exitCode === 0, `${id}退出码${exitCode}`);
    if (id === 'prototype') {
      const fresh = read(`${temporary}/prototype/report.json`), old = read('artifacts/commercial/P1-16/report.json');
      const normalize = rows => rows.map(row => ({...row, images: row.images.map(({href, ...image}) => image)}));
      const checks = {
        manifest: JSON.stringify(fresh.manifest) === JSON.stringify(old.manifest),
        stages: JSON.stringify(fresh.stages) === JSON.stringify(old.stages),
        controls: JSON.stringify(read(`${temporary}/prototype/ab-controls.json`)) === JSON.stringify(read('artifacts/commercial/P1-16/ab-controls.json')),
        recordsSchema: JSON.stringify(read(`${temporary}/prototype/records.schema.json`)) === JSON.stringify(read('artifacts/commercial/P1-16/records.schema.json')),
        recordsTemplate: JSON.stringify(read(`${temporary}/prototype/records.template.json`)) === JSON.stringify(read('artifacts/commercial/P1-16/records.template.json')),
        screenshots: JSON.stringify(normalize(read(`${temporary}/prototype/screenshots.json`))) === JSON.stringify(normalize(read('artifacts/commercial/P1-16/screenshots.json'))),
        package: fresh.package.gameJSBytes === 61764 && fresh.package.mainBytes === old.package.mainBytes,
      };
      requireEvidence(Object.values(checks).every(Boolean), `P1-16复用产物与当前导出不一致：${JSON.stringify(checks)}`);
      summary = {checks, levels: fresh.manifest.length, stages: fresh.stages.length,
        reachableStates: fresh.stages.reduce((n, s) => n + s.entries.reachableStates, 0), source: '当前源码重新导出并逐项对照P1-16；临时报告已清理'};
      output('prototype-check.json', summary);
    }
    if (/^verify-p1-1[1-5]$/.test(id)) {
      const old = read(`${temporary}/p1${id.slice(-2)}/browser-result.json`);
      summary = {source: old.source, runs: old.runs.map(run => ({sample: run.sample, viewport: run.viewport,
        screen: run.completed.screen, errors: run.completed.mistakes.errors, officialStorageUnchanged: run.officialStorageUnchanged,
        recordingBytes: run.recording.bytes})), pageErrors: old.pageErrors,
        artifacts: '本轮真实Chrome回归；临时截图/录像已清理，清单索引保留历史已验收截图；不是真人或微信真机'};
    }
    if (id === 'verify-p1-16') {
      const rendered = read(`${temporary}/p116/report-render.json`), roundtrip = read(`${temporary}/p116/records-roundtrip.json`);
      summary = {htmlPagesChecked: rendered.pages.length, renderChecks: rendered.checks.length,
        screenshotIndex: rendered.totalScreenshotIndex, pageErrors: rendered.pageErrors, network: rendered.network,
        roundtrip, artifacts: 'P1-16导出/合同往返/报告渲染均在临时目录，旧报告和截图未覆盖'};
    }
    if (id === 'build-wechat') output('wechat-build.json', {
      ...read('artifacts/clay-package.json'), gameJSBytes: readFileSync('dist-wechat/game.js').length,
      baselineGameJSBytes: 61764, sha256: sha256(readFileSync('dist-wechat/game.js')),
      artifactPolicy: '验证使用本次构建；finally恢复原dist-wechat和包体报告，保留本轮测量。',
    });
  } catch (error) {
    exitCode = exitCode || 1; logText += `\n${error.stack ?? error}\n`;
  } finally {
    writeFileSync(log, `$ ${command}\n${logText}\n退出码：${exitCode}\n`);
    result.jobs.push({id, command, startedAt, completedAt: new Date().toISOString(), exitCode, log, ...(summary ? {summary} : {})});
    save();
    rmSync(temporary, {recursive: true, force: true});
  }
  console.log(logText.trim().split('\n').slice(-6).join('\n'));
  console.log(`退出码：${exitCode}`);
  if (exitCode !== 0) {
    copyFileSync(log, `${directory}/${id}-failed-${Date.now()}.log`);
    throw Error(`${id}失败，见${log}`);
  }
}

const backup = mkdtempSync(join(tmpdir(), 'roll-p117-evidence-'));
let snapshot, protection;
const sourceFiles = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {encoding: 'utf8'}).split('\0')
  .filter(path => /^(src|tests|scripts|docs|public|assets)\//.test(path));
const sources = Object.fromEntries(sourceFiles.map(path => [path, sha256(readFileSync(path))]));
try {
  snapshot = snapshotEvidence(gameRoot, backup);
  output('baseline.json', {head: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(),
    protectedSources: sources, protectedEvidence: snapshot.hashes, gameJSBytes: readFileSync('dist-wechat/game.js').length});
  for (const job of requiredJobs) await runJob(job);
  protection = restoreEvidence(snapshot);
  requireEvidence(protection.unchanged, '旧证据原字节恢复失败');
  output('protection.json', protection);
  const compiled = await build({entryPoints: ['src/platform/wechat/index.ts'], write: false, bundle: true, metafile: true,
    format: 'iife', platform: 'neutral', target: 'es2020', minify: true});
  const inputs = Object.keys(compiled.metafile.inputs);
  const scope = {wechatInputs: inputs, offlineExcluded: inputs.every(path => !/analysis\/|diagnostics\/|samples\.ts/.test(path)),
    packageMatches: sha256(compiled.outputFiles[0].contents) === sha256(readFileSync('dist-wechat/game.js')),
    changedSources: Object.entries(sources).filter(([path, before]) => !existsSync(path) || sha256(readFileSync(path)) !== before).map(([path]) => path)};
  output('scope-comparison.json', scope);
  requireEvidence(scope.offlineExcluded && scope.packageMatches && !scope.changedSources.length, '微信依赖图或源码保护失败');
  await runJob(['report-p1-17', 'node', ['scripts/report-p1-17.mjs']]);
  await runJob(['verify-p1-17', 'node', ['scripts/verify-p1-17.mjs']]);
} catch (error) {
  result.errors.push(String(error));
} finally {
  try {
    if (snapshot) {
      const final = restoreEvidence(snapshot);
      output('protection.json', {...final, restored: [...new Set([...(protection?.restored ?? []), ...final.restored])],
        removed: [...new Set([...(protection?.removed ?? []), ...final.removed])]});
      requireEvidence(final.unchanged, '最终旧证据保护检查失败');
    }
  } catch (error) {result.errors.push(String(error));}
  rmSync(backup, {recursive: true, force: true});
  result.status = result.errors.length ? 'failed' : 'passed';
  result.completedAt = new Date().toISOString(); save();
}
if (result.status !== 'passed') {console.error(result.errors.join('\n')); process.exitCode = 1;}
else console.log(`P1-17：${result.jobs.length}项命令全绿；旧证据已还原；真人待测，微信待真机。`);
