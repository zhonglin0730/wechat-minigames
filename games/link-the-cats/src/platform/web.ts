import {matchPitch,paperNote,rushNotes,playRush,dashSound} from './paper-sound.ts';
import {createMusic} from './music.ts';
import { createProduct } from '../render/product.ts';
import { courtyardTitle } from '../render/courtyard.ts';
import { text } from '../render/paint.ts';
import { SAVE_KEY, freshProgress, type StoragePort } from './store.ts';
import {createRetention,RETENTION_KEY} from './retention.ts';
import {travelId,voyageStart} from '../core/itinerary.ts';
import { pawTask } from '../core/paw.ts';
import { campaignLevels, journeyLevels, getLevel } from '../content/levels.ts';
import { createGame } from '../core/game.ts';
import { ASSET_FILES, roomKeys } from './assets.ts';
import { words } from '../copy.ts';
import type { Art, Control, SoundName } from '../render/types.ts';
const music=createMusic(()=>new Audio(),'assets/paper/');
const root=document.querySelector<HTMLElement>('#app')!,canvas=document.querySelector<HTMLCanvasElement>('#game')!;
const c=canvas.getContext('2d',{alpha:false})!,overlay=document.querySelector<HTMLElement>('#controls')!,status=document.querySelector('#status')!;
const boot=document.querySelector<HTMLElement>('#boot')!,bootStatus=document.querySelector<HTMLElement>('#boot-status')!;
const retry=document.querySelector<HTMLButtonElement>('#boot-retry')!;
let app:ReturnType<typeof createProduct>|undefined,dpr=1,loading=false;
type ArtKey=keyof typeof ASSET_FILES;
const images=new Map<ArtKey,HTMLImageElement>();
const critical=['heads','materials'] as const;
let audio:AudioContext|undefined;
let paper:AudioBuffer|undefined;
let impact:AudioBuffer|undefined;
const params=new URLSearchParams(location.search);
const previewName=params.get('preview'),requestedLevel=params.get('level');
const requestedNumber=requestedLevel&&/^[1-9]\d{0,3}$/.test(requestedLevel)?Number(requestedLevel):0;
const directLevel=requestedNumber?getLevel(travelId(requestedNumber)):undefined;
const preview=directLevel?{id:directLevel.id,title:'第 '+directLevel.number+' 关'}:
  previewName==='reveal'?{id:'4',title:'揭开猫片'}:
  previewName==='rhythm'?{id:'8',title:'窗边午后'}:
  previewName==='bell'?{id:'12',title:'找回风铃'}:
  previewName==='piles'?{id:'72',title:'叠层试玩'}:undefined;
