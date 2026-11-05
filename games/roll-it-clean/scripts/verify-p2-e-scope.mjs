import {mkdirSync,writeFileSync} from 'node:fs';
import {auditP2ESources} from './p2-e-scope.mjs';
const root='artifacts/commercial/P2-E';mkdirSync(root,{recursive:true});
writeFileSync(`${root}/scope-comparison.json`,JSON.stringify(auditP2ESources(),null,2)+'\n');
console.log('P2-E源码范围检查通过：12样板、P2-D发放/幂等、招募/日券/两端接线、依赖与素材原字节保护。');
