import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync, readFileSync, mkdtempSync, rmSync, copyFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {snapshotEvidence, restoreEvidence, sha256} from './p1-17-evidence.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const root = 'artifacts/commercial/P2-A', directory = `${root}/validation`;
mkdirSync(directory, {recursive: true});
const output = (name, value) => writeFileSync(`${root}/${name}`, JSON.stringify(value, null, 2) + '\n');
const jobs = [
  ['related-tests', 'npx', ['vitest', 'run', 'tests/continue-ledger.test.ts', 'tests/whole-run.test.ts', 'tests/whole-snapshot.test.ts', 'tests/content.test.ts', 'tests/p1-17-evidence.test.mjs']],
  ['tsc', 'npx', ['tsc', '--noEmit']],
  ['check', 'npm', ['run', 'check']],
  ['p2-a-tests', 'npx', ['vitest', 'run', 'tests/recruitment.test.ts', 'tests/recruitment-proof.test.ts', '--reporter=default', '--reporter=json', `--outputFile=${directory}/tests.json`]],
  ['report', 'node', ['scripts/report-p2-a.mjs']],
  ['verify-report', 'node', ['scripts/verify-p2-a.mjs']],
];
const resultPath = `${directory}/result.json`;
if (existsSync(resultPath)) {
  const previous = JSON.parse(readFileSync(resultPath, 'utf8'));
  if (previous.status !== 'passed') copyFileSync(resultPath, `${directory}/previous-${previous.startedAt.replaceAll(':', '-')}.json`);
}
const result = {task: 'P2-A1', status: 'running', startedAt: new Date().toISOString(), completedAt: null,
  requiredOrder: jobs.map(([id]) => id), jobs: [], errors: []};
const save = () => output('validation/result.json', result);
save();

async function run([id, binary, args]) {
  const command = [binary, ...args].join(' '), startedAt = new Date().toISOString(), log = `${directory}/${id}.log`;
  let text = '', exitCode = 1;
  console.log(`执行：${command}`);
  try {
    exitCode = await new Promise((resolve, reject) => {
      const child = spawn(binary, args, {env: {...process.env, NO_COLOR: '1'}});
      child.stdout.on('data', chunk => text += chunk); child.stderr.on('data', chunk => text += chunk);
      child.once('error', reject); child.once('close', code => resolve(code ?? 1));
    });
  } catch (error) {text += `\n${error.stack ?? error}\n`;}
  writeFileSync(log, `$ ${command}\n${text}\n退出码：${exitCode}\n`);
  result.jobs.push({id, command, startedAt, completedAt: new Date().toISOString(), exitCode, log}); save();
  console.log(text.trim().split('\n').slice(-7).join('\n'));
  console.log(`退出码：${exitCode}`);
  if (exitCode !== 0) {
    copyFileSync(log, `${directory}/${id}-failed-${Date.now()}.log`);
    throw Error(`${id}失败，见${log}`);
  }
}

const backup = mkdtempSync(join(tmpdir(), 'roll-p2a-evidence-'));
let snapshot;
try {
  snapshot = snapshotEvidence(process.cwd(), backup, root);
  if (!existsSync(`${root}/baseline.json`)) {
    const {execFileSync} = await import('node:child_process');
    const paths = execFileSync('git', ['ls-files', '-z'], {encoding: 'utf8'}).split('\0')
      .filter(path => path && path !== 'HANDOFF.md' && !path.startsWith('artifacts/') && !path.startsWith('dist-wechat/'));
    output('baseline.json', {reference: 'd72452e', head: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(),
      protectedSources: Object.fromEntries(paths.map(path => [path, sha256(readFileSync(path))])), protectedEvidence: snapshot.hashes});
  }
  for (const job of jobs) await run(job);
} catch (error) {result.errors.push(String(error));}
finally {
  try {
    if (snapshot) {
      const protection = restoreEvidence(snapshot);
      output('protection.json', protection);
      if (!protection.unchanged) throw Error('旧产物原字节恢复失败');
    }
  } catch (error) {result.errors.push(String(error));}
  rmSync(backup, {recursive: true, force: true});
  result.status = result.errors.length ? 'failed' : 'passed';
  result.completedAt = new Date().toISOString(); save();
}
if (result.status === 'passed') console.log('P2-A1：固定顺序验收通过；仅本地合同，无UI或正式权益。');
else {console.error(result.errors.join('\n')); process.exitCode = 1;}
