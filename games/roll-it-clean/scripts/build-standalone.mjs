import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {readMusicAssets} from './music-assets.mjs';
const {assets}=JSON.parse(readFileSync('assets/paper/manifest.json','utf8'));
const data=Object.fromEntries(assets.map(({file})=>[file,`data:image/${file.endsWith('.webp')?'webp':'png'};base64,${readFileSync('public/assets/paper/'+file).toString('base64')}`]));
const musicData=Object.fromEntries(readMusicAssets().map(({track,data})=>[track,`data:audio/mpeg;base64,${data.toString('base64')}`]));
const kraft=process.argv.includes('--kraft');
const liftControl=process.argv.includes('--lift-control');
const liftIndex=process.argv.indexOf(liftControl?'--lift-control':'--lift-preview');
const liftLevel=liftIndex<0?undefined:Number(process.argv[liftIndex+1]);
if(liftIndex>=0&&![4,19,81].includes(liftLevel))throw Error('单关对照仅支持第 4、19 或 81 关');
const windmill=process.argv.includes('--windmill');
const windmillDemo=process.argv.includes('--windmill-demo');
const plugins=kraft?[{name:'kraft-playtest',setup(builder){
 builder.onLoad({filter:/[\\/]platform[\\/]web[\\/]index\.ts$/},({path})=>{
  let contents=readFileSync(path,'utf8');
  const start='const wholeStorage=';
  if(!contents.includes(start))throw Error('kraft-preview-entry-changed');
  contents=contents.replace(start,`if (!whole && levels === defaultLevels) {
   progress.currentLevel=5; progress.unlockedLevel=Math.max(5,progress.unlockedLevel);
  }
  ${start}`);
  return {contents:"import {kraftLevel} from '../../diagnostics/kraft-level';\n"+
   contents.replace('function launch(', 'defaultLevels[4]=kraftLevel;\nfunction launch(')
    .replaceAll('roll-it-clean:', 'roll-it-clean:kraft-preview:'),loader:'ts'};
 });
}}]:[];
if(liftLevel)plugins.push({name:'lift-preview',setup(builder){
 builder.onLoad({filter:/[\\/]platform[\\/]web[\\/]index\.ts$/},({path})=>{
  const source=readFileSync(path,'utf8');
  const launch='function launch(',loaded='const wholeStorage=';
  if(!source.includes(launch)||!source.includes(loaded))throw Error('抬卷试玩入口已变化');
  return {loader:'ts',contents:source
   .replace(launch,liftControl||liftLevel===19?launch:`defaultLevels[${liftLevel-1}]={...defaultLevels[${liftLevel-1}],liftAfterRoll:true};\n${launch}`)
   .replace('roll-it-clean:save:v3',`roll-it-clean:${liftControl?'lift-control':'lift-preview'}-${liftLevel}:save:v3`)
   .replace(loaded,`if(!whole&&levels===defaultLevels){progress.currentLevel=${liftLevel};progress.unlockedLevel=Math.max(${liftLevel},progress.unlockedLevel);progress.tutorialDone=true;}\n${loaded}`)};
 });
}});
const bundle=await build({entryPoints:['src/platform/web/index.ts'],bundle:true,write:false,minify:true,format:'iife',define:{__PAPER_DATA__:JSON.stringify(data),__PAPER_MUSIC__:JSON.stringify(musicData),__WINDMILL_PREVIEW__:String(windmill),__WINDMILL_DEMO__:String(windmillDemo)},plugins});
let html=readFileSync('index.html','utf8');
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js'))??bundle.outputFiles[0];
const css=readFileSync('src/style.css','utf8');
html=html.replace(/<script type="module" src="[^"]+"><\/script>/,()=>`<style>${css}</style><script>${js.text.replaceAll('</script','<\\/script')}</script>`);
if(windmillDemo){
 const days=[1,2,3,4],label='风车演示';
 html=html.replace('<body>',`<body class="windmill-demo">
 <style>
  .windmill-demo{display:grid;grid-template-rows:auto minmax(0,1fr);height:100dvh}
  .windmill-demo #app{height:100%;min-height:0}
  .demo-days{display:flex;align-items:center;justify-content:center;gap:4px;padding:4px 6px 4px;padding-top:max(4px,env(safe-area-inset-top));background:#f3ecd9;color:#25483a;border-bottom:1px solid #d5c7a9;font-size:14px}
  .demo-days strong{margin-right:5px}
  .demo-days a{display:grid;place-items:center;min-width:56px;min-height:44px;padding:0 6px;border-radius:4px;color:inherit;text-decoration:none}
  .demo-days a[aria-current="page"]{background:#28584d;color:#fff7e0}
  .demo-days a[aria-disabled="true"]{color:#786d58;cursor:default}
  .demo-days a:focus-visible{outline:2px solid #28584d;outline-offset:2px}
 </style>
 <nav class="demo-days" aria-label="${label}日期"><strong>${label}</strong>${days.map(day=>`<a data-demo-day="${day}" ${day===1?'href="?day=1"':'role="link" aria-disabled="true"'}>第 ${day} 天</a>`).join('')}</nav>
 <script>
  const day = new URLSearchParams(location.search).get('day');
  document.querySelector('[data-demo-day="'+(${JSON.stringify(days.map(String))}.includes(day)?day:'1')+'"]').setAttribute('aria-current','page');
 </script>`);
}
const output=process.argv.slice(2).filter((_,i)=>liftIndex<0||i+2!==liftIndex&&i+2!==liftIndex+1).find(arg=>!['--kraft','--windmill','--windmill-demo'].includes(arg))??(windmillDemo?'artifacts/paper-v1/windmill-trial/demo.html':windmill?'artifacts/paper-v1/windmill-trial/play.html':kraft?'artifacts/paper-v1/kraft-reveal/play.html':'artifacts/paper-v1/play.html');mkdirSync(dirname(output),{recursive:true});writeFileSync(output,html);
console.log('纸艺试玩单文件',output,'字节数',Buffer.byteLength(html));
