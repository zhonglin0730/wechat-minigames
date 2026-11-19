import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const out='artifacts/paper-v1/batch1-calico-bundles';
const {outputFiles:[probe]}=await build({stdin:{contents:`
export {visibleEndPoint} from './src/render/hit';
export {createStorageSolver} from './src/core/storage-game';
export {trayMainLevels} from './src/content/tray-main';
export {paperBundle} from './src/render/storage-art';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',globalName:'probe'});
const atlas='data:image/webp;base64,'+(await readFile('public/assets/paper/packed-bundles-6.webp')).toString('base64');
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [width,height] of [[390,844],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:true});
  page.setDefaultTimeout(14000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   // The art regression begins immediately before the real v2.0 milestone.
   localStorage.setItem('roll-it-clean:save:v3:paper-v4',JSON.stringify({
    version:3,bests:Object.fromEntries(Array.from({length:19},(_,i)=>[i+1,600])),
    currentLevel:20,unlockedLevel:20,tutorialDone:true,soundEnabled:false,
   }));
   const paint=CanvasRenderingContext2D.prototype.drawImage;
   window.paperEvidence={home:false,peek:false,frames:[],bundles:[],contact:null};
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    const result=paint.call(this,image,...args);
    if(this.canvas.id!=='game'||!(image instanceof HTMLImageElement))return result;
    const e=window.paperEvidence,game=window.__game;
    if(game?.companionCat==='calico'){
     if(image.width===852&&image.height===1189)e.home=true;
     if(image.width===324&&image.height===362)e.peek=true;
     if(image.width===768&&image.height===768&&args[2]===384&&args[3]===384){
      const frame=args[0]/384+2*args[1]/384;
      if(e.frames.at(-1)!==frame)e.frames.push(frame);
      if(frame===1&&!e.contact)queueMicrotask(()=>{e.contact=this.canvas.toDataURL('image/png');});
     }
     if(image.width===1698&&image.height===213&&args[2]===283&&!e.bundles.includes(args[0]/283))e.bundles.push(args[0]/283);
    }
    return result;
   };
  });
  await page.goto(pathToFileURL(resolve(out,'play.html')).href);
  await page.addScriptTag({content:probe.text});
  await page.waitForFunction(()=>window.__game?.art.status==='ready');
  await page.locator('#start').tap();
  async function playLevel(level){
   const route=await page.evaluate(n=>probe.createStorageSolver(probe.trayMainLevels[n-1]).solve(),level);
   for(const id of route){
    const point=await page.evaluate(id=>{
     const s=window.__game;
     const p=probe.visibleEndPoint(s.ribbons,new Set(s.removed),id);
     const box=document.querySelector('#game').getBoundingClientRect();
     return {x:box.left+s.layout.boardX+p.x*s.layout.boardScale,y:box.top+s.layout.boardY+p.y*s.layout.boardScale};
    },id);
    await page.touchscreen.tap(point.x,point.y);
    await page.waitForFunction(id=>window.__game.removed.includes(id),id);
    await page.waitForTimeout(115);
   }
   await page.waitForFunction(()=>window.__game.screen==='win');
  }
  await playLevel(20);
  await page.locator('#next').tap();
  await page.waitForFunction(()=>window.__game.screen==='end'&&window.__game.companionCat==='calico');
  await page.locator('#home').tap();
  await page.locator('#levels').tap();
  await page.locator('#level-2').tap();
  await page.waitForFunction(()=>window.__game.screen==='playing'&&window.__game.level===2);
  await playLevel(2);
  const {frames,bundles,contact}=await page.evaluate(()=>window.paperEvidence);
  assert.deepEqual([...new Set(frames)].sort(),[0,1,2,3]);
  assert(bundles.includes(0)&&bundles.includes(1));
  assert(contact);
  await writeFile(`${out}/calico-catch-${width}.png`,Buffer.from(contact.split(',')[1],'base64'));
  await page.locator('#home').tap();
  await page.waitForFunction(()=>window.__game.screen==='home'&&window.paperEvidence.home&&window.paperEvidence.peek);
  await page.screenshot({path:`${out}/calico-home-${width}.png`});
  if(width===390){
   const sheet=await page.evaluate(async source=>{
    const image=new Image();image.src=source;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=660;canvas.height=160;
    const c=canvas.getContext('2d');c.fillStyle='#f7ecd8';c.fillRect(0,0,660,160);
    for(const color of [0,1,2,3,4,5])probe.paperBundle(c,{images:{packedBundles:image}},color,{x:color*110+7,y:29,w:96,h:72});
    return canvas.toDataURL('image/png').split(',')[1];
   },atlas);
   await writeFile(`${out}/six-bundles.png`,Buffer.from(sheet,'base64'));
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width,'花花首页、接包四帧、红黄两色实盘打包通过');
 }
}finally{
 await browser.close();
}
