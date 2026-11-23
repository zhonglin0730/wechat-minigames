import {readFileSync, statSync} from 'node:fs';
import {describe, it, expect} from 'vitest';
import {sha256} from '../scripts/p1-17-evidence.mjs';

describe('历史设计资料与素材', () => {
  const baseline = JSON.parse(readFileSync('artifacts/commercial/P2-A/baseline.json', 'utf8')).protectedSources;
  it('保留中文路径下的原始设计文档', () => {
    const path = 'docs/commercial-v1/卷个干净-商业完整版设计-v1.0.docx';
    expect(sha256(readFileSync(path))).toBe(baseline[path]);
  });
  it('旧黏土原图保留原始字节', () => {
    const path = 'assets/clay/source/background.png';
    expect(statSync(path).size).toBeGreaterThan(1024 * 1024);
    expect(sha256(readFileSync(path))).toBe(baseline[path]);
  });
});
