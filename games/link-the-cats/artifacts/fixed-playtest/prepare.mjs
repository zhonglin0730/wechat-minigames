import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {build} from 'esbuild';

const destination=new URL(process.argv[2]);
if(destination.protocol!=='https:'||destination.pathname!=='/'||destination.search||destination.hash)throw Error('Expected a fixed HTTPS origin');
const revision=process.argv[3]??'initial';
const folder=resolve(import.meta.dirname,'site');
await mkdir(folder,{recursive:true});
await cp(resolve(import.meta.dirname,'../../dist'),folder,{recursive:true});
const html=(await readFile(resolve(import.meta.dirname,'transfer.html'),'utf8')).replace('DESTINATION_URL',destination.href);
await writeFile(resolve(folder,'transfer.html'),html);
await build({entryPoints:[resolve(import.meta.dirname,'transfer.ts')],outfile:resolve(folder,'transfer.js'),
  format:'esm',bundle:true,minify:true,target:'es2020',platform:'browser'});
await writeFile(resolve(folder,'_headers'),'/*\n  Cache-Control: no-cache\n/transfer*\n  Referrer-Policy: no-referrer\n  X-Robots-Tag: noindex\n');
await writeFile(resolve(folder,'release.json'),JSON.stringify({revision})+'\n');
