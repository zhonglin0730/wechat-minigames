import { readdir, stat,readFile } from 'node:fs/promises';
import { join } from 'node:path';
export const MAIN_PACKAGE_BUDGET = 256 * 1024;
export async function checkBudget(directory, budget = MAIN_PACKAGE_BUDGET) {
  let config={};try{config=JSON.parse(await readFile(join(directory,'game.json'),'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  const roots=(config.subpackages??[]).map(p=>p.root.replace(/\/$/,''));
  if(roots.some(root=>!root||root.includes('..')||root.startsWith('/')||root.includes('\\'))||new Set(roots).size!==roots.length||roots.some(a=>roots.some(b=>a!==b&&a.startsWith(b+'/'))))throw Error('分包根目录必须独立且位于产物内');
  const bytes = await directorySize(directory,roots);
  console.log(`微信主包：${bytes} 字节 / 预算 ${budget} 字节`);
  if (bytes >= budget) throw new Error('微信主包必须小于预算');
  const subpackages=[];
  for(const root of roots){const size=await directorySize(join(directory,root));if(size>2*1024*1024)throw Error(`${root} 超出项目美术分包 2 MiB 预算`);subpackages.push({root,bytes:size});console.log(`微信分包 ${root}：${size} 字节`);}
  return {mainBytes:bytes,budget,subpackages,totalBytes:bytes+subpackages.reduce((n,p)=>n+p.bytes,0)};
}
async function directorySize(directory,excluded=[],prefix='') {
  let bytes = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`,relative=prefix+entry.name;
    if(excluded.includes(relative))continue;
    bytes += entry.isDirectory() ? await directorySize(path,excluded,relative+'/') : (await stat(path)).size;
  }
  return bytes;
}
