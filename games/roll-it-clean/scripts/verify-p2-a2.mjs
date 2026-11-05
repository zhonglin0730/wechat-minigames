import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const root = 'artifacts/commercial/P2-A2', read = name => JSON.parse(readFileSync(`${root}/${name}`, 'utf8'));
assert.deepEqual(read('bounds.json').map(proof => proof.maxDraws), [16, 10]);
const pack = read('wechat-build.json'); assert(pack.matchesVerifiedBundle && pack.recruitmentWired && pack.offlineExcluded && pack.mainBytes < pack.budget);
assert(read('protection.json').unchanged);
const browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox']});
const errors = [], network = [], renders = [];
try {
  const page = await browser.newPage(); page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {if (/^https?:/.test(request.url())) network.push(request.url());});
  for (const viewport of [{width: 320, height: 844}, {width: 390, height: 844}, {width: 1280, height: 900}]) {
    await page.setViewportSize(viewport); await page.goto(pathToFileURL(resolve(`${root}/index.html`)).href, {waitUntil: 'domcontentloaded'});
    const text = await page.locator('body').innerText();
    for (const phrase of ['本地合同', 'pendingMainLevels', '隐藏猫与reward', '16抽', '10抽', '未验证', '不保证任何日历天数']) assert(text.includes(phrase), `缺少${phrase}`);
    const layout = await page.evaluate(() => ({width: innerWidth, documentWidth: document.documentElement.scrollWidth,
      tableWidths: [...document.querySelectorAll('table')].map(table => table.getBoundingClientRect().width),
      textOverflow: [...document.querySelectorAll('p,li')].filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.textContent),
      statusLines: [...document.querySelector('table tbody').rows].map(row => {const range = document.createRange(); range.selectNodeContents(row.cells[1]); return range.getClientRects().length;})}));
    assert.deepEqual(layout.textOverflow, [], '报告长技术字段溢出');
    assert(layout.documentWidth <= layout.width + 1); assert(layout.tableWidths.every(width => width >= 760)); assert(layout.statusLines.every(lines => lines === 1));
    for (const href of await page.locator('a').evaluateAll(nodes => nodes.map(node => node.href))) {const url = new URL(href); assert(url.protocol === 'file:' && existsSync(fileURLToPath(url)), `断链或外链${href}`);}
    const screenshot = `${root}/report-${viewport.width}.png`; await page.screenshot({path: screenshot}); renders.push({viewport, layout, screenshot});
  }
  assert.deepEqual(errors, []); assert.deepEqual(network, []);
} finally {
  await browser.close(); writeFileSync(`${root}/report-render.json`, JSON.stringify({renders, errors, network, scope: '离线报告Chrome 320/390/1280实渲染，非微信真机'}, null, 2) + '\n');
}
console.log('P2-A2报告三尺寸实渲染、表格可读性、链接与无联网检查通过。');
