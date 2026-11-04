// P1-02：真实触摸/CDP拖动；状态钩子只读，兼容事件另行记录为合成探针。
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
const directory='artifacts/commercial/P1-02';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const bundle=await build({stdin:{contents:"export * from './src/core/game';export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,pickRibbon,blockers}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5175','--strictPort'],{stdio:['ignore','pipe','pipe']});
let output='',browser,context,page;
const cases=[],errors=[];
try{
 await new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error(`Vite启动超时：${output}`)),10000);
  server.once('error',error=>{clearTimeout(timeout);reject(error);});server.once('exit',code=>{clearTimeout(timeout);reject(Error(`Vite退出 ${code}：${output}`));});
  server.stderr.on('data',data=>output+=data);server.stdout.on('data',data=>{output+=data;if(output.includes('http://127.0.0.1:5175/')){clearTimeout(timeout);resolve();}});
 });
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,recordVideo:{dir:`${directory}/video`,size:{width:390,height:844}}});
 await context.addInitScript(()=>{
  window.__inputEvents=[];const pending=new WeakMap(),types=['pointerdown','pointermove','pointerup','pointercancel','click','mousedown','mouseup'];
  const snapshot=()=>{const s=window.__game;return s?{screen:s.screen,score:s.score,combo:s.combo,removed:s.removed,errors:s.mistakes.errors,remaining:s.mistakes.remaining,continueUsed:s.mistakes.continueUsed,gestures:s.gestures}:null;};
  for(const type of types)document.addEventListener(type,e=>{
   const row={type,target:e.target.id,pointerId:e.pointerId,pointerType:e.pointerType,x:e.clientX,y:e.clientY,detail:e.detail,trusted:e.isTrusted,before:snapshot()};window.__inputEvents.push(row);
   pending.set(e,row);
  },true);
  // 微任务可能在两个DOM监听器之间执行；在应用监听器之后同步记录，才能得到真正的after。
  document.addEventListener('DOMContentLoaded',()=>{const root=document.querySelector('#app');for(const type of types)root.addEventListener(type,e=>{const row=pending.get(e);if(row){row.after=snapshot();row.prevented=e.defaultPrevented;}});});
 });
 page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const cdp=await context.newCDPSession(page),state=()=>page.evaluate(()=>window.__game),control=id=>page.locator(`#${id}`).tap();
 const screen=name=>page.waitForFunction(name=>window.__game.screen===name,name);
 const picture=async name=>{await page.waitForTimeout(60);await page.screenshot({path:`${directory}/${name}.png`});};
 const rules=s=>({score:s.score,combo:s.combo,maxCombo:s.maxCombo,errors:s.mistakes.errors,remaining:s.mistakes.remaining,removed:s.removed,continueUsed:s.mistakes.continueUsed,screen:s.screen});
 const unchanged=(before,after,label)=>assert(JSON.stringify(rules(before))===JSON.stringify(rules(after)),`${label}改变了规则：${JSON.stringify(rules(after))}`);
 function candidates(s,id){const r=s.ribbons.find(r=>r.id===id),points=[];for(const u of [.5,.3,.7,.1,.9,.2,.4,.6,.8])for(const v of [.5,.25,.75]){const p=paperPoint(r,r.length*u,r.width*v),hit=pickRibbon(s.ribbons,new Set(s.removed),p.x,p.y,44/s.layout.boardScale);if(hit?.confirmed&&hit.ribbon.id===id)points.push(p);}return points;}
 async function css(s,p){const box=await page.locator('#game').boundingBox();return {x:box.x+s.layout.boardX+p.x*s.layout.boardScale,y:box.y+s.layout.boardY+p.y*s.layout.boardScale};}
 async function touchAt(p){await page.touchscreen.tap(p.x,p.y);return state();}
 async function ribbon(id){const s=await state(),p=candidates(s,id)[0];assert(p,`没有可见纸面 ${id}`);return touchAt(await css(s,p));}
 async function raw(type,p){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,x:p.x,y:p.y}]:[]});await page.waitForTimeout(20);}
 async function clear(){let s=await state();while(s.removed.length<s.ribbons.length){const id=s.available[0];s=await ribbon(id);assert(s.removed.includes(id),`未移除${id}`);}await screen('win');}
 await page.goto('http://127.0.0.1:5175/');await page.waitForFunction(()=>window.__game?.art.status==='ready');await control('start');
 // 第一关：先证明按下不执行，7px释放确认，随后在已有连击下验证取消无副作用。
 let s=await state(),p=await css(s,candidates(s,s.available[0])[0]),before=s;
 await raw('touchStart',p);unchanged(before,await state(),'仅按下');await picture('press-not-committed');
 await raw('touchMove',{x:p.x+7,y:p.y});await raw('touchEnd');s=await state();assert(s.score===100&&s.combo===1,'7px移动未按点击确认');cases.push({name:'按下不执行，7px抬起确认',before:rules(before),after:rules(s),gesture:s.gestures.last});
 before=s;const box=await page.locator('#game').boundingBox();await touchAt({x:box.x+6,y:box.y+s.viewport.board.y*s.viewport.unit+3});unchanged(before,await state(),'空白');cases.push({name:'空白保持分数连击机会',after:rules(await state())});
 s=await state();p=await css(s,candidates(s,s.available[0])[0]);before=s;
 await raw('touchStart',p);await raw('touchMove',{x:p.x+6,y:p.y});await raw('touchMove',p);await raw('touchEnd');s=await state();unchanged(before,s,'往返12px拖动');assert(s.gestures.last.reason==='drag','往返拖动未取消');cases.push({name:'累计12px返回原点仍取消',before:rules(before),after:rules(s),gesture:s.gestures.last});await picture('drag-cancelled');
 await raw('touchStart',p);await raw('touchCancel');unchanged(before,await state(),'touchCancel');cases.push({name:'touchCancel不提交',after:rules(await state())});
 const pause=await page.locator('#pause').boundingBox(),buttonPoint={x:pause.x+pause.width/2,y:pause.y+pause.height/2};await raw('touchStart',buttonPoint);await raw('touchMove',{x:buttonPoint.x+9,y:buttonPoint.y});await raw('touchEnd');unchanged(before,await state(),'按钮拖动');
 for(let n=1;n<=3;n++){await clear();await control('next');}await screen('rule');await control('understood');
 // A08：在真实第4关寻找顶条移除后、同坐标仍有受阻下层的点，不改关卡或运行状态。
 s=await state();let residual;
 for(const id of s.available){for(const candidate of candidates(s,id)){const next=new Set([...s.removed,id]),below=pickRibbon(s.ribbons,next,candidate.x,candidate.y);if(below?.confirmed&&blockers({id:s.level,ribbons:s.ribbons},below.ribbon.id,next).length){residual={id,point:candidate,below:below.ribbon.id};break;}}if(residual)break;}
 assert(residual,'第4关未找到A08真实交界');p=await css(s,residual.point);await touchAt(p);before=await state();await touchAt(p);s=await state();unchanged(before,s,'A08残影重击');assert(s.gestures.last.reason==='unconfirmed','A08未完整取消');cases.push({name:'A08真实残影重击取消',target:residual,before:rules(before),after:rules(s)});await picture('A08-afterimage');
 await page.waitForTimeout(900);
 // A07：已形成连击后，点真实受阻带的扩展区，必须整次取消。
 s=await state();let expanded;
 for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){for(const u of [.5,.3,.7,.1,.9])for(const offset of [-5,-8,r.width+5,r.width+8]){const candidate=paperPoint(r,r.length*u,offset),hit=pickRibbon(s.ribbons,new Set(s.removed),candidate.x,candidate.y,44/s.layout.boardScale);if(hit&&!hit.confirmed){expanded=candidate;break;}}if(expanded)break;}
 assert(expanded,'未找到A07扩展命中');before=s;await touchAt(await css(s,expanded));s=await state();unchanged(before,s,'A07扩展歧义');assert(s.gestures.last.reason==='unconfirmed','A07未取消');cases.push({name:'A07真实扩展命中取消',before:rules(before),after:rules(s)});await picture('A07-unconfirmed');
 // 使用将来“继续卷”按钮内部的真实受阻纸面，第三错必须只弹面板。
 s=await state();const center=(s.viewport.top+s.viewport.height-s.viewport.bottom)/2,collisionBox={x:64*s.viewport.unit,y:(center+20)*s.viewport.unit,w:232*s.viewport.unit,h:56*s.viewport.unit};let collision;
 for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){for(const candidate of candidates(s,r.id)){const q=await css(s,candidate);if(q.x-box.x>collisionBox.x+2&&q.x-box.x<collisionBox.x+collisionBox.w-2&&q.y-box.y>collisionBox.y+2&&q.y-box.y<collisionBox.y+collisionBox.h-2){collision={id:r.id,point:q};break;}}if(collision)break;}
 assert(collision,'未找到失败按钮内的真实受阻点');
 for(const remaining of [2,1]){await touchAt(collision.point);s=await state();assert(s.mistakes.remaining===remaining,'第4关前两次扣机会错误');await page.waitForTimeout(450);}
 before=await state();await raw('touchStart',collision.point);unchanged(before,await state(),'第三错仅按下');await picture('third-error-held');await raw('touchEnd');await screen('failure');await page.waitForTimeout(150);
 const failed=await state(),continueBox=await page.locator('#free-continue').boundingBox();
 assert(collision.point.x>continueBox.x&&collision.point.x<continueBox.x+continueBox.width&&collision.point.y>continueBox.y&&collision.point.y<continueBox.y+continueBox.height,'回归坐标没有落在新按钮内');
 assert(failed.mistakes.errors===3&&failed.mistakes.remaining===0&&!failed.mistakes.continueUsed,'真实兼容click误触了失败按钮');await picture('failure-panel-safe');
 // 旧指针重复up和旧式合成mouse/click均不能新建手势或激活新按钮。
 const pointerId=(await page.evaluate(()=>window.__inputEvents)).filter(e=>e.type==='pointerup').at(-1).pointerId;
 await page.evaluate(({pointerId,p})=>{
  const root=document.querySelector('#app'),button=document.querySelector('#free-continue');
  for(let i=0;i<10;i++)root.dispatchEvent(new PointerEvent('pointerup',{pointerId,pointerType:'touch',clientX:p.x,clientY:p.y,bubbles:true,cancelable:true}));
  for(const type of ['mousedown','mouseup','click'])button.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,detail:1,clientX:p.x,clientY:p.y}));
  button.click();
 },{pointerId,p:collision.point});
 s=await state();unchanged(failed,s,'兼容事件/重复up');assert(s.gestures.submissions===failed.gestures.submissions,'重复up再次提交');cases.push({name:'第三错位于新按钮内部：真实兼容click及合成mouse/重复up均无误触',point:collision.point,newButton:continueBox,after:rules(s),gesture:s.gestures.last,submissions:s.gestures.submissions});await picture('failure-after-compat');
 await control('free-continue');s=await state();assert(s.screen==='playing'&&s.mistakes.continueUsed&&s.mistakes.remaining===2&&s.combo===0,'独立的新手势无法立即续玩');cases.push({name:'独立新手势可正常续玩，无全局锁',after:rules(s)});await picture('legitimate-continue');
 await clear();await picture('completed');
 // 320宽仍按CSS像素判断，不把8px随纸带/舞台缩放。
 await page.setViewportSize({width:320,height:844});await control('replay');s=await state();p=await css(s,candidates(s,s.available[0])[0]);
 await raw('touchStart',p);await raw('touchMove',{x:p.x+7.9,y:p.y});await raw('touchEnd');s=await state();assert(s.score===100&&s.combo===1,'320宽7.9px未确认');before=s;p=await css(s,candidates(s,s.available[0])[0]);
 await raw('touchStart',p);await raw('touchMove',{x:p.x+8.1,y:p.y});await raw('touchEnd');s=await state();unchanged(before,s,'320宽8.1px拖动');cases.push({name:'320宽7.9px确认、8.1px取消',after:rules(s),gesture:s.gestures.last});await picture('mobile-320-cancelled');
 // 另外检查桌面鼠标和键盘入口，兼容点击屏蔽不影响实际操作。
 await page.setViewportSize({width:1280,height:900});await page.locator('#pause').click();await screen('pause');await page.locator('#resume').focus();await page.keyboard.press('Enter');await screen('playing');await picture('desktop-keyboard');
 const inputs=await page.evaluate(()=>window.__inputEvents);
 assert(inputs.some(e=>e.type==='click'&&e.trusted&&e.detail===1),'未记录真实触摸生成的兼容click');
 assert(inputs.filter(e=>e.type==='pointerdown'&&e.pointerType==='touch').every(e=>e.trusted),'触摸事件不是可信输入');assert(!errors.length,errors.join('\n'));
 writeFileSync(`${directory}/input-log.json`,JSON.stringify(inputs,null,2));
 writeFileSync(`${directory}/browser-result.json`,JSON.stringify({chrome:'/usr/bin/google-chrome',mobile:'390×844，DPR2，真实touchscreen/CDP输入',desktop:'1280×900，鼠标和键盘',cases,pageErrors:errors,video:'gestures.webm',wechatRealDevice:false},null,2));
 const video=page.video();await context.close();context=undefined;await video.saveAs(`${directory}/gestures.webm`);await video.delete();
 console.log(`P1-02真实触摸通过：${cases.length}组检查，${inputs.length}条输入事件；第三错位于新失败按钮内部仍未误续玩，A07/A08、拖动取消及键盘/鼠标通过。`);
}catch(error){
 if(page){writeFileSync(`${directory}/browser-failure.json`,JSON.stringify(await page.evaluate(()=>window.__game),null,2));await page.screenshot({path:`${directory}/browser-failure.png`});writeFileSync(`${directory}/input-log-failure.json`,JSON.stringify(await page.evaluate(()=>window.__inputEvents),null,2));}
 throw error;
}finally{await context?.close();await browser?.close();server.kill();}
