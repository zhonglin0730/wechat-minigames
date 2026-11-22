import {build} from 'esbuild';
import {mkdir,readFile,writeFile,cp,readdir,stat,unlink} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
import {ASSET_FILES} from '../src/platform/assets.ts';
import './check-assets.mjs';
import {wechatConfig} from './wechat-config.mjs';
const mode=process.argv[2]??'web';if(!['web','wechat'].includes(mode))throw Error('Unknown build mode');
const root=resolve(import.meta.dirname,'..'),out=resolve(root,mode==='web'?'dist':'dist-wechat');
const inside=relative(root,out);if(!inside||inside.startsWith('..')||isAbsolute(inside))throw Error('输出必须在本作目录');
const files=Object.values(ASSET_FILES);
await mkdir(out,{recursive:true});
const config=wechatConfig(mode==='wechat'?process.env:{});
await build({entryPoints:[resolve(root,'src/platform/'+mode+'.ts')],outfile:resolve(out,'game.js'),bundle:true,format:mode==='web'?'esm':'iife',target:'es2020',minify:true,platform:'browser',define:{__LINK_CATS_CONFIG__:JSON.stringify(config)}});
const artDir=resolve(out,mode==='web'?'assets/paper':'paper');await mkdir(artDir,{recursive:true});
for(const file of await readdir(artDir)){
 if(file.endsWith('.webp')&&!files.some(asset=>asset===file))await unlink(resolve(artDir,file));
}
for(const file of files)await cp(resolve(root,'public/assets/paper',file),resolve(artDir,file));
if(mode==='web')await cp(resolve(root,'index.html'),resolve(out,'index.html'));
else{
 await writeFile(resolve(artDir,'game.js'),'// 本作纸艺资源分包。\n');
 await writeFile(resolve(out,'game.json'),JSON.stringify({deviceOrientation:'portrait',subpackages:[{name:'paper',root:'paper/'}]},null,2));
 await writeFile(resolve(out,'project.config.json'),JSON.stringify({appid:config.appId,projectname:'link-the-cats',compileType:'game',miniprogramRoot:'./',setting:{es6:true,minified:true}},null,2));
}
async function bytes(dir){let total=0;for(const entry of await readdir(dir,{withFileTypes:true})){const p=resolve(dir,entry.name);total+=entry.isDirectory()?await bytes(p):(await stat(p)).size;}return total;}
const totalBytes=await bytes(out),artBytes=await bytes(artDir),mainBytes=totalBytes-artBytes;
const budget={mainBytes:256*1024,artBytes:2*1024*1024};
if(mode==='wechat'&&(mainBytes>budget.mainBytes||artBytes>budget.artBytes))throw Error('超过本作包体预算：'+JSON.stringify({mainBytes,artBytes,budget}));
const reportFile=resolve(root,'artifacts/bootstrap/package-'+mode+'.json');let previous;
try{previous=JSON.parse(await readFile(reportFile,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
const report={mode,mainBytes,artBytes,totalBytes,budget,delta:previous?{mainBytes:mainBytes-previous.mainBytes,artBytes:artBytes-previous.artBytes,totalBytes:totalBytes-previous.totalBytes}:null};
await mkdir(resolve(root,'artifacts/bootstrap'),{recursive:true});await writeFile(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));

