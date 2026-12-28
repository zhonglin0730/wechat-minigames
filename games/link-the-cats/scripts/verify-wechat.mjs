import {readFile,writeFile,readdir} from 'node:fs/promises';
import {MUSIC_FILES,ASSET_FILES} from '../src/platform/assets.ts';
import {resolve} from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import {getLevel} from '../src/content/levels.ts';
import {legalPairs} from '../src/core/board.ts';
import {checkServices} from './verify-wechat-services.mjs';
import {compileGame} from './compile-game.mjs';
const root=resolve(import.meta.dirname,'..'),bundle=await readFile(resolve(root,'dist-wechat/game.js'),'utf8');
const manifest=JSON.parse(await readFile(resolve(root,'assets/manifest.json'),'utf8'));
const paper=await readFile(resolve(root,'dist-wechat/paper/game.js'),'utf8');
const artSizes=new Map(manifest.assets.map(({file,width,height})=>[file,{width,height}]));
async function fixture(raw,failLoad=false,configured){
 const handlers={},data=new Map(raw?[[SAVE_KEY,JSON.stringify(raw)]]:[]),text=[],images=[],errors=[];
 let clock=0,frame,loads=0;const canvases=[];
 const makeContext=()=>new Proxy({globalAlpha:1},{
  get(target,key){if(key in target)return target[key];
   if(key==='createLinearGradient'||key==='createRadialGradient')return(...values)=>{assert.ok(values.every(Number.isFinite));return{addColorStop(){}};};
   if(key==='fillText')return(value)=>text.push(value);
   if(key==='measureText')return(value)=>({width:value.length*12});
   if(key==='drawImage')return(image,...coords)=>{assert.ok(coords.every(Number.isFinite));if(image.file)images.push(image.file);};
   return()=>{};
  },set(target,key,value){target[key]=value;return true;}
 });
 const wx={
  createCanvas(){const canvas={width:390,height:844,getContext:()=>makeContext()};canvases.push(canvas);return canvas;},
  createImage(){
   const image={onload:undefined,onerror:undefined};
   Object.defineProperty(image,'src',{set(value){
    image.file=value.split('/').at(-1);const size=artSizes.get(image.file);assert.ok(size,value);
    Object.assign(image,size);queueMicrotask(()=>image.onload?.());
   }});
   return image;
  },
  loadSubpackage(options){loads++;queueMicrotask(()=>{if(failLoad&&loads===1)options.fail(Error('fixture missing art'));else options.success();});},
  getStorageSync(key){assert.ok(key===SAVE_KEY||configured&&key.startsWith(SAVE_KEY+':cloud:'));return data.get(key)??'';},
  setStorageSync(key,value){assert.ok(key===SAVE_KEY||configured&&key.startsWith(SAVE_KEY+':cloud:'));data.set(key,value);},
  getWindowInfo:()=>({windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:20,bottom:844}}),
  getMenuButtonBoundingClientRect:()=>({bottom:40}),getPerformance:()=>({now:()=>clock}),
  onTouchStart:f=>handlers.start=f,onTouchMove:f=>handlers.move=f,onTouchEnd:f=>handlers.end=f,onTouchCancel:f=>handlers.cancel=f,
  onHide:f=>handlers.hide=f,onShow:f=>handlers.show=f,onWindowResize:f=>handlers.resize=f,
 };
 if(configured) Object.assign(wx,configured.wx);
 const context=vm.createContext({wx,console:{log(){},warn(){},error(...args){errors.push(String(args[0]));}},Date,Math,Promise,setTimeout:configured?.timer??setTimeout,clearTimeout,requestAnimationFrame:f=>{frame=f;return 1;}});
 context.GameGlobal={};
 const loadPaper=wx.loadSubpackage;
 wx.loadSubpackage=options=>loadPaper({...options,success(){
   if(!context.GameGlobal.linkCatsDash)vm.runInContext(paper,context);
   options.success();
 }});
 vm.runInContext(configured?.bundle??bundle,context,{timeout:5000});await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
 const tick=(ms=16)=>{clock+=ms;text.length=0;images.length=0;const run=frame;frame=undefined;run?.(clock);};
 const read=()=>data.has(SAVE_KEY)?JSON.parse(data.get(SAVE_KEY)):undefined;
 const tap=(x,y,repeats=1)=>{const event={changedTouches:[{identifier:1,clientX:x,clientY:y}]};handlers.start(event);for(let i=0;i<repeats;i++)handlers.end(event);tick();};
 tick();return {handlers,data,read,tap,tick,text,images,errors,get loads(){return loads;},canvases};
}
const checks=[];
{
 const config=JSON.parse(await readFile(resolve(root,'dist-wechat/game.json'),'utf8'));
 for(const [name,files] of [['paper',[...Object.values(ASSET_FILES),MUSIC_FILES[0]]],['sound',MUSIC_FILES.slice(1)]]){
   assert.ok(config.subpackages.some(pkg=>pkg.name===name&&pkg.root===name+'/'));
   const dir=resolve(root,'dist-wechat',name);
   const actual=(await readdir(dir)).filter(f=>/\.(mp3|webp)$/.test(f));
   assert.deepEqual(actual.sort(),files.sort());
   for(const file of files){
     const original=await readFile(resolve(root,'public/assets/paper',file));
     assert.ok(original.equals(await readFile(resolve(dir,file))),file);
   }
 }
 checks.push({name:'首章与后续配乐不重复打包，全部运行图像和四首配乐逐字节一致',passed:true});
}
for(const cat of [3,4,5,6,7]){
 const p=freshProgress();p.growth.cleared=66;p.sequence=1;p.lastSampleId='67';
 p.owned=[0,1,2,3,4,5,6,7];p.companion=cat;
 const g=createGame(getLevel('67'),'ltc-1');
 while(!g.rush.until){
   const {a,b}=legalPairs(g.state.board)[0];
   g.select(a,true,cat);g.select(b,true,cat);
 }
 g.state.companionAtStart=cat;p.active=g.snapshot();
 const f=await fixture(p);f.tap(195,739);
 for(let i=0;i<55;i++)f.tick(20);
 assert.equal(f.read().active.rush.total,1);
 assert.equal(f.read().active.remainingMs,p.active.remainingMs);
 assert.deepEqual(f.errors,[]);
}
checks.push({name:'纸艺分包加载后，五只新猫在无人点牌时独立出招且保持停表',passed:true});
{
 const p=freshProgress();p.growth.cleared=3;p.sequence=1;p.lastSampleId='4';
 p.active=createGame(getLevel('4'),'ltc-1').snapshot();
 const f=await fixture(p);
 f.tap(195,739);
 let surfaces=0;
 for(let i=0;i<60;i++){
   f.tick(250);f.handlers.hide();
   const paused=f.read().active;
   assert.equal(paused.phase,'paused');
   assert.equal(paused.runId,'ltc-1');
   assert.deepEqual(paused.board,p.active.board);
   f.tick(60000);f.handlers.show();f.tick();
   assert.equal(f.read().active.remainingMs,paused.remainingMs);
   f.tap(195,408);
   assert.equal(f.read().active.phase,'playing','返回前台后继续同一盘');
   if(i===2)surfaces=f.canvases.length;
   if(i>2)assert.equal(f.canvases.length,surfaces,'切后台不能持续新建离屏画布');
 }
 const active=f.read().active;
 assert.ok(active.remainingMs<p.active.remainingMs-14000&&active.remainingMs>p.active.remainingMs-20000);
 assert.deepEqual(f.errors,[]);
 checks.push({name:'连续暂停和恢复，60 次各模拟后台一分钟，倒计时只扣前台时间',surfaces,elapsed:p.active.remainingMs-active.remainingMs,passed:true});
}
{
 const f=await fixture();assert.ok(f.images.includes('a1-wordmark-s.webp'));
 assert.ok(f.images.includes('a1-home-ink.webp'));f.tap(195,739,10);
 assert.equal(f.read().sequence,1);assert.equal(f.read().active.matchCount,0);
 const state=f.read().active,cols=state.board.cols,rows=state.board.rows,cell=56,w=cols*cell,h=rows*cell;
 const y=Math.max(48+105,(48+105+844-8-107-h)/2),x=(390-w)/2;
 const pair=legalPairs(state.board)[0],point=i=>{
  const {x:column,y:row}=state.board.layout[i];
  return [x+(column+.5)*cell,y+(row+.5)*cell];
 };
 f.tap(...point(pair.a),10);assert.equal(f.read().active.selected,pair.a);
 f.tap(...point(pair.b),10);assert.equal(f.read().active.matchCount,1);
 assert.deepEqual(f.errors,[]);checks.push({name:'bundle loads assets and duplicate touch-end is ignored',passed:true});
}
{
 const p=freshProgress();p.sequence=1;p.lastSampleId='4';p.active=createGame(getLevel('4'),'ltc-1').snapshot();
 const f=await fixture(p);f.tap(195,739);f.tick(1000);f.handlers.hide();const saved=f.read().active;
 assert.equal(saved.phase,'paused');f.tick(10000);f.handlers.show();f.tick();assert.equal(f.read().active.remainingMs,saved.remainingMs);
 assert.equal(f.read().active.runId,'ltc-1');checks.push({name:'background freezes timer and preserves original run',passed:true});
}
{
 const p={...freshProgress(),version:99},f=await fixture(p);assert.ok(f.text.includes('这份进度需要原来的版本'));
 assert.equal(f.data.get(SAVE_KEY),JSON.stringify(p));checks.push({name:'future save is preserved',passed:true});
}
{
 const f=await fixture(undefined,true);assert.ok(f.text.includes('猫片没有加载好，点一下重试'));
 f.handlers.end({changedTouches:[{identifier:2,clientX:195,clientY:422}]});
 await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));f.tick();
 assert.equal(f.loads,2);assert.ok(f.images.includes('a1-home-ink.webp'));checks.push({name:'art subpackage failure can retry',passed:true});
}
{
 let ready,starts=0,stops=0;
 const player={src:'',play(){starts++;},pause(){stops++;}};
 const f=await fixture(undefined,false,{wx:{
   loadSubpackage(options){ready=options.success;},
   createInnerAudioContext:()=>player,
 }});
 assert.ok(f.text.includes('连个喵喵'));assert.ok(!f.text.includes('正在展开猫片'));
 ready();await new Promise(r=>setImmediate(r));f.tick();
 assert.equal(starts,0);
 f.tap(195,739);assert.equal(starts,1);assert.ok(player.loop);assert.match(player.src,/paper\/bgm-tier1/);
 f.handlers.hide();assert.equal(stops,1);f.handlers.show();assert.equal(starts,2);
 checks.push({name:'分包等待可见画面，首次触摸播放，后台静音',passed:true});
}
{
 const p=freshProgress();p.growth.cleared=12;
 let later,starts=0,requests=0;
 const player={src:'',play(){starts++;},pause(){}};
 const f=await fixture(p,false,{wx:{
   loadSubpackage(options){
     if(options.name==='paper')options.success();
     else{assert.equal(options.name,'sound');later=options;requests++;}
   },
   createInnerAudioContext:()=>player,
 }});
 f.tap(195,739);f.tick(200);
 assert.ok(f.read().active);assert.equal(requests,1);assert.equal(starts,0);
 f.handlers.hide();later.success();f.tick();assert.equal(starts,0);
 f.handlers.show();f.tick();assert.equal(starts,1);assert.match(player.src,/sound\/bgm-tier2/);
 assert.equal(requests,1);assert.deepEqual(f.errors,[]);
 checks.push({name:'后续配乐等待中可开局，后台到达不偷播，回前台按当前章节播放',passed:true});
}
{
 let late,timeout,attempts=0;
 const f=await fixture(undefined,false,{
  timer:(fn,ms)=>{if(ms===20000){timeout=fn;return;}return setTimeout(fn,ms);},
  wx:{loadSubpackage(options){if(++attempts===1)late=options.success;else options.success();}},
 });
 assert.ok(f.text.includes('正在铺好猫牌…'));
 timeout();await new Promise(r=>setImmediate(r));f.tick();
 assert.ok(f.text.includes('猫片没有加载好，点一下重试'));
 f.tap(195,422);await new Promise(r=>setImmediate(r));f.tick();
 assert.ok(f.images.includes('a1-home-ink.webp'));
 f.tap(195,739);late();await new Promise(r=>setImmediate(r));f.tick();
 assert.equal(attempts,2);assert.equal(f.read().sequence,1);assert.equal(f.read().active.levelId,'1');
 assert.ok(!f.images.includes('a1-home-ink.webp'));
 checks.push({name:'美术分包无响应能重试，迟到回调不覆盖新局',passed:true});
}
checks.push(...await checkServices());
{
 const wxConfig={appId:'wx0123456789abcdef',cloudEnv:'fixture-cloud',adUnitId:'adunit-fixture'};
 const configuredBundle=await compileGame('wechat',wxConfig);
 const configuredBytes=Buffer.byteLength(configuredBundle);
 assert.ok(configuredBytes<=262144);
 checks.push({name:'带云环境及广告位的模拟配置经过完整打包',configuredBytes,passed:true});
 for(const completed of [false,true]){
   const p=freshProgress();p.firstContinueUsed=true;p.sequence=1;p.growth.cleared=3;
   const g=createGame(getLevel('4'),'ltc-1');g.advance(g.state.remainingMs);p.active=g.snapshot();
   let close,ads=0,reservations=0,settled=0;
   const wx={
    cloud:{init(){},async callFunction({data}){
      if(data.action==='load')return {result:{revision:0,raw:null}};
      if(data.action==='reserve'){reservations++;return {result:{token:'fixture'}};}
      if(data.action==='settle'){assert.equal(data.shown,true);settled++;return {result:{}};}
      return {result:{status:'ok',revision:data.expectedRevision+1}};
    }},
    createRewardedVideoAd({adUnitId}){
      assert.equal(adUnitId,'adunit-fixture');
      return {onClose(f){close=f;},offClose(){},onError(){},offError(){},async load(){},async show(){ads++;}};
    }
   };
   const f=await fixture(p,false,{bundle:configuredBundle,wx});
   f.tap(195,739);assert.ok(f.text.some(t=>t.includes('视频')));
   f.tap(195,480);await new Promise(r=>setImmediate(r));
   assert.equal(ads,1);assert.equal(reservations,1);close({isEnded:completed});close({isEnded:true});
   await new Promise(r=>setImmediate(r));f.tick(0);
   const saved=f.read();assert.equal(settled,1);assert.equal(saved.active.continued,completed);
   assert.equal(saved.active.remainingMs,completed?120000:0);assert.equal(saved.growth.continueViews,1);
   assert.deepEqual(saved.active.board,p.active.board);
 }
 checks.push({name:'构建入口点按视频续玩，取消不加时，完播到账一次且原盘保留',passed:true});
 const seed=JSON.stringify({...freshProgress(),sound:false});
 let raw=seed,revision=1,inits=0;
 const wx={cloud:{
   init(options){assert.equal(options.env,'fixture-cloud');inits++;},
   async callFunction({name,data}){
     assert.equal(name,'linkCatsAccount');
     if(data.action==='load')return {result:{revision,raw}};
     assert.equal(data.action,'save');assert.equal(data.expectedRevision,revision);
     raw=data.raw;return {result:{status:'ok',revision:++revision}};
   },
 }};
 const f=await fixture(undefined,false,{bundle:configuredBundle,wx});
 assert.equal(inits,1);assert.equal(f.read().sound,false);assert.ok(f.images.includes('a1-home-ink.webp'));
 f.tap(195,739);f.handlers.hide();await new Promise(r=>setImmediate(r));
 assert.equal(revision,2);assert.equal(JSON.parse(raw).active.phase,'paused');
 checks.push({name:'配置云环境的真实构建入口可恢复空设备并在切后台备份',passed:true});

 // Hold the first autosave until after hide. Background timers may never run.
 for(const conflict of [false,true]){
   let autosave,release;
   const pending=new Promise(resolve=>{release=resolve;});
   const saves=[],warnings=[];
   const slow=await fixture(undefined,false,{
     bundle:configuredBundle,
     timer(fn,ms){if(ms!==30000)return setTimeout(fn,ms);autosave=fn;return 1;},
     wx:{showToast:e=>warnings.push(e.title),cloud:{
       init(){},async callFunction({data}){
         if(data.action==='load')return {result:{revision:1,raw:seed}};
         saves.push(data);
         if(saves.length===1)await pending;
         return {result:conflict?{status:'conflict'}:{status:'ok',revision:data.expectedRevision+1}};
       },
     }},
   });
   slow.tap(195,739);autosave();await new Promise(r=>setImmediate(r));
   assert.equal(JSON.parse(saves[0].raw).active.phase,'playing');
   slow.handlers.hide();
   assert.equal(slow.read().active.phase,'paused');
   assert.equal(saves.length,1);
   release();await new Promise(r=>setImmediate(r));
   if(conflict){
     assert.equal(warnings.length,1);assert.equal(saves.length,1);
     assert.equal(slow.read().active.phase,'paused');
   }else{
     assert.deepEqual(saves.map(s=>s.expectedRevision),[1,2]);
     assert.equal(saves[1].raw,JSON.stringify(slow.read()));
   }
 }
 checks.push({name:'切后台遇到上次备份未完成，随后补传暂停进度，版本冲突时保留本机',passed:true});
}
const result={kind:'wechat-api-stub',realDeviceVerified:false,soundVerified:false,liveAdVerified:false,liveCloudVerified:false,passed:true,checks};
await writeFile(resolve(root,'artifacts/bootstrap/wechat-checks.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));

