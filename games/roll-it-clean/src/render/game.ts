import { levels } from '../core/levels';
import { available, blockers, obstruction, exitPath, bounds, tryRemove, type Ribbon } from '../core/game';
import { copy } from '../copy';
import { hitRibbon } from './hit';
import type { CanvasContext, GameHost } from './types';
export function createGame(ctx:CanvasContext,host:GameHost){
let won=false, chainSoundAt=Infinity;
const colors=['#ce7356','#d8ac55','#8f9c72','#709b9a','#b78b9a','#c6ae78'];
let index=0,removed=new Set<string>(),rolls=new Map<string,number>(),shake={id:'',time:-9999},highlights=new Map<string,number>(),chain={count:0,time:-9999},lastInput=host.now(),winAt=Infinity;
let pathHint: {r:Ribbon;time:number}|undefined;
let width=360,height=620,scale=1,offsetX=0,offsetY=0;
function start(n:number){pathHint=undefined;index=n;removed=new Set();rolls.clear();highlights.clear();winAt=Infinity;shake.time=-9999;chain.time=-9999;lastInput=host.now();host.update();}
function tap(r:Ribbon,now:number){const result=tryRemove(levels[index],r.id,removed);lastInput=now;if(!result.ok){shake={id:r.id,time:now};pathHint=obstruction(levels[index],r.id,removed).path.length?{r,time:now}:undefined;for(const id of result.blockedBy)highlights.set(id,now);host.sound.play('blocked');return;}removed=result.removed;rolls.set(r.id,now);host.sound.play('roll');if(result.unlocked.length>=2){chain={count:result.unlocked.length,time:now+320};chainSoundAt=now+320;}host.update();if(removed.size===levels[index].ribbons.length)winAt=now+1000;}
// 使用基础路径而非较新的 roundRect，保持小游戏 Canvas 兼容。
function roundedRect(x:number,y:number,w:number,h:number,r:number){
 ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
 ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
 ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
const ease=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function ribbon(r:Ribbon,now:number){const rolling=rolls.has(r.id),elapsed=(now-(rolls.get(r.id)??0))/830;if(rolling&&elapsed>=1){rolls.delete(r.id);return;}let move=0,radius=5,length=r.length;const t=Math.max(0,Math.min(1,elapsed));if(rolling){const p=ease(Math.min(t/.76,1));move=p*r.length;length=Math.max(0,r.length-move);radius=5+Math.sqrt(p*r.length*.18);}
 ctx.save();ctx.translate(r.x,r.y);if(r.axis==='v'){ctx.rotate(Math.PI/2);ctx.translate(0,-r.width);}if(r.from==='end'){ctx.translate(r.length,r.width);ctx.rotate(Math.PI);}const dt=now-shake.time;if(r.id===shake.id&&dt<350)ctx.translate(Math.sin(dt*.075)*3*(1-dt/350),0);
 if(rolling&&t>.76){const p=(t-.76)/.24;ctx.translate(ease(p)*480, -Math.sin(p*Math.PI)*8);ctx.globalAlpha=1-p*p;}
 ctx.shadowColor='#47381f48';ctx.shadowBlur=3;ctx.shadowOffsetY=3;ctx.shadowOffsetX=1;ctx.fillStyle=colors[r.color];if(length>.1)ctx.fillRect(move,0,length,r.width);ctx.shadowColor='transparent';
 if(length>.1){ctx.fillStyle='#ffffff38';ctx.fillRect(move,0,length,1.2);ctx.fillStyle='#50371824';ctx.fillRect(move,r.width-1.5,length,1.5);}
 // 纸卷横截面随着收纸增厚；阴影、纸芯和两道弧线表达实体厚度。
 const cx=move+3;ctx.shadowColor='#382d234d';ctx.shadowBlur=4;ctx.shadowOffsetX=2;ctx.shadowOffsetY=3;const g=ctx.createLinearGradient(cx-radius,0,cx+radius,0);g.addColorStop(0,'#765640');g.addColorStop(.22,colors[r.color]);g.addColorStop(.6,colors[r.color]);g.addColorStop(.82,'#f6e8c4');g.addColorStop(1,colors[r.color]);ctx.fillStyle=g;ctx.beginPath();roundedRect(cx-radius,-1,radius*2,r.width+2,radius*.6);ctx.fill();ctx.shadowColor='transparent';ctx.fillStyle='#f2dfb5';ctx.beginPath();ctx.ellipse(cx,r.width+1,radius,3.6,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#8e7654';ctx.lineWidth=.8;ctx.stroke();ctx.beginPath();ctx.ellipse(cx,r.width+1,radius*.52,1.8,0,0,Math.PI*1.7);ctx.stroke();ctx.restore();
 const hi=highlights.get(r.id);if(hi!==undefined&&now-hi<650){const b=bounds(r);ctx.save();ctx.globalAlpha=Math.sin((now-hi)/650*Math.PI)*.8;ctx.strokeStyle='#fff9df';ctx.lineWidth=3;ctx.strokeRect(b.x-2,b.y-2,b.w+4,b.h+4);ctx.restore();}}
function hand(now:number){if(index>1||now-lastInput<1300)return;const target=index===0?'b':'gate';const r=levels[index].ribbons.find(r=>r.id===target&&!removed.has(r.id))??available(levels[index],removed)[0];if(!r)return;const b=bounds(r),pulse=(Math.sin(now/380)+1)/2;ctx.save();ctx.translate(b.x+b.w/2+5,b.y+35+pulse*7);ctx.rotate(-.3);ctx.fillStyle='#fff8e8';ctx.strokeStyle='#8d7960';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-5,13);ctx.lineTo(-5,-12);ctx.quadraticCurveTo(0,-19,5,-12);ctx.lineTo(5,0);ctx.bezierCurveTo(18,-5,23,5,19,17);ctx.lineTo(14,27);ctx.lineTo(0,27);ctx.lineTo(-11,16);ctx.quadraticCurveTo(-15,8,-9,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
function draw(now:number){ctx.clearRect(0,0,width,height);ctx.fillStyle='#e1cfae';ctx.fillRect(0,0,width,height);ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(scale,scale);ctx.fillStyle='#7d68440b';for(let y=8;y<620;y+=13)for(let x=8;x<360;x+=17){ctx.fillRect(x+(y%7),y,1,.7);}ctx.strokeStyle='#b19a7340';ctx.lineWidth=1;ctx.strokeRect(13,13,334,594);if(pathHint&&now-pathHint.time<650){const p=exitPath(pathHint.r);ctx.save();ctx.globalAlpha=.5*(1-(now-pathHint.time)/650);ctx.strokeStyle='#65543c';ctx.lineWidth=2;ctx.setLineDash([5,6]);ctx.beginPath();if(pathHint.r.axis==='h'){ctx.moveTo(p.x,p.y+p.h/2);ctx.lineTo(p.x+p.w,p.y+p.h/2);}else{ctx.moveTo(p.x+p.w/2,p.y);ctx.lineTo(p.x+p.w/2,p.y+p.h);}ctx.stroke();ctx.restore();}for(const r of [...levels[index].ribbons].sort((a,b)=>a.z-b.z))if(!removed.has(r.id)||rolls.has(r.id))ribbon(r,now);hand(now);const ct=now-chain.time;if(ct>0&&ct<1150){ctx.save();ctx.globalAlpha=Math.min(1,ct/150, (1150-ct)/300);ctx.fillStyle='#655e45';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText(copy.chain(chain.count),180,76-Math.min(ct/100,5));ctx.restore();}ctx.restore();if(now>winAt){winAt=Infinity;won=true;host.update();}}

function resize(w:number,h:number){width=w;height=h;scale=Math.min(w/360,h/620);offsetX=(w-360*scale)/2;offsetY=(h-620*scale)/2;}
function input(x:number,y:number){const r=hitRibbon(levels[index].ribbons,removed,(x-offsetX)/scale,(y-offsetY)/scale);if(r&&!won)tap(r,host.now());}
function state(){return {level:index+1,won,removed:[...removed],feedback:{shaken:shake.id,highlighted:[...highlights.keys()],path:pathHint?.r.id},ribbons:levels[index].ribbons,available:available(levels[index],removed).map(r=>r.id),blockers:levels[index].ribbons.map(r=>({id:r.id,by:blockers(levels[index],r.id,removed).map(b=>b.id)}))};}
return {start:(n:number)=>{won=false;chainSoundAt=Infinity;start(n);},resize,input,state,draw:(now:number)=>{if(now>=chainSoundAt){chainSoundAt=Infinity;host.sound.play('chain');}draw(now);}};
}
