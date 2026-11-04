import ts from 'typescript';
import { readdir, readFile } from 'node:fs/promises';
const banned = new Set(['window', 'document', 'wx', 'performance', 'Date', 'requestAnimationFrame', 'setTimeout', 'setInterval', 'roundRect']);
async function check(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) { await check(path); continue; }
    if (!path.endsWith('.ts')) continue;
    const source = ts.createSourceFile(path, await readFile(path, 'utf8'), ts.ScriptTarget.Latest, true);
    function visit(node) {
      if (ts.isIdentifier(node) && banned.has(node.text)) throw new Error(`${path}: 共享层禁用 ${node.text}，平台能力与时钟由平台注入`);
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && !node.moduleSpecifier.text.startsWith('.')) throw new Error(`${path}: 共享层不得引用外部平台依赖`);
      if (ts.isStringLiteral(node) && /platform|cocos|cc\//i.test(node.text) && node.parent && (ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent))) throw new Error(`${path}: 共享层不得引用平台适配`);
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
}
await check('src/core');
await check('src/render');
console.log('共享层平台隔离、注入时钟和画布兼容检查通过');
