import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {sha256} from '../scripts/p1-17-evidence.mjs';

describe('历史样板资料',()=>{
 it('P2-A 存档中的样板几何和目录保留原始内容',()=>{
  const baseline=JSON.parse(readFileSync('artifacts/commercial/P2-A/baseline.json','utf8')).protectedSources;
  const samples=Object.entries(baseline).filter(([path])=>/^src\/(analysis|content)\/.*samples\.ts$/.test(path));
  expect(samples).toHaveLength(10);
  for(const [path,digest] of samples)expect(sha256(readFileSync(path,'utf8').replaceAll('\r\n','\n')),path).toBe(digest);
 });
});
