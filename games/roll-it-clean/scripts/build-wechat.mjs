import { checkBudget } from './wechat-budget.mjs';
import { build } from 'esbuild';
import { mkdir, writeFile, readFile, stat, cp,rm } from 'node:fs/promises';
import { resolve,relative,isAbsolute } from 'node:path';
const directory=resolve(process.env.ROLL_IT_CLEAN_WECHAT_DIST??'dist-wechat');
const inside=relative(process.cwd(),directory);
if(!inside||inside.startsWith('..')||isAbsolute(inside))throw Error('构建目录必须位于本游戏目录内');
const out=process.env.ROLL_IT_CLEAN_WECHAT_OUT??'artifacts';
let previous;
try { previous=JSON.parse(await readFile(`${out}/paper-package.json`,'utf8')); }
catch(error) { if(error.code!=='ENOENT')throw error; }
await mkdir(directory,{recursive:true});
await rm(`${directory}/clay`,{recursive:true,force:true});
await rm(`${directory}/paper`,{recursive:true,force:true});
await mkdir(`${directory}/paper`,{recursive:true});
const {assets}=JSON.parse(await readFile('assets/paper/manifest.json','utf8'));
for(const {file} of assets)await cp(`public/assets/paper/${file}`,`${directory}/paper/${file}`);
await writeFile(`${directory}/paper/game.js`,'// 纸艺美术分包，仅资源。\n');
await build({entryPoints:['src/platform/wechat/index.ts'],outfile:`${directory}/game.js`,bundle:true,format:'iife',platform:'neutral',target:'es2020',minify:true});
await writeFile(`${directory}/game.json`,JSON.stringify({deviceOrientation:'portrait',subpackages:[{name:'paper',root:'paper/'}]},null,2));
await writeFile(`${directory}/project.config.json`,JSON.stringify({appid:'touristappid',projectname:'roll-it-clean',compileType:'game',miniprogramRoot:'./',setting:{es6:true,minified:true}},null,2));
const sizes=await checkBudget(directory,previous);
await mkdir(out,{recursive:true});
await writeFile(`${out}/paper-package.json`,JSON.stringify(sizes,null,2));
console.log(`微信构建完成：game.js ${(await stat(`${directory}/game.js`)).size} 字节`);
