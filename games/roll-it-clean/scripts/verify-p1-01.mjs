// P1-01：真实触摸输入；诊断钩子只读，不直接修改游戏状态或存档。
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const directory='artifacts/commercial/P1-01';
mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const bundle=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,hitRibbon}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5174','--strictPort'],{stdio:['ignore','pipe','pipe']});
let output='',browser;
try{
 await new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>reject(Error(`Vite启动超时：${output}`)),10000);
  server.once('error',error=>{clearTimeout(timeout);reject(error);});
  server.once('exit',code=>{clearTimeout(timeout);reject(Error(`Vite退出 ${code}：${output}`));});
  server.stderr.on('data',data=>output+=data);
  server.stdout.on('data',data=>{output+=data;if(output.includes('http://127.0.0.1:5174/')){clearTimeout(timeout);resolve();}});
 });
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await context.addInitScript(()=>{
  window.__p101Inputs=[];window.__p101Text=[];
  document.addEventListener('pointerdown',e=>window.__p101Inputs.push({target:e.target.id,type:e.pointerType,trusted:e.isTrusted}),true);
  const fill=CanvasRenderingContext2D.prototype.fillText,clear=CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game')window.__p101Text=[];return clear.apply(this,args);};
  CanvasRenderingContext2D.prototype.fillText=function(...args){if(this.canvas.id==='game')window.__p101Text.push(String(args[0]));return fill.apply(this,args);};
 });
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const state=()=>page.evaluate(()=>window.__game);
 const screen=name=>page.waitForFunction(name=>window.__game.screen===name,name);
 const control=id=>page.locator(`#${id}`).tap();
 const picture=async name=>{await page.waitForTimeout(80);await page.screenshot({path:`${directory}/${name}.png`});};
 function point(s,id,avoidFailureControls=false){const r=s.ribbons.find(r=>r.id===id);for(const u of [.5,.3,.7,.1,.9])for(const v of [.5,.25,.75]){
  const p=paperPoint(r,r.length*u,r.width*v),x=(s.layout.boardX+p.x*s.layout.boardScale)/s.viewport.unit,y=(s.layout.boardY+p.y*s.layout.boardScale)/s.viewport.unit,center=(s.viewport.top+s.viewport.height-s.viewport.bottom)/2;
  // P1-02尚未处理pointerdown后新面板接到兼容click：规则验收选面板按钮之外的真实纸面。
  if(avoidFailureControls&&x>=64&&x<=296&&y>=center+20&&y<=center+198)continue;
  if(hitRibbon(s.ribbons,new Set(s.removed),p.x,p.y)?.id===id)return p;
 }throw Error(`没有可见纸面 ${id}`);}
 async function ribbon(id,avoidFailureControls=false){const s=await state(),p=point(s,id,avoidFailureControls),box=await page.locator('#game').boundingBox();await page.touchscreen.tap(box.x+s.layout.boardX+p.x*s.layout.boardScale,box.y+s.layout.boardY+p.y*s.layout.boardScale);return state();}
 async function blocked(){const s=await state();for(const r of s.ribbons.filter(r=>!s.removed.includes(r.id)&&!s.available.includes(r.id))){try{point(s,r.id,true);}catch{continue;}return ribbon(r.id,true);}throw Error('没有可见受阻目标');}
 async function clear(){let s=await state();while(s.removed.length<s.ribbons.length){const id=s.available[0];s=await ribbon(id);assert(s.removed.includes(id),`没有卷走 ${id}`);}await screen('win');}
 const summary=s=>({level:s.level,screen:s.screen,score:s.score,combo:s.combo,maxCombo:s.maxCombo,removed:s.removed,mistakes:s.mistakes,controls:s.controls.map(c=>c.id),bests:s.progress.bests,continueHint:s.continueHint});
 await page.goto('http://127.0.0.1:5174/');
 await page.waitForFunction(()=>window.__game?.art.status==='ready');
 await control('start');
 for(let n=1;n<=3;n++){await clear();assert((await state()).mistakes.stars===3,`教学第${n}关零错星级错误`);await control('next');}
 assert((await state()).level===4&&(await state()).screen==='rule','第4关首次规则说明缺失');
 await control('understood');const start=await state();
 assert(start.mistakes.remaining===3,'第4关初始机会不是3');await picture('level-4-start');
 await ribbon(start.available[0]);await page.waitForTimeout(900);const progress=await state(),attempts=[];
 for(const remaining of [2,1,0]){await page.waitForTimeout(450);const s=await blocked();assert(s.mistakes.remaining===remaining,`第一次机会变化错误 ${remaining}：${JSON.stringify(summary(s))}`);attempts.push(summary(s));}
 await screen('failure');const firstFailure=await state();
 assert(firstFailure.mistakes.errors===3&&firstFailure.mistakes.stars===null,'第一次失败累计错误/星级错误');
 assert(firstFailure.score===progress.score&&JSON.stringify(firstFailure.removed)===JSON.stringify(progress.removed),'失败丢失现场或分数');
 assert(!firstFailure.progress.bests[4],'失败写入最佳成绩');await picture('failure-first');
 await control('free-continue');const continued=await state();
 assert(continued.screen==='playing'&&continued.mistakes.remaining===2&&continued.mistakes.continueUsed&&continued.mistakes.errors===3,'续玩不是恢复到2次');
 assert(continued.combo===0&&continued.score===progress.score&&JSON.stringify(continued.removed)===JSON.stringify(progress.removed),'续玩补连击或丢失进度');
 assert(continued.available.includes(continued.continueHint),'续玩高亮不是合法目标');await picture('continued');
 for(const remaining of [1,0]){await page.waitForTimeout(450);const s=await blocked();assert(s.mistakes.remaining===remaining,`续玩后机会变化错误 ${remaining}`);attempts.push(summary(s));}
 await screen('failure');const finalFailure=await state();
 assert(finalFailure.mistakes.errors===5&&finalFailure.mistakes.stars===null&&!finalFailure.mistakes.canContinue,'第二次失败规则错误');
 assert(await page.locator('#free-continue').count()===0,'第二次失败仍有续玩入口');
 assert(JSON.stringify(finalFailure.controls.map(c=>c.id))==='["restart","levels"]','第二次失败控件不正确');await picture('failure-final');
 await page.setViewportSize({width:1280,height:900});await picture('desktop-failure');
 await control('restart');const restarted=await state();
 assert(restarted.screen==='playing'&&restarted.mistakes.remaining===3&&restarted.mistakes.errors===0&&!restarted.mistakes.continueUsed&&!restarted.removed.length&&restarted.score===0,'重开没有清本局或仍有无限辅助');
 await page.setViewportSize({width:390,height:844});await picture('restart');await clear();
 const completed=await state();assert(completed.mistakes.stars===3,'新挑战零错未给3星');
 await page.waitForFunction(()=>window.__p101Text.includes('3 星'));await picture('result-three-stars');
 await page.setViewportSize({width:1280,height:900});await picture('desktop-result');
 const inputs=await page.evaluate(()=>window.__p101Inputs);
 assert(inputs.filter(e=>e.target==='game').every(e=>e.type==='touch'&&e.trusted),'纸带操作没有使用真实触摸事件');
 assert(!errors.length,errors.join('\n'));
 writeFileSync(`${directory}/browser-result.json`,JSON.stringify({chrome:'/usr/bin/google-chrome',mobile:'390×844',desktop:'1280×900',method:'Playwright touchscreen.tap，顺序清空1–3关解锁第4关；只读window.__game',start:summary(start),attempts,firstFailure:summary(firstFailure),continued:summary(continued),finalFailure:summary(finalFailure),restarted:summary(restarted),completed:summary(completed),inputs,pageErrors:errors,wechatRealDevice:'未做'},null,2));
 console.log(`P1-01浏览器通过：3→2→1→0失败→续玩2→1→0失败，无二次续玩；${inputs.filter(e=>e.target==='game').length}次真实纸带触摸，页面异常0。`);
 await context.close();
}finally{await browser?.close();server.kill();}
