import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {ASSET_FILES,MUSIC_FILES} from '../src/platform/assets.ts';
const root=resolve(import.meta.dirname,'..');
const manifest=JSON.parse(await readFile(resolve(root,'assets/manifest.json'),'utf8'));
const expected=[...Object.entries(ASSET_FILES),...MUSIC_FILES.map((file,i)=>['music'+i,file])];
if(manifest.game!=='link-the-cats'||manifest.assets.length!==expected.length)throw Error('资源清单与运行表不一致');
for(const [key,file] of expected){
 const entry=manifest.assets.find(a=>a.key===key&&a.file===file);if(!entry)throw Error('缺少资源：'+key);
 const data=await readFile(resolve(root,'public/assets/paper',file));
 if(data.length!==entry.bytes||createHash('sha256').update(data).digest('hex')!==entry.sha256)throw Error('资源指纹变化：'+file);
}
console.log(JSON.stringify({passed:true,assets:expected.length,bytes:manifest.assets.reduce((n,a)=>n+a.bytes,0)}));

