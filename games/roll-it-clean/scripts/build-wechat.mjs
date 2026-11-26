import { checkBudget } from './wechat-budget.mjs';
import { build } from 'esbuild';
import { mkdir, writeFile, readFile, stat, cp,rm } from 'node:fs/promises';
import { resolve,relative,isAbsolute } from 'node:path';
import {readMusicAssets} from './music-assets.mjs';
const windmill=process.argv.includes('--windmill');
const trialDirectory='artifacts/paper-v1/windmill-trial/wechat-preview';
const directory=resolve(windmill?`${trialDirectory}/dist`:process.env.ROLL_IT_CLEAN_WECHAT_DIST??'dist-wechat');
const inside=relative(process.cwd(),directory);
if(!inside||inside.startsWith('..')||isAbsolute(inside))throw Error('构建目录必须位于本游戏目录内');
const out=windmill?trialDirectory:process.env.ROLL_IT_CLEAN_WECHAT_OUT??'artifacts';
let previous;
try { previous=JSON.parse(await readFile(`${out}/paper-package.json`,'utf8')); }
catch(error) { if(error.code!=='ENOENT')throw error; }
await mkdir(directory,{recursive:true});
await rm(`${directory}/clay`,{recursive:true,force:true});
const {assets}=JSON.parse(await readFile('assets/paper/manifest.json','utf8'));
const musicAssets=readMusicAssets();
const shareCard=JSON.parse(await readFile('assets/wechat/share.json','utf8'));
await cp(`assets/wechat/${shareCard.imageUrl}`,`${directory}/${shareCard.imageUrl}`);
const {outputFiles:[paperConfig]}=await build({entryPoints:['src/platform/paper.ts'],bundle:true,format:'esm',write:false});
const {paperFiles,paperPackageFor,wechatFirstArtFallbacks}=await import(`data:text/javascript;base64,${Buffer.from(paperConfig.text).toString('base64')}`);
if(assets.length!==Object.keys(paperFiles).length||assets.some(({name,file})=>paperFiles[name]!==file))throw Error('纸艺资源清单和加载表不一致');
const subpackages=['paper','paper-more','paper-rooms','paper-audio'].map(name=>({name,root:name+'/'}));
for(const {root} of subpackages){
 await rm(`${directory}/${root}`,{recursive:true,force:true});
 await mkdir(`${directory}/${root}`,{recursive:true});
 await writeFile(`${directory}/${root}game.js`,root==='paper-audio/'?'// 纸艺音乐分包，仅资源。\n':'// 纸艺美术分包，仅资源。\n');
}
for(const {file} of assets){
 await cp(`public/assets/paper/${file}`,`${directory}/${paperPackageFor(file)}/${file}`);
}
for(const file of Object.values(wechatFirstArtFallbacks))await cp(`assets/wechat/${file}`,`${directory}/${file}`);
for(const {file,data} of musicAssets)await writeFile(`${directory}/paper-audio/${file}`,data);
await build({entryPoints:['src/platform/wechat/index.ts'],outfile:`${directory}/game.js`,bundle:true,format:'iife',platform:'neutral',target:'es2020',minify:true,define:{__WECHAT_WINDMILL_TRIAL__:String(windmill)}});
await writeFile(`${directory}/game.json`,JSON.stringify({deviceOrientation:'portrait',subpackages},null,2));
const appid=process.env.WECHAT_APPID||'wxa232bbb9f66899a4';
await writeFile(`${directory}/project.config.json`,JSON.stringify({appid,projectname:windmill?'roll-it-clean-windmill':'roll-it-clean',compileType:'game',miniprogramRoot:'./',setting:{es6:true,minified:true}},null,2));
const sizes=await checkBudget(directory,previous);
await mkdir(out,{recursive:true});
await writeFile(`${out}/paper-package.json`,JSON.stringify(sizes,null,2));
console.log(`微信构建完成：game.js ${(await stat(`${directory}/game.js`)).size} 字节`);
