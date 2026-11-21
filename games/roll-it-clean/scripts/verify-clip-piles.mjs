import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from '@playwright/test';
import {build} from 'esbuild';

const out='artifacts/paper-v1/clip-piles';
const {outputFiles:[module]}=await build({stdin:{contents:"export * from './src/content/tray-main';export * from './src/core/storage-game';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {trayMainLevels,createStorageSolver,visibleEndPoint}=await import('data:text/javascript;base64,'+Buffer.from(module.text).toString('base64'));
const html=await readFile(out+'/play.html','utf8'),key='roll-it-clean:clip-piles-review:save:v3:paper-v4';
// Review copy uses a separate save slot and only seeds it on the first visit.
const fixture={version:3,currentLevel:31,unlockedLevel:81,tutorialDone:true};
const setup='<script>if(!localStorage.getItem('+JSON.stringify(key)+'))localStorage.setItem('+JSON.stringify(key)+','+JSON.stringify(JSON.stringify(fixture))+');</script>';
await writeFile(out+'/try.html',html.replaceAll('roll-it-clean:save:v3','roll-it-clean:clip-piles-review:save:v3').replace('<head>','<head>'+setup));
const address=pathToFileURL(resolve(out+'/try.html')).href;
const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server']});
const errors=[],checks=[],live=p=>p.evaluate(()=>window.__game);
async function open(level,w,h,reducedMotion='no-preference'){
 const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:true,reducedMotion});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({key,fixture})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(fixture));},{key,fixture:{...fixture,currentLevel:level}});
 await p.goto(address);await p.waitForFunction(()=>window.__game?.art.status==='ready');await p.locator('#start').tap();
 assert.equal((await live(p)).level,level);return p;
}
async function shoot(p,name){await p.screenshot({path:out+'/'+name+'.png'});}
async function roll(p,id){
 const s=await live(p),pt=visibleEndPoint(s.ribbons,new Set(s.removed),id),box=await p.locator('#game').boundingBox();
 await p.touchscreen.tap(box.x+s.layout.boardX+pt.x*s.layout.boardScale,box.y+s.layout.boardY+pt.y*s.layout.boardScale);
 return live(p);
}
const settled=p=>p.waitForFunction(()=>!window.__game.mainTray.motion.busy);
async function finish(p,level){
 const solver=createStorageSolver(level),s=await live(p);
 const route=solver.solve(s.removed,s.mainTray.capacity);
 assert(route);
 for(const id of route){
  await settled(p);const after=await roll(p,id);assert(after.removed.includes(id),id);
  if(after.mainTray.packed===5&&after.removed.length<level.ribbons.length){
   await settled(p);await p.waitForTimeout(800);await shoot(p,'level-'+level.id+'-pile');
  }
 }
 if(!await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)){
  await settled(p);
  // Capture the live canvas during the final rest, before the score sheet covers the stack.
  const pixels=await p.evaluate(()=>new Promise((resolve,reject)=>{
   const started=performance.now();
   function frame(){
    const s=window.__game;
    if(s.screen!=='playing')return reject(Error('missed the final pile'));
    if(performance.now()-started>=705)return resolve(document.querySelector('#game').toDataURL());
    requestAnimationFrame(frame);
   }
   frame();
  }));
  await writeFile(out+'/pile-'+level.id+'.png',Buffer.from(pixels.split(',')[1],'base64'));
 }
 await p.waitForFunction(()=>window.__game.screen==='win');checks.push({level:level.id,packed:(await live(p)).mainTray.packed});
}
try{
 const p=await open(31,320,568),intro=trayMainLevels[30],pair=intro.clip;
 await shoot(p,'31-320-ready');
 let s=await roll(p,pair[1]);assert.equal(s.removed.length,2);assert(s.mainTray.canUndo);
 await settled(p);await p.locator('#undo').tap();await p.locator('#assist-confirm').tap();
 assert.equal((await live(p)).removed.length,0);await finish(p,intro);await p.close();

 const q=await open(54,390,844),lock=trayMainLevels[53];
 s=await roll(q,lock.clip[0]);
 assert.equal(s.removed.length,0);assert(s.feedback.highlighted.length);assert(s.feedback.blocked);
 await q.waitForTimeout(165);await shoot(q,'54-390-blocked');
 await finish(q,lock);await q.close();

 for(const [i,end] of trayMainLevels[80].clip.entries()){
  const r=await open(81,i?1440:390,i?900:844,i?'reduce':'no-preference');
  const level=trayMainLevels[80];
  for(const n of [4,7,11,15,21,13,17,19,18]){await settled(r);assert((await roll(r,'m81-'+n)).removed.includes('m81-'+n));}
  await settled(r);s=await live(r);assert.equal(s.mainTray.tray.length,6);const packed=s.mainTray.packed;
  if(!i)await shoot(r,'81-390-last-slot');
  s=await roll(r,end);assert(level.clip.every(id=>s.removed.includes(id)));assert.equal(s.mainTray.packed,packed+1);
  assert.equal(s.mainTray.canUndo,false);
  if(!i){await settled(r);await r.waitForTimeout(850);await shoot(r,'81-390-rescued');}
  else {await shoot(r,'81-1440-reduced');}
  await finish(r,level);await r.close();
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify(checks));await writeFile(out+'/browser.json',JSON.stringify({checks,errors},null,2));
} finally {await browser.close();}
