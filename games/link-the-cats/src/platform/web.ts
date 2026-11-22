import { createProduct } from '../render/product.ts';
import { SAVE_KEY, freshProgress, type StoragePort } from './store.ts';
import { getLevel } from '../content/levels.ts';
import { createGame } from '../core/game.ts';
import { ASSET_FILES } from './assets.ts';
import { words } from '../copy.ts';
import type { Art, SoundName } from '../render/types.ts';
const root=document.querySelector<HTMLElement>('#app')!,canvas=document.querySelector<HTMLCanvasElement>('#game')!;
const c=canvas.getContext('2d',{alpha:false})!,overlay=document.querySelector<HTMLElement>('#controls')!,status=document.querySelector('#status')!;
let app:ReturnType<typeof createProduct>|undefined,dpr=1,signature='',loading=false,loadFailed=false;
let audio:AudioContext|undefined;
const params=new URLSearchParams(location.search);
const previewName=params.get('preview'),requestedLevel=params.get('level');
const directLevel=requestedLevel&&/^[1-9]\d?$/.test(requestedLevel)?getLevel(requestedLevel):undefined;
const preview=directLevel?{id:directLevel.id,title:'第 '+directLevel.number+' 关'}:
  previewName==='reveal'?{id:'4',title:'揭开猫片'}:
  previewName==='rhythm'?{id:'8',title:'窗边午后'}:
  previewName==='bell'?{id:'12',title:'找回风铃'}:
  previewName==='piles'?{id:'72',title:'叠层试玩'}:undefined;
