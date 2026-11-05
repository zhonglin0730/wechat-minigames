import {chromium} from '@playwright/test';
import {build} from 'esbuild';
import {spawn,spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,copyFileSync,statSync,mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const directory='artifacts/commercial/P1-09';mkdirSync(directory,{recursive:true});
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const output=(name,value)=>writeFileSync(`${directory}/${name}`,JSON.stringify(value,null,2)+'\n');
const bundle=await build({stdin:{contents:"export * from './src/render/hit';export * from './src/core/geometry';export * from './src/core/game';export * from './src/core/levels';export * from './src/render/layout';export * from './src/diagnostics/hit-fixtures';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {createHitMap,visibleEndPoint,paperPolygon,polygonIntersection,polygonArea,localPoint,productLayout,fitBoard,levels,blockers}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const preview=process.env.ROLL_IT_CLEAN_PREVIEW==='1',port=5181,viewports=[{name:'320',width:320,height:844},{name:'390',width:390,height:844},{name:'desktop',width:1280,height:900}];
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...(preview?['preview']:[]),'--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','pipe','pipe']});
let browser,page,serverOutput='';const errors=[],checks=[],dimensions=[],recordings=[],touchEvents=[];
const state=p=>p.evaluate(()=>window.__game);
const compact=s=>({screen:s.screen,score:s.score,combo:s.combo,maxCombo:s.maxCombo,removed:s.removed,mistakes:s.mistakes,feedback:s.feedback,gesture:s.gestures.last,submissions:s.gestures.submissions});
const stable=s=>JSON.stringify({score:s.score,combo:s.combo,maxCombo:s.maxCombo,removed:s.removed,mistakes:s.mistakes,feedback:s.feedback});
function installTouchProbe(){
 window.__touchEvents=[];window.addEventListener('DOMContentLoaded',()=>{
  const root=document.querySelector('#app');
  for(const type of ['pointerdown','pointerup','pointercancel'])root.addEventListener(type,e=>{
   const s=window.__game;window.__touchEvents.push({type,time:e.timeStamp,trusted:e.isTrusted,pointerType:e.pointerType,x:e.clientX,y:e.clientY,score:s.score,combo:s.combo,removed:[...s.removed],errors:s.mistakes.errors,reason:s.gestures.last?.reason});
   if(type==='pointerup'){
    let ring=document.getElementById('touch-probe-ring');if(!ring){ring=document.createElement('div');ring.id='touch-probe-ring';document.body.append(ring);}
    Object.assign(ring.style,{position:'fixed',left:`${e.clientX-10}px`,top:`${e.clientY-10}px`,width:'20px',height:'20px',border:'2px solid #fff',boxShadow:'0 0 0 2px #613c25',borderRadius:'50%',pointerEvents:'none',zIndex:100,opacity:1});
    ring.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'});
   }
  });
 });
}
async function control(p,id){
 await p.waitForFunction(id=>{const b=document.getElementById(id);return b&&!b.disabled&&b.getBoundingClientRect().width>0;},id,{polling:50,timeout:30000});
 const q=await p.evaluate(id=>{const b=document.getElementById(id),r=b.getBoundingClientRect(),s=window.__game,c=s.controls.find(c=>c.id===id);if(!c||c.disabled)throw Error('DOM与共享控件不一致');return {x:r.x+r.width/2,y:r.y+r.height/2};},id);
 await p.touchscreen.tap(q.x,q.y);
}
async function open(p,fixture){if(p.url().startsWith('http'))touchEvents.push(...await p.evaluate(()=>window.__touchEvents));await p.goto(`http://127.0.0.1:${port}/${fixture?`?fixture=p1-09&case=${fixture}`:''}`);await p.waitForFunction(()=>window.__game?.art.status==='ready');if(fixture)await control(p,'start');else{await control(p,'levels');await control(p,'level-10');}await p.waitForFunction(()=>window.__game.screen==='playing');}
async function coords(p,x,y){return p.evaluate(({x,y})=>{const s=window.__game,b=document.querySelector('#game').getBoundingClientRect();return {x:b.x+s.layout.boardX+x*s.layout.boardScale,y:b.y+s.layout.boardY+y*s.layout.boardScale};},{x,y});}
async function touch(p,x,y,label){const before=await state(p),q=await coords(p,x,y);await p.touchscreen.tap(q.x,q.y);const after=await state(p);checks.push({viewport:await p.viewportSize(),label,point:q,before:compact(before),after:compact(after)});return after;}
async function end(p,id,label=id){const s=await state(p),q=visibleEndPoint(s.ribbons,new Set(s.removed),id);return touch(p,q.x,q.y,label);}
function metrics(s){const map=createHitMap(s.ribbons,new Set(s.removed),44/s.layout.boardScale);return map.targets.map(t=>{
 const span=polys=>{const points=polys.flat().map(p=>localPoint(t.ribbon,p.x,p.y));return points.length?{alongPx:(Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x)))*s.layout.boardScale,acrossPx:(Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y)))*s.layout.boardScale}:{alongPx:0,acrossPx:0};};
 const exposedArea=t.exposed.reduce((n,p)=>n+polygonArea(p),0),fullArea=t.outline.reduce((n,p)=>n+polygonArea(p),0);
 return {id:t.ribbon.id,z:t.ribbon.z,available:s.available.includes(t.ribbon.id),exposed:span(t.exposed),candidateTouch:span(t.touch),visibleFraction:exposedArea/fullArea,visibleAreaCssPx2:exposedArea*s.layout.boardScale**2,outline:t.outline,exposedPolygons:t.exposed,touchPolygons:t.touch};
 });}
