import { levels as defaultLevels } from '../../core/levels';
import { baselineLevels } from '../../core/baseline-levels';
import { copy } from '../../copy';
import { loadRecords,saveRecords } from '../records';
import { createRecordStorage } from './records';
import { createGame } from '../../render/game';
import { PaperAudio } from './audio';
import { clayHeader,scoreCards,scene } from '../../render/clay';
import { stageUnit } from '../../render/layout';
import { loadWebArt } from './art';
const art=loadWebArt();
const canvas=document.querySelector<HTMLCanvasElement>('#game')!,ctx=canvas.getContext('2d')!;
const el=(id:string)=>document.getElementById(id)!;
const sound=new PaperAudio();
try{sound.enabled=localStorage.getItem('sound')!=='off';}catch{/* 禁用持久化不影响试玩。 */}
const levels=new URLSearchParams(location.search).get('levels')==='baseline'?baselineLevels:defaultLevels;
const recordStorage=createRecordStorage('roll-it-clean:records:v1'+(levels===baselineLevels?':baseline':''));
const game=createGame(ctx,{art,records:loadRecords(recordStorage),saveRecords:records=>saveRecords(recordStorage,records),now:()=>performance.now(),sound,update:()=>update()},levels);
function update(){const s=game.state();el('app').classList.toggle('won',s.won);el('win').hidden=!s.won;el('picker').hidden=true;el('levels').textContent=copy.level(s.level);el('progress').textContent=copy.progress(s.removed.length,s.ribbons.length);el('score').textContent=copy.score(s.score,s.combo,s.total);el('win-score').textContent=copy.result(s.score,s.maxCombo,s.total,s.delta);el('win-label').textContent=s.level===10?copy.allClear:copy.clear;el('next').textContent=s.level===10?copy.replay:copy.next;}
function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);game.resize(r.width,r.height);const unit=stageUnit(r.width,r.height);el('stage').style.setProperty('--u',`${unit}px`);el('stage').style.setProperty('--ox',`${(r.width-360*unit)/2}px`);el('stage').style.setProperty('--oy',`${(r.height-700*unit)/2}px`);}
new ResizeObserver(resize).observe(canvas);
document.title=copy.title;el('brand').textContent=copy.title;el('restart').textContent=copy.restart;el('sound').textContent=sound.enabled?copy.soundOn:copy.soundOff;el('levels').setAttribute('aria-label',copy.choose);canvas.setAttribute('aria-label',copy.title);
el('restart').onclick=()=>game.start(game.state().level-1);el('next').onclick=()=>game.start(game.state().level%levels.length);
el('sound').onclick=()=>{sound.enabled=!sound.enabled;el('sound').textContent=sound.enabled?copy.soundOn:copy.soundOff;sound.unlock();try{localStorage.setItem('sound',sound.enabled?'on':'off');}catch{}};
el('levels').onclick=()=>{const s=game.state();el('picker').querySelectorAll('button').forEach((b,i)=>b.textContent=copy.levelBest(i+1,s.bests[i+1]??0));el('picker').hidden=!el('picker').hidden;};
levels.forEach((_,i)=>{const b=document.createElement('button');b.textContent=copy.level(i+1);b.onclick=()=>game.start(i);el('picker').append(b);});
canvas.addEventListener('pointerdown',e=>{if(!el('win').hidden||!el('picker').hidden)return;e.preventDefault();sound.unlock();const r=canvas.getBoundingClientRect();game.input(e.clientX-r.left,e.clientY-r.top);});
function frame(now:number){game.draw(now,!el('picker').hidden);const s=game.state();for(const id of ['header-art','footer-art']){const c=el(id) as HTMLCanvasElement,b=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);if(c.width!==Math.round(b.width*dpr)||c.height!==Math.round(b.height*dpr)){c.width=Math.round(b.width*dpr);c.height=Math.round(b.height*dpr);}const context=c.getContext('2d')!;context.setTransform(dpr,0,0,dpr,0,0);if(id==='header-art')clayHeader(context,b.width,b.height,s.level,sound.enabled,art);else{scene(context,b.width,b.height,art,'footer');scoreCards(context,art,b.width,2,b.height-4,s.score,s.combo,s.total);}}requestAnimationFrame(frame);}
game.start(0);resize();requestAnimationFrame(frame);
Object.defineProperty(window,'__game',{get:()=>game.state()});
