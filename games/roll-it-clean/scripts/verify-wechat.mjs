import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('dist-wechat/game.js','utf8');
const forbidden=/\b(document|window|localStorage|AudioContext|ResizeObserver|devicePixelRatio|HTMLElement|HTMLCanvasElement|performance)\b/g;
const hits=source.match(forbidden);if(hits)throw Error(`微信产物含浏览器专属全局：${hits.join(', ')}`);
function run(legacy,audioEnabled=false){
 let played=0;
 let frames=0,scheduled,now=1000;const handlers={},storage=new Map();
 const noop=()=>{};const ctx={createLinearGradient:()=>({addColorStop:noop})};
 for(const method of ['setTransform','save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText'])ctx[method]=noop;
 const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:30,bottom:810}};
 const wx={createCanvas:()=>({getContext:()=>ctx}),getStorageSync:k=>storage.get(k),setStorageSync:(k,v)=>storage.set(k,v),getSystemInfoSync:()=>info,onTouchStart:f=>handlers.start=f,onTouchEnd:f=>handlers.end=f,onWindowResize:f=>handlers.resize=f,onShow:f=>handlers.show=f};
 if(audioEnabled)wx.createWebAudioContext=()=>({sampleRate:22050,currentTime:0,destination:{},resume:()=>Promise.resolve(),createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)}),createBufferSource:()=>({connect:noop,start:()=>played++}),createGain:()=>({gain:{value:0},connect:noop})});
 if(!legacy)wx.getWindowInfo=()=>info;
 const sandbox={wx,Date:class extends Date{static now(){return now;}},requestAnimationFrame:f=>{scheduled=f;return ++frames;},console};
 vm.runInNewContext(source,sandbox,{timeout:2000});
 function tick(){now+=16;const f=scheduled;scheduled=undefined;f(now);}
 for(let i=0;i<10;i++)tick();
 handlers.start({touches:[{clientX:300,clientY:800}]}); // 存储开关
 handlers.end({changedTouches:[]});
 handlers.start({touches:[{clientX:300,clientY:800}]}); // 恢复声音，覆盖合成分支
 handlers.start({touches:[{clientX:60,clientY:60}]});tick(); // 关卡选择
 handlers.start({touches:[{clientX:110,clientY:301}]});tick();
 handlers.start({touches:[{clientX:160,clientY:380}]});
 handlers.start({touches:[{clientX:242,clientY:393}]}); // 第一关顶层纸带实际触区
 for(let i=0;i<70;i++)tick();
 handlers.resize();handlers.show();tick();
 if(audioEnabled&&!played)throw Error('未覆盖 WebAudio 播放分支');
 if(frames<80)throw Error('未运行足够帧');
 return {mode:legacy?'getSystemInfoSync 回退':'getWindowInfo',frames,audio:audioEnabled?'缓冲节点合成': '无 WebAudio 时静音回退',played,storage:storage.size};
}
const result={staticCheck:true,stubRuns:[run(false),run(true),run(false,true)],realDevice:false};
mkdirSync('artifacts',{recursive:true});writeFileSync('artifacts/wechat-result.json',JSON.stringify(result,null,2));console.log('静态检查、微信最小桩环境加载通过（不是微信真机验证）',result);
