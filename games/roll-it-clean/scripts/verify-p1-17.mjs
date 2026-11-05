import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {sha256} from './p1-17-evidence.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const directory = 'artifacts/commercial/P1-17';
const read = name => JSON.parse(readFileSync(`${directory}/${name}`, 'utf8'));
const assert = (ok, message) => {if (!ok) throw Error(message);};
const report = read('report.json'), levels = read('checklist.json'), methods = read('methods.json');
const validation = read('validation/result.json'), aggregate = read('aggregate.template.json');
const template = read('records.template.json'), decision = read('stop-expansion.json');
assert(validation.requiredOrder.length === 16 && validation.jobs.slice(0, 16).every((job, index) => job.id === validation.requiredOrder[index] && job.exitCode === 0), '16项指定命令未按顺序通过');
assert(report.requiredMachineJobsPassed && report.levels === 12 && report.stages === 23 && report.totalN === 333 && report.reachableStates === 22214, '样板机器总量不一致');
assert(levels.length === 12 && new Set(levels.map(level => level.id)).size === 12, '关清单数量或身份错误');
assert(levels.every(level => existsSync(`${directory}/${level.checklist}`) && level.machineStatus.includes('本轮机器回归通过') && level.humanStatus === '待真人' && level.deviceStatus === '待真机'), '清单状态或页面缺失');
assert(report.actualParticipants === 0 && levels.every(level => level.humanMetrics.observed === false && Object.entries(level.humanMetrics).filter(([key]) => key !== 'observed').every(([, value]) => value === null)), '无真人记录不得伪造分母、时长或通过率');
assert(aggregate.dataKind === 'template' && aggregate.levels.length === 12 && aggregate.levels.every(level => level.denominator === null && level.naturalFirstRate === null && level.matureCount === null), '汇总模板产生假分母');
assert(template.dataKind === 'template' && template.events.length === 0 && template.observations.length === 23 && template.observations.every(row => Object.entries(row).filter(([key]) => !['levelId', 'stageId'].includes(key)).every(([, value]) => value === null)), '空记录含虚构观察');
for (const name of ['records.template.json', 'records.schema.json']) assert(sha256(readFileSync(`${directory}/${name}`)) === sha256(readFileSync(`artifacts/commercial/P1-16/${name}`)), 'P1-16记录合同发生漂移');
const bundle = await build({stdin: {contents: "export * from './src/content/playable-samples';export * from './src/analysis/prototype-records';", resolveDir: process.cwd()}, bundle: true, write: false, format: 'esm', platform: 'node'});
const {playableSamples, parsePrototypeRecords, summarizeRecords} = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const emptySummary = summarizeRecords(parsePrototypeRecords(template, playableSamples), playableSamples, 0);
assert(emptySummary.trials.length === 0, '空模板被分析成12个首尝分母');
assert(levels.every(level => level.stages.every(stage => stage.solution.solvable && stage.solution.deadStates === 0 && stage.solution.terminalDeadStates === 0 && stage.solution.minMoves === stage.N)), '可解性/最少步数/死局指标异常');
assert(methods.singleEntryStateRatio.checkedStages.length === 23 && methods.singleEntryStateRatio.checkedStages.every(row => row.identityMatches && row.singleEntryStates === row.N), '单入口比值恒等式未覆盖全部23幕');
const c2 = levels.find(level => level.id === 'C2');
assert(c2.stages.every(stage => stage.initialEntries.length === 1 && stage.N === 16 && c2.issues.some(issue => issue.scope === stage.stageId && issue.detail.includes('1/16'))), 'C2三幕单入口披露不完整');
assert(levels.find(level => level.id === 'R2').issues.some(issue => issue.scope === 'R2-s2' && issue.detail.includes('偏松')), 'R2-s2松度未披露');
assert(levels.filter(level => level.id.startsWith('O')).every(level => level.issues.some(issue => issue.detail.includes('梳子') && issue.detail.includes('待对照'))), 'O组轮廓/重画边界未披露');
assert(decision.decision === null && decision.humanEvidence === null && decision.condition.includes('不进P4批产') && decision.condition.includes('单一规则研究'), '决策草稿越权或停止条件缺失');
assert(report.package.gameJSBytes === 61764 && report.package.mainBytes === 62054 && report.package.mainBytes < report.package.budget, '微信包体与基线不一致');
for (const [path, hash] of Object.entries(report.sources)) assert(sha256(readFileSync(path)) === hash, `来源已变化：${path}`);
assert(read('protection.json').unchanged && read('scope-comparison.json').offlineExcluded && read('scope-comparison.json').packageMatches, '原产物或运行包保护失败');
let screenshotIndex = 0;
for (const stage of read('screenshots.json')) for (const image of stage.images) {
  const bytes = readFileSync(image.path);
  assert(bytes.length === image.bytes && sha256(bytes) === image.sha256, `旧截图字节不一致：${image.path}`);
  screenshotIndex++;
}
assert(screenshotIndex === 138, '截图索引应覆盖23幕×3尺寸×开局/完成');

