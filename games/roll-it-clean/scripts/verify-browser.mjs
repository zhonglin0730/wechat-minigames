import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { writeFileSync,mkdirSync } from 'node:fs';
const bundle=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';export * from './src/core/levels';export * from './src/core/metrics';export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,paperPolygon,hitRibbon,visibleEndPoint,levels,measureLevel,stageUnit}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const metrics=levels.map(measureLevel),perfectTotal=levels.reduce((sum,l)=>sum+100*l.ribbons.length*(l.ribbons.length+1)/2,0),errors=[],cleared={current:[],baseline:[]};
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const state=p=>p.evaluate(()=>window.__game);
const assert=(ok,message)=>{if(!ok)throw Error(message);};
// 数据任务复跑全流程时可关闭截图；默认仍保留既有视觉验收产物。
const outputDirectory=process.env.ROLL_IT_CLEAN_BROWSER_OUT??'artifacts';
const captureScreenshots=process.env.ROLL_IT_CLEAN_SCREENSHOTS!=='0';
const screenshot=(p,name)=>captureScreenshots?p.screenshot({path:`${outputDirectory}/${name}.png`}):Promise.resolve();
async function control(p,id){await p.locator(`#${id}`).tap();}
async function ready(p){await p.waitForFunction(()=>window.__game?.art.status==='ready');}
// 读逻辑状态不依赖Canvas是否产出下一动画帧；无截图的headless流程也要持续检查。
async function screen(p,name){try{await p.bringToFront();await p.waitForFunction(name=>window.__game.screen===name,name,{polling:50});}catch(error){
 const directory=process.env.ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS??'artifacts/commercial/P1-04';mkdirSync(directory,{recursive:true});
 writeFileSync(`${directory}/browser-screen-timeout.json`,JSON.stringify({url:p.url(),expected:name,visibility:await p.evaluate(()=>document.visibilityState),state:await state(p)},null,2));throw error;
}}
function captureText(){
 window.__pointerUps=[];document.addEventListener('pointerup',()=>window.__pointerUps.push(performance.now()),true);
 const fill=CanvasRenderingContext2D.prototype.fillText,clear=CanvasRenderingContext2D.prototype.clearRect;
 window.__canvasText=[];window.__canvasLabels=[];window.__canvasImages=[];
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game'){window.__canvasText=[];window.__canvasLabels=[];window.__canvasImages=[];}return clear.apply(this,args);};
 CanvasRenderingContext2D.prototype.fillText=function(...args){
  if(this.canvas.id==='game'){const dpr=this.canvas.width/this.canvas.clientWidth,t=this.getTransform(),m=this.measureText(String(args[0]));window.__canvasText.push(String(args[0]));window.__canvasLabels.push({text:String(args[0]),font:this.font,color:this.fillStyle,x:(t.a*args[1]+t.c*args[2]+t.e)/dpr,y:(t.b*args[1]+t.d*args[2]+t.f)/dpr,fontPx:parseFloat(this.font.replace('bold ',''))*t.a/dpr,ascent:m.actualBoundingBoxAscent*t.d/dpr,descent:m.actualBoundingBoxDescent*t.d/dpr});}
  return fill.apply(this,args);
 };
 const draw=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(...args){if(this.canvas.id==='game'){const dpr=this.canvas.width/this.canvas.clientWidth,t=this.getTransform(),rect=args.slice(-4),key=String(args[0].src??'').split('/').pop();window.__canvasImages.push({key,x:(t.a*rect[0]+t.c*rect[1]+t.e)/dpr,y:(t.b*rect[0]+t.d*rect[1]+t.f)/dpr,w:rect[2]*t.a/dpr,h:rect[3]*t.d/dpr});}return draw.apply(this,args);};
}
async function drawn(p,labels){await p.waitForFunction(labels=>labels.every(text=>window.__canvasText.includes(text)),labels);}
function visiblePoint(s,id){return visibleEndPoint(s.ribbons,new Set(s.removed),id);}
async function tap(p,x,y,mouse=false){const {b,s}=await p.evaluate(()=>{const r=document.querySelector('#game').getBoundingClientRect();return {b:{x:r.x,y:r.y},s:window.__game};}),l=s.layout;const px=b.x+l.boardX+x*l.boardScale,py=b.y+l.boardY+y*l.boardScale;if(mouse)await p.mouse.click(px,py);else await p.touchscreen.tap(px,py);}
async function ribbon(p,id,mouse=false){const s=await state(p),point=visiblePoint(s,id);await tap(p,point.x,point.y,mouse);return state(p);}
async function clear(p,order){let s=await state(p),step=0;while(s.removed.length<s.ribbons.length){const id=order?order[step++]:s.available[0];s=await ribbon(p,id);assert(s.removed.includes(id),`触摸未移除 ${id}`);}await screen(p,'win');}
async function choose(p,n){await control(p,'levels');await control(p,`level-${n}`);}
const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
await context.addInitScript(captureText);
mkdirSync(outputDirectory,{recursive:true});
let level10State;
const review={};
function contrast(a,b){const light=c=>{const rgb=c.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};const x=light(a),y=light(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
async function labels(p){return p.evaluate(()=>window.__canvasLabels);}
async function checkHud(p,viewport){
 await drawn(p,['本关分','连击','总分']);const s=await state(p),texts=await labels(p);
 const background=await p.evaluate(()=>{const c=document.querySelector('#game'),d=c.width/c.clientWidth;return Array.from(c.getContext('2d').getImageData(Math.round(4*d),Math.round(30*d),1,1).data).slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');});
 assert(background==='fff0d6','HUD 文字下方不是不透明浅底');
 const fields=texts.filter(t=>['本关分','连击','总分',`第 ${s.level} 关`].includes(t.text));
 assert(fields.length===4,'HUD 标签缺失');for(const t of fields){assert(contrast(t.color,background)>=7,'HUD 对比度不足');if(!t.text.startsWith('第'))assert(t.fontPx>=14,'HUD 标签过小');assert(t.y+t.descent<s.viewport.board.y*s.viewport.unit,'HUD 与纸带区重叠');}
 review[viewport+'Hud']={background:'#'+background,labels:fields.map(t=>({...t,contrast:Number(contrast(t.color,background).toFixed(2))}))};
}
try{
 await page.goto('http://127.0.0.1:5173');await ready(page);await screen(page,'home');await drawn(page,['总分 0']);await screenshot(page,'product-home');
 const home=await state(page),homeImages=await page.evaluate(()=>window.__canvasImages),title=homeImages.find(i=>i.key==='title.png'),homeStatus=(await labels(page)).find(t=>t.text.includes('精选尚未完成')),panel=home.viewport.homePanel,u=home.viewport.unit;
 assert(homeStatus,'首页缺题日与精选完成状态');const topGap=title.y-panel.y*u,bottomGap=(panel.y+panel.h)*u-homeStatus.y-homeStatus.descent;
 assert(Math.abs(topGap-bottomGap)<2,'首页内容没有按整体包围盒居中');review.home={topGapPx:topGap,bottomGapPx:bottomGap,centerErrorPx:Math.abs(topGap-bottomGap)/2,previousOffsetPx:(home.viewport.homeCenter-(home.viewport.top+home.viewport.height-home.viewport.bottom)/2)*u};
 await control(page,'levels');assert(await page.locator('#level-2').isDisabled(),'第二关应锁定');await screenshot(page,'product-levels-locked');await control(page,'back');
 await control(page,'settings');await control(page,'sound');await drawn(page,['声音关']);assert(!(await state(page)).soundEnabled,'声音未关闭');await control(page,'close');
 await page.reload();await ready(page);assert(!(await state(page)).soundEnabled,'设置刷新丢失');await control(page,'settings');await control(page,'sound');await control(page,'close');
 await control(page,'start');assert((await state(page)).tutorial,'首次教学未出现');await page.waitForTimeout(100);await drawn(page,['点一下最上面那条，把它卷走','跳过教学']);await screenshot(page,'product-tutorial');await checkHud(page,'mobile');
 const tutorial=await state(page),guide=(await labels(page)).find(t=>t.text==='点一下最上面那条，把它卷走'),skipBox=await page.locator('#skip').boundingBox(),skipControl= tutorial.controls.find(c=>c.id==='skip'),tutorialImages=await page.evaluate(()=>window.__canvasImages);
 const pill=tutorialImages.find(i=>i.key==='pill.png'&&Math.abs(i.x-skipControl.x*tutorial.viewport.unit)<1&&Math.abs(i.y-skipControl.y*tutorial.viewport.unit)<1);
 const paperTop=Math.min(...tutorial.ribbons.flatMap(paperPolygon).map(p=>tutorial.layout.boardY+p.y*tutorial.layout.boardScale));
 assert(pill&&skipBox.height>=44&&skipBox.width>=100,'跳过教学缺可见底板或触区太小');assert(guide.fontPx>=14&&guide.y+guide.descent<paperTop-12,'教学短句遮挡纸带');
 review.tutorial={text:guide.text,fontPx:guide.fontPx,paperGapPx:paperTop-guide.y-guide.descent,skipButton:{...skipBox,visiblePlaque:true}};
 // 首次引导不拦输入，真实点完第1关。
 await clear(page,metrics[0].typicalOrder);assert((await state(page)).total===600,'第一关积分错误');
 await control(page,'levels');assert(await page.locator('#level-3').isDisabled(),'第三关提前解锁');assert((await page.locator('#level-1').textContent()).includes('600'),'选关未显示纪录');
 await control(page,'level-2');await control(page,'pause');await screenshot(page,'product-pause');const paused=await state(page);await page.waitForTimeout(100);assert((await state(page)).score===paused.score,'暂停状态丢失');await control(page,'sound');await control(page,'resume');
 await control(page,'pause');await control(page,'restart');assert((await state(page)).score===0,'重来未重置');
 for(let n=2;n<=levels.length;n++){
  if(n>2)await control(page,'next');
  if((await state(page)).screen==='rule'){await screenshot(page,'diff-rule');await control(page,'understood');}
  if([15,20].includes(n)){await drawn(page,[`第 ${n} 关`,'还能卷错 3 次']);await screenshot(page,`diff-level-${n}`);}
  let s=await state(page);assert(s.level===n,'下一关流程错误');
  if(n===10){level10State=s;await drawn(page,['本关分','总分','34500','0 / 13']);await screenshot(page,'product-level-10');await checkHud(page,'mobileLevel10');
   const progress=(await labels(page)).find(t=>t.text==='0 / 13'),footerImages=(await page.evaluate(()=>window.__canvasImages)).filter(i=>['orange.png','black.png'].includes(i.key)),boardBottom=(s.viewport.board.y+s.viewport.board.h)*s.viewport.unit;
   assert(progress.fontPx>=16&&contrast(progress.color,'fff0d6')>=7,'底部进度太小或太淡');assert(footerImages.length===1&&footerImages[0].key===`${s.companionCat}.png`&&s.displayedCats.length===1,'关内必须仅显示当前陪伴猫');for(const cat of footerImages){assert(cat.h>=40,'猫仍小得像图标');assert(cat.y>boardBottom&&cat.y+cat.h<=844-8,'猫侵入游戏区或安全区');}
   review.footer={progress:{...progress,contrast:Number(contrast(progress.color,'fff0d6').toFixed(2))},cats:footerImages,boardBottomPx:boardBottom};}
  const m=metrics[n-1];
  for(let step=0;step<m.typicalOrder.length;step++){
   s=await ribbon(page,m.typicalOrder[step]);assert(s.removed.includes(m.typicalOrder[step]),`第${n}关真实触摸失败`);
   assert(s.score===100*(step+1)*(step+2)/2&&s.combo===step+1,'连击得分错误');assert(s.available.length===m.typicalCurve[step+1],'解锁曲线错误');
   if(n===10&&step===4){await page.waitForTimeout(120);await drawn(page,['连击 ×5   +500']);await screenshot(page,'product-combo');const text=(await labels(page)).find(t=>t.text==='连击 ×5   +500');assert(text.y-text.ascent>(s.viewport.board.y+s.viewport.board.h)*s.viewport.unit,'连击仍遮挡纸带');review.combo={x:text.x,y:text.y,fontPx:text.fontPx,durationMs:850,outsideBoard:true};}
   if(n===10&&step===5){assert(s.removed.includes(m.typicalOrder[step]),'连击提示期间无法点击下一条');await page.waitForTimeout(900);await drawn(page,['6 / 13']);assert(!(await labels(page)).some(t=>t.text.startsWith('连击 ×6 ')),'连击提示未及时消失');review.combo.nextTapDuringFeedbackRemoved=true;review.combo.hiddenAfter900ms=true;}
   if(n===10)await page.waitForTimeout(75);
  }
  await screen(page,'win');if(n===10){assert(s.total===43600,'总分错误');await drawn(page,['新纪录 +9100']);const record=(await labels(page)).find(t=>t.text==='新纪录 +9100');assert(Math.abs(record.x-195)<1,'新纪录没有居中');review.winRecord=record;await screenshot(page,'product-win');}
  cleared.current.push(n);
 }
 cleared.current.unshift(1);
 await control(page,'next');await screen(page,'end');await screenshot(page,'product-end');await drawn(page,[`总分 ${perfectTotal}`]);
 await control(page,'levels');await screenshot(page,'product-levels');await screenshot(page,'diff-levels-select');assert(await page.locator('#level-10').isEnabled(),'第十关未解锁');await control(page,'back');await screen(page,'end');await control(page,'home');
 await page.reload();await ready(page);assert((await state(page)).total===perfectTotal,'纪录刷新丢失');await control(page,'start');assert((await state(page)).level===20,'继续进度错误');assert(!(await state(page)).tutorial,'教学重复出现');
 await control(page,'pause');await control(page,'home');await choose(page,12);
 // 第12关真实触摸：首败恢复2次→清空；连续失败重来仍为3次。
 async function blockedTarget(){const s=await state(page);for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{visiblePoint(s,r.id);return r.id;}catch{}}throw Error('找不到可见受阻目标');}
 async function failTwelve(){for(let i=0;i<3;i++){await page.waitForTimeout(450);await ribbon(page,await blockedTarget());}await screen(page,'failure');}
 await ribbon(page,(await state(page)).available[0]);await page.waitForTimeout(900);const beforeFailure=await state(page);
 // 先计算坐标，连续实触；两次触摸之间不夹多轮布局查询，否则自动化本身可能超过400ms。
 const blockedId=await blockedTarget(),blockedState=await state(page),blockedPoint=visiblePoint(blockedState,blockedId),blockedBox=await page.locator('#game').boundingBox();
 const blockedX=blockedBox.x+blockedState.layout.boardX+blockedPoint.x*blockedState.layout.boardScale,blockedY=blockedBox.y+blockedState.layout.boardY+blockedPoint.y*blockedState.layout.boardScale;
 await page.touchscreen.tap(blockedX,blockedY);const once=await state(page);await page.touchscreen.tap(blockedX,blockedY);
 const repeatTimes=await page.evaluate(()=>window.__pointerUps.slice(-2));assert(repeatTimes[1]-repeatTimes[0]<400,'合并验收两次真实抬起间隔超过400ms');
 assert((await state(page)).mistakes.remaining===once.mistakes.remaining,'400ms连点重复扣次数');
 for(let i=0;i<2;i++){await page.waitForTimeout(450);await ribbon(page,await blockedTarget());}await screen(page,'failure');
 await drawn(page,['歇一下，再试试','免费重来','继续卷']);await screenshot(page,'diff-fail');const failure=await state(page);
 assert(failure.combo===0&&failure.score===beforeFailure.score&&failure.removed.length===beforeFailure.removed.length,'失败未保留现场');
 await control(page,'free-continue');const continued=await state(page);assert(continued.mistakes.remaining===2&&continued.mistakes.continueUsed&&continued.available.includes(continued.continueHint)&&continued.combo===0,'恢复/合法高亮错误');
 await drawn(page,['还能卷错 2 次']);await page.waitForTimeout(80);await screenshot(page,'diff-continue');await clear(page);
 assert((await state(page)).mistakes.stars===1,'续玩通关应为1星');await control(page,'replay');await failTwelve();assert(!(await page.locator('#free-continue').count()),'首败资格重复');await control(page,'restart');
 assert((await state(page)).removed.length===0&&(await state(page)).score===0&&(await state(page)).mistakes.remaining===3,'免费重来未清局');
 await failTwelve();await control(page,'restart');await screen(page,'playing');assert((await state(page)).mistakes.remaining===3,'两败后错误启用无限辅助');await clear(page);
 await control(page,'levels');await control(page,'level-1');
 // 鼠标单击、空白保连击与受压条断连击。
 await ribbon(page,'side',true);let s=await state(page);assert(s.score===100,'鼠标单击失败');const b=await page.locator('#game').boundingBox();await page.touchscreen.tap(b.x+12,b.y+s.viewport.board.y*s.viewport.unit+5);assert((await state(page)).combo===1,'空白断连击');await ribbon(page,'base');assert((await state(page)).combo===0,'受压未断连击');
 await control(page,'pause');await control(page,'restart');assert(!(await state(page)).tutorial,'重玩出现教学');await clear(page,metrics[0].typicalOrder);assert((await state(page)).delta===0&&(await state(page)).total===perfectTotal,'同分重玩刷分');
 await control(page,'levels');await control(page,'level-10');await page.setViewportSize({width:1280,height:900});await page.waitForTimeout(100);await screenshot(page,'product-desktop');await checkHud(page,'desktop');await clear(page,metrics[9].typicalOrder);await control(page,'replay');assert((await state(page)).level===10,'重玩入口错误');
 await page.setViewportSize({width:390,height:844});
 // 保留基线规则与真实点按全关验收，顺序解锁。
 await page.goto('http://127.0.0.1:5173/?levels=baseline');await ready(page);await control(page,'start');
 for(let n=1;n<=10;n++){
  if(n>1)await control(page,'next');
  if((await state(page)).screen==='rule')await control(page,'understood');
  if(n===2){const s=await ribbon(page,'a');assert(!s.removed.length&&s.feedback.path==='a'&&s.feedback.highlighted.includes('gate'),'完整出口反馈错误');}
  await clear(page);cleared.baseline.push(n);
 }
 // 新用户跳过教学也写入存档，刷新不重复。
 const skip=await context.newPage();await skip.goto('http://127.0.0.1:5173/?levels=baseline');await skip.evaluate(()=>localStorage.clear());await skip.reload();await ready(skip);await control(skip,'start');await control(skip,'skip');assert(!(await state(skip)).tutorial,'跳过失败');await skip.reload();await ready(skip);await control(skip,'start');assert(!(await state(skip)).tutorial,'跳过后刷新重复');await skip.close();
 // 下载延迟、全失败均不中断完整流程。
 for(const failure of [false,true]){
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.bringToFront();p.on('pageerror',e=>errors.push(e.message));const held=[];
  await p.route('**/assets/clay/**',route=>{if(failure)route.abort();else held.push(route);});await p.goto('http://127.0.0.1:5173',{waitUntil:'domcontentloaded'});await control(p,'start');await ribbon(p,(await state(p)).available[0]);assert((await state(p)).score===100,'资源阻塞规则');
  if(!failure){await Promise.all(held.map(r=>r.continue()));await p.unroute('**/assets/clay/**');await ready(p);assert((await state(p)).score===100,'资源就绪重置游戏');}
  await clear(p);await control(p,'next');assert((await state(p)).level===2,'资源失败后不能下一关');await p.close();
 }
 assert(!errors.length,errors.join('\n'));
 const average=levels[9].ribbons.reduce((sum,r)=>sum+r.width,0)/levels[9].ribbons.length;
 const oldUnit=stageUnit(366,648),oldGame=620*.85*oldUnit,newGame=level10State.viewport.board.h*level10State.viewport.unit;
 const proportions={method:'390×844 CSS 像素；以不重叠的纵向分配区域统计，装饰含其预留边距，安全区单列；不是纸面实色像素面积',before:{hudPx:180,gamePx:oldGame,decorationPx:648-oldGame,safePx:16,averageRibbonPx:average*.85*oldUnit},after:{hudPx:level10State.viewport.board.y*level10State.viewport.unit-8,gamePx:newGame,decorationPx:844-16-newGame-(level10State.viewport.board.y*level10State.viewport.unit-8),safePx:16,averageRibbonPx:average*level10State.layout.boardScale}};
 for(const row of [proportions.before,proportions.after])for(const name of ['hud','game','decoration','safe'])row[name+'Percent']=Number((row[name+'Px']/844*100).toFixed(2));
 writeFileSync(`${outputDirectory}/product-self-review.json`,JSON.stringify(review,null,2));
 writeFileSync(`${outputDirectory}/product-proportions.json`,JSON.stringify(proportions,null,2));
 writeFileSync(`${outputDirectory}/browser-result.json`,JSON.stringify({chrome:'/usr/bin/google-chrome',mobile:'390×844，真实触摸事件',desktop:'1280×900',cleared,difficulty:{all20Touched:true,firstFailureLevel:12,firstFreeContinueCleared:true,repeatedFailureRestart:true,twoFailuresKeepThreeChances:true,blockedMergeChecked:true,perfectTotal},homeTutorialWinLevelsEnd:true,sequentialUnlock:true,skippedTutorialPersists:true,settingsPersist:true,resumeRestartHome:true,recordsSurviveReload:true,replayDoesNotInflateTotal:true,canvasTextChecked:true,selfReview:review,mouseTapChecked:true,blankPreservesCombo:true,blockedBreaksCombo:true,pathBlockedTapRejected:true,assetDelayChecked:true,assetFailureChecked:true,baselineUrlChecked:true,pageErrors:errors,proportions},null,2));
 console.log('首页→教学→首通→选关→顺序解锁20关→完结、基线10关、桌面、存档与兜底验收通过');
}catch(error){
 const directory=process.env.ROLL_IT_CLEAN_BROWSER_DIAGNOSTICS??'artifacts/commercial/P1-04';
 mkdirSync(directory,{recursive:true});
 writeFileSync(`${directory}/browser-regression-failure.json`,JSON.stringify(await state(page),null,2));
 if(captureScreenshots)await page.screenshot({path:`${directory}/browser-regression-failure.png`});
 throw error;
}finally{await context.close();await browser.close();}
