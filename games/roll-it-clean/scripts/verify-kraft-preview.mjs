import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const mainline=process.argv.includes('--mainline');
const out=process.env.KRAFT_PREVIEW_OUT??(mainline?'artifacts/paper-v1/mainline/extension/kraft-mainline':'artifacts/paper-v1/kraft-reveal');
const preview=process.env.KRAFT_PREVIEW_HTML??`${out}/play.html`;
const {outputFiles:[hit]}=await build({stdin:{contents:`
 export {visibleEndPoint} from './src/render/hit';
 export {createStorageSolver} from './src/core/storage-game';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',globalName:'paperHit'});
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const scratch=await mkdtemp(join(tmpdir(),'kraft-preview-'));
try{
 for(const [width,height] of [[390,844],[1440,900]]){
  const mobile=width<500,page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:true,
   recordVideo:mobile?{dir:scratch,size:{width,height}}:undefined});
  page.setDefaultTimeout(10000);
  const failures=[];
  page.on('pageerror',error=>failures.push(error.message));
  await page.addInitScript(()=>{
   const paint=CanvasRenderingContext2D.prototype.fillText;
   const drawImage=CanvasRenderingContext2D.prototype.drawImage;
   window.lastKraftMark=-Infinity;
   window.kraftDraws=0;
   window.peelFrames=[];
   CanvasRenderingContext2D.prototype.fillText=function(text,...args){
    if(text==='?')window.lastKraftMark=performance.now();
    return paint.call(this,text,...args);
   };
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    const result=drawImage.call(this,image,...args);
    if(this.canvas.id!=='game'||!(image instanceof HTMLImageElement))return result;
    if(image.naturalWidth===256&&image.naturalHeight===256&&args.length===8&&args[2]<=256&&args[3]<256)window.kraftDraws++;
    if(image.naturalWidth===576&&image.naturalHeight===96&&args[2]===96&&args[3]===96){
     const frame=args[0]/96;
     if(window.peelFrames.at(-1)!==frame)window.peelFrames.push(frame);
     if((frame===2||frame===3)&&!window.kraftMiddle)queueMicrotask(()=>{window.kraftMiddle=this.canvas.toDataURL('image/png');});
    }
    return result;
   };
  });
  await page.goto(pathToFileURL(resolve(preview)).href,{timeout:15000});
  await page.addScriptTag({content:hit.text});
  await page.waitForFunction(()=>window.__game?.art.status==='ready');
  await page.locator('#start').tap();
  async function tap(id,legal=true,settle=mainline){
   if(settle)await page.waitForFunction(()=>!window.__game.mainTray?.motion.busy);
   const p=await page.evaluate(({id,legal})=>{
    const s=window.__game,r=s.ribbons.find(r=>r.id===id);
    if(legal&&!s.available.includes(id))throw Error('not available: '+id);
    const p=paperHit.visibleEndPoint(s.ribbons,new Set(s.removed),r.id);
    const box=document.querySelector('#game').getBoundingClientRect();
    return {x:box.left+s.layout.boardX+p.x*s.layout.boardScale,y:box.top+s.layout.boardY+p.y*s.layout.boardScale};
   },{id,legal});
   await page.touchscreen.tap(p.x,p.y);
   if(legal)await page.waitForFunction(id=>window.__game.removed.includes(id),id);
  }
  const route=()=>page.evaluate(()=>{
   const s=window.__game;
   return paperHit.createStorageSolver({id:s.level,ribbons:s.ribbons}).solve(s.removed,s.mainTray.capacity);
  });
  if(mainline){
   for(let level=1;level<5;level++){
    await page.waitForFunction(level=>window.__game.screen==='playing'&&window.__game.level===level,level);
    for(const id of await route())await tap(id);
    await page.waitForFunction(()=>window.__game.screen==='win');
    await page.locator('#next').tap();
   }
  }
  await page.waitForFunction(()=>window.__game.screen==='playing'&&window.__game.level===5);
  const hidden=mainline?'m5-6':'kraft';
  const firstCover=mainline?'m5-8':'cover-left',lastCover=mainline?'m5-11':'cover-right';
  await page.waitForFunction(()=>performance.now()-window.lastKraftMark<80);
  assert(await page.evaluate(()=>window.kraftDraws>0));
  await page.screenshot({path:`${out}/closed-${width}.png`});
  await tap(hidden,false);
  await page.waitForFunction(()=>window.__game.feedback.blocked?.reason==='covered');
  await tap(firstCover);
  await page.waitForFunction(id=>performance.now()-window.lastKraftMark<80&&!window.__game.available.includes(id),hidden);
  if(mainline)await tap('m5-10');
  await page.waitForTimeout(370);
  await tap(lastCover);
  await page.waitForFunction(id=>window.__game.available.includes(id)&&performance.now()-window.lastKraftMark>290,hidden);
  const {frames,middle}=await page.evaluate(()=>({frames:window.peelFrames,middle:window.kraftMiddle}));
  assert((frames.includes(2)||frames.includes(3))&&frames.some(frame=>frame>=4),`揭开图集缺少中段或退场帧，实际帧 ${frames}`);
  assert(middle?.startsWith('data:image/png;base64,'));
  await writeFile(`${out}/peel-${width}.png`,Buffer.from(middle.split(',')[1],'base64'));
  await page.screenshot({path:`${out}/revealed-${width}.png`});
  await page.locator('#undo').tap();
  await page.locator('#assist-confirm').tap();
  await page.waitForFunction(id=>!window.__game.available.includes(id)&&performance.now()-window.lastKraftMark<80,hidden);
  await tap(lastCover);await tap(hidden);
  for(const id of await route())await tap(id);
  await page.waitForFunction(()=>window.__game.screen==='win');
  assert.equal(await page.evaluate(()=>window.__game.mainTray.packed),mainline?5:2);
  assert.deepEqual(failures,[]);
  await page.waitForTimeout(420);
  const video=page.video();
  await page.close();
  if(video)await video.saveAs(`${out}/phone.webm`);
  console.log(width,'双压、揭色、撤回、继续点卷和打包通过');
 }
}finally{
 await browser.close();
 await rm(scratch,{recursive:true,force:true});
}
