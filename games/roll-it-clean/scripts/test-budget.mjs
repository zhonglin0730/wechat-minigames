import { mkdtemp, writeFile, rm,mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { MAIN_PACKAGE_BUDGET } from './wechat-budget.mjs';
const directory = await mkdtemp(`${tmpdir()}/roll-budget-`);
try {
  const moduleUrl = pathToFileURL(new URL('./wechat-budget.mjs', import.meta.url).pathname).href;
  const run = () => spawnSync(process.execPath, ['--input-type=module', '-e', `import {checkBudget} from ${JSON.stringify(moduleUrl)}; await checkBudget(${JSON.stringify(directory)});`], { encoding: 'utf8' });
  await writeFile(`${directory}/game.js`, Buffer.alloc(MAIN_PACKAGE_BUDGET-1));
  assert.equal(run().status, 0, '小于预算 1 字节应通过');
  await writeFile(`${directory}/extra.json`, 'x');
  const result = run();
  assert.equal(result.status, 1, '超预算应以非零状态退出');
  assert.match(result.stdout, /262144.*262144/);
  await writeFile(`${directory}/game.js`, 'x');
  await mkdir(`${directory}/clay`);
  await writeFile(`${directory}/clay/art.png`,Buffer.alloc(MAIN_PACKAGE_BUDGET));
  assert.equal(run().status,1,'未声明目录仍计入主包');
  await writeFile(`${directory}/game.json`,JSON.stringify({subpackages:[{root:'clay/'}]}));
  assert.equal(run().status,0,'已声明分包独立计量');
  await writeFile(`${directory}/clay/art.png`,Buffer.alloc(2*1024*1024+1));
  assert.equal(run().status,1,'美术分包超限失败');
  console.log('包体预算边界和超限退出检查通过');
} finally { await rm(directory, { recursive: true, force: true }); }
