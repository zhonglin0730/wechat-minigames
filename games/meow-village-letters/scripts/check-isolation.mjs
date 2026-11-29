import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const coreDir = resolve(import.meta.dirname, '../src/core');
const forbidden = [
  /\bwindow\b/,
  /\bdocument\b/,
  /\bnavigator\b/,
  /\blocalStorage\b/,
  /\bHTMLCanvasElement\b/,
  /\bCanvasRenderingContext2D\b/,
  /\bwx\b/,
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /\brequestAnimationFrame\b/,
];

const files = (await readdir(coreDir)).filter((f) => f.endsWith('.ts'));
for (const file of files) {
  const text = await readFile(resolve(coreDir, file), 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(text)) {
      throw new Error(`核心规则层 ${file} 引用了平台对象 ${pattern}`);
    }
  }
}

const renderDir = resolve(import.meta.dirname, '../src/render');
for (const file of (await readdir(renderDir)).filter(f => f.endsWith('.ts'))) {
  const source = await readFile(resolve(renderDir,file), 'utf8');
  if (/\.(?:roundRect|ellipse)\s*\(/.test(source)) throw new Error(`画布模块 ${file} 使用了不兼容的路径方法`);
}
console.log(`隔离检查通过：${files.length} 个 core 模块无平台 API 引用，画布路径兼容检查通过`);
