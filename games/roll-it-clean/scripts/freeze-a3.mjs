import {build as viteBuild} from 'vite';
import {readFile,writeFile,readdir,mkdir,cp} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root='artifacts/paper-v1/mainline/a3-playtest',out=`${root}/build`;
export const hash=data=>createHash('sha256').update(data).digest('hex');
export async function files(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?files(`${dir}/${e.name}`):`${dir}/${e.name}`))).flat().sort();}
export function instrumentIndex(html){
  let count=0;
  const result=html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g,(_,entry)=>{
    count++;return `<script type="module">if(new URLSearchParams(location.search).has('a3')){const {bootA3}=await import('./a3-recorder.js');await bootA3();}await import(${JSON.stringify(entry)});</script>`;
  });
  if(count!==1)throw Error('未找到唯一 Web 主入口，停止冻结');return result;
}
async function main(){
  const inputs=[...await files('src'),'index.html','package.json','package-lock.json','assets/paper/manifest.json','scripts/a3-recorder.mjs','scripts/freeze-a3.mjs'];
  const sources=Object.fromEntries(await Promise.all(inputs.sort().map(async p=>[p,hash(await readFile(p))])));
  const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const gameplayDiff=execFileSync('git',['diff','HEAD','--','src'],{encoding:'utf8'});
  if(gameplayDiff)throw Error('A3 冻结要求玩法源码与 HEAD 一致');
  const source_sha256=hash(JSON.stringify(sources));
  const target=resolve(out);if(!relative(resolve(root),target)||!target.startsWith(resolve(root)+sep))throw Error('输出目录越界');
  await viteBuild({base:'./',publicDir:false,build:{outDir:out,emptyOutDir:true}});
  const manifest=JSON.parse(await readFile('assets/paper/manifest.json','utf8'));
  await mkdir(`${out}/assets/paper`,{recursive:true});
  for(const {file} of manifest.assets)await cp(`public/assets/paper/${file}`,`${out}/assets/paper/${file}`);
  await cp('scripts/a3-recorder.mjs',`${out}/a3-recorder.js`);
  await writeFile(`${out}/index.html`,instrumentIndex(await readFile(`${out}/index.html`,'utf8')));
  await writeFile(`${out}/a3-version.json`,JSON.stringify({head,source_sha256},null,2));
  const artifacts=Object.fromEntries(await Promise.all((await files(out)).map(async p=>{const bytes=await readFile(p);return [relative(out,p).replaceAll('\\','/'),{bytes:bytes.length,sha256:hash(bytes)}];})));
  const total_bytes=Object.values(artifacts).reduce((n,f)=>n+f.bytes,0);
  await writeFile(`${root}/freeze.json`,JSON.stringify({head,source_sha256,sources,artifacts,total_bytes,
    artifact_tree_sha256:hash(JSON.stringify(artifacts)),gameplay_source_diff:'',note:'A3 本地 URL 记录器；无真人样本；无 Git 写操作'},null,2));
  console.log(JSON.stringify({head,source_sha256,total_bytes,files:Object.keys(artifacts).length}));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
