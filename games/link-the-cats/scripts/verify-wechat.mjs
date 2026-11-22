import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {freshProgress,SAVE_KEY} from '../src/platform/store.ts';
import {createGame} from '../src/core/game.ts';
import {getLevel} from '../src/content/levels.ts';
import {legalPairs} from '../src/core/board.ts';
import {checkServices} from './verify-wechat-services.mjs';
import {build} from 'esbuild';
const root=resolve(import.meta.dirname,'..'),bundle=await readFile(resolve(root,'dist-wechat/game.js'),'utf8');
const manifest=JSON.parse(await readFile(resolve(root,'assets/manifest.json'),'utf8'));
const artSizes=new Map(manifest.assets.map(({file,width,height})=>[file,{width,height}]));
async function fixture(raw,failLoad=false,configured){
 const handlers={},data=new Map(raw?[[SAVE_KEY,JSON.stringify(raw)]]:[]),text=[],images=[],errors=[];
 let clock=0,frame,loads=0;const canvases=[];
 const makeContext=()=>new Proxy({globalAlpha:1},{
  get(target,key){if(key in target)return target[key];
   if(key==='createLinearGradient')return(...values)=>{assert.ok(values.every(Number.isFinite));return{addColorStop(){}};};
   if(key==='fillText')return(value)=>text.push(value);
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
 const context=vm.createContext({wx,console:{log(){},error(...args){errors.push(String(args[0]));}},Date,Math,Promise,setTimeout,clearTimeout,requestAnimationFrame:f=>{frame=f;return 1;}});
 vm.runInContext(configured?.bundle??bundle,context,{timeout:5000});await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
 const tick=(ms=16)=>{clock+=ms;text.length=0;images.length=0;const run=frame;frame=undefined;run?.(clock);};
 const read=()=>data.has(SAVE_KEY)?JSON.parse(data.get(SAVE_KEY)):undefined;
 const tap=(x,y,repeats=1)=>{const event={changedTouches:[{identifier:1,clientX:x,clientY:y}]};handlers.start(event);for(let i=0;i<repeats;i++)handlers.end(event);tick();};
 tick();return {handlers,data,read,tap,tick,text,images,errors,get loads(){return loads;},canvases};
}
const checks=[];
{
 const f=await fixture();assert.ok(f.images.includes('a1-wordmark.webp'));
 assert.ok(f.images.includes('a1-start-lettering.webp'));f.tap(195,739,10);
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
 assert.equal(f.loads,2);assert.ok(f.images.includes('a1-start-lettering.webp'));checks.push({name:'art subpackage failure can retry',passed:true});
}
checks.push(...await checkServices());
{
 const wxConfig={appId:'wx0123456789abcdef',cloudEnv:'fixture-cloud',adUnitId:'adunit-fixture'};
 const out=await build({entryPoints:[resolve(root,'src/platform/wechat.ts')],write:false,bundle:true,format:'iife',target:'es2020',
   define:{__LINK_CATS_CONFIG__:JSON.stringify(wxConfig)}});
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
 const f=await fixture(undefined,false,{bundle:out.outputFiles[0].text,wx});
 assert.equal(inits,1);assert.equal(f.read().sound,false);assert.ok(f.images.includes('a1-start-lettering.webp'));
 f.tap(195,739);f.handlers.hide();await new Promise(r=>setImmediate(r));
 assert.equal(revision,2);assert.equal(JSON.parse(raw).active.phase,'paused');
 checks.push({name:'配置云环境的真实构建入口可恢复空设备并在切后台备份',passed:true});
}
const result={kind:'wechat-api-stub',realDeviceVerified:false,soundVerified:false,liveAdVerified:false,liveCloudVerified:false,passed:true,checks};
await writeFile(resolve(root,'artifacts/bootstrap/wechat-checks.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));

