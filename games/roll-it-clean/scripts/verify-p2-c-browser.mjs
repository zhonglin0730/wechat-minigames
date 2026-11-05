import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from '@playwright/test';
import {build} from 'esbuild';

const root='artifacts/commercial/P2-C',shots=`${root}/screenshots`,runtime=`${root}/runtime`;
mkdirSync(shots,{recursive:true});mkdirSync(runtime,{recursive:true});
const compiled=await build({stdin:{contents:"export * from './src/core/progress';export * from './src/core/recruitment';export * from './src/core/content';export * from './src/core/daily';export * from './src/core/levels';export * from './src/render/hit';export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {parseProgress,emptyRecruitmentData,canonicalContentIdentity,emptyDailyData,queueCompletion,acceptCompletion,levels,visibleEndPoint,boardPoint}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const stamp=day=>Date.parse(`${day}T12:00:00+08:00`);
const seed=()=>{const p=parseProgress(undefined,{},'off',20),r=emptyRecruitmentData();r.firstRecruitmentTicketGranted=true;Object.assign(r.collection,{highestMainLevelCleared:3,freeTickets:1});p.recruitmentData=r;return p;};
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5186','--strictPort'],{stdio:['ignore','pipe','pipe']});
let serverText='',browser;const errors=[],renders=[],flows=[];
const ready=new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>reject(Error(`P2-C preview超时${serverText}`)),10000);server.once('error',reject);server.once('exit',code=>{clearTimeout(timeout);reject(Error(`preview退出${code}`));});
 server.stderr.on('data',chunk=>serverText+=chunk);server.stdout.on('data',chunk=>{serverText+=chunk;if(serverText.includes('http://127.0.0.1:5186/')){clearTimeout(timeout);resolve();}});
});
const state=page=>page.evaluate(()=>window.__game);
async function action(page,id){const point=await page.evaluate(id=>{const b=document.getElementById(id);if(!b||b.disabled)throw Error(`不可操作${id}`);const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};},id);await page.touchscreen.tap(point.x,point.y);}
async function open(viewport,initial,day='2026-11-04',online=true){
 const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:true});
 await context.addInitScript(({initial,wall,online})=>{
  localStorage.clear();if(initial)localStorage.setItem('roll-it-clean:save:v3',JSON.stringify(initial));
  window.__fixtureWall=wall;window.__fixtureOnline=online;
  Date.now=()=>window.__fixtureWall;Object.defineProperty(navigator,'onLine',{get:()=>window.__fixtureOnline});
  window.__frameText=[];const clear=CanvasRenderingContext2D.prototype.clearRect,fill=CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game')window.__frameText=[];return clear.apply(this,args);};
  CanvasRenderingContext2D.prototype.fillText=function(label,x,y){
   if(this.canvas.id==='game'){
    const m=this.measureText(label),t=this.getTransform(),dpr=this.canvas.width/this.canvas.clientWidth,left=this.textAlign==='center'?x-m.width/2:this.textAlign==='right'?x-m.width:x;
    window.__frameText.push({label:String(label),left:(left*t.a+t.e)/dpr,right:((left+m.width)*t.a+t.e)/dpr,top:(y-m.actualBoundingBoxAscent)*t.d/dpr,bottom:(y+m.actualBoundingBoxDescent)*t.d/dpr});
   }return fill.call(this,label,x,y);
  };
 },{initial,wall:stamp(day),online});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:5186/',{waitUntil:'networkidle'});
 await page.bringToFront();await page.waitForFunction(()=>window.__game?.art.status==='ready');return {page,close:()=>context.close()};
}
async function capture(page,name,viewport){
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const data=await page.evaluate(()=>({state:window.__game,texts:window.__frameText,width:document.querySelector('#game').clientWidth}));
 assert.deepEqual(data.texts.filter(t=>t.left< -1||t.right>data.width+1||t.top< -1||t.bottom>viewport.height+1),[],`${name}文字超出画布`);
 assert(data.state.controls.every(c=>c.y>=0&&(c.y+c.h)*data.state.viewport.unit<=viewport.height+1),`${name}控件超出画布`);
 if(data.state.screen==='playing'){
  const b=data.state.viewport.board,u=data.state.viewport.unit;
  assert(data.texts.filter(t=>t.label.startsWith('精选 ')).every(t=>t.bottom<b.y*u),'题日遮卷端');
 }
 const screenshot=`${shots}/${name}-${viewport.width}.png`;await page.screenshot({path:screenshot});
 const record={name,viewport,screenshot,screen:data.state.screen,daily:data.state.daily,texts:data.texts,controls:data.state.controls,board:data.state.viewport.board};
 writeFileSync(`${runtime}/${name}-${viewport.width}.json`,JSON.stringify(record,null,2)+'\n');renders.push(record);
}
async function clear(page){
 for(let i=0;i<40;i++){
  const s=await state(page);if(s.screen==='win')return;
  if(s.removed.length===s.ribbons.length){await page.waitForFunction(()=>window.__game?.screen==='win',null,{polling:50});return;}
  assert.equal(s.screen,'playing');const p=visibleEndPoint(s.ribbons,new Set(s.removed),s.available[0]),q=boardPoint(p.x,p.y,s.layout),r=await page.evaluate(()=>{const r=document.querySelector('#game').getBoundingClientRect();return {x:r.x,y:r.y};});
  await page.touchscreen.tap(r.x+q.x,r.y+q.y);
 }throw Error('清关超出上界');
}
async function homeFromMainWin(page){await action(page,'replay');await action(page,'pause');await action(page,'home');}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('roll-it-clean:save:v3')));
async function clock(page,day,online){await page.evaluate(({wall,online})=>{window.__fixtureWall=wall;window.__fixtureOnline=online;if(online)window.dispatchEvent(new Event('online'));},{wall:stamp(day),online});}
try{
 await ready;browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1280,height:900}]){
  let h=await open(viewport),p=h.page;
  await capture(p,'home',viewport);await action(p,'daily-ticket');await capture(p,'before-level-3-locked',viewport);assert.equal((await state(p)).daily.unlocked,false);
  await action(p,'daily-home');await action(p,'featured');await capture(p,'featured-question',viewport);await action(p,'featured-start');await capture(p,'featured-playing',viewport);await clear(p);
  let raw=await stored(p);assert.deepEqual(raw.bests,{});assert.equal(raw.recruitmentData.collection.freeTickets,0);assert.equal(raw.recruitmentData.collection.highestMainLevelCleared,0);
  await action(p,'daily-home');await action(p,'featured');await capture(p,'featured-completed-replay',viewport);await action(p,'daily-home');await action(p,'start');if((await state(p)).tutorial)await action(p,'skip');await clear(p);
  await homeFromMainWin(p);await action(p,'daily-ticket');assert.equal((await state(p)).daily.count,1);assert((await state(p)).daily.duplicate);await capture(p,'same-set-different-entry',viewport);
  const one=await stored(p);await action(p,'daily-home');await action(p,'levels');await action(p,'level-2');await clear(p);await action(p,'next');await clear(p);
  assert.equal((await state(p)).daily.claimed,true);assert.equal((await stored(p)).recruitmentData.collection.freeTickets,2);
  await homeFromMainWin(p);await action(p,'daily-ticket');await capture(p,'level-3-unlock-lookback-two-claimed',viewport);await h.close();

  // 关3在此前已开放的本地档，今天的1种事实来自上方实际游玩，不伪报正式服务端进度。
  Object.assign(one.recruitmentData,{firstRecruitmentTicketGranted:true});Object.assign(one.recruitmentData.collection,{highestMainLevelCleared:3,freeTickets:1});
  h=await open(viewport,one);p=h.page;await action(p,'daily-ticket');assert.equal((await state(p)).daily.count,1);await capture(p,'unlocked-lookback-one',viewport);
  await action(p,'daily-home');await action(p,'levels');await action(p,'level-2');await clear(p);await homeFromMainWin(p);await action(p,'daily-ticket');assert((await state(p)).daily.claimed);await capture(p,'two-distinct-ticket-claimed',viewport);await h.close();

  const reordered=seed(),order=[{stageId:'a',level:levels[0]},{stageId:'b',level:levels[1]}],canonical=[canonicalContentIdentity(order),canonicalContentIdentity([...order].reverse())];
  assert.equal(canonical[0],canonical[1]);reordered.continueData.challengeSequence=2;reordered.dailyData=emptyDailyData();
  canonical.forEach((identity,i)=>{const e={type:'level_completed',challengeId:`challenge-${i+1}`,eventId:`challenge-${i+1}:level_completed`,canonicalIdentity:identity,entryMode:i?'replay':'main',questionDate:null};reordered.dailyData=acceptCompletion(queueCompletion(reordered.dailyData,e),e.eventId,{accepted:true,serverDay:'2026-11-04'},true);});
  writeFileSync(`${runtime}/reordered-fixture.json`,JSON.stringify({method:'只读引用关1/2生成同集合反序的两个本地接纳事实，UI截图验证计数；不是正式题库或真实服务端记录',canonical},null,2)+'\n');
  h=await open(viewport,reordered);p=h.page;await action(p,'daily-ticket');assert.equal((await state(p)).daily.count,1);assert((await state(p)).daily.duplicate);await capture(p,'same-set-reordered-fixture',viewport);await h.close();

  h=await open(viewport,seed());p=h.page;await action(p,'featured');await action(p,'featured-start');await clock(p,'2026-11-05',false);await clear(p);await action(p,'daily-ticket');
  assert.equal((await state(p)).daily.pending,1);assert.equal((await state(p)).daily.count,0);await capture(p,'offline-pending',viewport);raw=await stored(p);await h.close();
  h=await open(viewport,raw,'2026-11-05',false);p=h.page;await action(p,'daily-ticket');assert.equal((await state(p)).daily.pending,1);await capture(p,'offline-cold-restored',viewport);
  await clock(p,'2026-11-06',true);assert.equal((await state(p)).daily.pending,0);assert.equal((await state(p)).daily.lastCompletionDay,'2026-11-06');await capture(p,'online-accepted-next-day',viewport);await h.close();

  h=await open(viewport,seed());p=h.page;await action(p,'featured');await action(p,'featured-start');await action(p,'pause');await action(p,'home');raw=await stored(p);await h.close();
  h=await open(viewport,raw,'2026-11-05');p=h.page;await action(p,'featured');assert.equal((await state(p)).daily.question.questionDate,'2026-11-04');await capture(p,'frozen-question-after-midnight',viewport);
  await action(p,'featured-start');await clear(p);assert.equal((await state(p)).daily.question.questionDate,'2026-11-04');await capture(p,'cross-midnight-featured-win',viewport);
  await action(p,'daily-ticket');assert.equal((await state(p)).daily.lastQuestionDate,'2026-11-04');assert.equal((await state(p)).daily.lastCompletionDay,'2026-11-05');await capture(p,'cross-midnight-question-4-award-5',viewport);await h.close();
  flows.push({viewport,realMain1To3:true,lookback:true,sameSetOnce:true,distinctGrant:true,featuredNoMainReward:true,offlineColdRestore:true,acceptanceDay:'2026-11-06',frozenQuestionDay:'2026-11-04',crossMidnightAwardDay:'2026-11-05'});
 }
 assert.deepEqual(errors,[]);
}finally{
 if(browser)await browser.close();server.kill();writeFileSync(`${runtime}/browser-p2-c.json`,JSON.stringify({flows,renders:renders.map(({texts,controls,...r})=>r),errors,realDevice:false,method:'Chrome构建preview，所有按钮与卷端经真实touchscreen.tap；时间/网络/已开放档为显式本地fixture，未接真实服务端。'},null,2)+'\n');
}
console.log(`P2-C Chrome：${flows.length}组三尺寸主路径，${renders.length}张截图，文字边界与题日/接纳日已断言。`);
