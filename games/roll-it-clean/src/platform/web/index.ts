import { localServerDay,createLocalServerAccept } from '../day';
import { levels as legacyLevels } from '../../core/levels';
import {paperMainLevels,PAPER_MAIN_SAVE_SUFFIX} from '../../content/paper-main';
import {trayMainLevels as defaultLevels,TRAY_MAIN_SAVE_SUFFIX} from '../../content/tray-main';
import { baselineLevels } from '../../core/baseline-levels';
import { copy } from '../../copy';
import { loadProgress,saveProgress } from '../progress';
import { createRecordStorage } from './records';
import { createExperience } from '../../render/experience';
import { PaperAudio } from './audio';
import {createWebMusic} from './music';
import { loadWebArt } from './art';
import type { WholeLevel } from '../../core/content';
import { emptyWholeProgress,parseWholeProgress } from '../../core/whole-run';
import type {WindmillData} from '../../core/windmill';
declare const __WINDMILL_PREVIEW__:boolean;
declare const __WINDMILL_DEMO__:boolean;
function launch(whole?:WholeLevel,wholeIndex=0,definitions?:WholeLevel[]){
const art=loadWebArt(),canvas=document.querySelector<HTMLCanvasElement>('#game')!,ctx=canvas.getContext('2d',{alpha:false})!;
const overlay=document.getElementById('controls')!,status=document.getElementById('status')!;
const root=document.getElementById('app')!;
const params=new URLSearchParams(location.search),edition=params.get('levels');
const levels=whole?whole.stages.map(s=>s.level):edition==='baseline'?baselineLevels:edition==='legacy'?legacyLevels:edition==='paper-v2'?paperMainLevels:defaultLevels;
const suffix=levels===baselineLevels?':baseline':levels===defaultLevels?TRAY_MAIN_SAVE_SUFFIX:levels===paperMainLevels?PAPER_MAIN_SAVE_SUFFIX:'';
const officialMain=!whole&&levels===defaultLevels;
const demoBuild=typeof __WINDMILL_DEMO__!=='undefined'&&__WINDMILL_DEMO__;
const windmill=demoBuild?'demo':params.get('windmill')??(typeof __WINDMILL_PREVIEW__!=='undefined'&&__WINDMILL_PREVIEW__?'1':null);
const windmillTrial=officialMain?(windmill==='1'||windmill==='demo'?'craft':windmill==='control'?'control':undefined):undefined;
const trialSuffix=windmillTrial?`:windmill-${windmill==='demo'?'demo':windmillTrial}-v1`:'';
const demoIndex=['1','2','3','4'].indexOf(params.get('day')??'1');
const demoDay=windmillTrial&&windmill==='demo'?(['2026-11-23','2026-11-24','2026-11-25','2026-11-26'][demoIndex]??'2026-11-23'):undefined;
const storage=createRecordStorage(whole?`${whole.progressSlot}:session:p1-06`:'roll-it-clean:save:v3'+suffix+trialSuffix);
const separateSave=!!whole||levels===defaultLevels;
const legacy=separateSave?{read:()=>undefined,write(){}}:createRecordStorage('roll-it-clean:records:v1'+suffix);
const progress=loadProgress(storage,legacy,()=>whole?undefined:localStorage.getItem('sound'),levels.length,separateSave?undefined:createRecordStorage('roll-it-clean:save:v2'+suffix));
const wholeStorage=whole?createRecordStorage(whole.progressSlot):undefined;
let wholeProgress=emptyWholeProgress();
if(wholeStorage&&progress.wholeProgress===undefined){try{wholeProgress=parseWholeProgress(wholeStorage.read());}catch(error){progress.loadIssue=error instanceof Error&&error.message==='unsupported-whole-progress'?'unsupported-save':'read-failed';}}
const serverDay=()=>demoDay??localServerDay(Date.now());
const music=createWebMusic();
let pageVisible=!document.hidden;
music.setVisible(pageVisible);
const app=createExperience(ctx,{art,progress,save:p=>saveProgress(storage,p),now:()=>performance.now(),serverDay,serverAccept:createLocalServerAccept(serverDay,()=>navigator.onLine),random:()=>Math.random(),sound:new PaperAudio(),music,hideUnintegratedVideo:officialMain,windmillTrial:windmillTrial??(officialMain?'craft':undefined),reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,createSurface(w,h){const image=document.createElement('canvas'),dpr=Math.min(devicePixelRatio,2);image.width=Math.ceil(w*dpr);image.height=Math.ceil(h*dpr);const c=image.getContext('2d')!;c.setTransform(dpr,0,0,dpr,0,0);return {image,ctx:c,dpr};}},levels,whole?{definition:whole,index:wholeIndex,count:definitions?.length??2,progress:wholeProgress,definitions}:undefined);
window.addEventListener('online',()=>app.syncDaily());
let signature='';
const demoLinks=demoBuild?Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-demo-day]')):[];
let demoDaysAvailable=0;
function update(){const s=app.state();const controls=JSON.stringify(s.controls);
 if(demoLinks.length){
  const craft=s.progress.windmillData as WindmillData|undefined;
  const available=craft?.placed?4:Math.min(3,(craft?.leaves?.length??0)+1);
  if(available!==demoDaysAvailable){
   demoDaysAvailable=available;
   for(const [i,link] of demoLinks.entries()){
    if(i<available){link.href=`?day=${i+1}`;link.removeAttribute('aria-disabled');}
    else{link.removeAttribute('href');link.setAttribute('aria-disabled','true');}
   }
  }
 }
 if(signature!==controls){
  const focusId=s.screen==='settings'&&overlay.contains(document.activeElement)?document.activeElement?.id:undefined;
  signature=controls;overlay.replaceChildren(...s.controls.map(c=>{
  const button=document.createElement('button');button.id=c.id;button.textContent=c.label;button.disabled=!!c.disabled;
  if(c.pressed!==undefined)button.setAttribute('aria-pressed',String(c.pressed));
  const u=s.viewport.unit;Object.assign(button.style,{left:`${c.x*u}px`,top:`${c.y*u}px`,width:`${c.w*u}px`,height:`${c.h*u}px`});
  return button;
  }));
  if(focusId)overlay.querySelector<HTMLButtonElement>('#'+focusId)?.focus({preventScroll:true});
 }
 status.textContent=`${s.levelLabel}，${copy.score(s.score,s.combo,s.total)}`;
 canvas.setAttribute('aria-label',s.screen==='playing'?`${copy.title}，${s.levelLabel}`:copy.title);
}
let currentDpr=Math.min(devicePixelRatio||1,2);
function resize(){const r=canvas.getBoundingClientRect(),style=getComputedStyle(document.documentElement);
 // 隐藏面板会报告 0×0；保留最后一个有效布局，也不要清空画布。
 if(!app.resize(r.width,r.height,parseFloat(style.getPropertyValue('--safe-top'))||8,parseFloat(style.getPropertyValue('--safe-bottom'))||8))return;
 currentDpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*currentDpr);canvas.height=Math.round(r.height*currentDpr);ctx.setTransform(currentDpr,0,0,currentDpr,0,0);signature='';update();}
