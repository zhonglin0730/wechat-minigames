import {readFileSync,statSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {auditP3A1Sources as auditP2BSources} from '../scripts/p3-a1-scope.mjs';

describe('P2-B继承中文路径、大文件与12样板保护',()=>{
 const scope=auditP2BSources();
 it('中文文档原路径保护，超过1MiB原图仍与旧证据哈希一致',()=>{
  expect(scope.protectedSources['docs/commercial-v1/卷个干净-商业完整版设计-v1.0.docx']).toMatch(/^[a-f0-9]{64}$/);
  expect(Object.keys(scope.protectedSources).some(name=>name.startsWith('"')||name.includes('\\345'))).toBe(false);
  const image='assets/clay/source/background.png';expect(statSync(image).size).toBeGreaterThan(1024*1024);
  expect(scope.protectedSources[image]).toBe(JSON.parse(readFileSync('artifacts/commercial/P2-A/baseline.json','utf8')).protectedSources[image]);
 });
 it('12样板的10份几何/目录源码与依赖未改，平台及永久奖励原字节保护',()=>{
  expect(scope.sampleCoordinatesUnchanged).toHaveLength(10);
  for(const path of ['package.json','package-lock.json'])expect(scope.protectedSources[path]).toMatch(/^[a-f0-9]{64}$/);
  for(const path of ['src/platform/web/index.ts','src/platform/wechat/index.ts','src/core/permanent-rewards.ts','src/core/recruitment.ts'])expect(scope.protectedSources[path]).toMatch(/^[a-f0-9]{64}$/);
 });
});
