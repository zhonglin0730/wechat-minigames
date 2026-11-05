import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {sha256} from './p1-17-evidence.mjs';

export function auditP2DSources(){
 const reference='af3dfb6',allowedChanged=['HANDOFF.md','src/core/progress.ts','src/core/continue-ledger.ts','src/core/whole-run.ts','src/core/daily.ts',
  'src/render/product.ts','src/platform/progress.ts','src/platform/web/records.ts','src/platform/web/index.ts','src/platform/wechat/index.ts',
  'tests/p2-a2-scope.test.mjs','tests/p2-b-scope.test.mjs'];
 const paths=execFileSync('git',['ls-tree','-r','-z','--name-only',reference,'--','.'],{encoding:'utf8'}).split('\0').filter(path=>path&&!path.startsWith('artifacts/')&&!path.startsWith('dist-wechat/'));
 const changed=execFileSync('git',['diff','--relative','-z','--name-only',reference,'--','.'],{encoding:'utf8'}).split('\0').filter(path=>paths.includes(path));
 assert.deepEqual(changed.filter(path=>!allowedChanged.includes(path)),[],'P2-D超出授权的已有源码变化');
 return {reference,allowedChanged,changed,sourceFilesChecked:paths.length,
  protectedSources:Object.fromEntries(paths.filter(path=>!allowedChanged.includes(path)).map(path=>[path,sha256(readFileSync(path))])),
  sampleCoordinatesUnchanged:paths.filter(path=>/^src\/(analysis|content)\/.*samples\.ts$/.test(path))};
}
