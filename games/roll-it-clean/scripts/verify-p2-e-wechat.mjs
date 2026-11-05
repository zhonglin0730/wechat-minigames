import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import vm from 'node:vm';
import {runtime,seed} from './p2-e-fixtures.mjs';
const root='artifacts/commercial/P2-E',source=readFileSync('dist-wechat/game.js','utf8'),m=await runtime();
async function boot(raw,allow=true,failedArt=false){
 const values=new Map([['roll-it-clean:save:v3',structuredClone(raw)]]),handlers={};let now=0,scheduled,subpackage,texts=[],writes=0;
 const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop})};
 for(const k of ['setTransform','save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','drawImage'])ctx[k]=noop;
 ctx.fillText=(label,x,y)=>texts.push({label,x,y});
 const images=[],wx={createCanvas:()=>({getContext:()=>ctx}),createImage:()=>{const image={width:100,height:100,set src(path){images.push(()=>failedArt?image.onerror():image.onload());}};return image;},loadSubpackage:options=>{subpackage=options;},getStorageSync:key=>values.get(key),setStorageSync:(key,value)=>{if(!allow)throw Error('refused');writes++;values.set(key,structuredClone(value));},
  getWindowInfo:()=>({windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:30,bottom:810}}),getMenuButtonBoundingClientRect:()=>({bottom:54}),getNetworkType:options=>options.success({networkType:'none'}),onNetworkStatusChange:noop,
  onTouchStart:fn=>handlers.start=fn,onTouchMove:fn=>handlers.move=fn,onTouchEnd:fn=>handlers.end=fn,onTouchCancel:fn=>handlers.cancel=fn,onWindowResize:noop,onShow:noop,onHide:fn=>handlers.hide=fn};
 vm.runInNewContext('Object.hasOwn=undefined;Array.prototype.at=undefined;Array.prototype.findLast=undefined;\n'+source,{wx,Date:class extends Date{static now(){return now;}},requestAnimationFrame:fn=>{scheduled=fn;return 1;}},{timeout:2000});
 function tick(){now+=500;texts=[];scheduled(now);}
 subpackage.success();images.splice(0).forEach(fn=>fn());await Promise.resolve();await Promise.resolve();tick();
 const u=390/360;
 function touch(x,y){const p={identifier:1,clientX:x*u,clientY:y*u};handlers.start({changedTouches:[p]});for(let i=0;i<10;i++)handlers.end({changedTouches:[p]});tick();}
 function action(label){const row=texts.findLast(t=>t.label===label);assert(row,`微信未画出${label}`);touch(row.x,row.y-6);}
 return {action,touch,tick,labels:()=>texts.map(t=>t.label),saved:()=>structuredClone(values.get('roll-it-clean:save:v3')),writes:()=>writes,allow:value=>{allow=value;}};
}
const initial=seed(m),t=await boot(initial);assert.equal(t.writes(),0);t.action('猫咪图鉴');t.action('纪念页');
const y=62/(390/360)+4,seen=[];
for(let i=0;i<6;i++){
 t.action(m.SCENES[i].name);
 for(let slot=0;slot<4;slot++)t.touch(27+slot%2*166+70,y+403+Math.floor(slot/2)*98+21);
 if(i>0)t.action('使用这个场景');const saved=t.saved();assert.equal(saved.sceneDisplayData.selectedSceneId,i+1);assert.equal(saved.sceneDisplayData.enabledDecorIds.length,(i+1)*4);assert.deepEqual(saved.permanentData,initial.permanentData);assert.deepEqual(saved.recruitmentData,initial.recruitmentData);seen.push({sceneId:i+1,enabledCount:saved.sceneDisplayData.enabledDecorIds.length});
}
const original=t.saved(),cold=await boot(original,true,true);assert.equal(cold.writes(),0);cold.action('猫咪图鉴');cold.action('纪念页');assert(cold.labels().includes('开发占位'));assert.deepEqual(cold.saved(),original);
cold.allow(false);cold.touch(97,y+424);assert.deepEqual(cold.saved(),original);assert(cold.labels().includes('暂时没能保存，请重试'));cold.allow(true);cold.touch(97,y+424);assert.equal(cold.saved().sceneDisplayData.enabledDecorIds.length,23);
const fresh=await boot(seed(m,0,[]));fresh.action('猫咪图鉴');fresh.action('纪念页');const count=fresh.writes();fresh.touch(97,y+424);fresh.action('屋顶星夜 · 锁');fresh.action('场景未开放');assert.equal(fresh.writes(),count);
for(const sceneDisplayData of [{version:99,selectedSceneId:1,enabledDecorIds:[]},{version:1,selectedSceneId:1,enabledDecorIds:['unknown']},null]){const raw={...original,sceneDisplayData},bad=await boot(raw);bad.action('猫咪图鉴');assert(bad.labels().includes('存档暂时无法恢复'));assert.equal(bad.writes(),0);assert.deepEqual(bad.saved(),raw);}
mkdirSync(`${root}/runtime`,{recursive:true});writeFileSync(`${root}/runtime/wechat-p2-e.json`,JSON.stringify({seen,all24Fixed:true,readOnlyColdLoad:true,failedArtRetainsOwnership:true,refusedWritePreservesWholeSave:true,unownedAndClosedZeroWrites:true,unknownSchemaZeroWrites:true,duplicateEndCallbacks:10,removedBuiltins:['Object.hasOwn','Array.at','Array.findLast'],realDevice:false},null,2)+'\n');
console.log('P2-E微信新包桩：六景24槽、冷恢复/全资源失败、拒写与未知schema、未拥有及未开放零写、10次end去重通过。');
