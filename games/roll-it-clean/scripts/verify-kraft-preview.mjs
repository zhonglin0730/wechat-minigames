import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const out='artifacts/paper-v1/kraft-reveal';
const {outputFiles:[hit]}=await build({entryPoints:['src/render/hit.ts'],bundle:true,write:false,format:'iife',globalName:'paperHit'});
const browser=await chromium.launch({channel:'chrome'});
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
  await page.goto(pathToFileURL(resolve(out,'play.html')).href,{timeout:15000});
  await page.addScriptTag({content:hit.text});
  await page.waitForFunction(()=>window.__game?.art.status==='ready');
  await page.locator('#start').tap();
  await page.waitForFunction(()=>window.__game.screen==='playing'&&window.__game.level===5);
  async function tap(id,legal=true){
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
  await page.waitForFunction(()=>performance.now()-window.lastKraftMark<80);
  assert(await page.evaluate(()=>window.kraftDraws>0));
  await page.screenshot({path:`${out}/closed-${width}.png`});
  await tap('kraft',false);
  await page.waitForFunction(()=>window.__game.feedback.blocked?.reason==='covered');
  await tap('cover-left');
  await page.waitForFunction(()=>performance.now()-window.lastKraftMark<80&&!window.__game.available.includes('kraft'));
  await page.waitForTimeout(370);
  await tap('cover-right');
  await page.waitForFunction(()=>window.__game.available.includes('kraft')&&performance.now()-window.lastKraftMark>290);
  const {frames,middle}=await page.evaluate(()=>({frames:window.peelFrames,middle:window.kraftMiddle}));
  assert((frames.includes(2)||frames.includes(3))&&frames.some(frame=>frame>=4),`揭开图集缺少中段或退场帧，实际帧 ${frames}`);
  assert(middle?.startsWith('data:image/png;base64,'));
  await writeFile(`${out}/peel-${width}.png`,Buffer.from(middle.split(',')[1],'base64'));
  await page.screenshot({path:`${out}/revealed-${width}.png`});
  await page.locator('#undo').tap();
  await page.locator('#assist-confirm').tap();
  await page.waitForFunction(()=>!window.__game.available.includes('kraft')&&performance.now()-window.lastKraftMark<80);
  for(const id of ['cover-right','kraft','orange','teal-top','teal-bottom'])await tap(id);
  await page.waitForFunction(()=>window.__game.screen==='win');
  assert.equal(await page.evaluate(()=>window.__game.mainTray.packed),2);
  assert.deepEqual(failures,[]);
  await page.waitForTimeout(420);
  const video=page.video();
  await page.close();
  if(video)await video.saveAs(`${out}/phone.webm`);
  console.log(width,'双压、揭色、撤回、连点和打两包通过');
 }
}finally{
 await browser.close();
 await rm(scratch,{recursive:true,force:true});
}
