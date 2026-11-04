import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { writeFileSync, mkdirSync, renameSync } from 'node:fs';
const bundle=await build({stdin:{contents:"export * from './src/core/geometry'; export * from './src/render/hit'; export * from './src/core/levels'; export * from './src/core/metrics'; export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,hitRibbon,levels,measureLevel,boardPoint,stageUnit}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const expected=levels.map(measureLevel);
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const errors=[],cleared={current:[],baseline:[]},burstChecks=[];
let context,page,sequence;
function assert(value,message){if(!value)throw Error(message);}
const state=p=>p.evaluate(()=>window.__game);
// 仅在验收页记录真实 Canvas 绘字，防止状态正确但底栏或按钮画错。
function captureCanvasText(){
 const original=CanvasRenderingContext2D.prototype.fillText;
 window.__canvasText={};
 CanvasRenderingContext2D.prototype.fillText=function(...args){
  const id=this.canvas.id;
  if(id==='header-art'||id==='footer-art'){
   const texts=window.__canvasText[id]??={};texts[`${args[1]}:${args[2]}`]={text:String(args[0]),font:this.font};
  }
  return original.apply(this,args);
 };
}
async function checkFooter(p,score,combo,total,frozen=false){
 const s=await state(p);assert(s.score===score&&s.combo===combo&&s.total===total,'底栏状态不符');
 await p.evaluate(()=>{window.__canvasText['footer-art']={};});
 if(frozen)await p.clock.runFor(32);
 await p.waitForFunction(({score,combo,total})=>{const texts=Object.values(window.__canvasText['footer-art']).map(t=>t.text);return [String(score),`×${combo}`,String(total)].every(text=>texts.includes(text));},{score,combo,total});
}
async function checkSound(p,viewport,reload=false){
 const before=await state(p);
 async function label(text){await p.evaluate(()=>{window.__canvasText['header-art']={};});await p.waitForFunction(text=>Object.values(window.__canvasText['header-art']).some(label=>label.text===text&&label.font.includes('bold 15px')),text);}
 await label('声音开');await p.locator('#sound').click();await label('声音关');
 assert(await p.evaluate(()=>localStorage.getItem('sound'))==='off','声音关闭未保存');
 const after=await state(p);assert(after.score===before.score&&after.total===before.total&&after.level===before.level&&JSON.stringify(after.removed)===JSON.stringify(before.removed),'声音按钮误触重来或玩法');
 const soundBox=await p.locator('#sound').boundingBox(),restartBox=await p.locator('#restart').boundingBox();
 assert(soundBox.height>=44&&Math.abs(soundBox.width-restartBox.width)<1,'声音与重来命中尺寸不符');
 await p.screenshot({path:`artifacts/clay-sound-off-${viewport}.png`});
 if(reload){await p.reload();await p.waitForFunction(()=>window.__game.art.status==='ready');assert(await p.locator('#sound').textContent()==='声音关','刷新丢失声音状态');await label('声音关');}
 await p.locator('#sound').click();await label('声音开');assert(await p.evaluate(()=>localStorage.getItem('sound'))==='on','声音开启未保存');
}
async function tap(p,x,y){const b=await p.locator('#game').boundingBox(),s=stageUnit(b.width,b.height),point=boardPoint(x,y);await p.touchscreen.tap(b.x+(b.width-360*s)/2+point.x*s,b.y+(b.height-700*s)/2+point.y*s);}
async function choose(p,n){await p.locator('#levels').click();await p.locator('#picker button').nth(n-1).click();}
function visiblePoint(s,id){
 const r=s.ribbons.find(r=>r.id===id);
 for(const u of [.5,.25,.75,.1,.9])for(const v of [.5,.25,.75]){
  const point=paperPoint(r,r.length*u,r.width*v);
  if(hitRibbon(s.ribbons,new Set(s.removed),point.x,point.y)?.id===id)return point;
 }
 throw Error(`找不到实际可见纸面：${id}`);
}
async function clickRibbon(p,id){const before=await state(p),point=visiblePoint(before,id);await tap(p,point.x,point.y);return state(p);}
async function clear(p,order){
 let s=await state(p),step=0;
 while(s.removed.length<s.ribbons.length){
  const id=order?order[step++]:s.available[0];assert(id,'无合法操作');
  s=await clickRibbon(p,id);assert(s.removed.includes(id),`真实点击未移除 ${id}`);
 }
 await p.locator('#win').waitFor({state:'visible'});
}
try{
 context=await browser.newContext({recordVideo:{dir:'artifacts/video',size:{width:390,height:844}},viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await context.addInitScript(captureCanvasText);
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5173');await page.waitForFunction(()=>window.__game.art.status==='ready');
 await checkSound(page,'mobile',true);
 // 独立验证实际“下一关”链路、低分重玩及刷新持久化。
 await clear(page,expected[0].typicalOrder);
 const firstRecord=await state(page);
 assert(firstRecord.delta===firstRecord.score&&firstRecord.newRecord,'首通纪录错误');
 await page.locator('#next').click();
 assert((await state(page)).level===2,'下一关未进入第2关');
 await clear(page,expected[1].typicalOrder);
 const twoLevels=await state(page);
 assert(twoLevels.total===firstRecord.score+twoLevels.score,'连续通两关总分错误');
 await page.reload();
 assert((await state(page)).total===twoLevels.total,'两关纪录刷新丢失');
 await clear(page,expected[0].typicalOrder);
 assert((await state(page)).delta===0&&!(await state(page)).newRecord&&(await state(page)).total===twoLevels.total,'重复通关刷分');
 await page.locator('#levels').click();
 assert((await page.locator('#picker button').first().textContent()).includes(String(firstRecord.score)),'选关最高分缺失');
 await page.evaluate(()=>localStorage.clear());await page.reload();
 // 鼠标 pointerdown 即卷；空白保持连击，受压纸带断连击。
 {const s=await state(page),point=visiblePoint(s,'side');const b=await page.locator('#game').boundingBox(),scale=stageUnit(b.width,b.height),display=boardPoint(point.x,point.y);await page.mouse.click(b.x+(b.width-360*scale)/2+display.x*scale,b.y+(b.height-700*scale)/2+display.y*scale);assert((await state(page)).score===100,'鼠标单击未计分');await tap(page,2,2);assert((await state(page)).combo===1,'空白断连击');await clickRibbon(page,'base');assert((await state(page)).combo===0,'受压条未断连击');}
 // 新版每关都用真实触摸走典型路径；只读状态钩子不修改游戏。
 for(let n=1;n<=10;n++){
  await choose(page,n);await page.waitForTimeout(60);
  await page.screenshot({path:`artifacts/level-${String(n).padStart(2,'0')}.png`});
  if(n===10){await checkFooter(page,0,0,34500);await page.screenshot({path:'artifacts/art-level-10.png'});await page.screenshot({path:'artifacts/clay-level-10.png'});}
  if(n===1){const s=await clickRibbon(page,'base');assert(!s.removed.length&&s.feedback.highlighted.includes('key'),'新关卡受压反馈错误');await page.waitForTimeout(130);await page.screenshot({path:'artifacts/blocked.png'});}
  const m=expected[n-1];
  for(let step=0;step<m.typicalOrder.length;step++){
   const s=await clickRibbon(page,m.typicalOrder[step]);
   assert(s.removed.includes(m.typicalOrder[step]),`新第 ${n} 关触摸失败`);
   assert(s.score===100*(step+1)*(step+2)/2&&s.combo===step+1,'浏览器连续得分错误');
   assert(s.available.length===m.typicalCurve[step+1],`新第 ${n} 关曲线不符`);
   if(m.typicalUnlocks[step]>=2)burstChecks.push({level:n,step:step+1,unlocked:m.typicalUnlocks[step]});
  }
  await page.locator('#win').waitFor({state:'visible'});assert((await page.locator('#win-score').textContent())===`${100*m.typicalOrder.length*(m.typicalOrder.length+1)/2} 分 · 最高连击 ${m.typicalOrder.length} · 总分 ${(await state(page)).total} · 新纪录 +${(await state(page)).delta}`,'结算得分错误');if(n===10){await page.screenshot({path:'artifacts/art-win.png'});await page.screenshot({path:'artifacts/clay-win.png'});}if(n===1||n===10)await page.screenshot({path:`artifacts/win-${n}.png`});cleared.current.push(n);
  if(n===2){const s=await state(page);assert(s.total===s.bests[1]+s.bests[2],'两关总分错误');await page.reload();assert((await state(page)).total===s.total,'刷新后总分丢失');}

 }
 const currentRecords=(await state(page)).bests;
 await choose(page,10);await page.setViewportSize({width:1280,height:900});await page.waitForTimeout(100);await checkSound(page,'desktop');await page.screenshot({path:'artifacts/desktop.png'});
 await clear(page,expected[9].typicalOrder);await page.screenshot({path:'artifacts/desktop-win.png'});await page.locator('#next').click();assert((await state(page)).level===1&&!(await state(page)).removed.length,'纸签结算按钮未重开');await page.locator('#levels').click();await page.screenshot({path:'artifacts/art-picker.png'});
 await page.setViewportSize({width:390,height:844});
 // URL 选择基线，确认旧关卡数据与旧规则反馈仍可玩。
 await page.goto('http://127.0.0.1:5173/?levels=baseline');
 assert((await state(page)).ribbons.some(r=>r.id==='b'&&r.angle===undefined),'基线 URL 未生效');
 for(let n=1;n<=10;n++){
  await choose(page,n);
  if([1,5,10].includes(n))await page.screenshot({path:`artifacts/baseline-level-${String(n).padStart(2,'0')}.png`});
  if(n===2){const s=await clickRibbon(page,'a');assert(!s.removed.length&&s.feedback.path==='a'&&s.feedback.highlighted.includes('gate'),'基线挡路反馈错误');await page.waitForTimeout(150);await page.screenshot({path:'artifacts/path-blocked.png'});}
  await clear(page);cleared.baseline.push(n);
 }
 // 第五关斜向主梁释放三条后，立即连续卷走，采集并行动画。
 mkdirSync('artifacts/roll-sequence',{recursive:true});
 sequence=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 sequence.on('pageerror',e=>errors.push(e.message));
 await sequence.addInitScript(captureCanvasText);
 await sequence.clock.install({time:new Date('2026-11-04T12:00:00Z')});
 await sequence.addInitScript(records=>localStorage.setItem('roll-it-clean:records:v1',JSON.stringify(records)),Object.fromEntries(Object.entries(currentRecords).filter(([key])=>key!=='10')));
 await sequence.goto('http://127.0.0.1:5173');await sequence.waitForFunction(()=>window.__game.art.status==='ready');assert((await state(sequence)).total===34500,'独立截图页未载入前九关历史纪录');await sequence.clock.pauseAt(new Date('2026-11-04T12:00:01Z'));
 await choose(sequence,5);
 const m=expected[4],burst=m.typicalUnlocks.findIndex(n=>n>=3);
 for(const id of m.typicalOrder.slice(0,burst)){await clickRibbon(sequence,id);await sequence.clock.runFor(900);}
 await sequence.screenshot({path:'artifacts/roll-sequence/before.png'});
 const start=await sequence.evaluate(()=>performance.now());
 await clickRibbon(sequence,m.typicalOrder[burst]);
 let chained=0;
 for(const ms of [16,100,200,300,400,500,600,680,740,800,860]){
  const now=await sequence.evaluate(()=>performance.now());
  await sequence.clock.runFor(Math.max(0,start+ms-now));
  if(ms===100||ms===200){await clickRibbon(sequence,m.typicalOrder[burst+1+chained]);chained++;}
  await sequence.screenshot({path:`artifacts/roll-sequence/${String(ms).padStart(3,'0')}ms.png`});
 }
 assert(chained===2,'并行收卷未覆盖');
 // 冻结平台时钟，记录普通飘字与五连击里程碑的真实画布。
 await choose(sequence,10);
 await clickRibbon(sequence,expected[9].typicalOrder[0]);await sequence.clock.runFor(100);
 await sequence.screenshot({path:'artifacts/combo-float.png'});
 for(const id of expected[9].typicalOrder.slice(1,5)){await clickRibbon(sequence,id);await sequence.clock.runFor(45);}
 assert((await state(sequence)).combo===5&&(await state(sequence)).effects.bursts.length===1,'未触发五连击里程碑');
 await sequence.clock.runFor(140);
 await sequence.screenshot({path:'artifacts/combo-milestone.png'});
 for(const id of expected[9].typicalOrder.slice(5,9)){await clickRibbon(sequence,id);await sequence.clock.runFor(900);}
 await clickRibbon(sequence,expected[9].typicalOrder[9]);
 assert((await state(sequence)).combo===10,'未触发十连击');await sequence.clock.runFor(220);
 await checkFooter(sequence,5500,10,34500,true);
 await sequence.screenshot({path:'artifacts/clay-combo.png'});
 await sequence.close();sequence=undefined;
 // 图片下载不阻塞规则和第一帧；完成后接续同一局，失败也可清关。
 const delayed=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 delayed.on('pageerror',e=>errors.push(e.message));
 const held=[];await delayed.route('**/assets/clay/**',route=>{held.push(route);});
 await delayed.goto('http://127.0.0.1:5173',{waitUntil:'domcontentloaded'});
 await delayed.waitForFunction(()=>window.__game?.art.status==='loading');
 await clickRibbon(delayed,(await state(delayed)).available[0]);assert((await state(delayed)).score===100,'资源下载阻塞玩法');
 await delayed.screenshot({path:'artifacts/clay-loading.png'});
 await Promise.all(held.map(route=>route.continue()));await delayed.unroute('**/assets/clay/**');
 await delayed.waitForFunction(()=>window.__game.art.status==='ready');assert((await state(delayed)).score===100,'资源接入重置了游戏');await delayed.close();
 const fallback=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});fallback.on('pageerror',e=>errors.push(e.message));
 await fallback.route('**/assets/clay/**',route=>route.abort());await fallback.goto('http://127.0.0.1:5173');
 await fallback.waitForFunction(()=>window.__game.art.status==='failed');await fallback.screenshot({path:'artifacts/clay-fallback.png'});
 await clear(fallback);await fallback.locator('#next').click();assert((await state(fallback)).level===2,'资源失败结算无法继续');await fallback.close();
 const video=page.video();await context.close();context=undefined;renameSync(await video.path(),'artifacts/roll.webm');
 assert(!errors.length,errors.join('\n'));
 writeFileSync('artifacts/browser-result.json',JSON.stringify({assetDelayChecked:true,assetFailureChecked:true,chrome:'/usr/bin/google-chrome',mobile:'390x844',desktop:'1280x900',cleared,totalAcrossNextChecked:true,recordsSurviveReload:true,replayDoesNotInflateTotal:true,comboHistoryChecked:true,comboScreenshot:{score:5500,combo:10,total:34500,canvasTextChecked:true},soundButtonChecked:{mobile:true,desktop:true,reloadPersists:true,minHitHeight:44},tapChecked:true,mouseTapChecked:true,blankPreservesCombo:true,blockedBreaksCombo:true,coveredTapRejected:true,pathBlockedTapRejected:true,baselineUrlChecked:true,burstChecks,desktopTenthCleared:true,rollSequenceFrames:12,concurrentRolls:3,video:'artifacts/roll.webm',pageErrors:errors},null,2));
 console.log('新版与基线各 10 关手机真实触摸清空，桌面第 10 关、反馈、分支释放和斜向并行卷起连续帧验收通过');
}finally{
 await sequence?.close();await context?.close();await browser.close();
}