const roomPreview=previewName==='desk'?15:previewName==='basket'?9:previewName==='chime'||previewName==='window'?12:0;
const rosterPreview=previewName==='roster';
function webStorage():StoragePort {
  if(!preview&&!roomPreview&&!rosterPreview)return {read:()=>localStorage.getItem(SAVE_KEY),write:value=>localStorage.setItem(SAVE_KEY,value)};
  // Shareable excerpts use an in-memory save.
  const progress=freshProgress();
  if(preview){
    const level=getLevel(preview.id)!;
    progress.sequence=1;progress.lastSampleId=level.id;progress.growth.cleared=level.number-1;
    progress.active=createGame(level,'ltc-1').snapshot();
  }else if(rosterPreview)progress.owned=[0,1,2,3,4,5,6,7];
  else progress.growth.cleared=roomPreview;
  let raw=JSON.stringify(progress);
  return {read:()=>raw,write:value=>{raw=value;}};
}
function sound(name:SoundName,combo:number){
  const Audio=(window as any).AudioContext??(window as any).webkitAudioContext;if(!Audio)return;
  audio??=new Audio();if(!audio)return;void audio.resume();
  const now=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  const notes=[523.25,587.33,659.25,783.99,880,1046.5];
  osc.type=name==='invalid'||name==='bell'?'sine':'triangle';
  const frequency=name==='match'?notes[Math.min(5,Math.max(0,combo-1))]:name==='bell'?1318.51:name==='reveal'?460:name==='win'?659.25:name==='invalid'?185:name==='timeout'?246.94:392;
  osc.frequency.setValueAtTime(frequency,now);
  if(name==='reveal')osc.frequency.exponentialRampToValueAtTime(255,now+.13);
  const duration=name==='bell'?.43:name==='win'?.36:name==='reveal'?.19:name==='match'?.13:.075;
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(name==='invalid'?.018:.035,now+.006);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain);gain.connect(audio.destination);
  osc.start(now);osc.stop(now+duration+.025);osc.onended=()=>{osc.disconnect();gain.disconnect();};
}
function update(){
  if(!app)return;const s=app.ui();
  const next=JSON.stringify(s.controls);if(signature!==next){
    signature=next;const active=(document.activeElement as HTMLElement)?.id;
    overlay.replaceChildren(...s.controls.map(control=>{
      const button=document.createElement('button');button.id=control.id;button.textContent=control.label;button.disabled=!!control.disabled;
      if(control.pressed!==undefined)button.setAttribute('aria-pressed',String(control.pressed));
      Object.assign(button.style,{left:control.x+'px',top:control.y+'px',width:control.w+'px',height:control.h+'px'});
      return button;
    }));
    if(active)document.getElementById(active)?.focus({preventScroll:true});
  }
  const label=s.feedback ?? (s.levelId?'第 '+s.levelId+' 关，本关分 '+s.score:words.title);
  if(status.textContent!==label)status.textContent=label;
}
function resize(){
  const rect=canvas.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;
  const style=getComputedStyle(document.documentElement);
  if(app&&!app.resize(rect.width,rect.height,Math.max(12,parseFloat(style.getPropertyValue('--safe-top'))||0),Math.max(12,parseFloat(style.getPropertyValue('--safe-bottom'))||0)))return;
  dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
  c.setTransform(dpr,0,0,dpr,0,0);signature='';
}
async function loadArt(){
  if(loading)return;loading=true;loadFailed=false;
  try{
    const entries=await Promise.all(Object.entries(ASSET_FILES).map(async([name,file])=>{
      const image=new Image();image.src='./assets/paper/'+file;await image.decode();return [name,image] as const;
    }));
    app=createProduct(c,{
      art:Object.fromEntries(entries) as unknown as Art,
      storage:webStorage(),
      wallTime:()=>Date.now(),sound,
      makeSurface(w,h){const image=document.createElement('canvas');image.width=w;image.height=h;return {image,ctx:image.getContext('2d')!};},
    });
    if(preview){document.title=preview.title+' · 连个猫猫';app.activate('start');}
    if(rosterPreview)document.title='八猫试玩 · 连个猫猫';
    if(roomPreview){
      document.title=(previewName==='desk'?'手作书桌':previewName==='window'?'阳光窗台':roomPreview===12?'拨响风铃':'藤编睡篮')+' · 连个猫猫';
      app.activate('room');
    }
    resize();update();
  }catch(error){console.error('猫片加载失败',error);loadFailed=true;}finally{loading=false;}
}
function point(event:PointerEvent){const r=canvas.getBoundingClientRect();return {x:event.clientX-r.left,y:event.clientY-r.top};}
root.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();const p=point(event);root.setPointerCapture(event.pointerId);app?.pointerDown(event.pointerId,p.x,p.y);});
root.addEventListener('pointermove',event=>{const samples=event.getCoalescedEvents?.();for(const sample of samples?.length?samples:[event]){const p=point(sample);app?.pointerMove(event.pointerId,p.x,p.y);}});
root.addEventListener('pointerup',event=>{
  event.preventDefault();const p=point(event);app?.pointerUp(event.pointerId,p.x,p.y,performance.now());
  if(root.hasPointerCapture(event.pointerId))root.releasePointerCapture(event.pointerId);
  if(loadFailed)void loadArt();update();
});
root.addEventListener('pointercancel',event=>app?.pointerCancel(event.pointerId));
root.addEventListener('lostpointercapture',event=>app?.pointerCancel(event.pointerId));
root.addEventListener('click',event=>{
  event.preventDefault();
  if(event.isTrusted&&event.detail===0&&!(event as PointerEvent).pointerType){
    const target=(event.target as HTMLElement).closest('button');if(target){app?.activateControl(target.id,performance.now());update();}
  }
});
overlay.addEventListener('focusin',event=>app?.focus((event.target as HTMLElement).id));
overlay.addEventListener('focusout',()=>app?.focus(''));
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){app?.pause();void audio?.suspend();}else{app?.resetClock();resize();}update();
});
window.addEventListener('pagehide',()=>{app?.pause();void audio?.suspend();});
window.addEventListener('pageshow',()=>{app?.resetClock();resize();});
new ResizeObserver(resize).observe(root);window.addEventListener('resize',resize);
function frame(now:number){
  requestAnimationFrame(frame);c.setTransform(dpr,0,0,dpr,0,0);
  if(app){app.draw(now);update();}
  else{
    const {width,height}=canvas.getBoundingClientRect();c.fillStyle='#f5f0e4';c.fillRect(0,0,width,height);
    c.fillStyle='#28584d';c.textAlign='center';c.font='500 18px "Microsoft YaHei",sans-serif';c.fillText(loadFailed?words.loadError:words.loading,width/2,height/2);
    if(loadFailed){c.font='14px "Microsoft YaHei",sans-serif';c.fillText('点一下，再试一次',width/2,height/2+35);}
  }
}
Object.defineProperty(window,'__linkGame',{get:()=>app?.state()});
resize();requestAnimationFrame(frame);void loadArt();

