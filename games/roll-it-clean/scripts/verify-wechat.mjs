import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { build } from 'esbuild';
const bundle=await build({stdin:{contents:"export * from './src/core/levels';export * from './src/core/game';export * from './src/core/geometry';export * from './src/render/hit';export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {levels,available,paperPoint,hitRibbon,boardPoint,stageUnit}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const source=readFileSync('dist-wechat/game.js','utf8');
const forbidden=/\b(document|window|localStorage|AudioContext|ResizeObserver|devicePixelRatio|HTMLElement|HTMLCanvasElement|performance)\b/g;
const hits=source.match(forbidden);if(hits)throw Error(`微信产物含浏览器专属全局：${hits.join(', ')}`);
const config=JSON.parse(readFileSync('dist-wechat/game.json','utf8'));
if(!config.subpackages.some(p=>p.name==='clay'&&p.root==='clay/'))throw Error('缺少 clay 分包声明');
const manifest=JSON.parse(readFileSync('assets/clay/manifest.json','utf8'));
async function run(legacy,audioEnabled=false,mode='ready'){
 let played=0,drawn=0,loaded=0,failed=0,frames=0,scheduled,subpackage,now=1000,texts=[];const handlers={},storage=new Map(),pending=[];
 const noop=()=>{};const ctx={createLinearGradient:()=>({addColorStop:noop}),drawImage:image=>{if(!image.decoded)throw Error('图片未就绪就绘制');drawn++;}};
 for(const method of ['setTransform','save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText'])ctx[method]=noop;
 ctx.fillText=text=>texts.push(text);
 const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:30,bottom:810}};
 const wx={loadSubpackage:options=>{subpackage=options;},createImage:()=>{
  const image={width:1,height:1,decoded:false,set src(path){const row=manifest.assets.find(r=>'clay/'+r.file===path);if(!row||!existsSync('dist-wechat/'+path))throw Error('资源路径不存在 '+path);image.width=row.width;image.height=row.height;pending.push(()=>{if(mode==='partial'&&row.name==='black'){failed++;image.onerror();}else{image.decoded=true;loaded++;image.onload();}});}};return image;
 },createCanvas:()=>({getContext:()=>ctx}),getStorageSync:k=>storage.get(k),setStorageSync:(k,v)=>storage.set(k,v),getSystemInfoSync:()=>info,onTouchStart:f=>handlers.start=f,onWindowResize:f=>handlers.resize=f,onShow:f=>handlers.show=f};
 if(audioEnabled)wx.createWebAudioContext=()=>({sampleRate:22050,currentTime:0,destination:{},resume:()=>Promise.resolve(),createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)}),createBufferSource:()=>({connect:noop,start:()=>played++}),createGain:()=>({gain:{value:0},connect:noop})});
 if(!legacy){wx.getWindowInfo=()=>info;wx.getMenuButtonBoundingClientRect=()=>({bottom:54});}
 const top=legacy?30:62,stageY=top+100,stageHeight=844-stageY-34-84;
 const sandbox={wx,Date:class extends Date{static now(){return now;}},requestAnimationFrame:f=>{scheduled=f;return ++frames;},console};
 vm.runInNewContext(source,sandbox,{timeout:2000});
 function tick(){now+=16;texts=[];const f=scheduled;scheduled=undefined;f(now);}
 for(let i=0;i<10;i++)tick();if(drawn)throw Error('分包返回前不应绘制图片');
 if(mode==='subpackageFailure')subpackage.fail();else{subpackage.success();if(drawn)throw Error('图片解码前不应绘制');pending.forEach(f=>f());await Promise.resolve();await Promise.resolve();}
 for(let i=0;i<3;i++)tick();
 if(mode!=='subpackageFailure'&&(!drawn||loaded+failed!==manifest.assets.length))throw Error('未覆盖图片就绪绘制');
 if(mode==='subpackageFailure'&&drawn)throw Error('分包失败未回退');
 if(!texts.includes('声音开'))throw Error('微信声音开按钮未绘制');
 handlers.start({touches:[{clientX:195,clientY:top+80}]});tick();
 if(!texts.includes('声音关')||storage.get('sound')!=='off')throw Error('微信关闭声音未更新或保存');
 handlers.start({touches:[{clientX:195,clientY:top+80}]});tick();
 if(!texts.includes('声音开')||storage.get('sound')!=='on')throw Error('微信开启声音未更新或保存');
 handlers.start({touches:[{clientX:60,clientY:top+80}]});tick();
 const unit=stageUnit(366,stageHeight),ox=(366-360*unit)/2;
 handlers.start({touches:[{clientX:12+ox+100*unit,clientY:stageY+177*unit}]});tick();
 const r=available(levels[0],new Set())[0];let point;
 for(const u of [.5,.25,.75,.1,.9]){const p=paperPoint(r,r.length*u,r.width/2);if(hitRibbon(levels[0].ribbons,new Set(),p.x,p.y)?.id===r.id){point=p;break;}}
 if(!point)throw Error('未找到微信点按位置');const display=boardPoint(point.x,point.y);
 handlers.start({touches:[{clientX:12+ox+display.x*unit,clientY:stageY+display.y*unit}]});
 const removed=new Set([r.id]);
 while(removed.size<levels[0].ribbons.length){const ribbon=available(levels[0],removed)[0];let target;
  for(const u of [.5,.25,.75,.1,.9]){const p=paperPoint(ribbon,ribbon.length*u,ribbon.width/2);if(hitRibbon(levels[0].ribbons,removed,p.x,p.y)?.id===ribbon.id){target=p;break;}}
  if(!target)throw Error('清关点不可见');const q=boardPoint(target.x,target.y);handlers.start({touches:[{clientX:12+ox+q.x*unit,clientY:stageY+q.y*unit}]});removed.add(ribbon.id);
 }
 for(let i=0;i<70;i++)tick();
 if(!texts.includes('干净了')||storage.get('roll-it-clean:records:v1')?.[1]!==600)throw Error('微信真实输入未清关保存');
 // 结算隐藏底栏后，按钮位于旧底栏区域，仍必须可点。
 const winUnit=stageUnit(366,844-stageY-34-4);handlers.start({touches:[{clientX:195,clientY:stageY+652*winUnit}]});tick();
 if(!texts.includes('第 2 关'))throw Error('微信结算下一关命中失败');
 handlers.resize();handlers.show();tick();
 if(audioEnabled&&!played)throw Error('未覆盖 WebAudio 播放分支');if(frames<80)throw Error('未运行足够帧');
 return {mode:legacy?'getSystemInfoSync 回退':'getWindowInfo',assets:mode,frames,loaded,failed,drawCalls:drawn,delayedFallbackChecked:true,clearAndNextChecked:true,soundButtonChecked:true,capsuleChecked:!legacy,audio:audioEnabled?'缓冲节点合成':'静音回退',played,storage:storage.size};
}
const result={staticCheck:true,subpackageChecked:true,stubRuns:[await run(false),await run(true,false,'subpackageFailure'),await run(false,true,'partial'),await run(false,true)],realDevice:false};
mkdirSync('artifacts',{recursive:true});writeFileSync('artifacts/wechat-result.json',JSON.stringify(result,null,2));console.log('静态检查、微信图片就绪/延迟/失败桩通过（不是微信真机验证）',result);