const rooms=previewName==='rooms'&&!preview;
const roomPreview=rooms||previewName==='roof'?72:previewName==='lamp'?24:previewName==='desk'?15:previewName==='basket'?9:previewName==='chime'||previewName==='window'?12:0;
const albumPreview=!preview&&(previewName==='album'||previewName==='finale');
const rosterPreview=previewName==='roster'||previewName==='portrait'||albumPreview;
const track=preview||roomPreview||rosterPreview?undefined:createRetention({
  read:()=>localStorage.getItem(RETENTION_KEY),
  write:raw=>localStorage.setItem(RETENTION_KEY,raw),
},()=>!!localStorage.getItem(SAVE_KEY));
function foreground(){if(app&&!document.hidden)track?.('open');}
function webStorage():StoragePort {
  if(!preview&&!roomPreview&&!rosterPreview){
    // A second copy of the fixed link can finish a level while this page sleeps.
    // Compare the exact stored text, including changes within the same run.
    let saved:string|null;
    const changed=()=>localStorage.getItem(SAVE_KEY)!==saved;
    function refresh(){
      try{if(!changed())return;}
      catch{return;} // The normal read/write retry handles storage access errors.
      app?.progressChanged();
    }
    window.addEventListener('storage',event=>{
      if(event.key===SAVE_KEY||event.key===null)refresh();
    });
    window.addEventListener('pageshow',refresh);
    return {
      read(){return saved=localStorage.getItem(SAVE_KEY);},
      write(value){
        // A save on pagehide may run before the storage event is delivered.
        if(changed()){
          queueMicrotask(refresh);
          throw Error('另一页已更新进度');
        }
        localStorage.setItem(SAVE_KEY,value);
        saved=value;
      }
    };
  }
  // Shareable excerpts use an in-memory save.
  const progress=freshProgress();
  if(preview){
    const level=getLevel(preview.id)!;
    progress.sequence=1;progress.lastSampleId=level.id;progress.growth.cleared=Math.min(72,level.number-1);
    if(level.number>72){progress.growth.journeyCleared=Math.min(68,level.number-73);progress.owned=[0,1];}
    if(level.number>=voyageStart){
      progress.growth.voyage=level.number-voyageStart;
      for(let n=voyageStart;n<level.number;n++)progress.records[travelId(n)]={clears:1,stars:1,score:0,lastRunId:'ltc-0'};
    }
    progress.active=createGame(level,'ltc-1').snapshot();
    const cat=Number(params.get('cat'));
    if(params.has('cat')&&Number.isInteger(cat)&&cat>=0&&cat<8){
      progress.owned=[0,1,2,3,4,5,6,7];
      progress.companion=progress.owned[cat];
    }
    progress.active.companionAtStart=progress.companion;
  }else if(rosterPreview||rooms){
    progress.owned=[0,1,2,3,4,5,6,7];
    if(albumPreview){
      progress.growth.cleared=72;progress.growth.journeyCleared=68;
      for(const level of [...campaignLevels,...journeyLevels]){
        if(pawTask(level))progress.records[level.id]={score:1000,stars:3,clears:1,lastRunId:'ltc-1',paw:true};
      }
    }
    if(rooms){
      progress.growth.cleared=72;progress.growth.journeyCleared=68;
      progress.companion=progress.owned[Number(params.get('cat'))]??0;
    }
  }
  else progress.growth.cleared=roomPreview;
  let raw=JSON.stringify(progress);
  return {read:()=>raw,write:value=>{raw=value;}};
}
function sound(name:SoundName,combo:number){
  const Audio=(window as any).AudioContext??(window as any).webkitAudioContext;if(!Audio)return;
  audio??=new Audio();if(!audio)return;void audio.resume();
  if(dashSound(audio,name,combo))return;
  const chord=rushNotes(name,combo);
  if(chord)return playRush(audio,impact??=paperNote(audio,392,true),chord);
  if(name==='match'){
    const source=audio.createBufferSource();
    paper??=paperNote(audio,matchPitch(1));
    source.buffer=paper;source.playbackRate.value=matchPitch(combo)/matchPitch(1);
    source.connect(audio.destination);
    source.onended=()=>source.disconnect();source.start();return;
  }
  const now=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type=name==='invalid'||name==='bell'?'sine':'triangle';
  const frequency=name==='bell'?1318.51:name==='reveal'?460:name==='win'?659.25:name==='invalid'?185:name==='timeout'?246.94:392;
  osc.frequency.setValueAtTime(frequency,now);
  if(name==='reveal')osc.frequency.exponentialRampToValueAtTime(255,now+.13);
  const duration=name==='bell'?.43:name==='win'?.36:name==='reveal'?.19:.075;
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(name==='invalid'?.018:.035,now+.006);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain);gain.connect(audio.destination);
  osc.start(now);osc.stop(now+duration+.025);osc.onended=()=>{osc.disconnect();gain.disconnect();};
}
const buttons=new Map<string,{node:HTMLButtonElement,control:Control}>();
let previous:Control[]=[];
function sameControl(a:Control,b:Control){
  return a.id===b.id&&a.label===b.label&&a.disabled===b.disabled&&a.pressed===b.pressed&&
    a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h;
}
function syncButtons(controls:Control[]){
  if(controls===previous||controls.length===previous.length&&controls.every((c,i)=>sameControl(c,previous[i])))return;
  const active=document.activeElement;
  const focused=active instanceof HTMLButtonElement?buttons.get(active.id)?.control:undefined;
  const ids=new Set(controls.map(c=>c.id));
  for(const [id,{node}] of buttons){
    if(!ids.has(id)){node.remove();buttons.delete(id);}
  }
  // Keep unchanged tiles in place when the cancel button appears or a pair disappears.
  let cursor=overlay.firstElementChild;
  for(const control of controls){
    const entry=buttons.get(control.id);
    const node=entry?.node??document.createElement('button');
    const old=entry?.control;
    if(!old||!sameControl(control,old)){
      if(!old)node.id=control.id;
      if(old?.label!==control.label)node.textContent=control.label;
      node.disabled=!!control.disabled;
      if(control.pressed===undefined)node.removeAttribute('aria-pressed');
      else node.setAttribute('aria-pressed',String(control.pressed));
      if(!old||old.x!==control.x||old.y!==control.y||old.w!==control.w||old.h!==control.h){
        Object.assign(node.style,{left:control.x+'px',top:control.y+'px',width:control.w+'px',height:control.h+'px'});
      }
      buttons.set(control.id,{node,control});
    }
    if(node!==cursor)overlay.insertBefore(node,cursor);
    cursor=node.nextElementSibling;
  }
  previous=controls;
  if(focused&&document.activeElement!==active){
    let target=buttons.get(focused.id)?.node;
    if(!target&&focused.id.startsWith('tile-')){
      let nearest=Infinity;
      for(const c of controls){
        if(c.disabled||!c.id.startsWith('tile-'))continue;
        const distance=(c.x-focused.x)**2+(c.y-focused.y)**2;
        if(distance<nearest){nearest=distance;target=buttons.get(c.id)!.node;}
      }
    }
    target?.focus({preventScroll:true});
  }
}
// 把中文字体的首次解析分到空闲帧。进关和结算都不等预热。
let boardPrepared=false,resultPrepared=false,finalePrepared=false;
function prepareFonts(scene:'board'|'result'|'finale',title:string){
  if(typeof requestIdleCallback!=='function')return;
  const sample=document.createElement('canvas').getContext('2d');
  if(!sample)return;
  const lines=scene==='board'?[
    ()=>text(sample,title,0,30,12,undefined,'left',650),
    ()=>text(sample,words.score+' 0',0,30,12,undefined,'left'),
  ]:scene==='finale'?[
    ()=>text(sample,'回到旅行册',0,30,18,undefined,'left',750),
    ()=>courtyardTitle(sample,title,150,50,Math.min(53,canvas.width/dpr*.128)),
    ()=>text(sample,'第 140 关   ·   再访篇完成',150,30,14,undefined,'center',650),
    ()=>text(sample,'从第一扇窗，到今晚的屋顶',150,30,15),
    ()=>text(sample,'点夜空，放一朵猫爪烟花',150,30,13),
  ]:[
    ()=>courtyardTitle(sample,title,150,50,Math.min(39,canvas.width/dpr*.094)),
    ()=>text(sample,words.score+'  100',150,30,23,undefined,'center',650),
    ()=>text(sample,words.next,150,30,18,undefined,'center',750),
    ()=>text(sample,words.home,150,30,15),
    ()=>text(sample,words.levels,150,30,15),
  ];
  // The first idle window after the home screen is often shorter than a
  // text draw. Allow a few later frames, without polling all game long.
  let skips=0;
  function next(deadline:IdleDeadline){
    if(scene==='board'&&!buttons.has('start'))return;
    if(scene==='finale'||deadline.timeRemaining()>=4)lines.shift()!();
    else if(++skips>=8)return;
    if(lines.length)requestAnimationFrame(()=>requestIdleCallback(next));
  }
  requestIdleCallback(next);
}
function update(){
  if(!app)return;const s=app.ui();
  syncButtons(s.controls);
  if(!boardPrepared&&buttons.has('start')){
    boardPrepared=true;
    prepareFonts('board','第 1 关');
  }else if(!finalePrepared&&(s.levelId==='journey-68'||buttons.has('album-finale'))){
    finalePrepared=true;
    prepareFonts('finale','一路有你');
  }else if(!resultPrepared&&s.levelId&&s.levelId!=='journey-68'&&buttons.has('hint')){
    resultPrepared=true;
    prepareFonts('result',s.levelId==='1'?words.firstWin:words.win);
  }
  const label=s.feedback ?? (s.levelId?'第 '+(getLevel(s.levelId)?.number??s.levelId)+' 关，本关分 '+s.score:words.title);
  if(status.textContent!==label)status.textContent=label;
}
let slowFrames=0,lastFrame=0;
function setPixels(rect:DOMRect,ratio:number){
  dpr=ratio;
  canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
  c.setTransform(dpr,0,0,dpr,0,0);
  slowFrames=lastFrame=0;
}
let lastSize='';
function resize(){
  if(!app)return;
  const rect=canvas.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;
  const style=getComputedStyle(document.documentElement);
  const inset=(side:string)=>Math.max(12,parseFloat(style.getPropertyValue('--safe-'+side))||0);
  const top=inset('top'),bottom=inset('bottom');
  const size=[rect.width,rect.height,top,bottom,devicePixelRatio].join('/');
  if(size===lastSize||!app.resize(rect.width,rect.height,top,bottom))return;
  const repaint=!!lastSize;
  lastSize=size;
  setPixels(rect,Math.min(devicePixelRatio||1,2));
  // ResizeObserver can run after the frame has painted. Resizing erases the
  // bitmap, so draw the new hit areas and the new pixels together.
  if(repaint){app.draw(performance.now());update();}
}
function loadImage(key:ArtKey,blocking:boolean,attempt:number):Promise<HTMLImageElement>{
  const cached=images.get(key);
  if(cached)return Promise.resolve(cached);
  return new Promise((resolve,reject)=>{
    const image=new Image();
    let settled=false;
    // The two board sheets arrive first. On the home route, finish the
    // companion and its lettering ahead of the optional room collection.
    const cover=!preview&&!roomPreview&&!rosterPreview&&(key.startsWith('courtyard')||key==='homeInk');
    image.fetchPriority=blocking||cover?'high':'low';
    const timeout=window.setTimeout(()=>fail(),blocking?8000:25000);
    function finish(){
      if(settled)return false;
      settled=true;
      window.clearTimeout(timeout);image.onload=image.onerror=null;
      return true;
    }
    function fail(){
      if(!finish())return;
      image.removeAttribute('src');reject(new Error('图片未加载：'+key));
    }
    image.onload=async()=>{
      try{
        // Decode before exposing the image to Canvas, avoiding a lazy decode in the first draw.
        if(image.decode)await image.decode();
        if(finish()){images.set(key,image);resolve(image);}
      }catch{fail();}
    };
    image.onerror=fail;
    image.src='./assets/paper/'+ASSET_FILES[key]+(attempt?'?retry='+attempt:'');
  });
}
// 从压缩文件异步创建位图。通过 Image.decode() 的图片在 Canvas 首次绘制时仍可能同步解码。
const scenes=[...roomKeys,'roomProps','laterRoomProps','garden','visitor','gardenProps','evenings'] as const;
type SceneKey=typeof scenes[number];
function isScene(key:ArtKey):key is SceneKey{return scenes.some(name=>name===key);}
async function sceneBitmap(key:SceneKey){
  const controller=new AbortController();
  async function decode(){
    const response=await fetch('./assets/paper/'+ASSET_FILES[key],{signal:controller.signal,priority:'low'});
    if(!response.ok)throw Error('场景未加载 '+key);
    const image=await createImageBitmap(await response.blob());
    if(controller.signal.aborted){
      image.close();
      throw Error('场景已超时 '+key);
    }
    // 两种画布来源保留统一的资源地址，便于核对场景和图集。
    return Object.assign(image,{src:response.url});
  }
  // 中止网络请求不会中止已经开始的位图解码，两段共用同一个截止时间。
  let timer=0;
  const timeout=new Promise<never>((_,reject)=>{
    timer=window.setTimeout(()=>{controller.abort();reject(Error('场景加载超时 '+key));},25000);
  });
  try{return await Promise.race([decode(),timeout]);}
  finally{clearTimeout(timer);}
}

