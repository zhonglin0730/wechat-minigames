import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import {readFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const out=process.env.PAPER_FIRST_EIGHT_OUT||'artifacts/paper-v1/mainline/first-eight-v2';
const url=process.env.PAPER_URL||pathToFileURL(resolve(out,'play.html')).href;
await mkdir(out,{recursive:true});
const {assets}=JSON.parse(await readFile('assets/paper/manifest.json','utf8'));
const art=Object.fromEntries(await Promise.all(assets.filter(a=>['cats','materials','roomDetails','packedBundles'].includes(a.name)).map(async ({name,file})=>[name,`data:image/webp;base64,${(await readFile(`public/assets/paper/${file}`)).toString('base64')}`])));
const source=await build({stdin:{contents:`
 import {paperRoom,paperCat,paperPalette} from './src/render/paper';
 import {paperTitle} from './src/render/paper-ui';
 import {paperShowpiece,paperBundle} from './src/render/storage-art';
 import {paperFont} from './src/render/typography';
 import {copy,mainPlayCopy} from './src/copy';
 window.drawCover=async function(data){
  const images=Object.fromEntries(await Promise.all(Object.entries(data).map(async ([key,src])=>{
   const image=new Image();image.src=src;await image.decode();return [key,image];
  })));
  const art={status:'ready',images,failed:[]},ctx=document.querySelector('#cover').getContext('2d');
  function surface(w,h){const image=document.createElement('canvas');image.width=w;image.height=h;return {image,ctx:image.getContext('2d')};}
  ctx.scale(960/360,768/288);
  paperRoom(ctx,{x:0,y:0,w:360,h:288},art,1,surface);
  const light=ctx.createLinearGradient(0,0,238,0);light.addColorStop(0,'#fbebd4ca');light.addColorStop(.54,'#fbebd4ab');light.addColorStop(1,'#fff1de00');
  ctx.fillStyle=light;ctx.fillRect(0,0,270,288);
  const desk=ctx.createLinearGradient(0,203,0,288);desk.addColorStop(0,'#edd5af00');desk.addColorStop(.7,'#c9985d37');desk.addColorStop(1,'#f1d3ae00');
  ctx.fillStyle=desk;ctx.fillRect(0,203,360,85);
  ctx.fillStyle='#6f4e302a';ctx.beginPath();ctx.ellipse(188,251,131,13,0,0,Math.PI*2);ctx.fill();
  paperTitle(ctx,copy.title,33,106,39,'left');
  ctx.fillStyle=paperPalette.ink;ctx.font=paperFont(14);ctx.textAlign='left';ctx.fillText(mainPlayCopy.firstPack,35,136);
  ctx.fillStyle='#9975487c';ctx.fillRect(35,151,119,1);
  paperCat(ctx,art,'orange',{x:179,y:69,w:157,h:183});
  paperShowpiece(ctx,art,{x:30,y:160,w:161,h:104});
  paperBundle(ctx,art,0,{x:163,y:208,w:76,h:56});
 };
 `,resolveDir:process.cwd()},bundle:true,format:'iife',write:false});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const cover=await browser.newPage({viewport:{width:960,height:768},deviceScaleFactor:1});
 await cover.setContent('<canvas id="cover" width="960" height="768" style="position:absolute;inset:0"></canvas>');
 await cover.addScriptTag({content:source.outputFiles[0].text});
 await cover.evaluate(data=>window.drawCover(data),art);
 await cover.locator('#cover').screenshot({path:`${out}/cover.png`});await cover.close();
 for(const [width,height] of [[320,568],[390,844],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  await page.goto(url);await page.waitForFunction(()=>window.__game?.art.status==='ready');
  await page.screenshot({path:`${out}/home-${width}.png`});await page.close();
 }
}finally{await browser.close();}
