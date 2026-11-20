import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {readMusicAssets} from './music-assets.mjs';
const {assets}=JSON.parse(readFileSync('assets/paper/manifest.json','utf8'));
const data=Object.fromEntries(assets.map(({file})=>[file,`data:image/${file.endsWith('.webp')?'webp':'png'};base64,${readFileSync('public/assets/paper/'+file).toString('base64')}`]));
const musicData=Object.fromEntries(readMusicAssets().map(({track,data})=>[track,`data:audio/mpeg;base64,${data.toString('base64')}`]));
const kraft=process.argv.includes('--kraft');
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
const bundle=await build({entryPoints:['src/platform/web/index.ts'],bundle:true,write:false,minify:true,format:'iife',define:{__PAPER_DATA__:JSON.stringify(data),__PAPER_MUSIC__:JSON.stringify(musicData)},plugins});
let html=readFileSync('index.html','utf8');
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js'))??bundle.outputFiles[0];
const css=readFileSync('src/style.css','utf8');
html=html.replace(/<script type="module" src="[^"]+"><\/script>/,()=>`<style>${css}</style><script>${js.text.replaceAll('</script','<\\/script')}</script>`);
const output=process.argv.slice(2).find(arg=>arg!=='--kraft')??(kraft?'artifacts/paper-v1/kraft-reveal/play.html':'artifacts/paper-v1/play.html');mkdirSync(dirname(output),{recursive:true});writeFileSync(output,html);
console.log('纸艺试玩单文件',output,'字节数',Buffer.byteLength(html));
