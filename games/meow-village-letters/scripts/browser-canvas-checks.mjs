import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const { chromium } = createRequire(resolve(root, '../link-the-cats/package.json'))('playwright-core');

export async function runCanvasChecks(folder, scenario) {
  const out = resolve(root, 'artifacts', folder);
  await mkdir(out, {recursive: true});
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/clock') return response.writeHead(200, {'Content-Type': 'text/html'}).end('<!doctype html>');
    const file = resolve(dist, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(dist + sep)) return response.writeHead(403).end();
    try {
      const data = await readFile(file);
      const type = file.endsWith('.html') ? 'text/html;charset=utf-8' : 'image/webp';
      response.writeHead(200, {'Content-Type': type}).end(data);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done, fail) => {server.once('error', fail); server.listen(0, '127.0.0.1', done);});
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({channel: 'chrome', headless: true});
    for (const [width, height] of [[390,844],[320,568]]) {
      if (process.env.MVL_VERIFY_WIDTH && width !== Number(process.env.MVL_VERIFY_WIDTH)) continue;
      const page = await browser.newPage({viewport: {width,height}});
      page.setDefaultTimeout(15000);
      page.setDefaultNavigationTimeout(30000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const state = () => page.evaluate(() => window.__MVL_PILOT__.getState());
      const time = stamp => page.clock.setFixedTime(new Date('2026-11-' + stamp + '+08:00'));
      const wait = id => page.waitForFunction(id => window.__MVL_PILOT__?.getButtons().some(b => b.id === id), id);
      const check = async () => {
        const buttons = await page.evaluate(() => window.__MVL_PILOT__.getButtons());
        for (const [i, b] of buttons.entries()) {
          assert.ok(b.w >= 44 && b.h >= 44 && b.x >= 0 && b.y >= 0 &&
            b.x + b.w <= width + .01 && b.y + b.h <= height + .01, JSON.stringify(b));
          for (const a of buttons.slice(0,i)) {
            assert.ok(a.x + a.w <= b.x + .01 || b.x + b.w <= a.x + .01 ||
              a.y + a.h <= b.y + .01 || b.y + b.h <= a.y + .01,
              width + ' · 触区重叠 ' + JSON.stringify([a,b]));
          }
        }
      };
      const click = async id => {
        console.log(width + ' · ' + id);
        await wait(id);
        await check();
        const b = await page.evaluate(id => window.__MVL_PILOT__.getButtons().find(b => b.id === id), id);
        const canvas = await page.locator('#game').boundingBox();
        await page.mouse.click(canvas.x + b.x + b.w / 2, canvas.y + b.y + b.h / 2);
        await page.waitForTimeout(90);
      };
      const shot = async name => {
        assert.deepEqual(errors, []);
        await check();
        await page.screenshot({path: resolve(out, width + '-' + name + '.png')});
      };
      await scenario({base, page, width, height, state, time, wait, check, click, shot, errors});
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(done => server.close(done));
  }
}
