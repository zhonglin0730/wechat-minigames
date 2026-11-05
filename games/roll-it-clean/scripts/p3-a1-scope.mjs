import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {sha256} from './p1-17-evidence.mjs';

export function auditP3A1Sources(){
 const reference='2fca388',allowedChanged=['HANDOFF.md','docs/commercial-v1/backlog.md','docs/commercial-v1/decisions-v1.1.md','src/platform/progress.ts','tests/p2-a2-scope.test.mjs','tests/p2-b-scope.test.mjs'];
 const paths=execFileSync('git',['ls-tree','-r','-z','--name-only',reference,'--','.'],{encoding:'utf8'}).split('\0').filter(path=>path&&!path.startsWith('artifacts/')&&!path.startsWith('dist-wechat/'));
 const changed=execFileSync('git',['diff','--relative','-z','--name-only',reference,'--','.'],{encoding:'utf8'}).split('\0').filter(path=>paths.includes(path));
 assert.deepEqual(changed.filter(path=>!allowedChanged.includes(path)),[],'P3-A1超出授权的已有源码变化');
 const added=execFileSync('git',['ls-files','--others','--exclude-standard','-z','--','src','scripts','tests','docs/commercial-v1'],{encoding:'utf8'}).split('\0').filter(Boolean);
 assert.deepEqual(added.filter(path=>!/^src\/(cloud\/[^/]+\.ts|core\/account\.ts)$|^(scripts|tests)\/[^/]*p3-a1[^/]*\.(mjs|ts)$|^docs\/commercial-v1\/p3-a1-cloud-save\.(json|md)$/.test(path)),[],'P3-A1新增文件超出合同范围');
 return {reference,allowedChanged,changed,added,sourceFilesChecked:paths.length,
  protectedSources:Object.fromEntries(paths.filter(path=>!allowedChanged.includes(path)).map(path=>[path,sha256(readFileSync(path))])),
  sampleCoordinatesUnchanged:paths.filter(path=>/^src\/(analysis|content)\/.*samples\.ts$/.test(path))};
}
