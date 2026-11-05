import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import vm from 'node:vm';
import {build} from 'esbuild';

const compiled=await build({stdin:{contents:"export * from './src/core/progress';export * from './src/core/recruitment';export * from './src/core/cat-collection';export * from './src/core/game';export * from './src/core/levels';export * from './src/render/layout';export * from './src/render/hit';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {parseProgress,emptyRecruitmentData,CAT_COLLECTION_PLAYTEST_V1_1:rules,available,levels,productLayout,fitBoard,visibleEndPoint}=await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);
const source=readFileSync('dist-wechat/game.js','utf8'),manifest=JSON.parse(readFileSync('assets/clay/manifest.json','utf8'));
assert(!/createRewardedVideoAd/.test(source),'P2-B不接真实广告SDK');
function initial(all=false){
 const p=parseProgress(undefined,{},'off',20),data=emptyRecruitmentData();p.recruitmentData=data;
 Object.assign(data.collection,{highestMainLevelCleared:20,ownedCats:all?rules.cats.filter(cat=>cat.unlockMainLevel<=20).map(cat=>cat.id):['orange','calico','black'],freeTickets:7,duplicateMarks:1,consecutiveDuplicates:0});return p;
}
async function boot(raw,failedArt=false){
 const storage=new Map([['roll-it-clean:save:v3',structuredClone(raw)]]),handlers={},pending=[];
 let now=1000,scheduled,subpackage,writes=0,ads=0,texts=[],images=[];
 const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})};
 for(const method of ['setTransform','save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash'])ctx[method]=noop;
 ctx.fillText=(label,x,y)=>texts.push({label,x,y});ctx.drawImage=img=>images.push(img.key);
 const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:30,bottom:810}};
 const wx={createCanvas:()=>({getContext:()=>ctx}),createImage:()=>{
  const img={width:1,height:1,set src(path){const row=manifest.assets.find(row=>'clay/'+row.file===path);assert(row);Object.assign(img,{width:row.width,height:row.height,key:row.name});pending.push(()=>img.onload());}};return img;
 },loadSubpackage:options=>{subpackage=options;},getStorageSync:key=>storage.get(key),setStorageSync:(key,value)=>{writes++;storage.set(key,structuredClone(value));},getWindowInfo:()=>info,getMenuButtonBoundingClientRect:()=>({bottom:54}),
 onTouchStart:fn=>handlers.start=fn,onTouchMove:fn=>handlers.move=fn,onTouchEnd:fn=>handlers.end=fn,onTouchCancel:fn=>handlers.cancel=fn,onWindowResize:noop,onShow:noop,onHide:fn=>handlers.hide=fn,
 createRewardedVideoAd:()=>{ads++;throw Error('不得请求真实视频');}};
 const sandbox={wx,Math:Object.assign(Object.create(Math),{random:()=>0}),Date:class extends Date{static now(){return now;}},requestAnimationFrame:fn=>{scheduled=fn;return 1;}};
 vm.runInNewContext('Object.hasOwn = undefined;\n'+source,sandbox,{timeout:2000});
 function tick(dt=16){now+=dt;texts=[];images=[];scheduled(now);}
 if(failedArt)subpackage.fail();else{subpackage.success();pending.splice(0).forEach(fn=>fn());await Promise.resolve();await Promise.resolve();}tick();
 const layout=productLayout(390,844,62,34),u=layout.unit;
 function touch(x,y){const p={identifier:1,clientX:x*u,clientY:y*u};handlers.start({changedTouches:[p]});handlers.end({changedTouches:[p]});tick();}
 function action(label){const point=texts.findLast(row=>row.label===label);assert(point,`未画出${label}`);touch(point.x,point.y-6);}
 return {tick,touch,action,layout,labels:()=>texts.map(row=>row.label),texts:()=>texts,images:()=>images,saved:()=>structuredClone(storage.get('roll-it-clean:save:v3')),writes:()=>writes,ads:()=>ads};
}
async function run(failedArt){
 const t=await boot(initial(),failedArt);t.action('招募');assert(t.labels().includes('普通概率合计 100.00%'));assert(t.labels().includes('视频招募待 P3-D 接入'));
 for(let i=0;i<2;i++){t.action('用 1 券招募');assert(t.labels().includes('抽到已拥有的猫'));t.action('返回招募');}
 assert.equal(t.saved().recruitmentData.collection.consecutiveDuplicates,2);assert(t.labels().includes('保底概率合计 100.00%'));
 t.action('3 印选一只新猫');t.action('团团');const before=t.saved();t.action('确认');
 assert(t.labels().includes('兑换成功'));const data=t.saved().recruitmentData;assert.equal(before.recruitmentData.collection.duplicateMarks,3);assert.equal(data.collection.duplicateMarks,0);assert.equal(data.collection.consecutiveDuplicates,2);assert(data.collection.ownedCats.includes('british'));
 t.action('猫咪图鉴');const black=t.texts().find(row=>row.label==='墨墨');t.touch(black.x,black.y+77);assert.equal(t.saved().companionCat,'black');
 t.action('返回');t.action('开始游戏');t.action('跳过教学');
 if(!failedArt)assert.deepEqual(t.images().filter(key=>['orange','black','ragdoll','siamese','celebration'].includes(key)),['black']);
 const removed=new Set(),level=levels[0],fit=fitBoard(level.ribbons,t.layout.board.w,t.layout.board.h);
 while(removed.size<level.ribbons.length){
  const id=available(level,removed)[0].id,p=visibleEndPoint(level.ribbons,removed,id);t.touch(t.layout.board.x+fit.boardX+p.x*fit.boardScale,t.layout.board.y+fit.boardY+p.y*fit.boardScale);removed.add(id);
 }
 t.tick(400);assert(t.labels().includes('干净了'));assert(t.labels().includes('花花')&&t.labels().includes('团团'));assert(!t.images().includes('celebration'));assert(!t.images().includes('ragdoll'));assert(!t.images().includes('siamese'));
 const cold=await boot(t.saved(),failedArt);cold.action('继续游戏');if(cold.labels().includes('知道了'))cold.action('知道了');
 assert.equal(cold.saved().companionCat,'black');assert.equal(t.ads()+cold.ads(),0);
 return {assets:failedArt?'分包失败开发占位':'真实资源就绪',atlas:true,normalAndPity:true,ticketDraws:2,exchangeAtomic:true,pityRetained:true,companionPersisted:true,oneInLevel:true,settlementOwnedOnly:true,reload:true,realVideoRequests:0};
}
const runs=[await run(false),await run(true)],all=initial(true);Object.assign(all.recruitmentData.collection,{duplicateMarks:4,consecutiveDuplicates:2});
const stopped=await boot(all);stopped.action('招募');const before=stopped.saved(),writes=stopped.writes();
assert(stopped.labels().includes('当前开放的猫已全部拥有'));assert(stopped.labels().includes('下一只点点：主线第 40 关首通开放'));
stopped.touch(96,stopped.layout.header.y+174);stopped.touch(263,stopped.layout.header.y+174);assert.deepEqual(stopped.saved(),before);assert.equal(stopped.writes(),writes);assert.equal(stopped.ads(),0);
const bad=initial();bad.companionCat='ragdoll';const refused=await boot(bad);refused.action('招募');assert(refused.labels().includes('存档暂时无法恢复'));assert.equal(refused.writes(),0);assert.deepEqual(refused.saved(),bad);
const result={runs,allOwned:{entriesDisabled:true,resourcesPreserved:true,noVideoRequest:true},invalidCompanionRefused:true,realDevice:false};
mkdirSync('artifacts/commercial/P2-B/runtime',{recursive:true});writeFileSync('artifacts/commercial/P2-B/runtime/wechat-p2-b.json',JSON.stringify(result,null,2)+'\n');
console.log('P2-B微信产物桩通过：资源就绪/分包失败主路径、全拥有关闭、篡改陪伴拒写，无真实视频请求。');
