import { levels as defaultLevels } from '../../core/levels';
import { baselineLevels } from '../../core/baseline-levels';
import { copy } from '../../copy';
import { loadProgress,saveProgress } from '../progress';
import { createRecordStorage } from './records';
import { createProduct } from '../../render/product';
import { PaperAudio } from './audio';
import { loadWebArt } from './art';
const art=loadWebArt(),canvas=document.querySelector<HTMLCanvasElement>('#game')!,ctx=canvas.getContext('2d')!;
const overlay=document.getElementById('controls')!,status=document.getElementById('status')!;
const levels=new URLSearchParams(location.search).get('levels')==='baseline'?baselineLevels:defaultLevels;
const suffix=levels===baselineLevels?':baseline':'';
const storage=createRecordStorage('roll-it-clean:save:v3'+suffix),legacy=createRecordStorage('roll-it-clean:records:v1'+suffix);
const progress=loadProgress(storage,legacy,()=>localStorage.getItem('sound'),levels.length,createRecordStorage('roll-it-clean:save:v2'+suffix));
const app=createProduct(ctx,{art,progress,save:p=>saveProgress(storage,p),now:()=>performance.now(),sound:new PaperAudio()},levels);
let signature='';
function update(){const s=app.state();const controls=JSON.stringify(s.controls);
 if(signature!==controls){signature=controls;overlay.replaceChildren(...s.controls.map(c=>{
  const button=document.createElement('button');button.id=c.id;button.textContent=c.label;button.disabled=!!c.disabled;
  const u=s.viewport.unit;Object.assign(button.style,{left:`${c.x*u}px`,top:`${c.y*u}px`,width:`${c.w*u}px`,height:`${c.h*u}px`});
  button.onclick=()=>{app.activate(c.id);update();};return button;
 }));}
 status.textContent=`${copy.level(s.level)}，${copy.score(s.score,s.combo,s.total)}`;
 canvas.setAttribute('aria-label',s.screen==='playing'?`${copy.title}，${copy.level(s.level)}`:copy.title);
}
function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);const style=getComputedStyle(document.documentElement);app.resize(r.width,r.height,parseFloat(style.getPropertyValue('--safe-top'))||8,parseFloat(style.getPropertyValue('--safe-bottom'))||8);signature='';update();}
new ResizeObserver(resize).observe(canvas);
canvas.addEventListener('pointerdown',e=>{e.preventDefault();const r=canvas.getBoundingClientRect();app.input(e.clientX-r.left,e.clientY-r.top);update();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){app.pause();update();}});
document.title=copy.title;
function frame(now:number){app.draw(now);update();requestAnimationFrame(frame);}
resize();requestAnimationFrame(frame);
Object.defineProperty(window,'__game',{get:()=>app.state()});