new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize',resize);
function setPageVisible(visible:boolean){
 if(visible!==pageVisible){
  pageVisible=visible;
  music.setVisible(visible);
  if(!visible){app.pause();update();}
 }
 if(visible)resize();
}
window.addEventListener('pageshow',()=>setPageVisible(!document.hidden));
window.addEventListener('pagehide',()=>setPageVisible(false));
function point(e:PointerEvent){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
root.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;e.preventDefault();const p=point(e);root.setPointerCapture(e.pointerId);app.pointerDown(e.pointerId,p.x,p.y);update();
});
root.addEventListener('pointermove',e=>{const samples=e.getCoalescedEvents?.();for(const sample of samples?.length?samples:[e]){const p=point(sample);app.pointerMove(e.pointerId,p.x,p.y);}});
root.addEventListener('pointerup',e=>{e.preventDefault();const p=point(e);app.pointerUp(e.pointerId,p.x,p.y);if(e.isTrusted&&e.button===0)music.unlock();if(root.hasPointerCapture(e.pointerId))root.releasePointerCapture(e.pointerId);update();});
root.addEventListener('pointercancel',e=>{app.pointerCancel(e.pointerId);update();});
root.addEventListener('lostpointercapture',e=>app.pointerCancel(e.pointerId));
// 指针只经上面的确认链提交。合成click/mouse没有第二条执行路径；保留键盘/辅助技术激活。
root.addEventListener('click',e=>{
 e.preventDefault();e.stopPropagation();
 if(e.isTrusted&&e.detail===0&&!(e as PointerEvent).pointerType){const button=(e.target as HTMLElement).closest('button');if(button){app.activate(button.id);music.unlock();update();}}
});
document.addEventListener('visibilitychange',()=>setPageVisible(!document.hidden));
document.title=copy.title;
function frame(now:number){requestAnimationFrame(frame);ctx.setTransform(currentDpr,0,0,currentDpr,0,0);app.draw(now);update();}
resize();requestAnimationFrame(frame);
Object.defineProperty(window,'__game',{get:()=>app.state()});

}
const sample=new URLSearchParams(location.search).get('sample'),fixture=new URLSearchParams(location.search).get('fixture');
if(sample){void import('../../content/playable-samples').then(({playableSamples})=>{const index=playableSamples.findIndex(s=>s.id===sample);if(index<0)throw Error('未知样板');launch(playableSamples[index],index,playableSamples);});}
else if(fixture==='two-stage'||fixture==='three-stage'){void import('../../diagnostics/whole-fixtures').then(({wholeLevelFixtures})=>launch(wholeLevelFixtures[fixture==='two-stage'?0:1],fixture==='two-stage'?0:1,wholeLevelFixtures));}
else if(fixture==='p1-09'){void import('../../diagnostics/hit-fixtures').then(({hitFixtures})=>{const index=hitFixtures.findIndex(f=>f.id===(new URLSearchParams(location.search).get('case')??'fairness'));if(index<0)throw Error('未知卷端样例');launch(hitFixtures[index],index,hitFixtures);});}
else launch();
