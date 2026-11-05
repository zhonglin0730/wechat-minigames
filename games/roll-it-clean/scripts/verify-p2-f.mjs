import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {chromium} from '@playwright/test';
import {sha256} from './p1-17-evidence.mjs';

const root = 'artifacts/commercial/P2-F', read = name => JSON.parse(readFileSync(`${root}/${name}`, 'utf8'));
const pack = read('wechat-build.json'), acceptance = read('self-acceptance.json');
assert(pack.matchesVerifiedBundle && pack.offlineExcluded && pack.mainBytes < 262144);
assert.equal(pack.baselineGameJSBytes, 114922); assert.equal(pack.deltaBytes, 0);
assert(read('protection.json').unchanged); assert.deepEqual(read('bounds.json').map(p => p.maxDraws), [16, 10]);
assert(acceptance.every(item => ['通过', '未通过', '待真机'].includes(item.status)));
assert.equal(read('resource-sources.json').afterDaily.recruitment.collection.freeTickets, 10);
assert.deepEqual(read('legacy-scan.json').runtimeHits, []);
mkdirSync(`${root}/screenshots`, {recursive: true});
const renders = [], errors = [], network = [], browser = await chromium.launch({executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox']});
try {
  const page = await browser.newPage(); page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {if (/^https?:/.test(request.url())) network.push(request.url());});
  for (const viewport of [{width: 320, height: 844}, {width: 390, height: 844}, {width: 1280, height: 900}]) {
    await page.setViewportSize(viewport);
    for (const name of ['index', 'probabilities', 'resource-sources', 'methods']) {
      await page.goto(pathToFileURL(resolve(`${root}/${name}.html`)).href, {waitUntil: 'load'});
      const body = await page.locator('body').innerText();
      if (name === 'index') for (const phrase of ['来源上限计算', '不是十券保证历时', '待钟麟确认', '未清理', '未执行git add', '≤16/≤10', '114922', '待真机']) assert(body.includes(phrase), `缺少${phrase}`);
      const layout = await page.evaluate(() => {
        const lines = node => {const r = document.createRange(); r.selectNodeContents(node); return r.getClientRects().length;};
        return {width: innerWidth, documentWidth: document.documentElement.scrollWidth, headingLines: lines(document.querySelector('h1')),
          textOverflow: [...document.querySelectorAll('p,li')].filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.textContent),
          tables: [...document.querySelectorAll('.table')].map(n => ({clientWidth: n.clientWidth, scrollWidth: n.scrollWidth})),
          secondColumnLines: [...document.querySelectorAll('tbody tr')].map(row => lines(row.cells[1]))};
      });
      assert(layout.documentWidth <= viewport.width + 1); assert.equal(layout.headingLines, 1, `${name}标题孤字换行`);
      assert.deepEqual(layout.textOverflow, []); assert(layout.secondColumnLines.every(n => n === 1), `${name}状态/数字/来源不得逐字换行`);
      for (const href of await page.locator('a').evaluateAll(nodes => nodes.map(n => n.href))) {const u = new URL(href); assert(u.protocol === 'file:' && existsSync(fileURLToPath(u)), `断链或外链${href}`);}
      for (const index of await page.locator('.table').evaluateAll(nodes => nodes.map((_, i) => i))) {
        const scroll = await page.locator('.table').nth(index).evaluate(node => {node.scrollLeft = node.scrollWidth; const actual = node.scrollLeft; node.scrollLeft = 0; return {actual, expected: node.scrollWidth - node.clientWidth};});
        assert(Math.abs(scroll.actual - scroll.expected) <= 1, '表格不能横向查看完整列');
      }
      async function capture(label) {
        const screenshot = `${root}/screenshots/${label}-${viewport.width}.png`;
        await page.screenshot({path: screenshot}); renders.push({name: label, viewport, layout, screenshot, sha256: sha256(readFileSync(screenshot))});
      }
      await capture(name);
      if (name === 'probabilities' || name === 'resource-sources') {
        await page.locator('.table').first().evaluate(node => {node.scrollLeft = node.scrollWidth;});
        await capture(`${name}-right`);
      }
      if (name === 'index') for (const [heading, label] of [['逐条自我验收', 'acceptance'], ['未验证问题', 'unverified']]) {
        await page.getByRole('heading', {name: heading, exact: true}).evaluate(node => node.scrollIntoView({block: 'start'}));
        await capture(`index-${label}`);
        if (label === 'acceptance') {
          await page.locator('table.acceptance').evaluate(node => {node.parentElement.scrollLeft = node.parentElement.scrollWidth;});
          await capture('index-acceptance-right');
        }
      }
    }
  }
  assert.deepEqual(errors, []); assert.deepEqual(network, []);
} finally {
  await browser.close(); writeFileSync(`${root}/report-render.json`, JSON.stringify({renders, errors, network, realDevice: false, newGameUI: false}, null, 2) + '\n');
}
if (process.argv.includes('--require-visual-review')) {
  const visual = read('visual-review.json'); assert.equal(visual.status, '通过');
  assert.deepEqual(visual.screenshots.map(s => [s.screenshot, s.sha256]), renders.map(s => [s.screenshot, s.sha256]));
  assert.equal(acceptance.find(item => item.requirement.startsWith('Chrome报告')).status, '通过');
}
console.log('P2-F四页HTML Chrome 320/390/1280真实渲染通过：表格可横向查看，标题/状态/数字不逐字换行，无页面溢出、断链或联网。人工目检另记visual-review.json。');
