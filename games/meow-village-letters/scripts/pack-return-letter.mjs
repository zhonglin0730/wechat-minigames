import {readFile, writeFile, readdir, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';

// 将同一份 Web 构建装成可传到手机本地打开的信件试玩，无需静态服务。
const root = resolve(import.meta.dirname, '..');
const yard = process.argv.includes('--yard');
const roster = process.argv.includes('--roster');
const packing = process.argv.includes('--packing');
const kitchen = process.argv.includes('--kitchen');
const visitor = process.argv.includes('--visitor');
const assets = resolve(root, 'dist/assets/paper');
const images = {};
for (const name of await readdir(assets)) {
  if (name.endsWith('.webp')) images[name] = 'data:image/webp;base64,' + (await readFile(resolve(assets, name))).toString('base64');
}
let html = await readFile(resolve(root, 'dist/index.html'), 'utf8');
for (const [source, replacement] of [
  ['img.src = prefix + file;', 'img.src = window.__letterAssets[file];'],
  ['new URLSearchParams(window.location.search)', `new URLSearchParams(window.location.search + '&${yard ? 'yard=home' : (roster ? 'roster' : kitchen ? 'kitchen' : visitor ? 'visitor' : packing ? 'packing' : 'letter') + '=1'}')`],
  ['<script>window.__MVL_ASSET_BASE__=', '<script>window.__letterAssets=' + JSON.stringify(images) + ';window.__MVL_ASSET_BASE__='],
]) {
  if (!html.includes(source)) throw new Error('无法定位试玩入口 ' + source);
  html = html.replace(source, () => replacement);
}
const destination = resolve(root, 'artifacts', roster ? 'roster-keepsakes' : yard ? 'courtyard-life' : kitchen ? 'kitchen-journey' : visitor ? 'visitor-journey' : packing ? 'packing-journey' : 'return-letter');
await mkdir(destination, {recursive: true});
await writeFile(resolve(destination, 'play.html'), html);
if (roster) {
  await writeFile(resolve(destination, 'bond.html'),
    '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./play.html?roster=bond"><a href="./play.html?roster=bond">去河湾见墨墨</a>');
}

if (packing) {
  for (const weather of ['rain', 'snow']) {
    const target = './play.html?weather=' + weather + '&amp;hour=12';
    await writeFile(resolve(destination, weather + '.html'),
      '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=' + target + '"><a href="' + target + '">打开送行试玩</a>');
  }
}

if (yard) {
  await writeFile(resolve(destination,'village-gate.html'),
    '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./play.html?yard=gate&amp;fresh=1"><a href="./play.html?yard=gate&amp;fresh=1">去村口</a>');
  await writeFile(resolve(destination,'first-walk.html'),
    '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./play.html?yard=first-walk&amp;fresh=1&amp;skipTitle=1"><a href="./play.html?yard=first-walk&amp;fresh=1&amp;skipTitle=1">到小院门口</a>');
  await writeFile(resolve(destination,'wind-letters.html'),
    '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./play.html?map=1"><a href="./play.html?map=1">去地图收风信</a>');
  for (const island of ['coral','lotus','onsen']) {
    const target='./play.html?island='+island;
    await writeFile(resolve(destination,'shore-'+island+'.html'),
      '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url='+target+'"><a href="'+target+'">上岛走走</a>');
  }
  for (const mode of ['otter-gate','away', 'midpoint', 'return', 'stall', 'fish', 'museum', 'album', 'display', 'craft', 'guests', 'momo-letter', 'hill-telescope', 'pine-kiln', 'paper-rack', 'harbor-tide', 'river-parcel', 'walk-note', 'postcard', 'village-press', 'harbor-mat', 'bamboo-kite', 'route-sketch', 'wool-scarf', 'bell-box', 'observatory', 'lantern-shop', 'boat-dock', 'keepsake', 'rubbing', 'bakery', 'directory', 'weather', 'settings', 'commission', 'expedition', 'tea', 'market', 'errands', 'journal', 'itinerary', 'satchel', 'pier', 'island-log']) {
    const target = mode==='harbor-tide' ? './play.html?yard=harbor-tide&amp;hour=8' : mode==='pier' ? './play.html?yard=pier&amp;hour=8' : mode==='weather' ? './play.html?yard=home&amp;weather=rain&amp;hour=18' : './play.html?yard=' + mode;
    await writeFile(resolve(destination, mode + '.html'),
      '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=' + target + '"><a href="' + target + '">走进小院</a>');
  }
}
