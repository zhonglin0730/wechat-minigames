import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');let files=0;const violations=[];
async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=resolve(dir,entry.name);if(entry.isDirectory())await walk(path);else if(/\.(ts|mjs|html)$/.test(entry.name)){files++;const source=await readFile(path,'utf8');if(/(?:from\s*|import\s*\(|require\s*\()\s*['"][^'"]*(?:roll-it-clean|meow-village-letters)/.test(source))violations.push(path);if(/roll-it-clean:/.test(source))violations.push(path+': old save key');}}}
await walk(resolve(root,'src'));
const packageFile=JSON.parse(await readFile(resolve(root,'package.json'),'utf8'));
if(packageFile.name!=='link-the-cats')violations.push('package.name');
console.log(JSON.stringify({passed:violations.length===0,sourceFiles:files,violations}));
if(violations.length)process.exitCode=1;

