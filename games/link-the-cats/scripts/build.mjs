import {compileGame} from './compile-game.mjs';
import {packedCatalog} from './pack-catalog.mjs';
import {shareStrings} from './share-strings.mjs';
import {build} from 'esbuild';
import {mkdir,readFile,writeFile,cp,readdir,stat,unlink} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
import {ASSET_FILES,MUSIC_FILES} from '../src/platform/assets.ts';
import './check-assets.mjs';
import {wechatConfig,submissionDraft} from './wechat-config.mjs';
import {auditWechatPackage} from '../../../shared/wechat-audit.mjs';
const mode=process.argv[2]??'web';if(!['web','wechat'].includes(mode))throw Error('Unknown build mode');
const root=resolve(import.meta.dirname,'..'),out=resolve(root,mode==='web'?'dist':'dist-wechat');
const inside=relative(root,out);if(!inside||inside.startsWith('..')||isAbsolute(inside))throw Error('输出必须在本作目录');
const files=[...Object.values(ASSET_FILES),...MUSIC_FILES];
await mkdir(out,{recursive:true});
const local=process.argv.includes('--local-release'),release=process.argv.includes('--release');
if(local&&release)throw Error('请选择一种发行模式');
const config=wechatConfig(mode==='wechat'?process.env:{},local?'local':release);
const script=await compileGame(mode,config);
await writeFile(resolve(out,'game.js'),script);
const artDir=resolve(out,mode==='web'?'assets/paper':'paper');await mkdir(artDir,{recursive:true});
const laterTracks=mode==='wechat'?MUSIC_FILES.slice(1):[];
const soundDir=resolve(out,'sound');
if(laterTracks.length){
 await mkdir(soundDir,{recursive:true});
 await writeFile(resolve(soundDir,'game.js'),'// Chapter music\n');
}
for(const file of await readdir(artDir)){
 if(/\.(webp|mp3)$/.test(file)&&(!files.includes(file)||laterTracks.includes(file)))await unlink(resolve(artDir,file));
}
for(const file of files)await cp(resolve(root,'public/assets/paper',file),resolve(laterTracks.includes(file)?soundDir:artDir,file));
if(mode==='web')await cp(resolve(root,'index.html'),resolve(out,'index.html'));
else{
 const paper=await build({plugins:[packedCatalog],entryPoints:[resolve(root,'src/platform/paper.ts')],write:false,
   bundle:true,format:'iife',target:'es2020',minify:true,charset:'utf8'});
 await writeFile(resolve(artDir,'game.js'),await shareStrings(paper.outputFiles[0].text));
 await writeFile(resolve(out,'game.json'),JSON.stringify({deviceOrientation:'portrait',subpackages:[{name:'paper',root:'paper/'},{name:'sound',root:'sound/'}]},null,2));
 await writeFile(resolve(out,'project.config.json'),JSON.stringify({appid:config.appId,projectname:'link-the-cats',compileType:'game',miniprogramRoot:'./',setting:{es6:true,minified:true},packOptions:{ignore:[{type:'glob',value:'**/*.md'}]}},null,2));
}
async function bytes(dir){let total=0;for(const entry of await readdir(dir,{withFileTypes:true})){if(entry.name.toLowerCase().endsWith('.md'))continue;const p=resolve(dir,entry.name);total+=entry.isDirectory()?await bytes(p):(await stat(p)).size;}return total;}
const totalBytes=await bytes(out),artBytes=await bytes(artDir),soundBytes=laterTracks.length?await bytes(soundDir):0,mainBytes=totalBytes-artBytes-soundBytes;
const budget={mainBytes:256*1024,artBytes:2*1024*1024};
if(mode==='wechat'&&(mainBytes>budget.mainBytes||Math.max(artBytes,soundBytes)>budget.artBytes))throw Error('超过本作包体预算：'+JSON.stringify({mainBytes,artBytes,soundBytes,budget}));
if(mode==='wechat'){
 const allowed=new Set(['game.js','game.json','project.config.json','WECHAT_SUBMISSION_DRAFT.md',
  'paper/game.js','sound/game.js',...files.map(f=>(laterTracks.includes(f)?'sound/':'paper/')+f)]);
 for(const item of await readdir(out,{recursive:true,withFileTypes:true})){
  const name=relative(out,resolve(item.parentPath,item.name)).replaceAll('\\','/');
  if(item.isDirectory()?['paper','sound'].includes(name):item.isFile()&&allowed.has(name))continue;
  throw Error('微信输出目录有清单外文件，请核对后移出：'+name);
 }
 await auditWechatPackage({
  distDir: out,
  writeSubmissionDraft:false,
  title: '连个喵喵',
  gameKey: 'link-the-cats',
  orientation: 'portrait',
  mainBudgetBytes: budget.mainBytes,
  subpackageBudgetBytes: budget.artBytes,
 });
 const draft=await readFile(resolve(root,'docs/微信提交说明.md'),'utf8');
 await writeFile(resolve(out,'WECHAT_SUBMISSION_DRAFT.md'),submissionDraft(draft,config));
}
const reportFile=resolve(root,'artifacts/bootstrap/package-'+mode+'.json');let previous;
try{previous=JSON.parse(await readFile(reportFile,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
const report={mode,mainBytes,artBytes,soundBytes,totalBytes,budget,delta:previous?{mainBytes:mainBytes-previous.mainBytes,artBytes:artBytes-previous.artBytes,...(mode==='wechat'?{soundBytes:soundBytes-(previous.soundBytes??0)}:{}),totalBytes:totalBytes-previous.totalBytes}:null};
await mkdir(resolve(root,'artifacts/bootstrap'),{recursive:true});await writeFile(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));

