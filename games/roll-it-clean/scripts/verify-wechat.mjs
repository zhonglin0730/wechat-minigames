import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { build } from 'esbuild';
import ts from 'typescript';
const bundle=await build({stdin:{contents:"export {trayMainLevels as levels,TRAY_MAIN_SAVE_SUFFIX} from './src/content/tray-main';export {clearCopy} from './src/copy';export {campaignRounds,campaignSlotTarget} from './src/content/campaign-rounds';export {createStorageSolver,emptyStorageBoard,storageTakeSteps} from './src/core/storage-game';export * from './src/core/game';export * from './src/core/geometry';export * from './src/render/hit';export * from './src/render/layout';export {homeCatTouchRect} from './src/render/paper-cut-home';export {paperFallbacks,paperPackageFor} from './src/platform/paper';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {levels,clearCopy,campaignRounds,campaignSlotTarget,emptyStorageBoard,storageTakeSteps,TRAY_MAIN_SAVE_SUFFIX,createStorageSolver,clipPartner,visibleEndPoint,fitBoard,productLayout,trayPlayLayout,trayHomeLayout,settingsLayout,homeCatTouchRect,paperFallbacks,paperPackageFor}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const roundScore=l=>100*l.ribbons.length*(l.ribbons.length+1)/2;
const perfectScore=n=>campaignRounds(n).reduce((sum,l)=>sum+roundScore(l),0);
const perfectTotal=levels.reduce((sum,l)=>sum+perfectScore(l.id),0);
const openingLabel=n=>campaignRounds(n).length>1?`第 ${n} 关 · 1/${campaignRounds(n).length} 盘`:`第 ${n} 关`;
const windmill=process.argv.includes('--windmill');
const checkDaily=windmill||process.argv.includes('--regular-daily');
const trialDirectory='artifacts/paper-v1/windmill-trial/wechat-preview';
const buildDirectory=windmill?`${trialDirectory}/dist`:process.env.ROLL_IT_CLEAN_WECHAT_DIST??'dist-wechat';
const trialRules=checkDaily?await build({stdin:{contents:`
 export {featuredTrayLevel} from './src/content/featured-tray';
 export {featuredTrayQuestion,featuredRecordKey,WINDMILL_TRAY_LIST_VERSION} from './src/core/daily';
 export {windmillCopy,relayCopy} from './src/copy';
 export {relayBoard} from './src/content/bundle-relay';
 export {bookLayout} from './src/render/layout';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'}):undefined;
const source=readFileSync(`${buildDirectory}/game.js`,'utf8');
const browserGlobals=new Set(['document','window','localStorage','AudioContext','ResizeObserver','devicePixelRatio','HTMLElement','HTMLCanvasElement','performance']);
const hits=new Set();
function visitIdentifiers(node){
 if(ts.isIdentifier(node)&&browserGlobals.has(node.text))hits.add(node.text);
 ts.forEachChild(node,visitIdentifiers);
}
visitIdentifiers(ts.createSourceFile('game.js',source,ts.ScriptTarget.ES2020,false,ts.ScriptKind.JS));
if(hits.size)throw Error(`微信产物含浏览器专属全局：${[...hits].join(', ')}`);
const config=JSON.parse(readFileSync(`${buildDirectory}/game.json`,'utf8'));
const artPackages=['paper','paper-more','paper-rooms'];
const allPackages=[...artPackages,'paper-audio'];
for(const name of allPackages)if(!config.subpackages.some(p=>p.name===name&&p.root===name+'/'))throw Error('缺少 '+name+' 分包声明');
const manifest=JSON.parse(readFileSync('assets/paper/manifest.json','utf8'));
const trackManifest=JSON.parse(readFileSync('assets/paper/music.json','utf8'));
const shareCard=JSON.parse(readFileSync('assets/wechat/share.json','utf8'));
const chapterTracks=['lazy','afternoon','living','balcony','tea'].map(key=>`paper-audio/${trackManifest[key].file}`);
const chapterRooms=['阳光窗台','手作书桌','软垫客厅','绿植阳台','暖灯茶室'];
const assert=(value,message)=>{if(!value)throw Error(message);};
assert(readFileSync(`${buildDirectory}/${shareCard.imageUrl}`).equals(readFileSync(`assets/wechat/${shareCard.imageUrl}`)),'微信主包分享卡不一致');
async function run(legacy,audioEnabled=false,mode='ready',startsMuted=false){
 let played=0,drawn=0,loaded=0,failed=0,frames=0,wordmarkDrawn=false,scheduled,now=1000,texts=[],positions=[];const handlers={},storage=new Map(),pending=[],subpackages=new Map();
 const requestedArt=new Set(),decodedArt=new Set();
 const fallbackRows=new Map(manifest.assets.filter(row=>paperPackageFor(row.file)==='paper').map(row=>[row.file.replace('.webp','.png'),row]));
 const fallbackDraws=new Set();
 if(checkDaily)now=Date.UTC(2026,10,23,4);
 const musicEvents=[],musicSources=[],packageRequests=[],vibration=[],chapterTransitions=[];let musicOutput,musicLifecycle;
 const oldSave={version:3,currentLevel:17,untouched:'旧版进度隔离探针'};storage.set('roll-it-clean:save:v3',structuredClone(oldSave));
 const mainKey='roll-it-clean:save:v3'+TRAY_MAIN_SAVE_SUFFIX;
 if(windmill)storage.set(mainKey,structuredClone(oldSave));
 if(startsMuted)storage.set('sound','off');
 const noop=()=>{},ctx={createLinearGradient:()=>({addColorStop:noop}),drawImage:image=>{if(image.surface)return;assert(image.decoded,'图片未就绪就绘制');drawn++;if(image.fallback)fallbackDraws.add(image.fallback);if(image.width===412&&image.height===400)wordmarkDrawn=true;}};
 for(const method of ['setTransform','save','restore','translate','rotate','scale','fillRect','strokeRect','clearRect','clip','beginPath','closePath','fill','stroke','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','setLineDash','fillText'])ctx[method]=noop;
 ctx.fillText=(text,x,y)=>{texts.push(text);positions.push({text,x,y});};
 const info={windowWidth:390,windowHeight:844,pixelRatio:2,safeArea:{top:30,bottom:810}};
 let shared,shareMenu;
 const shareCalls=[];
 const wx={shareAppMessage:options=>shareCalls.push(options),onShareAppMessage:callback=>{shared=callback;},showShareMenu:options=>{shareMenu=options;},loadSubpackage:options=>{
  packageRequests.push(options.name);subpackages.set(options.name,options);
  if(options.name==='paper-audio')queueMicrotask(options.success);
 },createImage:()=>{
  const image={width:1,height:1,decoded:false,set src(path){
   const fallback=fallbackRows.get(path);
   const row=fallback??manifest.assets.find(r=>r.file===path.split('/').at(-1));
   assert(row&&existsSync(buildDirectory+'/'+path),'资源路径不存在 '+path);
   requestedArt.add(row.name);image.width=row.width;image.height=row.height;image.fallback=fallback?.name;
   pending.push(()=>{
    if(mode==='partial'&&!fallback&&row.name==='homeHero'){failed++;image.onerror();return;}
    if(mode==='partial'&&!fallback&&row.name==='catsPaperCut'){failed++;image.width=0;image.onload();return;}
    image.decoded=true;decodedArt.add(row.name);loaded++;image.onload();
   });
  }};return image;
 },createCanvas:()=>({surface:true,getContext:()=>ctx}),getStorageSync:k=>storage.get(k),setStorageSync:(k,v)=>storage.set(k,structuredClone(v)),getSystemInfoSync:()=>info,onTouchStart:f=>handlers.start=f,onTouchMove:f=>handlers.move=f,onTouchEnd:f=>handlers.end=f,onTouchCancel:f=>handlers.cancel=f,onWindowResize:f=>handlers.resize=f,onShow:f=>handlers.show=f,onHide:f=>handlers.hide=f};
 if(checkDaily)wx.onNetworkStatusChange=f=>handlers.network=f;
 if(audioEnabled)wx.createWebAudioContext=()=>({sampleRate:22050,currentTime:0,destination:{},resume:()=>Promise.resolve(),createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)}),createBufferSource:()=>({connect:noop,start:()=>played++}),createGain:()=>({gain:{value:0},connect:noop})});
 if(audioEnabled){
  wx.createInnerAudioContext=()=>musicOutput={
   get src(){return musicSources.at(-1)??'';},
   set src(file){musicSources.push(file);this.currentTime=0;},
   loop:false,volume:0,currentTime:0,
   play(){assert(existsSync(buildDirectory+'/'+this.src),'微信背景音乐文件不在分包内');musicEvents.push({event:'play',track:this.src,loop:this.loop,volume:this.volume,at:this.currentTime});},
   pause(){musicEvents.push({event:'pause'});},
   seek(at){this.currentTime=at;musicEvents.push({event:'seek',at});},
  };
  wx.vibrateShort=({type})=>vibration.push(type);
 }
 if(!legacy){
  wx.getWindowInfo=()=>info;wx.getMenuButtonBoundingClientRect=()=>({bottom:54});
  if(checkDaily)wx.getNetworkType=({success})=>success({networkType:'wifi'});
 }
 const top=legacy?30:62,layout=productLayout(390,844,top,34),u=layout.unit,center=(layout.top+layout.height-layout.bottom)/2;const trayLayout=trayPlayLayout(layout.height,layout.top,layout.bottom);layout.board=trayLayout.board;
 const sandbox={wx,Date:class extends Date{static now(){return now;}},requestAnimationFrame:f=>{scheduled=f;return ++frames;},console};
 vm.runInNewContext(source,sandbox,{timeout:2000});
 assert(typeof shared==='function'&&shareMenu?.menus?.includes('shareAppMessage'),'微信转发菜单未开通');
 assert(typeof shareMenu.success==='function'&&typeof shareMenu.fail==='function','微信转发菜单缺少诊断回调');
 shareMenu.success();
 assert(JSON.stringify(shared())===JSON.stringify(shareCard),'微信转发内容没有使用分享卡');
 function tick(dt=16){now+=dt;wordmarkDrawn=false;texts=[];positions=[];const f=scheduled;scheduled=undefined;f(now);}
 const touch=(x,y)=>{const p={identifier:1,clientX:x*u,clientY:y*u};handlers.start({touches:[p],changedTouches:[p]});for(let i=0;i<10;i++)handlers.end({touches:[],changedTouches:[p]});tick();};
 const action=label=>{const point=positions.findLast(p=>p.text===label);assert(point,`微信未画出${label}`);touch(point.x,point.y-6);};
 const gestureProbes=[];
 function cancelProbe(cancel){
  const p={identifier:8,clientX:307*u,clientY:(layout.header.y+24)*u},before=JSON.stringify([...storage]);
  handlers.start({touches:[p],changedTouches:[p]});tick();assert((wordmarkDrawn||texts.includes('卷个干净')||texts.includes('卷个')&&texts.includes('干净')),'微信按下就执行了按钮');
  if(cancel)handlers.cancel({touches:[],changedTouches:[p]});else handlers.move({touches:[{...p,clientX:p.clientX+9}],changedTouches:[{...p,clientX:p.clientX+9}]});
  for(let i=0;i<10;i++)handlers.end({touches:[],changedTouches:[p]});tick();
  assert((wordmarkDrawn||texts.includes('卷个干净')||texts.includes('卷个')&&texts.includes('干净'))&&JSON.stringify([...storage])===before,'微信拖动/取消仍激活按钮或改存档');
  gestureProbes.push({kind:cancel?'touchCancel':'累计移动18px返回原点',holdDidNotCommit:true,cancelled:true,duplicateEnds:10});
 }
 const saved=()=>storage.get(windmill?`${mainKey}:wechat-windmill-v1`:mainKey);
 if(checkDaily){
  const {featuredTrayLevel,featuredTrayQuestion,featuredRecordKey,WINDMILL_TRAY_LIST_VERSION,windmillCopy,relayCopy,relayBoard,bookLayout}=await import(`data:text/javascript;base64,${Buffer.from(trialRules.outputFiles[0].text).toString('base64')}`);
  const days=[];
  const reboot=()=>{vm.runInNewContext(source,sandbox,{timeout:15000});tick();};
  tick();assert(texts.includes('开始游戏'),'微信试玩应从自己的新档开局');
  for(let i=0;i<4;i++){
   const date=new Date(Date.UTC(2026,10,23+i)).toISOString().slice(0,10);
   const question=featuredTrayQuestion(date,WINDMILL_TRAY_LIST_VERSION),level=featuredTrayLevel(question),key=featuredRecordKey(question);
   if(i){now=Date.UTC(2026,10,23+i,4);reboot();}
   action(i===0?windmillCopy.entry:i===3?windmillCopy.dailyChallenge:windmillCopy.entryProgress(i));
   assert(texts.includes(i<3?windmillCopy.leaf(i+1):windmillCopy.dailyChallenge),'微信每日盘没有标明正在做的叶片或巧卷');
   assert(saved()?.dailyData?.active?.question?.questionId===question.questionId,'微信每日开局没有采用当日盘');
   const route=createStorageSolver(level).solve(),removed=new Set(),fit=fitBoard(level.ribbons,layout.board.w,layout.board.h,10);
   for(const id of route){
    const point=visibleEndPoint(level.ribbons,removed,id);assert(point,'微信巧卷没有可点的卷头');
    touch(layout.board.x+fit.boardX+point.x*fit.boardScale,layout.board.y+fit.boardY+point.y*fit.boardScale);
    removed.add(id);const partner=clipPartner(level,id);if(partner)removed.add(partner);
    assert(saved().dailyData.active?.tray.events.some(event=>event.kind==='take'&&event.id===id)||saved().dailyData.featuredRecords[key]!==undefined,'微信每日取卷未写入');
    if(!i&&removed.size===1){
     handlers.hide();const before=saved().dailyData.active.tray;
     reboot();action(windmillCopy.resume);
     const after=saved().dailyData.active.tray;
     assert(JSON.stringify(after.events)===JSON.stringify(before.events)&&after.elapsedMs===before.elapsedMs,'微信冷启动没有恢复当日题和计时');
    }
    tick(1200);
   }
   const title=i<3?windmillCopy.leafReady(i+1):windmillCopy.dailyChallenge;
   const resultButton=i<3?windmillCopy.paperReady:windmillCopy.weekTitle;
   for(let elapsed=0;elapsed<2800&&!texts.includes(resultButton);elapsed+=32)tick(32);
   assert(texts.includes(title),'微信每日结算标题与阶段不符');
   assert(saved().dailyData.featuredRecords[key]>0,'微信每日清盘没有持久保存');
   if(i<3){
    action(windmillCopy.paperReady);
    const color=windmillCopy.colors.find(name=>texts.includes(name));assert(color,'微信未画出风车选色');
    action(color);assert(saved().windmillData.leaves.length===i+1,'微信重复触摸回调造成叶片进度错误');
    if(i===2){
     action(windmillCopy.place);assert(saved().windmillData.placed&&texts.includes('我的小屋'),'微信风车不能摆进小屋');
     const book=bookLayout(layout.height,layout.top,layout.bottom);
     touch(313,book.y+83);assert(texts.includes(windmillCopy.catLine('小橘')),'微信小屋不能拨风车');
    }
   }
   days.push({date,questionId:question.questionId,goal:!!saved().dailyData.featuredCraftGoals?.[key]});
  }
  assert(days[3].goal,'微信第 4 天未保存巧卷达成');
  const lastKey=featuredRecordKey(featuredTrayQuestion(days[3].date,WINDMILL_TRAY_LIST_VERSION));
  action(windmillCopy.weekTitle);
  assert(texts.includes(windmillCopy.weekTitle)&&texts.includes(windmillCopy.weekCount(days.filter(day=>day.goal).length)),'微信没有显示已保存的近七天巧卷');
  assert(saved().dailyData.featuredCraftBests[lastKey]===5&&texts.includes(windmillCopy.personalBest(windmillCopy.slotResult(5))),'微信没有恢复第 4 天的最好占格');
  reboot();assert(saved().windmillData.placed&&saved().dailyData.featuredCraftGoals[lastKey],'微信重启丢失作品或巧卷记录');
  action(windmillCopy.todayDone);
  assert(texts.includes(windmillCopy.weekTitle)&&!saved().dailyData.active,'已达标的当日入口应先打开手账');
  action(windmillCopy.again);
  assert(saved().dailyData.active?.tray,'主动重玩应打开同日盘面');
  const {accepted,pending}=saved().dailyData;
  assert(legacy?accepted.length===0&&pending.length===4:accepted.length===4&&pending.length===0,'微信联网或离线清盘回执不一致');
  handlers.network({isConnected:true});handlers.network({isConnected:true});
  const synced=saved().dailyData;
  assert(synced.pending.length===0&&synced.accepted.length===4&&new Set(synced.accepted.map(row=>row.event.questionDate)).size===4,'微信恢复联网时丢失题日或重复接收');
  assert((!windmill||JSON.stringify(storage.get(mainKey))===JSON.stringify(oldSave))&&JSON.stringify(storage.get('roll-it-clean:save:v3'))===JSON.stringify(oldSave),'微信试玩改写了普通存档');
  // 已有免费在途局。为首发包注入奖池集齐的旧档，十次触摸尾回调只允许扣一次。
  if(!windmill){
   const data=structuredClone(saved()),wallet=data.recruitmentData;
   wallet.firstRecruitmentTicketGranted=true;
   Object.assign(wallet.collection,{ownedCats:['orange','black','british'],highestMainLevelCleared:8,freeTickets:1});
   data.dailyData.relay={deal:0,colors:[1,0]};
   const active=JSON.stringify(data.dailyData.active);
   storage.set(mainKey,data);reboot();
   action(relayCopy.title);action(windmillCopy.colors[0]);
   assert(saved().recruitmentData.collection.freeTickets===1,'微信预览选包误扣券');
   action(relayCopy.cost(windmillCopy.colors[0]));
   assert(saved().recruitmentData.collection.freeTickets===0&&saved().dailyData.relay.run?.choice===1,'微信接力开局未保存选包和余额');
   const {level,board}=relayBoard(data.dailyData.relay,1),route=createStorageSolver(level).solve(board.removed);
   const fit=fitBoard(level.ribbons,layout.board.w,layout.board.h,10),gone=new Set(board.removed);
   for(const id of route){
    const point=visibleEndPoint(level.ribbons,gone,id);
    touch(layout.board.x+fit.boardX+point.x*fit.boardScale,layout.board.y+fit.boardY+point.y*fit.boardScale);
    gone.add(id);tick(1200);
    if(gone.size===3){
     handlers.hide();now+=86400000;reboot();
     action(relayCopy.resume);action(relayCopy.resume);
     assert(saved().dailyData.relay.run.tray.events.length===1,'微信跨天接力进度丢失');
    }
   }
   for(let elapsed=0;elapsed<2800&&!texts.includes(relayCopy.win);elapsed+=32)tick(32);
   assert(texts.includes(relayCopy.win)&&saved().dailyData.relay.deal===1&&!saved().dailyData.relay.run,'微信接力未留下一包');
   assert(saved().recruitmentData.collection.freeTickets===0&&JSON.stringify(saved().dailyData.active)===active,'微信续接力改动了免费每日或余额');
  }
  return {windowAPI:legacy?'旧API回退':'新API与胶囊',relayChecked:!windmill,days,accepted:accepted.length,pending:pending.length,reconnectPreservesQuestionDates:true,reloadPersists:true,mainSaveIsolated:true,duplicateEndsPerTouch:10};
 }
 for(let i=0;i<10;i++)tick();assert(!drawn,'分包返回前绘制了图片');
 assert(subpackages.has('paper')&&!subpackages.has('paper-more'),'打开游戏时应先请求首屏分包');
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 for(const name of artPackages){
  const group=subpackages.get(name);assert(group,'缺少阶段请求 '+name);
  if(name==='paper-more')assert(!subpackages.has('paper-rooms'),'场景分包早于通用美术分包请求');
  if(mode==='subpackageFailure'||mode==='roomFailure'&&name==='paper-rooms'){
   group.fail();await flush();
   while(pending.length){pending.splice(0).forEach(f=>f());await flush();}
   continue;
  }
  group.success();await flush();
  assert(pending.length>0,'分包下载后没有创建图片');
  if(name==='paper'){
   assert(!drawn&&!subpackages.has('paper-more'),'首屏图片解码前有图片绘制或后续分包抢跑');
   const start=trayHomeLayout(layout.height,layout.top,layout.bottom).start;
   assert(texts.includes('开始游戏'),'素材未就绪时仍应显示可操作的首页入口');
   assert(start.w>0&&start.h>0,'首屏入口不可触达');
  }
  while(pending.length){pending.splice(0).forEach(f=>f());await flush();}
  tick();
  if(name==='paper')assert(wordmarkDrawn&&loaded<manifest.assets.length,'后续分包就绪前应已绘制首屏标题');
 }
 while(pending.length){pending.splice(0).forEach(f=>f());await flush();}
 tick();
 if(mode!=='subpackageFailure'){
  const expected=manifest.assets.filter(row=>{
   if(mode==='roomFailure'&&paperPackageFor(row.file)==='paper-rooms')return false;
   const originals=paperFallbacks[row.name];
   return !originals||originals.some(key=>!decodedArt.has(key));
  });
  assert(drawn&&requestedArt.size===expected.length&&expected.every(row=>requestedArt.has(row.name)),'图片加载与按需回退不一致');
  assert(loaded===expected.length,'图片解码或猫图回退失败');
  if(mode==='partial')assert(failed===2&&decodedArt.has('catsPaperCut')&&decodedArt.has('homeHero'),'猫图解码失败未回退');
 }else assert(requestedArt.size===fallbackRows.size&&loaded===fallbackRows.size,'分包失败未回退到完整首屏素材');
 if(mode==='partial'||mode==='subpackageFailure')assert(fallbackDraws.has('homeHero'),'首页未绘制回退原画');
 if(mode==='subpackageFailure')assert(['homeWordmark','homePaperRack','homeStartPrint'].every(key=>fallbackDraws.has(key)),'首页标题、收纳架或开始按钮未绘制原画');
 assert(musicEvents.length===0&&!packageRequests.includes('paper-audio'),'首次手势前请求了背景音乐');
 assert((wordmarkDrawn||texts.includes('卷个干净')||texts.includes('卷个')&&texts.includes('干净'))&&!texts.includes('总分 0'),'微信首页未渲染、首屏残留零分或总分错误');
 // 所有点按都走start→end；每次重复10次end，声音开关必须仍只切换一次。
 cancelProbe(false);cancelProbe(true);
 if(mode==='ready'&&!startsMuted){
  let eyelidColors=[];
  ctx.createLinearGradient=()=>({addColorStop:(_,color)=>eyelidColors.push(color)});
  const {hero}=trayHomeLayout(layout.height,layout.top,layout.bottom);
  const face=homeCatTouchRect(hero,'orange');
  touch(face.x+face.w*.55,face.y+face.h*.6);
  tick(180);
  assert(eyelidColors.filter(color=>color==='#f2aa5b').length>=2,'微信首页点小橘后未画出双眼眨眼');
  eyelidColors=[];
  tick(800);
  assert(!eyelidColors.includes('#f2aa5b'),'微信首页小橘眨眼后未恢复');
  ctx.createLinearGradient=()=>({addColorStop:noop});
  gestureProbes.push({kind:'首页点小橘',blinked:true,reopened:true});
 }
 // 胶囊下方才允许点按按钮。
 touch(307,layout.header.y+24);assert(texts.includes('设置'),'设置入口无法点按');
 assert(texts.includes('纸艺音效')&&texts.includes('背景音乐'),'缺少双音频开关');
 const audioSettings=settingsLayout(layout.height,layout.top,layout.bottom);
 const touchControl=control=>touch(control.x+control.w/2,control.y+control.h/2);
 assert(texts.filter(label=>label==='100%').length===2,'旧存档未保留默认音量');
 touchControl(audioSettings.music.lower);
 touchControl(audioSettings.music.lower);
 assert(saved().musicVolume===80&&texts.includes('80%')&&texts.includes('100%'),'背景音乐音量没有独立保存');
 if(audioEnabled&&!startsMuted){await flush();assert(Math.abs(musicOutput.volume-.224)<.002,'微信音乐音量未即时生效');}
 touchControl(audioSettings.sound.lower);
 assert(saved().musicVolume===80&&saved().soundVolume===90&&texts.includes('90%'),'纸艺音效音量没有独立保存');
 touchControl(audioSettings.music.higher);
 touchControl(audioSettings.music.higher);
 touchControl(audioSettings.sound.higher);
 assert(saved().musicVolume===100&&saved().soundVolume===100,'音量未恢复到 100%');

 action('纸艺音效');assert(saved().soundEnabled===startsMuted&&saved().musicEnabled===!startsMuted,'音效切换影响音乐');
 action('背景音乐');assert(saved().musicEnabled===startsMuted&&saved().soundEnabled===startsMuted,'音乐开关影响音效');
 action('背景音乐');action('纸艺音效');assert(saved().soundEnabled===!startsMuted&&saved().musicEnabled===!startsMuted,'音频设置无法恢复');action('返回');
 if(audioEnabled&&!startsMuted){
  await flush();
  assert(musicEvents.some(e=>e.event==='play'&&e.track===chapterTracks[0]&&e.loop),'微信首页背景音乐未循环播放');
  const track=musicOutput.src,sourceAssignments=musicSources.length,requestsBefore=packageRequests.length;
  const positions=[12.5,21.25];
  for(const at of positions){
   musicOutput.currentTime=at;
   handlers.hide();assert(musicEvents.at(-1)?.event==='pause','微信切后台未暂停音乐');
   if(at===positions[1])musicOutput.currentTime=0;
   handlers.show();await flush();
   const played=musicEvents.at(-1);
   assert(played?.event==='play'&&played.track===track&&played.at===at,'微信回前台未从同一音轨和位置续播');
  }
  assert(musicSources.length===sourceAssignments,'同曲续播重设了微信音轨地址');
  assert(packageRequests.length===requestsBefore&&JSON.stringify(packageRequests)===JSON.stringify(allPackages),'微信回前台重复请求分包');
  musicLifecycle={positions,loads:[...packageRequests],extraRequests:packageRequests.length-requestsBefore};
 }
 action('选择关卡');assert(texts.includes('选择关卡'),'选关页未显示');
 const lockedLevel=positions.find(p=>p.text==='02'||p.text==='2');
 assert(lockedLevel,'锁关卡片未显示');
 touch(lockedLevel.x,lockedLevel.y-7);assert(texts.includes('选择关卡'),'锁关可进入');touch(50,layout.header.y+24);
 const tapHomeStart=()=>{const start=trayHomeLayout(layout.height,layout.top,layout.bottom).start;touch(start.x+start.w/2,start.y+start.h/2);};
 tapHomeStart();
 if(mode==='partial'||mode==='subpackageFailure')assert(fallbackDraws.has('catsPaperCut'),'第 1 关未绘制回退猫图');
 if(process.argv.includes('--cat-fallback')){
  action('暂停');action('保存退出');
  if(mode==='subpackageFailure')assert(fallbackDraws.has('homeContinuePrint'),'返回首页未绘制继续按钮原画');
  return {assets:mode,fallbackDraws:[...fallbackDraws]};
 }
 assert(texts.includes(openingLabel(1)),'开始/继续进度错误');assert(saved().tutorialDone,'教学未保存');
 assert(texts.includes('点一条纸，卷进架子。'),'首次收纳教学缺失');
 // 从暂停音效开关、重来、继续与切后台恢复。
 action('暂停');assert(texts.includes('倒计时已暂停'),'暂停未显示计时');action(startsMuted?'声音关':'声音开');assert(saved().soundEnabled===startsMuted,'局内音效未保存');action(startsMuted?'声音开':'声音关');action('重来');assert(texts.includes(openingLabel(1)),'重来失败');
 handlers.hide();tick();assert(texts.includes('继续卷'),'切后台未暂停');tick(5000);handlers.show();action('继续卷');
 const startLevel=1;
 const lastLevel=levels.length;
 const endsAtRooftop=lastLevel===100;
 for(let n=startLevel;n<=lastLevel;n++){
  let rack=emptyStorageBoard(),streak=0,longest=0;
  if(texts.includes('知道了'))touch(180,center+76);
  for(const [index,level] of campaignRounds(n).entries()){
  const removed=new Set(),fit=fitBoard(level.ribbons,layout.board.w,layout.board.h,10);
  for(const id of createStorageSolver(level).solve()){
   for(const step of storageTakeSteps(level,rack,id)){
    streak=step.board.packed>rack.packed?streak+1:0;
    longest=Math.max(longest,streak);
    rack=step.board;
   }
   const target=visibleEndPoint(level.ribbons,removed,id);assert(target,'未找到清关点');
   touch(layout.board.x+fit.boardX+target.x*fit.boardScale,layout.board.y+fit.boardY+target.y*fit.boardScale);
   assert(saved().mainTray.current?.events.some(e=>e.kind==='take'&&e.id===id)||saved().bests[n]!==undefined,`第${n}关 ${id} 实触未移除`);
   removed.add(id);const partner=clipPartner(level,id);if(partner)removed.add(partner);tick(1200);
   if(n===1&&index===0&&removed.size===1)assert(texts.includes('再卷一条同色的。'),'第二卷教学缺失');
   if(n===1&&index===0&&removed.size===2)assert(texts.includes('还差一卷，就能打包。'),'第三卷教学缺失');
  }
  if(index+1<campaignRounds(n).length){
   for(let elapsed=0;elapsed<3200&&saved().mainTray.current?.roundIndex===index;elapsed+=64)tick(64);
   assert(saved().mainTray.current?.roundIndex===index+1,'清盘后未接续下一盘');
  }
  }
  // 用触摸顺序独立核算这一局的印章，猫到家时优先核对猫名。
  const title=n===20?'花花来啦':n===80?'阿狸来啦':n===100?'银豆来啦':
   n<=5?clearCopy.stamp:longest>=3?clearCopy.moments.streak:
   rack.peakSlots===7?clearCopy.moments.rescue:rack.peakSlots===campaignSlotTarget(n)?clearCopy.moments.tidy:clearCopy.stamp;
  for(let elapsed=0;elapsed<2800&&!texts.includes(title);elapsed+=32)tick(32);
  assert(saved().bests[n]===perfectScore(n),`第${n}关成绩未保存`);
  assert(texts.includes(title),`第${n}关应显示「${title}」，实际：${texts.join(' / ')}`);
  assert(texts.includes('分享给朋友'),'主线结算缺少分享入口');
  if(n===1){
   const beforeShare=JSON.stringify(saved());
   assert(!shareCalls.length,'未点击就触发了分享');
   action('分享给朋友');
   const card=shareCalls[0];
   assert(shareCalls.length===1&&card.title===shareCard.title&&card.imageUrl===shareCard.imageUrl,'结算转发次数或分享卡有误');
   assert(typeof card.success==='function'&&typeof card.fail==='function','主动分享缺少诊断回调');
   card.fail({errMsg:'shareAppMessage:fail cancel'});tick();
   assert(texts.includes(title)&&JSON.stringify(saved())===beforeShare,'取消分享改变了通关结算');
  }
  if(n<=5)assert(texts.includes(`${n} / 5`),'缺少第一件手作进度');
  if(n>5&&n<20)assert(texts.includes(`第 ${n} 关 · 花花 ${n} / 20`),'缺少花花进度预告');
  if(n===5){
   action('摆进小屋');assert(saved().sceneDisplayData?.homeShortcut,'摆放杯垫后未开放首页小屋');
   assert(texts.includes('我的小屋'),'摆好杯垫后没有进小屋');action('返回');
  }
  action(n===20?'和花花一起卷':n===80?(n===lastLevel?'带阿狸回家':'带阿狸一起卷'):n===100?(endsAtRooftop?'带银豆去屋顶':'带银豆一起卷'):n===lastLevel?'看看收了多少':n<=5?`继续第 ${n+1} 关`:'下一关');
  assert(texts.includes(n===lastLevel?(endsAtRooftop?'屋顶手作桌':'又收好一摞'):openingLabel(n+1)),'下一关或终章入口无法点按');
  if(n%20===0&&n<lastLevel){
   const scene=n/20+1;
   assert(saved().sceneDisplayData.selectedSceneId===scene&&saved().sceneDisplayData.enteredChapter===scene,'新章节没有保存换房');
   assert(texts.includes(`搬进${chapterRooms[scene-1]}啦`),`第 ${n+1} 关没有画出换房纸签：${JSON.stringify(texts)}`);
   if(audioEnabled&&!startsMuted){
    await flush();tick(1700);
    assert(musicOutput?.src===chapterTracks[scene-1]&&Math.abs(musicOutput.volume-.28*10**(-9/20))<.008,
     `第 ${scene} 章未切换并压低音乐：${musicOutput?.src} @ ${musicOutput?.volume}`);
   }
   chapterTransitions.push({level:n+1,scene});
  }
  if(n===20)assert(saved().companionCat==='calico','第20关邀请未带上花花');
  if(n===100)assert(saved().companionCat==='american'&&saved().recruitmentData.collection.ownedCats.includes('american'),'第100关未保存银豆的所有权和陪伴');
  if(n===80)assert(saved().companionCat==='tabby','第80关邀请未带上阿狸');
 }
 const savedTotal=()=>Object.values(saved().bests).reduce((sum,score)=>sum+score,0);
 assert(savedTotal()===perfectTotal&&saved().currentLevel===lastLevel,'本批总分或进度错误');
 if(endsAtRooftop){
  action('返回');assert(texts.includes('选择关卡'),'屋顶工作台未返回首页');
  action('选择关卡');action(String(lastLevel));assert(texts.includes(openingLabel(lastLevel)),'终章后无法重玩末关');
 }else{
  assert(texts.includes('总分')&&texts.includes(String(perfectTotal))&&texts.includes(`已收好 ${lastLevel} 关`),'本批总分未显示');
  action('通关成绩');assert(texts.includes('选择关卡'),'成绩页选关失败');action('返回');assert(texts.includes('又收好一摞'),'选关返回错误');action('回到首页');assert((wordmarkDrawn||texts.includes('卷个干净')||texts.includes('卷个')&&texts.includes('干净')),'成绩页回首页失败');
  tapHomeStart();
 }
 action('加一格');action('再想想');assert(!saved().mainTray.expandedLevels.length,'取消扩格错误发权');
 action('加一格');action('打开格子');assert(saved().mainTray.expandedLevels.includes(lastLevel),'主线扩格未保存');
 action('打乱');action('重新打乱');assert(saved().mainTray.current.events.at(-1).kind==='shuffle','主线打乱未保存');
 action('暂停');action('重来');assert(saved().mainTray.current.initialCapacity===7&&!saved().mainTray.expandedLevels.includes(lastLevel)&&!saved().mainTray.current.events.length,'重玩未重置扩格和打乱');
 const last=campaignRounds(lastLevel)[0],id=createStorageSolver(last).solve([],7)[0],target=visibleEndPoint(last.ribbons,new Set(),id),fit=fitBoard(last.ribbons,layout.board.w,layout.board.h,10);
 touch(layout.board.x+fit.boardX+target.x*fit.boardScale,layout.board.y+fit.boardY+target.y*fit.boardScale);tick(1200);action('撤回一步');action('撤回');assert(saved().mainTray.current.events.at(-1).kind==='undo','主线撤回未保存');
 action('暂停');action('保存退出');
 handlers.resize();handlers.show();tick();await flush();
 if(audioEnabled&&!startsMuted){
  assert(played>0,'未覆盖音效分支');
  assert(vibration.includes('light')&&vibration.includes('medium'),'未覆盖落槽及打包触感');
  assert(chapterTracks.every(track=>musicEvents.some(e=>e.event==='play'&&e.track===track&&e.loop)),'五章音乐未全部循环播放');
  assert(packageRequests.filter(name=>name==='paper-audio').length===1,'切换章节时重复下载音乐包');
 }
 assert(JSON.stringify(storage.get('roll-it-clean:save:v3'))===JSON.stringify(oldSave),'新版覆盖了旧版存档');
 // 重载同一构建产物，验证原生对象存档确实恢复。
 vm.runInNewContext(source,sandbox,{timeout:15000});tick();assert(savedTotal()===perfectTotal,'重启丢失总分');tapHomeStart();assert(texts.includes(openingLabel(lastLevel))&&!texts.includes('跳过教学'),'重启进度/教学恢复错误');
 return {gestureChecks:{gestureProbes,duplicateEndsPerTouch:10,allActionsConfirmedOnEnd:true},windowAPI:legacy?'旧API回退':'新API与胶囊',assets:mode,startsMuted,frames,loaded,failed,drawCalls:drawn,mainlineLevelsVerified:lastLevel,completeFlow:true,mainlineTray:true,inGameUndoAndExpansion:true,cancelAndRestart:true,settingsPersist:true,reloadPersists:true,audio:audioEnabled?'缓冲合成':'静音回退',played,musicLifecycle,chapterTransitions,safeTop:top,controlTop:layout.header.y*u,footerCatsOutsideBoard:trayLayout.companion.y>layout.board.y+layout.board.h&&trayLayout.companion.y+trayLayout.companion.h<=layout.height-layout.bottom};
}
const catFallback=process.argv.includes('--cat-fallback');
const stubRuns=catFallback?[await run(false,false,'subpackageFailure'),await run(false,false,'partial')]
 :checkDaily?[await run(false),await run(true)]:[await run(false),await run(true,false,'subpackageFailure'),await run(false,true,'partial'),await run(false,true,'ready',true),await run(false,false,'roomFailure')];
if(catFallback){console.log('首页和第 1 关猫咪回退通过',JSON.stringify(stubRuns));process.exit(0);}
const result={staticCheck:true,subpackageChecked:true,stubRuns,realDevice:false};
const outputDirectory=windmill?trialDirectory:process.env.ROLL_IT_CLEAN_WECHAT_OUT??'artifacts';mkdirSync(outputDirectory,{recursive:true});writeFileSync(`${outputDirectory}/wechat-result.json`,JSON.stringify(result,null,2));console.log(`微信产物静态检查及 ${result.stubRuns.length} 组 API 桩完整流程通过（未做微信真机验证）`,result);
