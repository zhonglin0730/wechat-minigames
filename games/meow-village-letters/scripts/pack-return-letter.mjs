import {readFile, writeFile, readdir, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';

// 将同一份 Web 构建装成可传到手机本地打开的信件试玩，无需静态服务。
const root = resolve(import.meta.dirname, '..');
const packing = process.argv.includes('--packing');
const assets = resolve(root, 'dist/assets/paper');
const images = {};
for (const name of await readdir(assets)) {
  if (name.endsWith('.webp')) images[name] = 'data:image/webp;base64,' + (await readFile(resolve(assets, name))).toString('base64');
}
let html = await readFile(resolve(root, 'dist/index.html'), 'utf8');
for (const [source, replacement] of [
  ['img.src = prefix + file;', 'img.src = window.__letterAssets[file];'],
  ['new URLSearchParams(window.location.search)', `new URLSearchParams(window.location.search + '&${packing ? 'packing' : 'letter'}=1')`],
  ['<script>window.__MVL_ASSET_BASE__=', '<script>window.__letterAssets=' + JSON.stringify(images) + ';window.__MVL_ASSET_BASE__='],
]) {
  if (!html.includes(source)) throw new Error('无法定位试玩入口 ' + source);
  html = html.replace(source, () => replacement);
}
const destination = resolve(root, 'artifacts', packing ? 'packing-journey' : 'return-letter');
await mkdir(destination, {recursive: true});
await writeFile(resolve(destination, 'play.html'), html);

if (packing) {
  for (const weather of ['rain', 'snow']) {
    const target = './play.html?weather=' + weather + '&amp;hour=12';
    await writeFile(resolve(destination, weather + '.html'),
      '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=' + target + '"><a href="' + target + '">打开送行试玩</a>');
  }
}
