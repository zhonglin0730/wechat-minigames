import { levels } from '../../core/levels';
import { copy } from '../../copy';
import { createGame } from '../../render/game';
import { PaperAudio } from './audio';
const canvas=document.querySelector<HTMLCanvasElement>('#game')!,ctx=canvas.getContext('2d')!;
const el=(id:string)=>document.getElementById(id)!;
const sound=new PaperAudio();
try{sound.enabled=localStorage.getItem('sound')!=='off';}catch{/* 禁用持久化不影响试玩。 */}
const game=createGame(ctx,{now:()=>performance.now(),sound,update:()=>update()});
function update(){const s=game.state();el('win').hidden=!s.won;el('picker').hidden=true;el('levels').textContent=copy.level(s.level);el('progress').textContent=copy.progress(s.removed.length,s.ribbons.length);el('win-label').textContent=s.level===10?copy.allClear:copy.clear;el('next').textContent=s.level===10?copy.replay:copy.next;}
function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);game.resize(r.width,r.height);}
new ResizeObserver(resize).observe(canvas);
document.title=copy.title;el('brand').textContent=copy.title;el('restart').textContent=copy.restart;el('sound').textContent=sound.enabled?copy.soundOn:copy.soundOff;el('levels').setAttribute('aria-label',copy.choose);canvas.setAttribute('aria-label',copy.title);
el('restart').onclick=()=>game.start(game.state().level-1);el('next').onclick=()=>game.start(game.state().level%levels.length);
el('sound').onclick=()=>{sound.enabled=!sound.enabled;el('sound').textContent=sound.enabled?copy.soundOn:copy.soundOff;sound.unlock();try{localStorage.setItem('sound',sound.enabled?'on':'off');}catch{}};
el('levels').onclick=()=>{el('picker').hidden=!el('picker').hidden;};
levels.forEach((_,i)=>{const b=document.createElement('button');b.textContent=copy.level(i+1);b.onclick=()=>game.start(i);el('picker').append(b);});
canvas.addEventListener('pointerdown',e=>{if(!el('win').hidden||!el('picker').hidden)return;e.preventDefault();sound.unlock();const r=canvas.getBoundingClientRect();game.input(e.clientX-r.left,e.clientY-r.top);});
function frame(now:number){game.draw(now);requestAnimationFrame(frame);}
game.start(0);resize();requestAnimationFrame(frame);
Object.defineProperty(window,'__game',{get:()=>game.state()});
