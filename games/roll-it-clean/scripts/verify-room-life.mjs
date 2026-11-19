// 独立测试档验证布置、退出与环境动画，不读取或写入用户浏览器。
import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const url=process.env.PAPER_URL||'http://127.0.0.1:4174/',out=process.env.PAPER_ROOM_OUT||'artifacts/paper-v1/mainline/room-life/final';
await mkdir(out,{recursive:true});
const bundle=await build({stdin:{contents:`export * from './src/core/progress';export * from './src/core/recruitment';export {CAT_COLLECTION_V2} from './src/core/cat-collection';export * from './src/core/permanent-rewards';export * from './src/render/hit';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
function fixture(){
 const p={...m.parseProgress(undefined,Object.fromEntries(Array.from({length:20},(_,i)=>[i+1,600])),'off',20),currentLevel:11,unlockedLevel:20,tutorialDone:true,companionCat:'black'};
 let r=m.emptyRecruitmentData(m.CAT_COLLECTION_V2);Object.assign(r.collection,{highestMainLevelCleared:20,ownedCats:['orange','calico','black'],freeTickets:3,duplicateMarks:3});r.firstRecruitmentTicketGranted=true;
 let permanent=m.preparePermanentData({...p,recruitmentData:r},r,[]);for(let n=1;n<=20;n++)permanent=m.queueMainClear(permanent,{permanentId:m.legacyMainId(n),mainLevel:n,recordKey:`legacy-single-v1:${n}`},'whole-completion');({permanent,recruitment:r}=m.settlePermanentRewards(permanent,r));
 return {...p,recruitmentData:r,permanentData:permanent,sceneDisplayData:{version:1,selectedSceneId:1,enabledDecorIds:['decor_c1_1','decor_c1_2','decor_c1_3','decor_c1_4']}};
}
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const checks=[],errors=[],state=p=>p.evaluate(()=>window.__game);
async function open(viewport,reducedMotion='no-preference'){
 const p=await browser.newPage({viewport,deviceScaleFactor:viewport.width===390?2:1,reducedMotion});p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(data=>{
  if(!localStorage.getItem('roll-it-clean:save:v3:paper-v4'))localStorage.setItem('roll-it-clean:save:v3:paper-v4',JSON.stringify(data));
  window.__frames=[];window.__light=[];window.__surfaces=0;
  const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>raf(t=>{const start=performance.now();fn(t);window.__frames.push(performance.now()-start);if(window.__frames.length>240)window.__frames.shift();});
  const create=document.createElement.bind(document);document.createElement=function(name,...args){if(name==='canvas')window.__surfaces++;return create(name,...args);};
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(image,...args){if(this.canvas.id==='game'&&image.width===180*Math.min(devicePixelRatio,2)&&args.length===4){window.__light.push(args);if(window.__light.length>2)window.__light.shift();}return draw.call(this,image,...args);};
 },fixture());await p.goto(url);await p.waitForFunction(()=>window.__game?.art.status==='ready');return p;
}
async function shot(p,name){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const s=await state(p);
 for(const c of s.controls){assert(c.x>=0&&c.x+c.w<=360,c.id);assert(c.y*s.viewport.unit>=7,c.id);assert((c.y+c.h)*s.viewport.unit<=s.viewport.canvasHeight-7,c.id);}
 assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight));
 await p.screenshot({path:`${out}/${name}-${p.viewportSize().width}.png`});checks.push({name,screen:s.screen,viewport:p.viewportSize(),fixture:true});
}
function wallPixels(p){
 return p.locator('#game').evaluate(canvas=>{
  const {width,height}=canvas;
  const pixels=canvas.getContext('2d').getImageData(Math.floor(width*.81),Math.floor(height*.32),Math.floor(width*.16),Math.floor(height*.22)).data;
  const green=[];
  for(let i=1;i<pixels.length;i+=16)green.push(pixels[i]);
  return green;
 });
}
try{
 for(const viewport of [{width:390,height:844},{width:320,height:568},{width:1280,height:600}]){
  const p=await open(viewport);await shot(p,'home-decorated');await p.locator('#cats').click();await p.locator('#memorial').click();await shot(p,'room-decorated');
  if(viewport.width===390){
   for(const id of [2,3,4,5]){
    await p.locator('#scene-next').click();assert.equal((await state(p)).sceneDisplay.previewSceneId,id);
    if(id>=4)await shot(p,`room-preview-${id}`);
   }
   await p.locator('#cats').click();await p.locator('#memorial').click();assert.equal((await state(p)).sceneDisplay.previewSceneId,1);
  }
  await p.locator('#decor-decor_c1_2').click();assert(!(await state(p)).sceneDisplay.enabledDecorIds.includes('decor_c1_2'));await shot(p,'room-vase-stored');await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');assert(!(await state(p)).sceneDisplay.enabledDecorIds.includes('decor_c1_2'));await p.locator('#cats').click();await p.locator('#memorial').click();await p.locator('#decor-decor_c1_2').click();await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');assert.equal((await state(p)).sceneDisplay.enabledDecorIds.length,4);
  await p.locator('#start').click();await shot(p,'playing-decorated');const surfaceCount=await p.evaluate(()=>window.__surfaces),light=await p.evaluate(()=>window.__light);
  // 只采样右侧墙面，避开倒计时和猫咪。仅有图层坐标变化不能证明光影看得见。
  const firstWall=await wallPixels(p);
  let visibleWallChange=0;
  for(let sample=0;sample<3;sample++){
   await p.waitForTimeout(550);
   const wall=await wallPixels(p);
   visibleWallChange=Math.max(visibleWallChange,wall.filter((value,i)=>Math.abs(value-firstWall[i])>=12).length/wall.length);
  }
  assert(visibleWallChange>=.01,`墙面动效变化面积过小：${visibleWallChange}`);
  assert.notDeepEqual(await p.evaluate(()=>window.__light),light);assert.equal(await p.evaluate(()=>window.__surfaces),surfaceCount,'光影不得逐帧创建纹理');
  const s=await state(p),id=s.available[0],point=m.visibleEndPoint(s.ribbons,new Set(s.removed),id),box=await p.locator('#game').boundingBox();await p.mouse.click(box.x+s.layout.boardX+point.x*s.layout.boardScale,box.y+s.layout.boardY+point.y*s.layout.boardScale);await p.waitForFunction(id=>window.__game.removed.includes(id),id);await p.locator('#exit').click();assert.equal((await state(p)).screen,'home');
  await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');await p.locator('#start').click();assert((await state(p)).removed.includes(id));await p.locator('#pause').click();await shot(p,'pause-after-resume');const paused=await p.evaluate(()=>({time:window.__game.remainingMs,light:window.__light}));await p.waitForTimeout(300);assert.deepEqual(await p.evaluate(()=>({time:window.__game.remainingMs,light:window.__light})),paused);
  await p.locator('#home').click();await p.locator('#recruitment').click();await shot(p,'recruitment');await p.locator('#ticket-draw').click();assert.equal((await state(p)).screen,'recruitment-result');await shot(p,'recruitment-result');
  const ms=await p.evaluate(()=>window.__frames.slice(30).sort((a,b)=>a-b));checks.push({viewport,desktopChromeFrameCallbackMs:{samples:ms.length,p50:ms[Math.floor(ms.length*.5)],p95:ms[Math.floor(ms.length*.95)]},visibleWallChange,surfacesStable:true,lightMovesAndPauses:true,exitRestored:true});await p.close();
 }
 const p=await open({width:390,height:844},'reduce');await p.locator('#start').click();await shot(p,'reduced-motion');const light=await p.evaluate(()=>window.__light);await p.waitForTimeout(300);assert.deepEqual(await p.evaluate(()=>window.__light),light);await p.close();
 assert.deepEqual(errors,[]);await writeFile(`${out}/checks.json`,JSON.stringify({url,checks,errors,realDevice:false},null,2));console.log(`房间与退出检查 ${checks.length} 项通过；动态/暂停/减少动态与缓存分配通过。`);
}finally{await browser.close();}