const renderPath = `${directory}/report-render.json`;
writeFileSync(renderPath, JSON.stringify({status: 'running'}, null, 2) + '\n');
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox']});
const pageErrors = [], network = [], pages = [], checks = [];
const htmlFiles = [...readdirSync(directory).filter(file => file.endsWith('.html')), ...levels.map(level => level.checklist)];
try {
  const page = await browser.newPage();
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => {if (/^https?:/.test(request.url())) network.push(request.url());});
  for (const file of htmlFiles) {
    await page.goto(pathToFileURL(resolve(directory, file)).href, {waitUntil: 'domcontentloaded'});
    const links = await page.locator('[href],[src]').evaluateAll(nodes => nodes.map(node => node.href ?? node.src));
    for (const link of links) {
      const url = new URL(link);
      assert(url.protocol === 'file:' && existsSync(fileURLToPath(url)), `${file}断链或外链：${link}`);
      if (url.hash && url.pathname.endsWith('.html')) {
        const target = readFileSync(fileURLToPath(url), 'utf8');
        assert(target.includes(`id="${url.hash.slice(1)}"`), `${file}锚点缺失：${link}`);
      }
    }
    await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0), undefined, {polling: 50, timeout: 30000});
    pages.push({file, links: links.length, imagesDecoded: await page.locator('img').count()});
  }
  for (const viewport of [{width: 320, height: 844}, {width: 390, height: 844}, {width: 1280, height: 900}]) {
    await page.setViewportSize(viewport);
    for (const file of htmlFiles) {
      await page.goto(pathToFileURL(resolve(directory, file)).href, {waitUntil: 'domcontentloaded'});
      await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0), undefined, {polling: 50, timeout: 30000});
      const overflow = await page.evaluate(() => ({width: innerWidth, documentWidth: document.documentElement.scrollWidth}));
      assert(overflow.documentWidth <= overflow.width + 1, `${file}/${viewport.width}横向溢出`);
      let image;
      if (viewport.width !== 320 && ['index.html', 'observation.html', 'four-principles.html', 'stop-expansion.html', 'methods.html', 'levels/C2.html', 'levels/O2.html', 'levels/R2.html'].includes(file)) {
        image = `${file.replaceAll('/', '-').replace('.html', '')}-${viewport.width}.png`;
        await page.screenshot({path: `${directory}/${image}`, fullPage: file !== 'four-principles.html'});
      }
      checks.push({file, viewport, overflow, ...(image ? {image} : {})});
    }
  }
  await page.goto(pathToFileURL(resolve(directory, 'four-principles.html')).href, {waitUntil: 'domcontentloaded'});
  assert(await page.locator('section[data-level]').count() === 12 && await page.locator('input[value=pending]:checked').count() === 48 && await page.locator('input[value=supported]:checked').count() === 0, '四项体验表缺关或预填通过');
  assert(await page.locator('textarea').evaluateAll(nodes => nodes.every(node => node.value === '')), '四项表短评被伪填');
  await page.locator('input[name="C2-naturalStart"][value=supported]').check();
  await page.locator('#C2-naturalStart-note').fill('机器填写探针，仅验证表单可用，不是真人观察');
  assert(await page.locator('input[name="C2-naturalStart"][value=supported]').isChecked() && (await page.locator('#C2-naturalStart-note').inputValue()).includes('机器填写探针'), '勾选或短评不可用');
  await page.reload({waitUntil: 'domcontentloaded'});
  assert(await page.locator('input[value=pending]:checked').count() === 48, '探针污染空表默认状态');
  assert(!pageErrors.length && !network.length, '验收包存在脚本错误或外部请求');
  writeFileSync(renderPath, JSON.stringify({status: 'passed', browser: '系统Google Chrome，file://真实渲染', pages, checks,
    pageErrors, network, screenshotIndex, principles: {levels: 12, pendingItems: 48, editableChecked: true, probePersisted: false},
    emptyTemplateTrials: emptySummary.trials.length, limits: '仅离线验收文档渲染及机器合同检查；真人/微信真机/低端性能待测'}, null, 2) + '\n');
} finally {await browser.close();}
console.log(`P1-17：${pages.length}页本地链接/图片通过，${checks.length}项320/390/1280渲染检查，48项体验默认待真人；记录Schema同源，旧截图138项哈希一致。`);
