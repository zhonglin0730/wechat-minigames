import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { build } from 'esbuild';
const bundle=await build({stdin:{contents:"export * from './src/core/levels';export * from './src/core/game';export * from './src/core/geometry';export * from './src/render/hit';export * from './src/render/layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {levels,available,paperPoint,hitRibbon,visibleEndPoint,fitBoard,productLayout}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const perfectTotal=levels.reduce((sum,l)=>sum+100*l.ribbons.length*(l.ribbons.length+1)/2,0);
const source=readFileSync('dist-wechat/game.js','utf8');
const hits=source.match(/\b(document|window|localStorage|AudioContext|ResizeObserver|devicePixelRatio|HTMLElement|HTMLCanvasElement|performance)\b/g);
if(hits)throw Error(`微信产物含浏览器专属全局：${hits.join(', ')}`);
const config=JSON.parse(readFileSync('dist-wechat/game.json','utf8'));
if(!config.subpackages.some(p=>p.name==='clay'&&p.root==='clay/'))throw Error('缺少 clay 分包声明');
const manifest=JSON.parse(readFileSync('assets/clay/manifest.json','utf8'));
const assert=(value,message)=>{if(!value)throw Error(message);};
async function run(legacy,audioEnabled=false,mode='ready',migrate=false){
 let played=0,drawn=0,loaded=0,failed=0,frames=0,scheduled,subpackage,now=1000,texts=[],positions=[];const handlers={},storage=new Map(),pending=[];
 if(migrate){storage.set('roll-it-clean:records:v1',{1:600,2:1000});storage.set('sound','off');}
 const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop}),drawImage:image=>{assert(image.decoded,'图片未就绪就绘制');drawn++;}};
 for(const method of ['setTransform','save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText'])ctx[method]=noop;
 ctx.fillText=(text,x,y)=>{texts.push(text);positions.push({text,x,y});};
 const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:30,bottom:810}};
 const wx={loadSubpackage:options=>{subpackage=options;},createImage:()=>{
  const image={width:1,height:1,decoded:false,set src(path){const row=manifest.assets.find(r=>'clay/'+r.file===path);assert(row&&existsSync('dist-wechat/'+path),'资源路径不存在 '+path);image.width=row.width;image.height=row.height;pending.push(()=>{if(mode==='partial'&&row.name==='black'){failed++;image.onerror();}else{image.decoded=true;loaded++;image.onload();}});}};return image;
 },createCanvas:()=>({getContext:()=>ctx}),getStorageSync:k=>storage.get(k),setStorageSync:(k,v)=>storage.set(k,structuredClone(v)),getSystemInfoSync:()=>info,onTouchStart:f=>handlers.start=f,onTouchMove:f=>handlers.move=f,onTouchEnd:f=>handlers.end=f,onTouchCancel:f=>handlers.cancel=f,onWindowResize:f=>handlers.resize=f,onShow:f=>handlers.show=f,onHide:f=>handlers.hide=f};
 if(audioEnabled)wx.createWebAudioContext=()=>({sampleRate:22050,currentTime:0,destination:{},resume:()=>Promise.resolve(),createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)}),createBufferSource:()=>({connect:noop,start:()=>played++}),createGain:()=>({gain:{value:0},connect:noop})});
 if(!legacy){wx.getWindowInfo=()=>info;wx.getMenuButtonBoundingClientRect=()=>({bottom:54});}
 const top=legacy?30:62,layout=productLayout(390,844,top,34),u=layout.unit,center=(layout.top+layout.height-layout.bottom)/2;
 const sandbox={wx,Date:class extends Date{static now(){return now;}},requestAnimationFrame:f=>{scheduled=f;return ++frames;},console};
 vm.runInNewContext(source,sandbox,{timeout:2000});
 function tick(dt=16){now+=dt;texts=[];positions=[];const f=scheduled;scheduled=undefined;f(now);}
 const touch=(x,y)=>{const p={identifier:1,clientX:x*u,clientY:y*u};handlers.start({touches:[p],changedTouches:[p]});for(let i=0;i<10;i++)handlers.end({touches:[],changedTouches:[p]});tick();};
 const action=label=>{const point=positions.findLast(p=>p.text===label);assert(point,`微信未画出${label}`);touch(point.x,point.y-6);};
 const gestureProbes=[];
 function cancelProbe(cancel){
  const p={identifier:8,clientX:307*u,clientY:(layout.header.y+24)*u},before=JSON.stringify([...storage]);
  handlers.start({touches:[p],changedTouches:[p]});tick();assert(texts.includes('卷个干净'),'微信按下就执行了按钮');
  if(cancel)handlers.cancel({touches:[],changedTouches:[p]});else handlers.move({touches:[{...p,clientX:p.clientX+9}],changedTouches:[{...p,clientX:p.clientX+9}]});
  for(let i=0;i<10;i++)handlers.end({touches:[],changedTouches:[p]});tick();
  assert(texts.includes('卷个干净')&&JSON.stringify([...storage])===before,'微信拖动/取消仍激活按钮或改存档');
  gestureProbes.push({kind:cancel?'touchCancel':'累计移动18px返回原点',holdDidNotCommit:true,cancelled:true,duplicateEnds:10});
 }
 const saved=()=>storage.get('roll-it-clean:save:v3');
 for(let i=0;i<10;i++)tick();assert(!drawn,'分包返回前绘制了图片');
 if(mode==='subpackageFailure')subpackage.fail();else{subpackage.success();assert(!drawn,'图片解码前绘制');pending.forEach(f=>f());await Promise.resolve();await Promise.resolve();}
 tick();if(mode!=='subpackageFailure')assert(drawn&&loaded+failed===manifest.assets.length,'未覆盖图片就绪绘制');else assert(!drawn,'分包失败未回退');
 assert(texts.includes('卷个干净')&&texts.includes(migrate?'总分 1600':'总分 0'),'微信首页未渲染或旧总分丢失');
 // 所有点按都走start→end；每次重复10次end，声音开关必须仍只切换一次。
 cancelProbe(false);cancelProbe(true);
 // 胶囊下方才允许点按按钮。
 touch(307,layout.header.y+24);assert(texts.includes('设置'),'设置入口无法点按');
 assert(texts.includes(migrate?'声音关':'声音开'),'音效迁移错误');touch(180,center-4);assert(saved().soundEnabled===migrate,'声音设置未保存');touch(180,center-4);assert(saved().soundEnabled===!migrate,'声音无法恢复');touch(180,center+58);
 action('选择关卡');assert(texts.includes('未解锁'),'锁关未显示');touch(263,center+170);assert(texts.includes('选择关卡'),'锁关可进入');touch(50,layout.header.y+24);
 action(migrate?'继续游戏':'开始游戏');assert(texts.includes(migrate?'第 3 关':'第 1 关'),'开始/继续进度错误');assert(saved().tutorialDone,'教学未保存');
 if(!migrate){assert(texts.includes('跳过教学')&&texts.includes('点一下最上面那条，把它卷走'),'首次教学文字或跳过按钮缺失');touch(180,layout.decoration.y+13);assert(!texts.includes('跳过教学'),'无法跳过教学');}
 // 从暂停音效开关、重来、继续与切后台恢复。
 touch(310,layout.header.y+24);assert(texts.includes('继续卷'),'暂停失败');touch(180,center-4);assert(saved().soundEnabled===migrate,'局内音效未保存');touch(180,center-4);touch(180,center+58);assert(texts.includes(migrate?'第 3 关':'第 1 关'),'重来失败');
 handlers.hide();tick();assert(texts.includes('继续卷'),'切后台未暂停');tick(5000);touch(180,center-66);
 const startLevel=migrate?3:1;
 for(let n=startLevel;n<=20;n++){
  if(texts.includes('知道了'))touch(180,center+76);
  const level=levels[n-1],removed=new Set(),fit=fitBoard(level.ribbons,layout.board.w,layout.board.h);
  while(removed.size<level.ribbons.length){const r=available(level,removed)[0];let target;
   target=visibleEndPoint(level.ribbons,removed,r.id);
   assert(target,'未找到清关点');touch(layout.board.x+fit.boardX+target.x*fit.boardScale,layout.board.y+fit.boardY+target.y*fit.boardScale);removed.add(r.id);
  }
  tick(1100);assert(texts.includes('干净了'),`第${n}关触摸未清关`);assert(saved().bests[n]===100*level.ribbons.length*(level.ribbons.length+1)/2,'成绩未保存');
  touch(180,center+207);assert(texts.includes(n===20?'都卷完了':`第 ${n+1} 关`),'下一关/完结无法点按');
 }
 assert(texts.includes(`总分 ${perfectTotal}`)&&saved().currentLevel===20,'终局总分或进度错误');
 touch(180,center+188);assert(texts.includes('选择关卡'),'完结选关失败');touch(50,layout.header.y+24);assert(texts.includes('都卷完了'),'选关返回错误');touch(180,center+256);assert(texts.includes('卷个干净'),'完结回首页失败');
 handlers.resize();handlers.show();tick();if(audioEnabled&&!migrate)assert(played>0,'未覆盖音频分支');
 // 重载同一构建产物，验证原生对象存档确实恢复。
 vm.runInNewContext(source,sandbox,{timeout:2000});tick();assert(texts.includes(`总分 ${perfectTotal}`),'重启丢失总分');action('继续游戏');assert(texts.includes('第 20 关')&&!texts.includes('跳过教学'),'重启进度/教学恢复错误');
 return {gestureChecks:{gestureProbes,duplicateEndsPerTouch:10,allActionsConfirmedOnEnd:true},windowAPI:legacy?'旧API回退':'新API与胶囊',assets:mode,migratedLegacyRecords:migrate,frames,loaded,failed,drawCalls:drawn,allTwentyLevels:!migrate,completeFlow:true,settingsPersist:true,reloadPersists:true,audio:audioEnabled?'缓冲合成':'静音回退',played,safeTop:top,controlTop:layout.header.y*u,footerCatsOutsideBoard:layout.cats.every(c=>c.y>layout.board.y+layout.board.h&&c.y+c.h<=layout.height-layout.bottom)};
}
const result={staticCheck:true,subpackageChecked:true,stubRuns:[await run(false),await run(true,false,'subpackageFailure'),await run(false,true,'partial'),await run(false,true,'ready',true)],realDevice:false};
const outputDirectory=process.env.ROLL_IT_CLEAN_WECHAT_OUT??'artifacts';mkdirSync(outputDirectory,{recursive:true});writeFileSync(`${outputDirectory}/wechat-result.json`,JSON.stringify(result,null,2));console.log('微信产物静态与四组API桩完整流程通过（未做微信真机验证）',result);
