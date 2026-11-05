import {readFileSync, statSync} from 'node:fs';
import {describe, it, expect} from 'vitest';
import {auditP3A1Sources as auditP2BSources} from '../scripts/p3-a1-scope.mjs';

describe('P2-A2 报告路径保护继承到当前P3-A1范围', () => {
  const scope = auditP2BSources();
  it('真实中文文档按原路径保护，Git转义不变成不存在的文件名', () => {
    const path = 'docs/commercial-v1/卷个干净-商业完整版设计-v1.0.docx';
    expect(scope.protectedSources[path]).toMatch(/^[a-f0-9]{64}$/);
    expect(Object.keys(scope.protectedSources).some(name => name.startsWith('"') || name.includes('\\345'))).toBe(false);
  });
  it('超过同步命令默认缓冲区的大图仍保护原字节，不从git show传输二进制', () => {
    const path = 'assets/clay/source/background.png';
    expect(statSync(path).size).toBeGreaterThan(1024 * 1024);
    const historical = JSON.parse(readFileSync('artifacts/commercial/P2-A/baseline.json', 'utf8'));
    expect(scope.protectedSources[path]).toBe(historical.protectedSources[path]);
    expect(scope.sampleCoordinatesUnchanged).toHaveLength(10);
  });
});
