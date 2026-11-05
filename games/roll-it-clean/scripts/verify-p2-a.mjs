import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const root = 'artifacts/commercial/P2-A', report = `${root}/index.html`;
const bounds = JSON.parse(readFileSync(`${root}/bounds.json`, 'utf8'));
assert.deepEqual(bounds.map(proof => proof.maxDraws), [16, 10]);
assert(bounds.every(proof => proof.witness.length === proof.maxDraws && proof.replay.grantedRequests === proof.maxDraws && proof.replay.ownedCats.length === 7));
assert.deepEqual(bounds[1].witness.filter(step => step.exchanges.length).map(step => step.draw), [5, 9]);
const packageData = JSON.parse(readFileSync(`${root}/wechat-build.json`, 'utf8'));
assert(packageData.deltaBytes === 0 && packageData.offlineExcluded && packageData.recruitmentNotWired && packageData.matchesTrackedBundle);
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox']});
const errors = [], network = [], renders = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {if (/^https?:/.test(request.url())) network.push(request.url());});
  for (const viewport of [{width: 320, height: 844}, {width: 390, height: 844}, {width: 1280, height: 900}]) {
    await page.setViewportSize(viewport);
    await page.goto(pathToFileURL(resolve(report)).href, {waitUntil: 'domcontentloaded'});
    const text = await page.locator('body').innerText();
    for (const phrase of ['本地合同', '16抽', '10抽', '不保证任何日历天数', '没做到']) assert(text.includes(phrase), `报告缺失${phrase}`);
    const layout = await page.evaluate(() => ({width: innerWidth, documentWidth: document.documentElement.scrollWidth,
      tableWidths: [...document.querySelectorAll('table')].map(table => table.getBoundingClientRect().width),
      statusLines: [...document.querySelector('table tbody').rows].map(row => {
        const range = document.createRange(); range.selectNodeContents(row.cells[1]); return range.getClientRects().length;
      })}));
    assert(layout.documentWidth <= layout.width + 1, `报告${viewport.width}页面横向溢出`);
    assert(layout.tableWidths.every(width => width >= 760), '多列表格被挤压');
    assert(layout.statusLines.every(lines => lines === 1), '验收状态逐字换行');
    for (const href of await page.locator('a').evaluateAll(nodes => nodes.map(node => node.href))) {
      const url = new URL(href); assert(url.protocol === 'file:' && existsSync(fileURLToPath(url)), `报告断链或外链${href}`);
    }
    const screenshot = `${root}/report-${viewport.width}.png`;
    await page.screenshot({path: screenshot});
    renders.push({viewport, layout, screenshot});
  }
  assert.deepEqual(errors, []); assert.deepEqual(network, []);
} finally {
  await browser.close();
  writeFileSync(`${root}/report-render.json`, JSON.stringify({renders, errors, network, scope: '仅离线报告的Chrome渲染，不是游戏UI或微信真机验收'}, null, 2) + '\n');
}
console.log('P2-A1离线HTML在Chrome 320/390/1280真实渲染、表格宽度与本地链接检查通过。');
