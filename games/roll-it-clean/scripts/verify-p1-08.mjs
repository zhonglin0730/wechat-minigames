import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {spawn,spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync,copyFileSync,statSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const baselineDirectory='artifacts/commercial/P1-08',directory=process.env.ROLL_IT_CLEAN_P1_08_OUT??baselineDirectory;mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const output=(file,data)=>writeFileSync(`${directory}/${file}`,JSON.stringify(data,null,2)+'\n');
if(directory!==baselineDirectory)for(const name of ['before-states.json',... [1,3,6,10].map(id=>`level-${id}-before.png`)])copyFileSync(`${baselineDirectory}/${name}`,`${directory}/${name}`);
const before=process.argv.includes('--before'),preview=process.env.ROLL_IT_CLEAN_PREVIEW==='1',port=5180;
const bundle=await build({stdin:{contents:"export * from './src/core/geometry';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {paperPoint,pickRibbon,visibleEndPoint}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(preview?['preview']:[]),'--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','pipe','pipe']});
let browser,page,serverOutput='';const errors=[];
const seed={version:3,bests:{},currentLevel:1,unlockedLevel:20,tutorialDone:true,mistakeRuleSeen:true,soundEnabled:false};
async function fresh(options={}){const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,...options});await context.addInitScript(seed=>localStorage.setItem('roll-it-clean:save:v3',JSON.stringify(seed)),seed);const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));return {context,p};}
const state=p=>p.evaluate(()=>window.__game);
const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{polling:20});
async function open(p,id=1,fixture){await p.goto(`http://127.0.0.1:${port}/${fixture?'?fixture='+fixture:''}`);await wait(p,()=>window.__game?.art.status==='ready');if(fixture||id===1)await p.locator('#start').tap();else{await p.locator('#levels').tap();await p.locator(`#level-${id}`).tap();}await wait(p,()=>window.__game.screen==='playing');}
function point(s,id){const q=visibleEndPoint(s.ribbons,new Set(s.removed),id);return {x:s.layout.boardX+q.x*s.layout.boardScale,y:s.layout.boardY+q.y*s.layout.boardScale};}
async function tap(p,id){const q=point(await state(p),id);await p.touchscreen.tap(q.x,q.y);return state(p);}
async function capture(suffix){const states=[];for(const id of [1,3,6,10]){const {context,p}=await fresh();page=p;await open(p,id);await p.waitForTimeout(80);await p.screenshot({path:`${directory}/level-${id}-${suffix}.png`});states.push({id,ribbons:(await state(p)).ribbons});if(id===10){await p.setViewportSize({width:1280,height:900});await p.waitForTimeout(80);await p.screenshot({path:`${directory}/desktop-level-10-${suffix}.png`});}await context.close();}output(`${suffix}-states.json`,states);}
// 只在测试页安装：不进入运行时代码。确认手势从pointerup计时，检查实际Canvas像素。
function installProbe(){
 const raf=window.requestAnimationFrame.bind(window);window.__samples=[];window.__draws=[];window.__transitionFrames=[];let pending,expected,frame=0,labels=[];
 const clear=CanvasRenderingContext2D.prototype.clearRect,fillText=CanvasRenderingContext2D.prototype.fillText;
 const draw=CanvasRenderingContext2D.prototype.drawImage;let cachedImage;
 CanvasRenderingContext2D.prototype.drawImage=function(image,...args){if(this.canvas.id==='game'&&image instanceof HTMLCanvasElement&&cachedImage!==image){cachedImage=image;window.__matSurface={width:image.width,height:image.height,rgbaBytes:image.width*image.height*4};}return draw.call(this,image,...args);};
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='game'){frame++;labels=[];}return clear.apply(this,args);};
 CanvasRenderingContext2D.prototype.fillText=function(...args){if(this.canvas.id==='game')labels.push(args[0]);return fillText.apply(this,args);};
 function pixels(){const c=document.querySelector('#game'),s=window.__game,u=s.viewport.unit,dpr=c.width/c.getBoundingClientRect().width;return c.getContext('2d').getImageData(Math.round(24*u*dpr),Math.round((s.viewport.hud.y+15)*u*dpr),Math.round(86*u*dpr),Math.round(36*u*dpr)).data;}
 function boardPixels(x,y){const c=document.querySelector('#game'),r=c.getBoundingClientRect(),dpr=c.width/r.width;return c.getContext('2d').getImageData(Math.round((x-r.left)*dpr)-3,Math.round((y-r.top)*dpr)-3,6,6).data;}
 const changed=(a,b)=>{let count=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])count++;return count;};
 window.__expectSample=id=>{expected=id;};
 document.addEventListener('pointerup',e=>{
  if(!expected)return;const s=window.__game;if(!s.available.includes(expected))throw Error('采样目标不合法');
  pending={id:expected,level:s.level,challengeId:s.challengeId,eventTime:e.timeStamp,handlerStart:performance.now(),trusted:e.isTrusted,pointerType:e.pointerType,x:e.clientX,y:e.clientY,beforeScore:s.score,frameBefore:frame,pixels:pixels(),boardPixels:boardPixels(e.clientX,e.clientY)};expected=undefined;
 },true);
 window.addEventListener('DOMContentLoaded',()=>document.querySelector('#app').addEventListener('pointerup',()=>{
  if(!pending)return;const s=window.__game;if(!s.removed.includes(pending.id)||s.score<=pending.beforeScore)throw Error('采样没有即时提交');pending.commitObserved=performance.now();pending.score=s.score;pending.combo=s.combo;pending.rolling=s.rolling.length;
 }));
 window.requestAnimationFrame=callback=>raf(time=>{
  const start=performance.now();callback(time);const end=performance.now();window.__draws.push(end-start);
  const s=window.__game;if(s?.screen==='playing'&&labels.includes('本关分')&&labels.includes(s.levelLabel))window.__boardReady=true;if(s?.screen==='stage-transition'&&labels.length)window.__transitionFrames.push({time:end,stageIndex:s.stageIndex,label:s.levelLabel,labels:[...labels]});
  if(!pending?.commitObserved||frame<=pending.frameBefore)return;
  if(!pending.feedbackFrame){const n=changed(pixels(),pending.pixels);if(n){pending.feedbackFrame=performance.now();pending.changedPixels=n;}}
  if(!pending.removalFrame&&s.removed.includes(pending.id)){const n=changed(boardPixels(pending.x,pending.y),pending.boardPixels);if(n){pending.removalFrame=performance.now();pending.changedBoardPixels=n;}}
  if(pending.feedbackFrame&&pending.removalFrame){
   const {pixels:beforePixels,boardPixels:beforeBoard,...sample}=pending;window.__samples.push({...sample,inputToFeedbackMs:sample.feedbackFrame-sample.eventTime,commitToRemovalFrameMs:sample.removalFrame-sample.commitObserved,handlerMs:sample.commitObserved-sample.handlerStart});pending=undefined;
  }
 });
}
const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1];
async function sampleLatency(){
 const samples=[],draws=[];let canvasAttributes,cachedMat;for(let round=0;round<8;round++)for(const id of [1,3,6,10]){
  const {context,p}=await fresh();page=p;await p.addInitScript(installProbe);await open(p,id);await wait(p,()=>window.__boardReady===true);const n=(await state(p)).ribbons.length;
  for(let i=0;i<n;i++){const s=await state(p),target=s.available[0];await p.evaluate(id=>window.__expectSample(id),target);await tap(p,target);await wait(p,n=>window.__samples.length===n,i+1);}
  samples.push(...(await p.evaluate(()=>window.__samples)).map(s=>({...s,round})));draws.push(...await p.evaluate(()=>window.__draws));if(!canvasAttributes){canvasAttributes=await p.evaluate(()=>document.querySelector('#game').getContext('2d').getContextAttributes());cachedMat=await p.evaluate(()=>window.__matSurface);}await context.close();if(id===10&&round%2===1)console.log(`触摸采样${round+1}/8轮，已收${samples.length}条`);
 }
 assert(samples.length>=200&&samples.every(s=>s.trusted&&s.pointerType==='touch'&&s.changedPixels>0),'不足200次可信触摸/像素反馈');
 const metrics={source:preview?'build-preview':'vite-dev',device:'Chrome 390×844 DPR2真实触摸；非微信真机',sampleCount:samples.length,firstFeedbackP95Ms:percentile(samples.map(s=>s.inputToFeedbackMs),.95),commitToRemovalFrameP95Ms:percentile(samples.map(s=>s.commitToRemovalFrameMs),.95),firstFeedbackMaxMs:Math.max(...samples.map(s=>s.inputToFeedbackMs)),commitToRemovalFrameMaxMs:Math.max(...samples.map(s=>s.commitToRemovalFrameMs)),drawP95Ms:percentile(draws,.95),thresholdMs:80,method:'pointerup原始event.timeStamp→分数区首次像素变化帧完成；commitObserved在同root应用监听器后记录→removed已提交且原触点6×6设备像素纸面首次变化的盘面帧。两个检测独立；移除帧不是卷轴完全离屏。无逐样本截图，不删异常值/预热样本。浏览器Canvas像素就绪不等于真机屏幕扫描时刻。',wechatP95:'待真机'};
 metrics.canvasAttributes=canvasAttributes;metrics.cachedMat=cachedMat;output('latency-samples.json',{metrics,samples});assert(metrics.firstFeedbackP95Ms<=80&&metrics.commitToRemovalFrameP95Ms<=80,`P95超标 ${JSON.stringify(metrics)}`);return metrics;
}
async function saveVideo(p,name){const video=p.video();await p.close();const raw=await video.path(),file=`${directory}/${name}.webm`;copyFileSync(raw,file);const probe=path=>JSON.parse(spawnSync('ffprobe',['-v','quiet','-show_format','-of','json',path],{encoding:'utf8'}).stdout);let recompressed=false;
 if(statSync(file).size>=2_000_000){const seconds=Number(probe(raw).format.duration),rate=`${Math.min(450,Math.floor(1_650_000*8/seconds/1000))}k`,result=spawnSync('ffmpeg',['-y','-i',raw,'-an','-c:v','libvpx-vp9','-b:v',rate,'-maxrate',rate,'-bufsize','900k','-crf','42',file],{encoding:'utf8'});assert(result.status===0,result.stderr);recompressed=true;}
 assert(statSync(file).size<2_000_000,'视频超过2MB');return {file,bytes:statSync(file).size,duration:probe(file).format.duration,recompressed};
}
async function videos(){
 const result=[],recordVideo={dir:mkdtempSync(join(tmpdir(),'roll-p108-')),size:{width:390,height:844}};
 {const {context,p}=await fresh({recordVideo});page=p;await open(p,10);const initial=await state(p),targets=initial.available.slice(0,2),touchPoints=targets.map((id,i)=>({...point(initial,id),id:i+1,radiusX:1,radiusY:1,force:1})),cdp=await context.newCDPSession(p);assert(targets.length===2,'缺少独立目标');await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const parallel=await state(p),peak=parallel.rolling.length;assert(peak>=2&&parallel.score===300,'两指不能并行卷动');await p.screenshot({path:`${directory}/parallel-rolling.png`});for(let i=0;i<3;i++){const s=await state(p);await tap(p,s.available[0]);}await p.waitForTimeout(400);const s=await state(p);assert(s.score===1500&&s.combo===5&&s.mistakes.errors===0,'并行计分错误');output('parallel-state-log.json',{targets,parallel,final:s});result.push({...await saveVideo(p,'parallel-rolling'),peakParallel:peak});await context.close();}
 {const {context,p}=await fresh({recordVideo});page=p;await p.addInitScript(installProbe);await open(p,1,'two-stage');const transitions=[];for(let stage=0;stage<2;stage++){let s=await state(p);const n=s.ribbons.length;for(let i=0;i<n;i++){s=await state(p);await tap(p,s.available[0]);}if(stage===0){await wait(p,()=>window.__game.screen==='stage-transition');await p.screenshot({path:`${directory}/stage-transition.png`});transitions.push(await state(p));await wait(p,()=>window.__game.stageIndex===1&&window.__game.screen==='playing');await p.screenshot({path:`${directory}/stage-2.png`});}}await wait(p,()=>window.__game.screen==='win');const s=await state(p),frames=await p.evaluate(()=>window.__transitionFrames);assert(frames.length>0&&frames.every(f=>f.label==='第 2 / 2 幕'&&f.labels.includes('第 2 / 2 幕')&&f.labels.includes('接着卷 · 2 / 2 幕')),'过渡顶栏/横幅不一致');assert(s.score===4500&&s.combo===9&&s.whole.events.length===3,'两幕连续计分失败');await p.screenshot({path:`${directory}/two-stage-completed.png`});output('stage-state-log.json',{frames,transitions,final:s});result.push(await saveVideo(p,'two-stage-continuous'));await context.close();}
 return result;
}
async function fallback(){const checks=[];for(const mode of ['loading','failed']){const {context,p}=await fresh();page=p;await p.route('**/assets/clay/**',async route=>{if(mode==='loading'){await new Promise(r=>setTimeout(r,1500));await route.continue();}else await route.abort();});await p.goto(`http://127.0.0.1:${port}/`,{waitUntil:'domcontentloaded'});await wait(p,()=>!!window.__game);if(mode==='failed')await wait(p,()=>window.__game.art.status==='failed');await p.locator('#start').tap();const before=await state(p);assert(before.art.status===mode,`没有处于${mode}`);await tap(p,'key');const after=await state(p);assert(after.score===100&&after.available.includes('base'),'资源未就绪时不能玩');await p.screenshot({path:`${directory}/assets-${mode}.png`});checks.push({mode,before:before.art,after:after.art,score:after.score,available:after.available});if(mode==='loading')await wait(p,()=>window.__game.art.status==='ready');await context.close();}return checks;}
async function sheet(){const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;font:18px system-ui;background:#faf3e7;color:#493324}h1{font-size:25px}section{margin:20px 0}figure{display:inline-block;width:390px;margin:0 16px 0 0}img{width:390px}figcaption{margin-bottom:8px}</style><h1>P1-08 · 接触阴影与压叠边界</h1>${[1,3,6,10].map(id=>`<section><h2>第${id}关</h2><figure><figcaption>改前</figcaption><img src="level-${id}-before.png"></figure><figure><figcaption>改后</figcaption><img src="level-${id}-after.png"></figure></section>`).join('')}`;writeFileSync(`${directory}/before-after-sheet.html`,html);const {context,p}=await fresh({viewport:{width:880,height:900},deviceScaleFactor:1,isMobile:false});page=p;await p.goto(`file://${process.cwd()}/${directory}/before-after-sheet.html`);await p.screenshot({path:`${directory}/before-after-sheet.png`,fullPage:true});await context.close();}
try{
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error(serverOutput)),10000);server.once('error',reject);server.once('exit',code=>reject(Error(`Vite退出${code} ${serverOutput}`)));server.stderr.on('data',d=>serverOutput+=d);server.stdout.on('data',d=>{serverOutput+=d;if(serverOutput.includes(`http://127.0.0.1:${port}/`)){clearTimeout(timeout);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 if(before){await capture('before');copyFileSync('artifacts/clay-package.json',`${directory}/package-before.json`);output('baseline.json',{reference:'cc00594',gameJSBytes:statSync('dist-wechat/game.js').size,source:preview?'build-preview':'vite-dev',errors});console.log('P1-08改前1/3/6/10关和桌面已留存');}
 else{await capture('after');const original=JSON.parse(readFileSync(`${directory}/before-states.json`,'utf8')),current=JSON.parse(readFileSync(`${directory}/after-states.json`,'utf8'));assert(JSON.stringify(original)===JSON.stringify(current),'截图前后真实纸带定义变化');const metrics=await sampleLatency(),recordings=await videos(),assets=await fallback();const {context,p}=await fresh({viewport:{width:320,height:844}});page=p;await open(p,10);await p.screenshot({path:`${directory}/mobile-320.png`});await context.close();await sheet();assert(!errors.length,errors.join('\n'));output('browser-result.json',{source:preview?'build-preview':'vite-dev',metrics,recordings,assets,pageErrors:errors,wechatRealDevice:'待真机',geometryScreenshotsEqual:true});console.log(`P1-08 ${metrics.sampleCount}次实触：输入→反馈P95=${metrics.firstFeedbackP95Ms.toFixed(2)}ms，提交→移除帧P95=${metrics.commitToRemovalFrameP95Ms.toFixed(2)}ms；并行/两幕/素材兜底通过。`);}
}catch(error){if(page&&!page.isClosed()){output('browser-failure.json',await state(page));await page.screenshot({path:`${directory}/browser-failure.png`});}throw error;}
finally{await browser?.close();server.kill();}
