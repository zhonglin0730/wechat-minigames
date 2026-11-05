import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {sha256} from './p1-17-evidence.mjs';

export function auditP2A2Sources() {
  const allowedChanged = ['HANDOFF.md', 'src/core/cat-collection.ts', 'src/core/content.ts', 'src/core/progress.ts', 'src/core/recruitment.ts',
    'src/render/product.ts', 'src/platform/web/index.ts', 'src/platform/wechat/index.ts', 'src/analysis/recruitment-proof.ts', 'tests/recruitment.test.ts', 'scripts/validate-p2-a.mjs'];
  const sourcePaths = execFileSync('git', ['ls-tree', '-r', '-z', '--name-only', '2fd1f87', '--', '.'], {encoding: 'utf8'}).split('\0')
    .filter(path => path && !path.startsWith('artifacts/') && !path.startsWith('dist-wechat/'));
  const changed = execFileSync('git', ['diff', '--relative', '-z', '--name-only', '2fd1f87', '--', '.'], {encoding: 'utf8'}).split('\0').filter(path => sourcePaths.includes(path));
  assert.deepEqual(changed.filter(path => !allowedChanged.includes(path)), [], '超出本片范围的旧源码变化');
  return {reference: '2fd1f87', allowedChanged, changed, sourceFilesChecked: sourcePaths.length,
    protectedSources: Object.fromEntries(sourcePaths.filter(path => !allowedChanged.includes(path)).map(path => [path, sha256(readFileSync(path))])),
    sampleCoordinatesUnchanged: sourcePaths.filter(path => /^src\/(analysis|content)\/.*samples\.ts$/.test(path))};
}
