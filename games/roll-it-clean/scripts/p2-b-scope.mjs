import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {sha256} from './p1-17-evidence.mjs';

export function auditP2BSources(){
 const reference='1f44419',allowedChanged=['HANDOFF.md','src/copy.ts','src/core/cat-collection.ts','src/core/progress.ts','src/render/product.ts','scripts/verify-browser.mjs','tests/p2-a2-scope.test.mjs'];
 const paths=execFileSync('git',['ls-tree','-r','-z','--name-only',reference,'--','.'],{encoding:'utf8'}).split('\0').filter(path=>path&&!path.startsWith('artifacts/')&&!path.startsWith('dist-wechat/'));
 const changed=execFileSync('git',['diff','--relative','-z','--name-only',reference,'--','.'],{encoding:'utf8'}).split('\0').filter(path=>paths.includes(path));
 assert.deepEqual(changed.filter(path=>!allowedChanged.includes(path)),[],'P2-B超出授权的已有源码变化');
 const protectedSources=Object.fromEntries(paths.filter(path=>!allowedChanged.includes(path)).map(path=>[path,sha256(readFileSync(path))]));
 return {reference,allowedChanged,changed,sourceFilesChecked:paths.length,protectedSources,
  sampleCoordinatesUnchanged:paths.filter(path=>/^src\/(analysis|content)\/.*samples\.ts$/.test(path)),
  policy:'按1f44419比较旧文件变更清单；Git路径使用NUL分隔，二进制不经git show默认缓冲。旧范围审计P2-A2保持历史入口，本片使用P2-B范围门。'};
}
