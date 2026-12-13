import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
const out=process.env.PAPER_PAGES_OUT||'artifacts/paper-v1/mainline/pages-final',url=process.env.PAPER_URL||'http://127.0.0.1:4173/';await mkdir(out,{recursive:true});
const b=await build({stdin:{contents:`export * from './src/core/progress';export * from './src/core/recruitment';export {CAT_COLLECTION_V2} from './src/core/cat-collection';export * from './src/core/permanent-rewards';export * from './src/core/storage-game';export * from './src/core/main-tray';export * from './src/content/tray-main';export {campaignRounds} from './src/content/campaign-rounds';export * from './src/content/rooftop-crafts';export * from './src/content/featured-tray';export * from './src/render/hit';export {blockedCopy,mainPlayCopy} from './src/copy';export {paperPoint} from './src/core/geometry';`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
function fixture(){const p={...m.parseProgress(undefined,Object.fromEntries(Array.from({length:20},(_,i)=>[i+1,600])),'off',20),currentLevel:12,unlockedLevel:20,tutorialDone:true};let r=m.emptyRecruitmentData(m.CAT_COLLECTION_V2);Object.assign(r.collection,{highestMainLevelCleared:20,ownedCats:['orange','calico','black'],freeTickets:5,duplicateMarks:3});r.firstRecruitmentTicketGranted=true;let permanent=m.preparePermanentData({...p,recruitmentData:r},r,[]);for(let n=1;n<=20;n++)permanent=m.queueMainClear(permanent,{permanentId:m.legacyMainId(n),mainLevel:n,recordKey:`legacy-single-v1:${n}`},'whole-completion');({permanent,recruitment:r}=m.settlePermanentRewards(permanent,r));m.parsePermanentData(permanent,m.parseRecruitmentData(r));return {...p,recruitmentData:r,permanentData:permanent};}
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']}),checks=[],errors=[];
const state=p=>p.evaluate(()=>window.__game);
async function open(width,height,data=fixture(),query='',key='roll-it-clean:save:v3:paper-v4'){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:width===390?'no-preference':'reduce'});p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({data,key})=>{
  if(data)localStorage.setItem(key,JSON.stringify(data));Math.random=()=>0;window.__denyWrites=false;
  const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__denyWrites)throw Error('test storage unavailable');return original.call(this,k,v);};
  const fill=CanvasRenderingContext2D.prototype.fillText,clear=CanvasRenderingContext2D.prototype.clearRect;
  window.__drawnText=[];CanvasRenderingContext2D.prototype.clearRect=function(...args){if(window.__measureCanvasText&&this.canvas.id==='game')window.__drawnText=[];return clear.apply(this,args);};
  CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args){if(window.__measureCanvasText&&this.canvas.id==='game'){const m=this.measureText(text),t=this.getTransform(),dpr=this.canvas.width/this.canvas.getBoundingClientRect().width;const p=t.transformPoint({x:x-m.actualBoundingBoxLeft,y:y-m.actualBoundingBoxAscent}),q=t.transformPoint({x:x+m.actualBoundingBoxRight,y:y+m.actualBoundingBoxDescent});window.__drawnText.push({text,x:p.x/dpr,y:p.y/dpr,right:q.x/dpr,bottom:q.y/dpr});}return fill.call(this,text,x,y,...args);};
 },{data,key});await p.goto(url+query,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.__game?.art.status==='ready');return p;
}
async function shot(p,name){await p.evaluate(async()=>{window.__measureCanvasText=true;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));window.__measureCanvasText=false;});const s=await state(p),viewport=p.viewportSize();
 if(s.screen==='recruitment'&&s.collection.video!=='available')assert(!s.controls.some(c=>c.id==='recruitment-video'),`${name}: 招募页仍显示不可用的视频入口`);
 for(const c of s.controls){assert(c.x>=0&&c.x+c.w<=360,`${name}: ${c.id} horizontal`);assert(c.y*s.viewport.unit>=7,`${name}: ${c.id} above`);assert((c.y+c.h)*s.viewport.unit<=s.viewport.canvasHeight-7,`${name}: ${c.id} below`);}
 assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight));
 const text=await p.evaluate(()=>window.__drawnText),outside=text.filter(t=>t.x<-.5||t.right>s.viewport.width+.5||t.y<-.5||t.bottom>s.viewport.canvasHeight+.5);assert.deepEqual(outside,[],`${name} text clipped`);
 const header=s.viewport.header,headerControls=s.controls.filter(c=>c.y===header.y);
 for(const c of headerControls){assert(c.w*s.viewport.unit>=44&&c.h*s.viewport.unit>=44,`${name}: ${c.id} header touch target`);}
 if(['pause','settings','daily-ticket','deadlock'].includes(s.screen)&&!s.mainTray?.assist)for(const c of s.controls){assert(c.h*s.viewport.unit>=44,`${name}: ${c.id} touch height`);}
 if(headerControls.length){
  const paperEdge=(header.y+47)*s.viewport.unit;
  assert(!text.some(t=>t.y<paperEdge-1&&t.bottom>paperEdge+1),`${name}: text crosses header edge`);
 }
 const top=text.filter(t=>t.y>=header.y*s.viewport.unit&&t.bottom<=(header.y+header.h)*s.viewport.unit);
 for(const [i,a] of top.entries())for(const b of top.slice(i+1)){
  assert(Math.min(a.right,b.right)-Math.max(a.x,b.x)<=1||Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)<=1,`${name}: header overlaps ${a.text} / ${b.text}`);
 }
 await p.screenshot({path:`${out}/${name}-${viewport.width}.png`});checks.push({name,screen:s.screen,viewport,canvas:[s.viewport.width,s.viewport.canvasHeight],controls:s.controls.length,textBounds:true,fixture:!name.startsWith('fresh-')});
 return text;
}
async function tap(p,id){await p.waitForFunction(()=>!window.__game.mainTray?.motion.busy);const s=await state(p),point=m.visibleEndPoint(s.ribbons,new Set(s.removed),id);assert(point);const r=await p.locator('#game').boundingBox();await p.mouse.click(r.x+s.layout.boardX+point.x*s.layout.boardScale,r.y+s.layout.boardY+point.y*s.layout.boardScale);}
async function clearTray(p,board){
 const boards=board===m.trayMainLevels[board.id-1]?m.campaignRounds(board.id):[board];
 for(const round of boards){
  await p.waitForFunction(id=>window.__game.ribbons[0]?.id===id,round.ribbons[0].id);
  const s=await state(p),route=m.createStorageSolver(round).solve(s.removed,s.mainTray.capacity,s.mainTray.fullMatch);
  assert(route,'存档盘面须有可点击的清盘路线');
  for(const id of route){
   await tap(p,id);
   await p.waitForFunction(id=>window.__game.removed.includes(id)||window.__game.screen==='win',id);
  }
 }
 await p.waitForFunction(()=>window.__game.screen==='win');
}
async function playRooftop(width,height){
 const seed={...fixture(),currentLevel:100,unlockedLevel:100};
 const p=await open(width,height,seed);
 const click=id=>p.locator('#'+id).click();
 try{
  await click('start');await clearTray(p,m.trayMainLevels[99]);await shot(p,'clear-100');
  await click('roof-table');assert.equal((await state(p)).companionCat,'american');await shot(p,'workbench');
  for(const craft of m.rooftopCrafts){
   await click('roof-craft-'+craft.id);
   for(let step=0;step<craft.parts.length;step++){
    await clearTray(p,m.rooftopBoard(craft.id,step));
    assert.equal((await state(p)).rooftop.parts[craft.id],step+1);
    await shot(p,`${craft.id}-part-${step+1}`);
    await click('roof-finish');
   }
   assert.equal((await state(p)).screen,'memorial');
   assert((await state(p)).sceneDisplay.enabledDecorIds.includes(craft.decorId));
   await click(craft.id==='tent'?'room-prop':'room-roof-lamp');await shot(p,`${craft.id}-placed`);
   await click('roof-table');
   if(craft.id==='tent'){
    assert.equal(await p.locator('#roof-room').count(),1);
   }else{
    assert.equal(await p.locator('[id^="roof-craft-"]').count(),0);
    assert.equal(await p.locator('#roof-room').count(),1);
    await shot(p,'workbench-complete');
    await click('windmill-open');
    const daily=await state(p);assert.equal(daily.screen,'playing');
    const board=m.featuredTrayLevel(daily.daily.question);
    assert.deepEqual(daily.ribbons.map(r=>r.id),board.ribbons.map(r=>r.id));
    await clearTray(p,board);await click('daily-home');
    assert.equal((await state(p)).screen,'home');
    assert.deepEqual((await state(p)).rooftop.parts,{tent:3,lamp:3});
    const home=await state(p);
    assert.equal(home.controls.find(c=>c.primary)?.id,'windmill-open');
    assert.equal(home.controls.filter(c=>c.id==='windmill-open').length,1);
    await shot(p,'home-after-rooftop');
    await click('roof-table');assert.equal((await state(p)).screen,'workbench');
   }
  }
 }finally{await p.close();}
}
async function checkBlockedTag(p){
 const s=await state(p),removed=new Set(s.removed);
 const visible=m.createHitMap(s.ribbons,removed).targets.filter(t=>t.exposed.length).map(t=>t.ribbon.id);
 const blocked=s.blockers.find(r=>r.by.length&&visible.includes(r.id));assert(blocked);
 const r=s.ribbons.find(r=>r.id===blocked.id),head=m.paperPoint(r,r.from==='start'?3:r.length-3,r.width/2);
 const x=s.layout.boardX+head.x*s.layout.boardScale,y=s.layout.boardY+head.y*s.layout.boardScale;
 await tap(p,r.id);
 const after=await state(p),label=m.blockedCopy[after.feedback.blocked?.reason];assert(label);
 const text=await shot(p,'blocked-at-head');
 const tags=text.filter(t=>t.text===label);assert.equal(tags.length,1);
 const t=tags[0];assert(x>=t.x-18&&x<=t.right+18&&Math.min(Math.abs(y-t.y),Math.abs(y-t.bottom))<42,'挡路提示应贴着卷头');
 return label;
}
try{
 if(process.argv.includes('--roof')){
  for(const [width,height] of [[320,568],[390,844],[1280,600]])await playRooftop(width,height);
  assert.deepEqual(errors,[]);await writeFile(`${out}/roof-checks.json`,JSON.stringify({checks,errors},null,2));
  console.log(`${checks.length} roof states passed`);
 }else{
 for(const [width,height] of [[390,844],[320,568],[1280,600]]){
  const p=await open(width,height);await shot(p,'home');await p.locator('#settings').click();await shot(p,'settings');
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');await p.locator('#sound').click();assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true');await p.locator('#close').click();
  await p.locator('#recruitment').click();await p.locator('#cats').click();assert.equal((await state(p)).screen,'home');
  await p.locator('#cats').click();await shot(p,'cats-1');assert(await p.locator('#cats-prev').isDisabled());await p.locator('#companion-calico').click();assert.equal((await state(p)).companionCat,'calico');await p.locator('#cats-next').click();await shot(p,'cats-2');assert(await p.locator('#cats-next').isDisabled());await p.locator('#memorial').click();await p.locator('#decor-decor_c1_1').click();await shot(p,'memorial');await p.locator('#scene-next').click();await shot(p,'memorial-room2');await p.locator('#scene-use').click();assert.equal((await state(p)).sceneDisplay.activeSceneId,2);assert(await p.locator('#scene-preview-3').isDisabled());await p.locator('#scene-next').click();assert.equal((await state(p)).sceneDisplay.previewSceneId,1);await shot(p,'memorial-wrap');
  await p.locator('#cats').click();await p.locator('#recruitment').click();await shot(p,'recruitment');await p.locator('#recruitment-probability').click();assert.equal(await p.locator('#probability-normal').getAttribute('aria-pressed'),'true');await shot(p,'probability');await p.locator('#probability-pity').click();assert.equal(await p.locator('#probability-pity').getAttribute('aria-pressed'),'true');await shot(p,'probability-pity');await p.locator('#recruitment').click();await p.locator('#exchange').click();await shot(p,'exchange');
  await p.locator('#exchange-cat-british').click();await shot(p,'exchange-confirm');await p.locator('#exchange-confirm').click();await shot(p,'exchange-result');
  // v2 招募池只有墨墨和团团。刷新恢复夹具，否则兑换团团后无法再验证重复和保底。
  await p.reload();await p.waitForFunction(()=>window.__game?.art.status==='ready');
  await p.locator('#recruitment').click();await p.locator('#ticket-draw').click();await shot(p,'recruitment-duplicate');assert.equal((await state(p)).recruitmentResult.request.reward,'duplicate-mark');
  for(let i=0;i<3&&(await state(p)).recruitmentResult.request.reward!=='new-cat';i++){await p.locator('#recruitment').click();await p.locator('#ticket-draw').click();}assert.equal((await state(p)).recruitmentResult.request.reward,'new-cat');await shot(p,'recruitment-new');await p.locator('#cats').click();await p.locator('#recruitment').click();await shot(p,'recruitment-all-owned');
  await p.locator('#cats').click();await p.locator('#collection-home').click();
  await p.locator('#windmill-open').click();await shot(p,'featured-playing');
  const featured=await state(p),firstRibbon=featured.available[0];
  await tap(p,firstRibbon);
  assert((await state(p)).removed.includes(firstRibbon));
  await p.locator('#exit').click();
  await p.locator('#windmill-open').click();
  assert((await state(p)).removed.includes(firstRibbon),'daily must resume the same board');
  await clearTray(p,m.featuredTrayLevel(featured.daily.question));await shot(p,'featured-win');
  assert((await state(p)).daily.completed);assert.equal(await p.locator('#daily-ticket').count(),0);
  await p.locator('#daily-home').click();
  await p.locator('#levels').click();await shot(p,'levels');await p.locator('#level-12').click();await shot(p,'playing');
  const before=(await state(p)).remainingMs;await p.waitForTimeout(1100);assert((await state(p)).remainingMs<before-900);
  const blockedLabel=await checkBlockedTag(p);
  await p.locator('#pause').click();await shot(p,'pause');
  assert(!await p.evaluate(label=>window.__drawnText.some(t=>t.text===label),blockedLabel),'暂停卡片下不能漏出挡路提示');
  const paused=(await state(p)).remainingMs;await p.waitForTimeout(250);assert.equal((await state(p)).remainingMs,paused);
  await p.locator('#resume').click();await p.locator('#expand').click();await shot(p,'expand');await p.locator('#assist-confirm').click();assert.equal((await state(p)).mainTray.capacity,8);const route=m.createStorageSolver(m.campaignRounds(12)[0]).solve([],8);await tap(p,route[0]);await p.waitForFunction(()=>!window.__game.mainTray.motion.busy);await shot(p,'roll-in-rack');await p.locator('#undo').click();await shot(p,'undo');await p.locator('#assist-confirm').click();assert.deepEqual((await state(p)).removed,[]);
  await p.locator('#shuffle').click();await shot(p,'shuffle');await p.locator('#assist-cancel').click();
  await p.locator('#pause').click();await p.evaluate(()=>window.__denyWrites=true);await p.locator('#home').click();await shot(p,'save-error');await p.evaluate(()=>window.__denyWrites=false);await p.locator('#retry-save').click();assert.equal((await state(p)).screen,'home');await p.close();
  const fresh=await open(width,height,null);
  await fresh.bringToFront();await fresh.locator('#start').click();
  assert.equal((await state(fresh)).screen,'playing');
  await clearTray(fresh,m.trayMainLevels[0]);
  await fresh.waitForFunction(()=>window.__game.screen==='win');await fresh.waitForTimeout(350);await shot(fresh,'fresh-win');await fresh.close();
  const pending=await open(width,height);await pending.locator('#recruitment').click();await pending.evaluate(()=>window.__denyWrites=true);await pending.locator('#ticket-draw').click();await shot(pending,'recruitment-pending');assert.equal((await state(pending)).recruitmentResult.request?.catId,undefined);await pending.evaluate(()=>window.__denyWrites=false);await pending.locator('#draw-retry').click();assert.equal((await state(pending)).screen,'recruitment-result');await pending.close();
  const clockPage=await open(width,height);await clockPage.locator('#start').click();await clockPage.locator('#pause').click();const expired=await clockPage.evaluate(()=>JSON.parse(localStorage.getItem('roll-it-clean:save:v3:paper-v4')));await clockPage.close();expired.mainTray.current.elapsedMs=m.campaignTimeLimitMs(12)-500;
  const timeout=await open(width,height,expired);await timeout.locator('#start').click();try{await timeout.waitForFunction(()=>window.__game.screen==='timeout');}catch(error){await timeout.screenshot({path:`${out}/timeout-failure-${width}.png`});await writeFile(`${out}/timeout-failure-${width}.json`,JSON.stringify({input:expired,state:await state(timeout),visibility:await timeout.evaluate(()=>document.visibilityState)},null,2));throw error;}await shot(timeout,'timeout');assert.equal((await state(timeout)).remainingMs,0);assert.equal(await timeout.locator('#undo').count(),0);await timeout.locator('#restart').click();assert((await state(timeout)).remainingMs>m.campaignTimeLimitMs(12)-1000);await timeout.close();
  const bad=await open(width,height,{...fixture(),mainTray:{version:999}});await bad.locator('#cats').click();await shot(bad,'storage-notice');await bad.close();
  const empty=await open(width,height,null);await empty.locator('#recruitment').click();await shot(empty,'recruitment-locked');await empty.locator('#cats').click();assert.equal((await state(empty)).screen,'home');await empty.locator('#cats').click();await empty.locator('#memorial').click();await shot(empty,'memorial-new');await empty.locator('#cats').click();await empty.locator('#collection-home').click();await empty.locator('#windmill-open').click();await clearTray(empty,m.featuredTrayLevel((await state(empty)).daily.question));
  assert.equal((await state(empty)).daily.unlocked,false);assert.equal(await empty.locator('#daily-ticket').count(),0);
  await empty.locator('#windmill-finish').click();await shot(empty,'first-windmill-leaf');await empty.close();
  const noTickets=fixture();noTickets.recruitmentData.collection.freeTickets=0;const noTicket=await open(width,height,noTickets);await noTicket.locator('#recruitment').click();assert(await noTicket.locator('#ticket-draw').isDisabled());await shot(noTicket,'recruitment-no-tickets');
  await noTicket.locator('#cats').click();await noTicket.locator('#windmill-open').click();
  await clearTray(noTicket,m.featuredTrayLevel((await state(noTicket)).daily.question));
  await noTicket.locator('#daily-ticket').click();await shot(noTicket,'daily');
  await noTicket.locator('#featured').click();
  const replayText=(await shot(noTicket,'featured')).map(t=>t.text);
  assert(replayText.includes('今日风车 · 重玩')&&replayText.includes('叶片已备好，回首页选色贴上。'));
  assert(!replayText.includes('清盘拿叶片，巧卷是额外目标。'));
  await noTicket.locator('#daily-home').click();
  assert.equal((await state(noTicket)).screen,'daily-ticket');await noTicket.close();
  // 对照稿使用与 pages-before 完全相同的解锁、余额、陪伴猫和场景。
  const baseline={...fixture(),permanentData:undefined};baseline.recruitmentData=m.emptyRecruitmentData(m.CAT_COLLECTION_V2);Object.assign(baseline.recruitmentData.collection,{highestMainLevelCleared:20,ownedCats:['orange','calico','black'],freeTickets:5,duplicateMarks:3});baseline.recruitmentData.firstRecruitmentTicketGranted=true;
  const compare=await open(width,height,baseline);await compare.locator('#recruitment').click();await shot(compare,'compare-recruitment');await compare.locator('#cats').click();await compare.locator('#start').click();await shot(compare,'compare-playing');await compare.close();
  console.log(`all pages ${width}×${height} passed`);
 }
 // 当前第 8 关可打到七格满架，再扩格清盘。
 const eighth=m.campaignRounds(8)[0],solver=m.createStorageSolver(eighth),visited=new Set();
 function pathToRescuableFull(board,path=[]){
  if(m.storageFull(board))return solver.solve(board.removed,8)?path:undefined;
  const key=board.removed.slice().sort().join(',');
  if(visited.has(key))return;
  visited.add(key);
  for(const {id} of m.storageAvailable(eighth,board.removed)){
   const result=pathToRescuableFull(m.storageStep(eighth,board,{kind:'take',id}),[...path,id]);
   if(result)return result;
  }
 }
 const toFull=pathToRescuableFull(m.emptyStorageBoard());assert(toFull);
 const late=await open(390,844,{...fixture(),currentLevel:8});await late.locator('#start').click();
 for(const id of toFull){
  try{
   await tap(late,id);
   await late.waitForFunction(id=>window.__game.removed.includes(id),id);
  }catch(error){
   const s=await state(late);
   throw new Error(`第 8 关满架复验，卷 ${id} 时停在 ${s.screen}，还剩 ${s.remainingMs}ms，已卷 ${s.removed.join(',')}，当前架 ${s.mainTray?.tray.join(',')}`,{cause:error});
  }
 }
 const stuck=await state(late);assert.equal(stuck.mainTray.tray.length,7);assert.equal(stuck.screen,'deadlock');
 await late.waitForFunction(()=>!window.__game.mainTray.motion.busy);
 for(const [width,height] of [[390,844],[320,568],[1280,600]]){
  await late.setViewportSize({width,height});const text=await shot(late,'deadlock');
  const s=await state(late),rackText=text.find(t=>t.text===m.mainPlayCopy.full);
  assert(rackText&&rackText.y>=Math.max(...s.controls.map(c=>c.y+c.h))*s.viewport.unit+8,'失败卡应留出收纳状态');
 }
 assert.equal((await state(late)).remainingMs,stuck.remainingMs);
 await late.locator('#expand').click();await late.locator('#assist-confirm').click();
 assert.equal((await state(late)).screen,'playing');await clearTray(late,m.trayMainLevels[7]);await late.close();
 const beforeCalico=m.parseProgress(undefined,Object.fromEntries(Array.from({length:19},(_,i)=>[i+1,600])),'off',m.trayMainLevels.length);
 const last=await open(390,844,{...beforeCalico,currentLevel:20,tutorialDone:true});
 await last.locator('#start').click();
 await clearTray(last,m.trayMainLevels[19]);
 await last.waitForFunction(()=>window.__game.screen==='win');await last.locator('#next').click();
 const after=await state(last);assert.equal(after.screen,'playing');assert.equal(after.level,21);assert.equal(after.companionCat,'calico');
 await shot(last,'level-21-with-calico');await last.close();
 // 历史入口仍在，检查规则提示和失败页的自适应底板。
 const legacy=await open(320,568,{...m.parseProgress(undefined,{},'off',20),currentLevel:4,unlockedLevel:4,tutorialDone:true},'?levels=paper-v2','roll-it-clean:save:v3:paper-v2');await legacy.locator('#start').click();await shot(legacy,'legacy-rule');await legacy.locator('#understood').click();for(let i=0;i<3;i++){const s=await state(legacy),r=s.blockers.find(r=>r.by.length&&m.visibleEndPoint(s.ribbons,new Set(s.removed),r.id));await tap(legacy,r.id);await legacy.waitForTimeout(700);}await legacy.waitForFunction(()=>window.__game.screen==='failure');await shot(legacy,'legacy-failure');await legacy.close();
 const stages=await open(390,844,null,'?fixture=two-stage');await stages.locator('#start').click();while((await state(stages)).removed.length<(await state(stages)).ribbons.length)await tap(stages,(await state(stages)).available[0]);assert.equal((await state(stages)).screen,'stage-transition');await shot(stages,'legacy-stage-transition');await stages.close();
 const final=await open(390,844,{...m.parseProgress(undefined,{},'off',20),currentLevel:20,unlockedLevel:20,tutorialDone:true,mistakeRuleSeen:true},'?levels=paper-v2','roll-it-clean:save:v3:paper-v2');
 await final.locator('#start').click();
 while((await state(final)).removed.length<(await state(final)).ribbons.length)await tap(final,(await state(final)).available[0]);
 await final.waitForFunction(()=>window.__game.screen==='win');await final.locator('#next').click();
 assert.equal((await state(final)).screen,'end');await shot(final,'legacy-end');await final.locator('#home').click();await final.close();
 assert.deepEqual(errors,[]);await writeFile(`${out}/checks.json`,JSON.stringify({checks,errors,countdown:true,realVideo:false},null,2));console.log(`${checks.length} page states passed`);
 }
}finally{await browser.close();}