async function mapScreenshot(p,name){
 const s=await state(p),rows=metrics(s),rect=await p.evaluate(()=>{const b=document.querySelector('#game').getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};});
 const world=q=>({x:rect.x+s.layout.boardX+q.x*s.layout.boardScale,y:rect.y+s.layout.boardY+q.y*s.layout.boardScale});
 const polygon=(poly,style)=>`<polygon points="${poly.map(p=>{const q=world(p);return `${q.x},${q.y}`;}).join(' ')}" ${style}/>`;
 const contacts=[];for(let i=0;i<s.ribbons.length;i++)for(let j=i+1;j<s.ribbons.length;j++){const p=polygonIntersection(paperPolygon(s.ribbons[i]),paperPolygon(s.ribbons[j]));if(polygonArea(p)>1e-5)contacts.push({lower:s.ribbons[i].z<s.ribbons[j].z?s.ribbons[i].id:s.ribbons[j].id,upper:s.ribbons[i].z>s.ribbons[j].z?s.ribbons[i].id:s.ribbons[j].id,polygon:p});}
 // 虚线显示候选触区的凸包包络；JSON保留精确多边形，实际命中另经上层/歧义裁决。
 const hull=points=>{const sorted=[...points].sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),side=list=>{const out=[];for(const q of list){while(out.length>1&&cross(out.at(-2),out.at(-1),q)<=1e-7)out.pop();out.push(q);}out.pop();return out;};return [...side(sorted),...side([...sorted].reverse())];};
 const path=polys=>polys.map(poly=>poly.map((q,i)=>{const p=world(q);return `${i?'L':'M'}${p.x},${p.y}`;}).join(' ')+' Z').join(' ');
 let svg=`<svg id="hit-overlay" xmlns="http://www.w3.org/2000/svg" style="position:fixed;inset:0;pointer-events:none;z-index:90" width="${(await p.viewportSize()).width}" height="${(await p.viewportSize()).height}">`;
 for(const c of contacts)svg+=polygon(c.polygon,'fill="#e3434350" stroke="#a80000" stroke-width="1.4"');
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)for(const a of rows[i].touchPolygons)for(const b of rows[j].touchPolygons){const poly=polygonIntersection(a,b);if(polygonArea(poly)>1e-5)svg+=polygon(poly,'fill="#e7862580"');}
 for(const r of rows){if(r.touchPolygons.length)svg+=polygon(hull(r.touchPolygons.flat()),'fill="none" stroke="#005cad" stroke-width="1.3" stroke-dasharray="4 3"');svg+=`<path d="${path(r.exposedPolygons)}" fill="#00a85e80"/>`;}
 svg+=`<rect x="${rect.x+8}" y="${rect.y+103}" width="${Math.min(rect.width-16,350)}" height="34" rx="3" fill="#fff8e8"/><text x="${rect.x+14}" y="${rect.y+116}" fill="#3b2b1b" font-size="10">绿：卷端暴露　蓝虚线：候选触区包络</text><text x="${rect.x+14}" y="${rect.y+130}" fill="#3b2b1b" font-size="10">红：真实交界　橙：扩展交集（按归属取消）</text></svg>`;
 await p.evaluate(svg=>document.body.insertAdjacentHTML('beforeend',svg),svg);await p.screenshot({path:`${directory}/${name}-hit-map.png`});await p.evaluate(()=>document.getElementById('hit-overlay').remove());
 dimensions.push({name,viewport:await p.viewportSize(),canvas:rect,boardScaleCss:s.layout.boardScale,touchTargetCssPx:44,rows,contacts});
}
async function checkFairness(p){
 await open(p,'original');await end(p,'top','可见卷端');await p.waitForTimeout(370);let before=await state(p);
 for(const [x,y,label] of [[190,160,'原A08纸面坐标取消'],[240,145,'原A07扩展坐标取消']]){const after=await touch(p,x,y,label);assert(stable(after)===stable(before),`${label}改变局面`);assert(after.gestures.last.reason==='unconfirmed',label);}
 await open(p,'fairness');await mapScreenshot(p,`${(await p.viewportSize()).width}-fairness`);await end(p,'free');before=await state(p);
 let after=await touch(p,87.5,315,'扩展歧义，一个available一个受阻');assert(stable(after)===stable(before)&&after.gestures.last.reason==='unconfirmed','扩展歧义没有取消');
 after=await end(p,'base','明确受压卷端');assert(after.combo===0&&after.mistakes.errors===1&&after.removed.length===1&&after.feedback.shaken==='base','受压未按原规则计错');
 after=await end(p,'adjacent-right','明确出口阻挡卷端');assert(after.mistakes.errors===2&&after.mistakes.remaining===1&&after.feedback.path==='adjacent-right'&&after.removed.length===1,'出口阻挡被代选/放宽');
 after=await end(p,'adjacent-left','相邻合法卷端');assert(after.removed.includes('adjacent-left')&&after.score===200,'相邻卷端没有归原主');
 await open(p,'occluded');before=await state(p);after=await touch(p,103,165,'上层纸面遮卷端禁止穿透');assert(stable(after)===stable(before),'穿透上层纸面');await end(p,'cover');after=await end(p,'base','真实上层移除后露出');assert(after.score===300&&after.mistakes.errors===0,'释放后目标未即时响应');
 await open(p,'stacked');const q=await coords(p,103,165);await p.touchscreen.tap(q.x,q.y);before=await state(p);assert(before.removed.includes('upper')&&before.available.includes('lower'),'重叠卷端上层判定错误');
 // 直接连续实触，避免多轮状态查询把重击拖到动画结束之后。
 await p.touchscreen.tap(q.x,q.y);await p.touchscreen.tap(q.x,q.y);after=await state(p);const times=await p.evaluate(()=>window.__touchEvents.filter(e=>e.type==='pointerup'&&e.y>200).slice(-3).map(e=>e.time));
 assert(times[2]-times[0]<225,'残影实触超出225ms窗口，不能冒充残影验收');assert(stable(after)===stable(before)&&after.gestures.last.reason==='unconfirmed','A08残影穿透了已available的下层');checks.push({label:'A08真实残影重击/available下层',viewport:await p.viewportSize(),times,before:compact(before),after:compact(after)});
 after=await end(p,'free','残影期间其他目标立即响应');assert(after.removed.includes('free')&&after.score===300,'残影形成全局锁');await p.waitForTimeout(240);after=await end(p,'lower','残影结束重新确认');assert(after.score===600&&after.combo===3&&after.mistakes.errors===0&&after.whole.progress.unlockedLevel===4,'残影后下层不可用或诊断样例数量错误');
}
async function saveVideo(p,context,name){const video=p.video();await p.close();const raw=await video.path(),file=`${directory}/${name}.webm`;copyFileSync(raw,file);await context.close();let recompressed=false;
 if(statSync(file).size>=650000){const result=spawnSync('ffmpeg',['-y','-i',raw,'-an','-c:v','libvpx-vp9','-b:v','160k','-crf','42',file],{encoding:'utf8'});assert(result.status===0,result.stderr);recompressed=true;}
 const probe=JSON.parse(spawnSync('ffprobe',['-v','quiet','-show_format','-of','json',file],{encoding:'utf8'}).stdout);assert(statSync(file).size<2_000_000,'触摸录屏超2MB');recordings.push({file,bytes:statSync(file).size,seconds:Number(probe.format.duration),recompressed});
}
function exposureAudit(){
 const report=[];
 for(const viewport of viewports){const width=Math.min(460,viewport.width),layout=productLayout(width,viewport.height,8,8),rows=[];
  for(const level of levels){const fit=fitBoard(level.ribbons,layout.board.w,layout.board.h),scale=fit.boardScale*layout.unit,deps=new Map(level.ribbons.map(r=>[r.id,blockers(level,r.id,new Set()).map(b=>b.id)])),seen=new Set();let targets=0,minAcross=Infinity,minAlong=Infinity,minFraction=1,worst;
   function visit(removed){const key=[...removed].sort().join(',');if(seen.has(key))return;seen.add(key);const choices=level.ribbons.filter(r=>!removed.has(r.id)&&deps.get(r.id).every(id=>removed.has(id))),map=createHitMap(level.ribbons,removed,44/scale);
    for(const r of choices){const t=map.targets.find(t=>t.ribbon.id===r.id),points=t.exposed.flat().map(p=>localPoint(r,p.x,p.y)),along=(Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x)))*scale,across=(Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y)))*scale,fraction=t.exposed.reduce((n,p)=>n+polygonArea(p),0)/t.outline.reduce((n,p)=>n+polygonArea(p),0),q=map.point(r.id);
     assert(map.pick(q.x,q.y)?.ribbon.id===r.id,'合法目标无实际卷端');targets++;if(along<minAlong){minAlong=along;worst={id:r.id,removed:[...removed],point:q};}minAcross=Math.min(minAcross,across);minFraction=Math.min(minFraction,fraction);visit(new Set(removed).add(r.id));
    }
   }visit(new Set());rows.push({level:level.id,states:seen.size,availableTargetObservations:targets,minAlongCssPx:minAlong,minAcrossCssPx:minAcross,minVisibleFraction:minFraction,worstAlong:worst});
  }report.push({viewport,canvasWidthCssPx:width,rows});console.log(`${viewport.name}：20关全合法状态卷端审计完成`);
 }
 output('exposure-audit.json',{method:'真实卷轴曲线多边形减去更高层纸面/卷轴，面积去重；穷举全部合法状态，每个available须有实际卷端触点。非纸面中心30×30指标；扩展不反向改变真实规则。',recommended:{alongCssPx:12,acrossCssPx:24,visibleFraction:0.5,status:'待样板审阅后固化',basis:'卷轴实体原宽20玩法单位；窄屏缩放后完整实体约18–30px，12px沿卷向和24px横向保留可辨认的卷曲形状；至少半数实体可见，44px触区只补操作容错，不补视觉辨认。阈值不进入误卷判定。'},report});
}
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(serverOutput)),10000);server.once('error',reject);server.once('exit',code=>reject(Error(`Vite退出${code} ${serverOutput}`)));server.stderr.on('data',d=>serverOutput+=d);server.stdout.on('data',d=>{serverOutput+=d;if(serverOutput.includes(`http://127.0.0.1:${port}/`)){clearTimeout(timer);resolve();}});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const viewport of viewports){
  touchEvents.length=0;const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:2,isMobile:viewport.name!=='desktop',hasTouch:true,recordVideo:{dir:mkdtempSync(join(tmpdir(),'roll-p109-')),size:{width:viewport.width,height:viewport.height}}});
  await context.addInitScript(()=>{localStorage.clear();localStorage.setItem('roll-it-clean:save:v3',JSON.stringify({version:3,bests:{},currentLevel:1,unlockedLevel:20,tutorialDone:true,mistakeRuleSeen:true,soundEnabled:false}));});
  await context.addInitScript(installTouchProbe);const p=page=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await open(p);await mapScreenshot(p,`${viewport.name}-level-10`);
  const n=(await state(p)).ribbons.length;for(let i=0;i<n;i++){const s=await state(p),after=await end(p,s.available[0],`第10关合法卷端${i+1}`);assert(after.removed.length===i+1&&after.score===50*(i+1)*(i+2),'真实卷端清关失败');}await p.waitForFunction(()=>window.__game.screen==='win');
  await checkFairness(p);const events=[...touchEvents,...await p.evaluate(()=>window.__touchEvents)];assert(events.filter(e=>e.type==='pointerup').every(e=>e.trusted&&e.pointerType==='touch'),'存在非可信触摸');output(`${viewport.name}-touch-events.json`,events);await saveVideo(p,context,`${viewport.name}-touch`);console.log(`${viewport.name}：第10关/可见/相邻/受压/出口/残影/歧义实触通过`);
 }
 assert(errors.length===0,errors.join('\n'));output('dimensions.json',{units:'CSS px；多边形坐标为玩法单位，乘boardScaleCss再加画布/盘面偏移',candidateTouch:'候选触区约44px；上层实际纸面、多个扩展归属和动画残影会取消输入，不能把候选外接尺寸说成处处可点的44px方形',dimensions});output('browser-result.json',{source:preview?'build-preview':'vite-dev',checks,recordings,pageErrors:errors,wechatRealDevice:'待真机'});
 await browser.close();browser=undefined;server.kill();exposureAudit();console.log('P1-09三尺寸真实触摸与卷端尺寸/全合法状态审计通过');
}catch(error){if(page&&!page.isClosed()){output('browser-failure.json',{state:await state(page),page:await page.evaluate(()=>({url:location.href,readyState:document.readyState,visibility:document.visibilityState,controls:document.getElementById('controls')?.innerHTML}))});await page.screenshot({path:`${directory}/browser-failure.png`});}throw error;}
finally{await browser?.close();server.kill();}
