import { readdir, stat,readFile } from 'node:fs/promises';
import { join } from 'node:path';
export const MAIN_PACKAGE_LIMIT = 4 * 1024 * 1024;
export const TOTAL_PACKAGE_LIMIT = 30 * 1024 * 1024;
export async function checkBudget(directory, previous) {
  let config={};try{config=JSON.parse(await readFile(join(directory,'game.json'),'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  const roots=(config.subpackages??[]).map(p=>p.root.replace(/\/$/,''));
  if(roots.some(root=>!root||root.includes('..')||root.startsWith('/')||root.includes('\\'))||new Set(roots).size!==roots.length||roots.some(a=>roots.some(b=>a!==b&&a.startsWith(b+'/'))))throw Error('分包根目录必须独立且位于产物内');
  const bytes = await directorySize(directory,roots);
  const delta = (current, old) => old === undefined ? '无上次基线' : `增量 ${current-old >= 0 ? '+' : ''}${current-old}`;
  console.log(`微信主包：${bytes} 字节 / 平台上限 ${MAIN_PACKAGE_LIMIT} 字节，${delta(bytes,previous?.mainBytes)}`);
  if (bytes > MAIN_PACKAGE_LIMIT) throw new Error('微信主包超出平台 4 MiB 上限');
  const subpackages=[];
  for(const root of roots){
    const size=await directorySize(join(directory,root));
    if(size>MAIN_PACKAGE_LIMIT)throw Error(`${root} 超出平台单个分包 4 MiB 上限`);
    const previousBytes=previous ? previous.subpackages.find(p=>p.root===root)?.bytes??0 : undefined;
    subpackages.push({root,bytes:size,deltaBytes:previousBytes===undefined?null:size-previousBytes});
    console.log(`微信分包 ${root}：${size} 字节，${delta(size,previousBytes)}`);
  }
  const totalBytes=bytes+subpackages.reduce((n,p)=>n+p.bytes,0);
  console.log(`微信总包：${totalBytes} 字节，${delta(totalBytes,previous?.totalBytes)}`);
  if(totalBytes>TOTAL_PACKAGE_LIMIT)throw Error('微信总包超出平台 30 MiB 上限');
  return {mainBytes:bytes,mainLimit:MAIN_PACKAGE_LIMIT,totalLimit:TOTAL_PACKAGE_LIMIT,subpackages,totalBytes,deltaBytes:previous?{main:bytes-previous.mainBytes,total:totalBytes-previous.totalBytes}:null};
}
async function directorySize(directory,excluded=[],prefix='') {
  let bytes = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.toLowerCase().endsWith('.md')) continue;
    const path = `${directory}/${entry.name}`,relative=prefix+entry.name;
    if(excluded.includes(relative))continue;
    bytes += entry.isDirectory() ? await directorySize(path,excluded,relative+'/') : (await stat(path)).size;
  }
  return bytes;
}
