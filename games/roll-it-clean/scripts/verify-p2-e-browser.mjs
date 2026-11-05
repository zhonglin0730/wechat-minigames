import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from '@playwright/test';
import {runtime,seed} from './p2-e-fixtures.mjs';

const root='artifacts/commercial/P2-E',shots=`${root}/screenshots`,out=`${root}/runtime`,before=process.argv.includes('--before');
mkdirSync(shots,{recursive:true});mkdirSync(out,{recursive:true});const m=await runtime();
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5187','--strictPort'],{stdio:['ignore','pipe','pipe']});
let output='',browser;const renders=[],flows=[],errors=[];
const ready=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error(output)),10000);server.once('error',reject);server.once('exit',code=>{clearTimeout(timeout);reject(Error(`preview退出${code}`));});server.stderr.on('data',chunk=>output+=chunk);server.stdout.on('data',chunk=>{output+=chunk;if(output.includes('http://127.0.0.1:5187/')){clearTimeout(timeout);resolve();}});});
const state=page=>page.evaluate(()=>window.__game);
async function action(page,id){const point=await page.evaluate(id=>{const b=document.getElementById(id);if(!b||b.disabled)throw Error(`不可操作${id}`);const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};},id);await page.touchscreen.tap(point.x,point.y);}
async function open(viewport,initial,failArt=false){
 const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true});
 await context.addInitScript(initial=>{
  localStorage.clear();if(initial)localStorage.setItem('roll-it-clean:save:v3',JSON.stringify(initial));
  window.__frameText=[];const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game')window.__frameText=[];return clear.apply(this,args);};
  CanvasRenderingContext2D.prototype.fillText=function(label,x,y){if(this.canvas.id==='game'){const m=this.measureText(label),t=this.getTransform(),dpr=this.canvas.width/this.canvas.clientWidth,left=this.textAlign==='center'?x-m.width/2:this.textAlign==='right'?x-m.width:x;window.__frameText.push({label:String(label),left:(left*t.a+t.e)/dpr,right:((left+m.width)*t.a+t.e)/dpr,top:(y-m.actualBoundingBoxAscent)*t.d/dpr,bottom:(y+m.actualBoundingBoxDescent)*t.d/dpr});}return fill.call(this,label,x,y);};
 },initial);
 if(failArt)await context.route('**/assets/clay/**',route=>route.abort('failed'));
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.goto('http://127.0.0.1:5187/',{waitUntil:'networkidle'});await page.bringToFront();await page.waitForFunction(()=>window.__game?.art.status!=='loading');
 return {page,close:()=>context.close()};
}
async function capture(page,name,viewport){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const d=await page.evaluate(()=>({state:window.__game,texts:window.__frameText,width:document.querySelector('#game').clientWidth,documentWidth:document.documentElement.scrollWidth}));
 assert.deepEqual(d.texts.filter(t=>t.left< -1||t.right>d.width+1||t.top< -1||t.bottom>viewport.height+1),[],`${name}文字越界`);assert(d.documentWidth<=viewport.width);
 for(const c of d.state.controls){assert(c.x>=0&&c.x+c.w<=360);assert(c.y>=0&&(c.y+c.h)*d.state.viewport.unit<=viewport.height);}
 const screenshot=`${shots}/${name}-${viewport.width}.png`;await page.screenshot({path:screenshot});
 const record={name,viewport,screenshot,...d};writeFileSync(`${out}/${name}-${viewport.width}.json`,JSON.stringify(record,null,2)+'\n');renders.push({name,viewport,screenshot,screen:d.state.screen});return d.state;
}
async function memorial(page){await action(page,'cats');await action(page,'memorial');}
try{
 await ready;browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
  if(before){const h=await open(viewport);await capture(h.page,'before-home',viewport);await action(h.page,'start');await capture(h.page,'before-playing',viewport);await h.close();continue;}
  let h=await open(viewport);let page=h.page;await memorial(page);
  for(let id=1;id<=6;id++){
   await action(page,`scene-preview-${id}`);const s=await capture(page,`locked-or-unowned-scene-${id}`,viewport),v=s.sceneDisplay.scenes[id-1];
   assert.equal(v.open,id===1);assert(v.slots.every(d=>!d.owned));assert(!s.controls.some(c=>c.id.startsWith('decor-')));
   if(id>1)assert(s.controls.find(c=>c.id==='scene-use').disabled);
  }await h.close();
  h=await open(viewport,seed(m,120,[]));page=h.page;await memorial(page);
  for(let id=1;id<=6;id++){await action(page,`scene-preview-${id}`);if(id>1)await action(page,'scene-use');const s=await capture(page,`opened-empty-scene-${id}`,viewport);assert(s.sceneDisplay.scenes[id-1].slots.every(d=>!d.enabled&&!d.owned));}await h.close();
  h=await open(viewport,seed(m));page=h.page;await memorial(page);const original=(await state(page)).permanent;
  for(let id=1;id<=6;id++){
   await action(page,`scene-preview-${id}`);for(const d of m.DECORATIONS.filter(d=>d.chapterId===id))await action(page,`decor-${d.id}`);
   if(id>1)await action(page,'scene-use');const s=await capture(page,`equipped-scene-${id}`,viewport);assert(s.sceneDisplay.scenes[id-1].slots.every(d=>d.owned&&d.enabled));assert.equal(s.sceneDisplay.activeSceneId,id);
  }
  assert.deepEqual((await state(page)).permanent,original);const equipped=await page.evaluate(()=>JSON.parse(localStorage.getItem('roll-it-clean:save:v3')));
  await action(page,'cats');await action(page,'collection-home');await action(page,'start');if((await state(page)).tutorial)await action(page,'skip');
  let s=await state(page);const point=m.visibleEndPoint(s.ribbons,new Set(s.removed),s.available[0]),q=m.boardPoint(point.x,point.y,s.layout),rect=await page.locator('#game').boundingBox();await page.touchscreen.tap(rect.x+q.x,rect.y+q.y);
  s=await capture(page,'in-level-one-cat',viewport);assert.deepEqual(s.displayedCats,['orange']);assert.equal(s.removed.length,1);assert.equal(s.sceneDisplay.enabledDecorIds.length,24);assert(s.viewport.decoration.y>s.viewport.board.y+s.viewport.board.h);await h.close();
  h=await open(viewport,equipped,true);page=h.page;assert.equal((await state(page)).art.status,'failed');await memorial(page);
  s=await capture(page,'resource-failed-memorial',viewport);assert.equal(s.sceneDisplay.enabledDecorIds.length,24);assert.equal(s.permanent.grants.filter(g=>g.kind==='decor').length,24);
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('roll-it-clean:save:v3'))),equipped);
  await action(page,'decor-decor_c6_4');await action(page,'decor-decor_c6_4');assert.deepEqual((await state(page)).permanent,original);await h.close();
  flows.push({viewport,sixUnopenedOrUnowned:true,sixOpenedEmpty:true,all24EquippedFixedSlots:true,unownedNoEquipControl:true,resourceFailureAllOwnershipAndChoicesRetained:true,actualRibbonTap:true,oneCompanion:true,decorOutsideBoard:true});
 }
 assert.deepEqual(errors,[]);
}finally{if(browser)await browser.close();server.kill();writeFileSync(`${out}/${before?'browser-before':'browser-p2-e'}.json`,JSON.stringify({renders,flows,errors,boundary:'Chrome构建preview真实触摸；章节与24所有权由P2-D离线合同fixture给出，不是120关正式内容',realDevice:false},null,2)+'\n');}
console.log(`P2-E Chrome ${before?'改前留存':'新界面'}：${renders.length}张，320/390/1280真实渲染、文字边界与触摸检查通过；人工目检另记。`);
