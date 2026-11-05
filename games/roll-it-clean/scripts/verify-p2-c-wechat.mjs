import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import vm from 'node:vm';
import {build} from 'esbuild';

const compiled=await build({stdin:{contents:"export * from './src/core/progress';export * from './src/core/recruitment';export * from './src/core/game';export * from './src/core/levels';export * from './src/render/layout';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {parseProgress,emptyRecruitmentData,available,levels,productLayout,fitBoard,visibleEndPoint}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const source=readFileSync('dist-wechat/game.js','utf8'),manifest=JSON.parse(readFileSync('assets/clay/manifest.json','utf8'));
const stamp=day=>Date.parse(`${day}T12:00:00+08:00`);
function opened(){const p=parseProgress(undefined,{},'off',20),r=emptyRecruitmentData();r.firstRecruitmentTicketGranted=true;r.collection.highestMainLevelCleared=3;r.collection.freeTickets=1;p.recruitmentData=r;return p;}
async function boot(raw=parseProgress(undefined,{},'off',20),day='2026-11-04',online=true){
 const storage=new Map([['roll-it-clean:save:v3',structuredClone(raw)]]),handlers={},images=[];let now=stamp(day),scheduled,subpackage,texts=[],writes=0;
 const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})};
 for(const method of ['setTransform','save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage'])ctx[method]=noop;
 ctx.fillText=(label,x,y)=>texts.push({label,x,y});
 const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:30,bottom:810}};
 const wx={createCanvas:()=>({getContext:()=>ctx}),createImage:()=>{
  const img={width:1,height:1,set src(path){const row=manifest.assets.find(r=>'clay/'+r.file===path);assert(row);Object.assign(img,{width:row.width,height:row.height});images.push(()=>img.onload());}};return img;
 },loadSubpackage:options=>{subpackage=options;},getStorageSync:key=>storage.get(key),setStorageSync:(key,value)=>{writes++;storage.set(key,structuredClone(value));},getWindowInfo:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:54}),
 getNetworkType:options=>options.success({networkType:online?'wifi':'none'}),onNetworkStatusChange:fn=>handlers.network=fn,
 onTouchStart:fn=>handlers.start=fn,onTouchMove:fn=>handlers.move=fn,onTouchEnd:fn=>handlers.end=fn,onTouchCancel:fn=>handlers.cancel=fn,onWindowResize:noop,onShow:noop,onHide:fn=>handlers.hide=fn};
 vm.runInNewContext('Object.hasOwn=undefined;Array.prototype.at=undefined;Array.prototype.findLast=undefined;\n'+source,{wx,Date:class extends Date{static now(){return now;}},requestAnimationFrame:fn=>{scheduled=fn;return 1;}},{timeout:2000});
 function tick(dt=16){now+=dt;texts=[];scheduled(now);}
 subpackage.success();images.splice(0).forEach(fn=>fn());await Promise.resolve();await Promise.resolve();tick();
 const layout=productLayout(390,844,62,34),u=layout.unit;
 function touch(x,y){const p={identifier:1,clientX:x*u,clientY:y*u};handlers.start({changedTouches:[p]});handlers.end({changedTouches:[p]});tick();}
 function action(label){const p=texts.findLast(row=>row.label===label);assert(p,`微信未画出${label}`);touch(p.x,p.y-6);}
 function clear(n=1){const removed=new Set(),level=levels[n-1],fit=fitBoard(level.ribbons,layout.board.w,layout.board.h);while(removed.size<level.ribbons.length){const id=available(level,removed)[0].id,p=visibleEndPoint(level.ribbons,removed,id);touch(layout.board.x+fit.boardX+p.x*fit.boardScale,layout.board.y+fit.boardY+p.y*fit.boardScale);removed.add(id);}tick(400);assert(texts.some(row=>row.label==='干净了'));}
 return {action,clear,tick,labels:()=>texts.map(r=>r.label),saved:()=>structuredClone(storage.get('roll-it-clean:save:v3')),writes:()=>writes,network(value,nextDay){online=value;if(nextDay)now=stamp(nextDay);handlers.network({isConnected:value});tick();}};
}
const t=await boot();t.action('日券任务');assert(t.labels().includes('日券未开放'));t.action('返回');t.action('每日精选');
assert(t.labels().includes('题日 2026-11-04'));assert(t.labels().includes('开发占位题'));t.action('开始游戏');t.clear();
assert.deepEqual(t.saved().bests,{});assert.equal(t.saved().recruitmentData.collection.freeTickets,0);t.action('返回首页');t.action('开始游戏');t.action('跳过教学');t.clear();
assert.equal(new Set(t.saved().dailyData.accepted.map(r=>r.event.canonicalIdentity)).size,1);
t.action('下一关');t.clear(2);t.action('下一关');t.clear(3);assert.equal(t.saved().recruitmentData.collection.freeTickets,2);assert.equal(t.saved().dailyData.ticketGrants.length,1);
const offline=await boot(opened(),'2026-11-04',false);offline.action('每日精选');offline.action('开始游戏');offline.clear();assert.equal(offline.saved().dailyData.pending.length,1);
const cold=await boot(offline.saved(),'2026-11-05',false);assert.equal(cold.saved().dailyData.pending.length,1);cold.action('日券任务');assert(cold.labels().includes('待同步 1 条'));assert(cold.labels().includes('联网确认后计入当日'));
cold.network(true,'2026-11-06');assert.equal(cold.saved().dailyData.pending.length,0);assert.equal(cold.saved().dailyData.accepted[0].completionDay,'2026-11-06');
const before=await boot(opened());before.action('每日精选');before.action('开始游戏');before.action('暂停');before.action('保存退出');
const after=await boot(before.saved(),'2026-11-05');after.action('每日精选');assert(after.labels().includes('题日 2026-11-04'));after.action('继续游戏');after.clear();after.action('日券任务');
assert(after.labels().includes('题日 2026-11-04'));assert(after.labels().includes('接纳日 2026-11-05 · 计入这一天'));
const badRaw={...opened(),dailyData:{version:99}},bad=await boot(badRaw);bad.action('每日精选');assert(bad.labels().includes('存档暂时无法恢复'));assert.equal(bad.writes(),0);
const result={main1To3:true,featuredNoMainReward:true,duplicateAcrossEntries:true,oneDailyGrant:true,offlineColdRestore:true,offlineAcceptedDay:'2026-11-06',crossMidnight:{questionDay:'2026-11-04',completionDay:'2026-11-05'},badDataRefused:true,removedBuiltins:['Object.hasOwn','Array.at','Array.findLast'],realDevice:false};
mkdirSync('artifacts/commercial/P2-C/runtime',{recursive:true});writeFileSync('artifacts/commercial/P2-C/runtime/wechat-p2-c.json',JSON.stringify(result,null,2)+'\n');
console.log('P2-C微信ES2020桩通过：日题、主线关3回看发券、同集合去重、离线冷恢复与跨午夜。');
