import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import vm from 'node:vm';
import {build} from 'esbuild';

const root='artifacts/commercial/P2-D',source=readFileSync('dist-wechat/game.js','utf8'),fixture=JSON.parse(readFileSync('tests/fixtures/legacy-p2-d.json','utf8'));
const compiled=await build({stdin:{contents:"export * from './src/core/progress';export * from './src/core/levels';export * from './src/core/game';export * from './src/render/layout';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {levels,available,fitBoard,productLayout,visibleEndPoint}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const manifest=JSON.parse(readFileSync('assets/clay/manifest.json','utf8'));
async function boot(raw,allow=true){
 const values=new Map([['roll-it-clean:save:v3',structuredClone(raw)]]),handlers={},images=[];let now=Date.parse('2026-11-06T12:00:00+08:00'),scheduled,subpackage,texts=[],writes=0;
 const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})};
 for(const k of ['setTransform','save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage'])ctx[k]=noop;
 ctx.fillText=(label,x,y)=>texts.push({label,x,y});
 const wx={createCanvas:()=>({getContext:()=>ctx}),createImage:()=>{const image={width:1,height:1,set src(path){const asset=manifest.assets.find(a=>'clay/'+a.file===path);assert(asset);Object.assign(image,{width:asset.width,height:asset.height});images.push(()=>image.onload());}};return image;},
  loadSubpackage:options=>{subpackage=options;},getStorageSync:key=>values.get(key),setStorageSync:(key,value)=>{if(!allow)throw Error('refused');writes++;values.set(key,structuredClone(value));},
  getWindowInfo:()=>({windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:30,bottom:810}}),getMenuButtonBoundingClientRect:()=>({bottom:54}),
  getNetworkType:options=>options.success({networkType:'none'}),onNetworkStatusChange:fn=>handlers.network=fn,
  onTouchStart:fn=>handlers.start=fn,onTouchMove:fn=>handlers.move=fn,onTouchEnd:fn=>handlers.end=fn,onTouchCancel:fn=>handlers.cancel=fn,onWindowResize:noop,onShow:noop,onHide:fn=>handlers.hide=fn};
 vm.runInNewContext('Object.hasOwn=undefined;Array.prototype.at=undefined;Array.prototype.findLast=undefined;\n'+source,{wx,Date:class extends Date{static now(){return now;}},requestAnimationFrame:fn=>{scheduled=fn;return 1;}},{timeout:2000});
 function tick(dt=16){now+=dt;texts=[];scheduled(now);}
 subpackage.success();images.splice(0).forEach(fn=>fn());await Promise.resolve();await Promise.resolve();tick();
 const layout=productLayout(390,844,62,34),u=layout.unit;
 function touch(x,y){const point={identifier:1,clientX:x*u,clientY:y*u};handlers.start({changedTouches:[point]});for(let i=0;i<10;i++)handlers.end({changedTouches:[point]});tick();}
 function action(label){const row=texts.findLast(t=>t.label===label);assert(row,`微信未画出${label}`);touch(row.x,row.y-6);}
 function tapRibbon(n,id){const l=levels[n-1],fit=fitBoard(l.ribbons,layout.board.w,layout.board.h),p=visibleEndPoint(l.ribbons,new Set(),id);touch(layout.board.x+fit.boardX+p.x*fit.boardScale,layout.board.y+fit.boardY+p.y*fit.boardScale);tick(500);}
 return {action,tick,labels:()=>texts.map(t=>t.label),saved:()=>structuredClone(values.get('roll-it-clean:save:v3')),writes:()=>writes,allow:value=>{allow=value;},hide:()=>{handlers.hide();tick();},
  clear(n){const l=levels[n-1],removed=new Set(),fit=fitBoard(l.ribbons,layout.board.w,layout.board.h);while(removed.size<l.ribbons.length){const id=available(l,removed)[0].id,p=visibleEndPoint(l.ribbons,removed,id);touch(layout.board.x+fit.boardX+p.x*fit.boardScale,layout.board.y+fit.boardY+p.y*fit.boardScale);removed.add(id);}tick(500);assert(texts.some(t=>t.label==='干净了'));},
  fail20(){const l=levels[19],id=l.ribbons.find(r=>!available(l,new Set()).some(a=>a.id===r.id)).id;for(let i=0;i<3;i++)tapRibbon(20,id);assert(texts.some(t=>t.label==='歇一下，再试试'));}};
}
const t=await boot(fixture.flagOnly);assert.equal(t.writes(),0);t.action('继续游戏');
const migrated=t.saved();assert.deepEqual(migrated.bests,fixture.flagOnly.bests);assert.equal(migrated.recruitmentData.collection.freeTickets,2);
assert.equal(migrated.permanentData.grants.filter(g=>g.kind==='decor').length,4);assert.equal(migrated.permanentData.grants.filter(g=>g.kind==='chapter-ticket').length,1);
t.fail20();t.action('继续卷');assert(t.saved().continueData.tutorial.claimed);const claimed=t.saved();
const cold=await boot(claimed);assert.equal(cold.writes(),0);assert.deepEqual(cold.saved(),claimed);cold.action('继续游戏');cold.clear(20);
assert.equal(cold.saved().recruitmentData.collection.freeTickets,2);assert.equal(cold.saved().permanentData.grants.length,migrated.permanentData.grants.length);
const refused=await boot(fixture.flagOnly,false);refused.action('继续游戏');assert.deepEqual(refused.saved(),fixture.flagOnly);refused.allow(true);refused.hide();
assert.equal(refused.saved().permanentData.migration.id,'p2-d-permanent-legacy-v1');assert.equal(refused.saved().recruitmentData.collection.freeTickets,2);
const unknown={...migrated,permanentData:{...migrated.permanentData,rulesVersion:'future'}};const bad=await boot(unknown);bad.action('继续游戏');
assert(bad.labels().includes('存档暂时无法恢复'));assert.equal(bad.writes(),0);assert.deepEqual(bad.saved(),unknown);
const result={legacy20Migrated:true,readOnlyColdLoads:true,d01FlagOnlyEligibleThenClaimed:true,firstTicketAndChapterTicket:2,decorations:4,
 failedWritePreservesOriginal:true,retryAtomicMigration:true,claimedColdRecovery:true,wholeCompletionReplayNoExtraReward:true,unknownRulesZeroWrites:true,
 duplicateTouchEndCallbacks:10,removedBuiltins:['Object.hasOwn','Array.at','Array.findLast'],realDevice:false};
mkdirSync(`${root}/runtime`,{recursive:true});writeFileSync(`${root}/runtime/wechat-p2-d.json`,JSON.stringify(result,null,2)+'\n');
console.log('P2-D微信新包桩：旧20关迁移、D01领取/冷恢复、拒写原子重试、重玩幂等与未知规则零写通过。');
