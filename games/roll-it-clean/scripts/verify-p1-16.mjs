import {chromium} from '@playwright/test';
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, readdirSync, existsSync, mkdtempSync, rmSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const directory = process.env.ROLL_IT_CLEAN_P1_16_OUT ?? 'artifacts/commercial/P1-16';
mkdirSync(`${directory}/validation`, {recursive: true});
const read = name => JSON.parse(readFileSync(`${directory}/${name}`, 'utf8'));
const output = (name, value) => writeFileSync(`${directory}/${name}`, JSON.stringify(value, null, 2) + '\n');
const assert = (ok, message) => {if (!ok) throw Error(message);};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const args = ['run', 'report:prototype', '--', '--set', 'revision-1.1', '--out', directory];
const exported = spawnSync('npm', args, {encoding: 'utf8'});
writeFileSync(`${directory}/validation/report.log`, `$ npm ${args.join(' ')}\n${exported.stdout}${exported.stderr}\n退出码：${exported.status}\n`);
assert(exported.status === 0, exported.stderr);
const report = read('report.json'), manifest = read('manifest.json'), screenshots = read('screenshots.json');
assert(manifest.length === 12 && report.stages.length === 23 && manifest.every(l => l.designBudgetMatches), '12关/23幕/冻结预算合同错误');
assert(manifest.reduce((n, l) => n + l.totalN, 0) === 333, '总N错误');
assert(report.stages.every(s => s.solution.solvable && s.solution.deadStates === 0 && s.solution.terminalDeadStates === 0 && s.entries.method.estimated === false && s.entries.method.truncated === false), '可解性或穷举声明错误');
assert(report.stages.every(s => s.dependencies.depthNodes === s.dependencies.depthEdges + 1 && s.dependencies.nodes.length === s.N && s.dependencies.edgeCount === s.dependencies.edges.length), '完整依赖合同错误');
assert(report.stages.every(s => Object.values(s.entries.histogram).reduce((a, b) => a + b, 0) === s.entries.reachableStates && s.entries.nonemptyStates === s.entries.reachableStates - 1), '入口分母错误');
assert(report.stages.every(s => s.playtest.status === '待真人观察' && s.playtest.firstTouch === null && s.playtest.misrolls === null && s.playtest.timing === null), '无真人记录时不得伪造成绩');
assert(read('source-comparison.json').every(row => !Object.values(row).includes(false)), '旧level-audit口径不一致');
assert(report.package.gameJSBytes === 61764 && report.package.mainBytes < report.package.budget, '微信包体或预算发生变化');
let images = 0;
for (const index of screenshots) for (const image of index.images) {
  const bytes = readFileSync(image.path);
  assert(bytes.length === image.bytes && sha(bytes) === image.sha256, '旧截图索引字节/哈希错误'); images++;
}
assert(images === 138, '截图索引应为23幕×3尺寸×开局/完成');
const temporary = mkdtempSync(join(tmpdir(), 'roll-p116-roundtrip-'));
try {
  const roundtrip = spawnSync('npm', ['run', 'report:prototype', '--', '--set', 'revision-1.1', '--out', temporary,
    '--records', `${directory}/records.example.json`, '--as-of', String(Date.UTC(2026, 10, 6))], {encoding: 'utf8'});
  assert(roundtrip.status === 0, roundtrip.stderr);
  const result = JSON.parse(readFileSync(`${temporary}/records-summary.json`, 'utf8'));
  assert(result.dataKind === 'synthetic-contract-example' && result.trials.length === 1 && result.trials[0].naturalFirst === 'passed' && result.trials[0].restarts === 0 && result.trials[0].challenges[0].resumed === 1, '记录示例不能往返导入');
  const stage = JSON.parse(readFileSync(`${temporary}/stages/T1-s1.json`, 'utf8'));
  assert(stage.playtest.status === '合成合同示例，不是真人观察' && stage.playtest.records[0].firstThreeInputs.length === 3, '有记录时每幕未映射实值');
  const rawFile = `${temporary}/records.template.json`, raw = readFileSync(`${directory}/records.example.json`);
  writeFileSync(rawFile, raw);
  const collision = spawnSync('npm', ['run', 'report:prototype', '--', '--set', 'revision-1.1', '--out', temporary, '--records', rawFile, '--as-of', String(Date.UTC(2026, 10, 6))], {encoding: 'utf8'});
  assert(collision.status !== 0 && collision.stderr.includes('原记录未改写') && sha(readFileSync(rawFile)) === sha(raw), '同路径导出不得覆盖输入记录');
  output('records-roundtrip.json', {dataKind: result.dataKind, trials: result.trials.length, mature: result.trials[0].mature, naturalFirst: result.trials[0].naturalFirst, resumed: 1, firstThreeInputs: 3, inputCollisionRejected: true, inputUnchanged: true, temporaryOutputRemoved: true});
} finally {rmSync(temporary, {recursive: true, force: true});}

const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox']});
const pageErrors = [], network = [], checks = [], pages = [];
const htmlFiles = [...readdirSync(directory).filter(f => f.endsWith('.html')), ...readdirSync(`${directory}/stages`).filter(f => f.endsWith('.html')).map(f => `stages/${f}`)];
try {
  const page = await browser.newPage();
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => {if (/^https?:/.test(request.url())) network.push(request.url());});
  for (const file of htmlFiles) {
    await page.goto(pathToFileURL(resolve(directory, file)).href, {waitUntil: 'domcontentloaded'});
    const links = await page.locator('[href],[src]').evaluateAll(nodes => nodes.map(node => ({url: node.href ?? node.src, tag: node.tagName})));
    for (const link of links) {
      const url = new URL(link.url);
      assert(url.protocol === 'file:' && existsSync(fileURLToPath(url)), `${file}存在断链或外部请求：${link.url}`);
    }
    await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth > 0), undefined, {polling: 50, timeout: 30000});
    pages.push({file, links: links.length, imagesDecoded: await page.locator('img').count()});
  }
  for (const viewport of [{width: 390, height: 844}, {width: 1280, height: 900}]) {
    await page.setViewportSize(viewport);
    for (const file of ['report.html', 'ab-controls.html', 'records-contract.html', 'stages/C2-s1.html']) {
      await page.goto(pathToFileURL(resolve(directory, file)).href, {waitUntil: 'domcontentloaded'});
      await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth > 0), undefined, {polling: 50, timeout: 30000});
      const overflow = await page.evaluate(() => ({width: innerWidth, documentWidth: document.documentElement.scrollWidth}));
      assert(overflow.documentWidth <= overflow.width + 1, `${file}/${viewport.width}页面横向溢出`);
      const name = file.replaceAll('/', '-').replace('.html', '');
      await page.screenshot({path: `${directory}/${name}-${viewport.width}.png`, fullPage: true});
      checks.push({file, viewport, overflow, image: `${name}-${viewport.width}.png`});
    }
  }
  assert(pageErrors.length === 0 && network.length === 0, '报告存在页面错误或外部联网');
  output('report-render.json', {browser: '系统Google Chrome，file://真实打开', pages, checks, pageErrors, network, totalScreenshotIndex: images, source: '生成的离线HTML；游戏截图引用P1-11～15原证据'});
} finally {await browser.close();}
console.log(JSON.stringify({levels: 12, stages: 23, totalN: 333, screenshotIndex: images, htmlPagesChecked: pages.length, renderChecks: checks.length, recordsRoundtrip: true, gameJSBytes: report.package.gameJSBytes}, null, 2));
