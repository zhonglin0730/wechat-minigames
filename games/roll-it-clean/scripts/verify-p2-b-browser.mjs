import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {chromium} from '@playwright/test';
import {build} from 'esbuild';

const root='artifacts/commercial/P2-B', shots=`${root}/screenshots`, runtime=`${root}/runtime`;
mkdirSync(shots,{recursive:true});mkdirSync(runtime,{recursive:true});
const compiled=await build({stdin:{contents:"export * from './src/core/progress';export * from './src/core/cat-collection';export * from './src/core/recruitment';export * from './src/render/hit';export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {parseProgress,emptyRecruitmentData,createRecruitmentLedger,CAT_COLLECTION_PLAYTEST_V1_1:rules,visibleEndPoint,boardPoint}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const seed=(level=20,all=false)=>{
 const p=parseProgress(undefined,{},'off',20),data=emptyRecruitmentData();p.recruitmentData=data;
 Object.assign(data.collection,{highestMainLevelCleared:level,ownedCats:all?rules.cats.filter(cat=>cat.unlockMainLevel<=level).map(cat=>cat.id):['orange','calico','black'],freeTickets:7,duplicateMarks:1,consecutiveDuplicates:0});
 return p;
};
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5185','--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverText='';const errors=[],renders=[],flows=[];
const serverReady=new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>reject(Error(`P2-B服务器超时：${serverText}`)),10000);
 server.once('error',reject);server.once('exit',code=>{clearTimeout(timeout);reject(Error(`P2-B服务器退出${code}`));});
 server.stderr.on('data',chunk=>serverText+=chunk);
 server.stdout.on('data',chunk=>{serverText+=chunk;if(serverText.includes('http://127.0.0.1:5185/')){clearTimeout(timeout);resolve();}});
});
let browser;
const state=page=>page.evaluate(()=>window.__game);
async function screen(page,name){await page.waitForFunction(name=>window.__game?.screen===name,name);}
async function action(page,id){await page.locator(`#${id}`).click();}
async function open(viewport,initial){
 const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true});
 await context.addInitScript(({initial})=>{
  localStorage.clear();if(initial)localStorage.setItem('roll-it-clean:save:v3',JSON.stringify(initial));
  Math.random=()=>0;
  window.__frameText=[];window.__frameImages=[];
  const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText,draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game'){window.__frameText=[];window.__frameImages=[];}return clear.apply(this,args);};
  CanvasRenderingContext2D.prototype.fillText=function(label,x,y){
   if(this.canvas.id==='game'){
    const m=this.measureText(label),t=this.getTransform(),dpr=this.canvas.width/this.canvas.clientWidth;
    const left=this.textAlign==='center'?x-m.width/2:this.textAlign==='right'?x-m.width:x;
    window.__frameText.push({label:String(label),left:(left*t.a+t.e)/dpr,right:((left+m.width)*t.a+t.e)/dpr,top:(y-m.actualBoundingBoxAscent)*t.d/dpr,bottom:(y+m.actualBoundingBoxDescent)*t.d/dpr});
   }return fill.call(this,label,x,y);
  };
  CanvasRenderingContext2D.prototype.drawImage=function(img,...args){if(this.canvas.id==='game')window.__frameImages.push(String(img.src??''));return draw.call(this,img,...args);};
 },{initial});
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:5185/',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__game?.art.status==='ready');
 return {page,close:()=>context.close()};
}
async function capture(page,name,viewport){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const data=await page.evaluate(()=>({state:window.__game,texts:window.__frameText,images:window.__frameImages,canvasWidth:document.querySelector('#game').clientWidth}));
 const overflow=data.texts.filter(t=>t.left < -1 || t.right>data.canvasWidth+1 || t.top < -1 || t.bottom>viewport.height+1);
 assert.deepEqual(overflow,[],`${name}文字超出画布`);
 const path=`${shots}/${name}-${viewport.width}.png`;await page.screenshot({path});
 const record={name,viewport,screenshot:path,screen:data.state.screen,texts:data.texts,images:data.images,
  collection:data.state.collection,displayedCats:data.state.displayedCats,companionCat:data.state.companionCat,controls:data.state.controls,board:data.state.viewport.board};
 writeFileSync(`${runtime}/${name}-${viewport.width}.json`,JSON.stringify(record,null,2)+'\n');renders.push(record);
}
async function tapRibbon(page){const s=await state(page),p=visibleEndPoint(s.ribbons,new Set(s.removed),s.available[0]),q=boardPoint(p.x,p.y,s.layout),rect=await page.locator('#game').boundingBox();await page.mouse.click(rect.x+q.x,rect.y+q.y);}
try{
 await serverReady;browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
  let handle=await open(viewport);let page=handle.page;
  await action(page,'cats');await capture(page,'unopened-atlas',viewport);
  assert.equal((await state(page)).collection.unlocked.length,0);
  await action(page,'recruitment');await capture(page,'unopened-recruitment',viewport);await handle.close();

  handle=await open(viewport,seed());page=handle.page;await action(page,'recruitment');await capture(page,'normal-probabilities',viewport);
  const version=(await state(page)).collection.poolVersion;
  await action(page,'ticket-draw');await screen(page,'recruitment-result');assert.equal((await state(page)).recruitmentResult.request.reward,'duplicate-mark');await capture(page,'duplicate-result',viewport);
  await action(page,'recruitment');await action(page,'ticket-draw');await action(page,'recruitment');
  assert.equal((await state(page)).collection.consecutiveDuplicates,2);await capture(page,'pity-probabilities',viewport);
  await action(page,'exchange');await capture(page,'exchange-select',viewport);
  await action(page,'exchange-cat-british');const before=(await state(page)).collection;await capture(page,'exchange-confirm',viewport);
  assert.equal(before.duplicateMarks,3);await action(page,'exchange-confirm');await screen(page,'exchange-result');await capture(page,'exchange-owned',viewport);
  let s=await state(page);assert.equal(s.collection.duplicateMarks,0);assert.equal(s.collection.consecutiveDuplicates,2);assert.equal(s.collection.cats.find(cat=>cat.id==='british').status,'owned');
  await action(page,'cats');await action(page,'companion-black');await capture(page,'companion-selected',viewport);assert.equal((await state(page)).companionCat,'black');
  await action(page,'collection-home');await action(page,'start');if((await state(page)).tutorial)await action(page,'skip');
  await tapRibbon(page);await capture(page,'in-level-one-cat',viewport);s=await state(page);assert.deepEqual(s.displayedCats,['black']);
  while(s.removed.length<s.ribbons.length){await tapRibbon(page);s=await state(page);}await screen(page,'win');await capture(page,'settlement-owned-only',viewport);
  s=await state(page);assert.deepEqual(s.displayedCats,['orange','calico','black','british']);
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('roll-it-clean:save:v3')));assert.equal(stored.companionCat,'black');
  flows.push({viewport,version,twoActualDuplicates:true,exchangeAtomic:true,pityRetained:true,companionPersisted:true,oneInLevel:true,settlementOwnedOnly:true});await handle.close();

  const all=seed(20,true);Object.assign(all.recruitmentData.collection,{freeTickets:9,duplicateMarks:4,consecutiveDuplicates:2});
  handle=await open(viewport,all);page=handle.page;await action(page,'recruitment');const original=await page.evaluate(()=>localStorage.getItem('roll-it-clean:save:v3'));
  for(const id of ['ticket-draw','exchange'])assert(await page.locator(`#${id}`).isDisabled());
  assert.equal(await page.locator('#recruitment-video').count(),0);
  await capture(page,'all-current-owned',viewport);assert.equal(await page.evaluate(()=>localStorage.getItem('roll-it-clean:save:v3')),original);await handle.close();

  handle=await open(viewport,seed(100,true));page=handle.page;await action(page,'recruitment');await capture(page,'all-collected',viewport);await handle.close();
 }
 const initial=seed(),ledger=createRecruitmentLedger(initial.recruitmentData,{random:()=>0,save:next=>{initial.recruitmentData=next;return true;}});ledger.beginDraw('cold-prepared','ticket');
 const pending=await open({width:390,height:844},initial);await action(pending.page,'recruitment');
 let request=(await state(pending.page)).collection.pending;assert(!('catId'in request)&&!('reward'in request));await capture(pending.page,'prepared-redacted',{width:390,height:844});
 await action(pending.page,'ticket-draw');assert.equal((await state(pending.page)).recruitmentResult.request.phase,'granted');await pending.close();
 assert.deepEqual(errors,[]);
}finally{
 if(browser)await browser.close();server.kill();
 writeFileSync(`${runtime}/browser-p2-b.json`,JSON.stringify({flows,renders:renders.map(({texts,images,collection,controls,...r})=>r),errors,realDevice:false,scope:'Chrome实渲染与本地开发档；高关进度为fixture，未新增正式关卡或广告'},null,2)+'\n');
}
console.log(`P2-B Chrome通过：${flows.length}组主路径，${renders.length}张真实截图，320/390/1280文字边界已检查；仍须人工目检。`);
