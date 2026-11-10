import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2] ? resolve(process.argv[2]) : dirname(fileURLToPath(import.meta.url));
const { clips } = JSON.parse(await readFile(resolve(root, 'prompts.json'), 'utf8'));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
});
const manifest = {};
try {
  const page = await browser.newPage();
  for (const [cat, { source, file = `${cat}-catch.webp`, columns = [[0, 512, 1024, 1536], [0, 512, 1024, 1536]] }] of Object.entries(clips)) {
    const raw = await readFile(resolve(root, source));
    const packed = await page.evaluate(async ({ url, columns }) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (image.width !== 1536 || image.height !== 1024) throw Error('原图须为 1536×1024');
      const sourceCell = 512, cell = 240;
      const probe = document.createElement('canvas');
      probe.height = sourceCell;
      const read = probe.getContext('2d', { willReadFrequently: true });
      const frames = [];
      for (let index = 0; index < 6; index++) {
        const row = Math.floor(index / 3), column = index % 3;
        const sx = columns[row][column], sy = row * sourceCell;
        const sourceWidth = columns[row][column + 1] - sx;
        probe.width = sourceWidth;
        read.drawImage(image, sx, sy, sourceWidth, sourceCell, 0, 0, sourceWidth, sourceCell);
        const rgba = read.getImageData(0, 0, sourceWidth, sourceCell).data;
        let left = sourceWidth, top = sourceCell, right = 0, bottom = 0, solid = 0, empty = 0;
        for (let y = 0; y < sourceCell; y++) {
          for (let x = 0; x < sourceWidth; x++) {
            const alpha = rgba[(y * sourceWidth + x) * 4 + 3];
            if (!alpha) empty++;
            if (alpha <= 32) continue;
            if (x < 3 || y < 3 || x >= sourceWidth - 3 || y >= sourceCell - 3) throw Error(`第 ${index + 1} 帧接触格线`);
            solid++;
            left = Math.min(left, x); top = Math.min(top, y);
            right = Math.max(right, x + 1); bottom = Math.max(bottom, y + 1);
          }
        }
        if (solid < 10000 || empty < 10000) throw Error(`第 ${index + 1} 帧缺少透明留白或主体`);
        frames.push({ sx, sy, left, top, right, bottom });
      }
      const width = cell * 3, height = cell * 2;
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      const maxWidth = Math.max(...frames.map(f => f.right - f.left));
      const maxHeight = Math.max(...frames.map(f => f.bottom - f.top));
      const scale = Math.min(.48, 224 / maxWidth, 224 / maxHeight);
      frames.forEach(({ sx, sy, left, top, right, bottom }, index) => {
        const padding = 4, w = right - left + padding * 2, h = bottom - top + padding * 2;
        const x = index % 3 * cell + (cell - maxWidth * scale) / 2 - padding * scale;
        const y = Math.floor(index / 3) * cell + 232 - (bottom - top + padding) * scale;
        ctx.drawImage(image, sx + left - padding, sy + top - padding, w, h, x, y, w * scale, h * scale);
      });
      return { width, height, frames, data: canvas.toDataURL('image/webp', .87).split(',')[1] };
    }, { url: `data:image/png;base64,${raw.toString('base64')}`, columns });
    const { data, frames, ...size } = packed;
    const bytes = Buffer.from(data, 'base64');
    await writeFile(resolve(root, '../../../public/assets/paper', file), bytes);
    manifest[cat] = {
      file, source, ...size, bytes: bytes.length, frames,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      sourceSha256: createHash('sha256').update(raw).digest('hex'),
    };
  }
  await writeFile(resolve(root, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(Object.fromEntries(Object.entries(manifest).map(([cat, clip]) => [cat, clip.bytes])));
} finally {
  await browser.close();
}