// Keep the board playable while optional pictures download. Only restart failed requests.
function loadScenery(art:Art){
  const missing=new Set<ArtKey>();
  let nextAttempt=1,timer=0;
  function request(key:ArtKey,attempt:number){
    function failed(){
      missing.add(key);
      if(!attempt&&!timer)timer=window.setTimeout(recover,2000);
    }
    if(!attempt&&typeof createImageBitmap==='function'&&typeof AbortController==='function'&&isScene(key)){
      void sceneBitmap(key).then(image=>{art[key]=image;},failed);
    }else void loadImage(key,false,attempt).then(image=>{art[key]=image;},failed);
  }
  function retry(){
    if(!missing.size)return;
    const attempt=nextAttempt++;
    for(const key of missing)request(key,attempt);
    missing.clear();
  }
  function recover(){
    clearTimeout(timer);timer=0;
    if(!document.hidden&&navigator.onLine)retry();
  }
  window.addEventListener('online',recover);
  document.addEventListener('visibilitychange',recover);
  for(const key of Object.keys(ASSET_FILES) as ArtKey[]){
    if(!art[key])request(key,0);
  }
  return {missing,retry};
}
function savePhoto(image:CanvasImageSource,title:string){
  const link=document.createElement('a');
  link.download=title+'.jpg';
  link.href=(image as HTMLCanvasElement).toDataURL('image/jpeg',.94);
  link.click();
}
async function sharePhoto(image:CanvasImageSource,title:string){
  const blob=await new Promise<Blob|null>(done=>(image as HTMLCanvasElement).toBlob(done,'image/jpeg',.94));
  if(!blob)throw Error('图片生成失败');
  const file=new File([blob],'连个喵喵.jpg',{type:blob.type});
  // Drop playtest parameters and URL fragments. A friend opens their own game.
  const data={title,text:title,url:new URL('./',location.href).href,files:[file]};
  if(!navigator.canShare(data))return savePhoto(image,title);
  try{await navigator.share(data);}
  catch(error){
    if(!(error instanceof DOMException&&error.name==='AbortError'))savePhoto(image,title);
  }
}
let attempts=0;
async function loadArt(){
  if(loading||app)return;
  loading=true;boot.dataset.state='art';bootStatus.textContent='正在准备棋盘…';retry.hidden=true;
  const attempt=attempts++;
  try{
    const settled=await Promise.allSettled(critical.map(key=>loadImage(key,true,attempt)));
    const [heads,materials]=settled;
    if(heads.status!=='fulfilled'||materials.status!=='fulfilled'){
      bootStatus.textContent='棋盘没加载好，请再试一次';retry.hidden=false;
      return;
    }
    const art:Art={heads:heads.value,materials:materials.value};
    app=createProduct(c,{
      art,scenery:loadScenery(art),
      storage:webStorage(),track,
      photo:{label:'保存照片',send:savePhoto,share:typeof navigator.share==='function'&&typeof navigator.canShare==='function'?sharePhoto:undefined},
      wallTime:()=>Date.now(),sound,music:music.select,
      haptic:()=>{navigator.vibrate?.(12)},
      makeSurface(w,h){
        const image=document.createElement('canvas');
        image.width=w;image.height=h;
        image.addEventListener('contextrestored',restoreSurfaces);
        return {image,ctx:image.getContext('2d')!};
      },
    });
    foreground();
    if(preview){document.title=preview.title+' · 连个喵喵';app.activate('start');}
    if(rosterPreview)document.title='八猫试玩 · 连个喵喵';
    if(albumPreview){
      document.title='旅行册 · 连个喵喵';
      app.activate('cats');app.activate('album');
      if(previewName==='finale')app.activate('album-finale');
    }
    if(previewName==='portrait'&&!preview){app.activate('cats');app.activate('recruit');}
    if(roomPreview&&!preview){
      document.title=(previewName==='roof'?'屋顶星夜':previewName==='lamp'?'点亮台灯':previewName==='desk'?'手作书桌':previewName==='window'?'阳光窗台':roomPreview===12?'拨响风铃':'藤编睡篮')+' · 连个喵喵';
      app.activate('room');
      if(rooms){
        document.title='六间猫屋 · 连个喵喵';
        const n=Number(params.get('room'));
        for(let i=6;i>(Number.isInteger(n)&&n>=1&&n<=6?n:1);i--)app.activate('room-prev');
      }
    }
    resize();
    requestAnimationFrame(frame);
  }finally{loading=false;}
}
retry.onclick=()=>{void loadArt();};
function point(event:PointerEvent){const r=canvas.getBoundingClientRect();return {x:event.clientX-r.left,y:event.clientY-r.top};}
root.addEventListener('pointerdown',event=>{if(!app||event.button!==0)return;event.preventDefault();const p=point(event);root.setPointerCapture(event.pointerId);app.pointerDown(event.pointerId,p.x,p.y);});
root.addEventListener('pointermove',event=>{const samples=event.getCoalescedEvents?.();for(const sample of samples?.length?samples:[event]){const p=point(sample);app?.pointerMove(event.pointerId,p.x,p.y);}});
root.addEventListener('pointerup',event=>{
  if(!app)return;
  music.touch();event.preventDefault();const p=point(event);app?.pointerUp(event.pointerId,p.x,p.y,performance.now());
  if(root.hasPointerCapture(event.pointerId))root.releasePointerCapture(event.pointerId);
  update();
});
root.addEventListener('pointercancel',event=>app?.pointerCancel(event.pointerId));
root.addEventListener('lostpointercapture',event=>app?.pointerCancel(event.pointerId));
root.addEventListener('click',event=>{
  if(!app)return;
  event.preventDefault();
  if(event.isTrusted&&event.detail===0&&!(event as PointerEvent).pointerType){
    const target=(event.target as HTMLElement).closest('button');if(target){app?.activateControl(target.id,performance.now());update();}
  }
});
overlay.addEventListener('focusin',event=>app?.focus((event.target as HTMLElement).id));
overlay.addEventListener('focusout',()=>app?.focus(''));
document.addEventListener('visibilitychange',()=>{
  foreground();
  music.background(document.hidden);if(document.hidden){app?.pause();void audio?.suspend();}else{app?.resetClock();resize();}update();
});
window.addEventListener('pagehide',()=>{music.background(true);app?.pause();void audio?.suspend();});
window.addEventListener('pageshow',()=>{foreground();music.background(document.hidden);app?.resetClock();resize();});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(root);
window.addEventListener('resize',resize);
// Restored canvases are blank even when their dimensions and art keys match.
function restoreSurfaces(){app?.invalidateSurfaces()}
canvas.addEventListener('contextrestored',restoreSurfaces);
function frame(now:number){
  requestAnimationFrame(frame);
  // A slow software renderer can spend most of the paw warning drawing a
  // single high-density frame. Keep CSS coordinates and active touches intact.
  if(dpr>1.25){
    const gap=lastFrame?now-lastFrame:0;
    lastFrame=now;
    slowFrames=document.hidden||gap>200?0:gap>=60?slowFrames+1:Math.max(0,slowFrames-2);
    if(slowFrames>=12){
      const rect=canvas.getBoundingClientRect();
      if(rect.width>0&&rect.height>0)setPixels(rect,1.25);
    }
  }
  c.setTransform(dpr,0,0,dpr,0,0);
  app?.draw(now);update();
  if(!boot.hidden&&overlay.childElementCount)boot.hidden=true;
}
Object.defineProperty(window,'__linkGame',{get:()=>app?.state()});
void loadArt();

