import { levels as defaultLevels } from '../core/levels';
import { mergeBest, totalScore } from '../core/records';
import { createScore } from '../core/score';
import { createEffects } from './effects';
import { paper,winArt,pickerArt } from './art';
import { frame, paperPolygon, pathPolygon } from '../core/geometry';
import type { Level } from '../core/game';
import { available, blockers, obstruction, bounds, tryRemove, type Ribbon } from '../core/game';
import { copy } from '../copy';
import { hitRibbon } from './hit';
import { scene,cats,clayWin } from './clay';
import { stageLayout,stageUnit } from './layout';
import type { CanvasContext, GameHost } from './types';
export function createGame(ctx:CanvasContext,host:GameHost,levels:Level[]=defaultLevels){
let won=false, chainSoundAt=Infinity,catAt=-Infinity;
let bests=host.records??{},delta=0,newRecord=false,storageSaved=true;
let scoring=createScore();const effects=createEffects();
const colors=['#ee927f','#edc34f','#a9be78','#72bfc1','#bc98ce','#859fce'];
let index=0,removed=new Set<string>(),rolls=new Map<string,number>(),shake={id:'',time:-9999},highlights=new Map<string,number>(),chain={count:0,time:-9999},lastInput=host.now(),winAt=Infinity;
let pathHint: {r:Ribbon;time:number}|undefined;
let width=360,height=620,scale=1,offsetX=0,offsetY=0;
function start(n:number){catAt=-Infinity;delta=0;newRecord=false;scoring=createScore();effects.clear();pathHint=undefined;index=n;removed=new Set();rolls.clear();highlights.clear();winAt=Infinity;shake.time=-9999;chain.time=-9999;lastInput=host.now();host.update();}
function tap(r:Ribbon,now:number){const result=tryRemove(levels[index],r.id,removed);lastInput=now;if(!result.ok){scoring.break();effects.break(now);host.update();shake={id:r.id,time:now};pathHint=obstruction(levels[index],r.id,removed).path.length?{r,time:now}:undefined;for(const id of result.blockedBy)highlights.set(id,now);host.sound.play('blocked');return;}scoring.success();catAt=now;const combo=scoring.state().combo,b=bounds(r);effects.success(combo,b.x+b.w/2,b.y+b.h/2,now);removed=result.removed;rolls.set(r.id,now);host.sound.play('roll',combo);if(combo%5===0)host.sound.play('milestone',combo);if(result.unlocked.length>=2){chain={count:result.unlocked.length,time:now+320};chainSoundAt=now+320;}host.update();if(removed.size===levels[index].ribbons.length){const result=mergeBest(bests,index+1,scoring.state().score);bests=result.bests;delta=result.delta;newRecord=result.newRecord;if(delta)storageSaved=host.saveRecords?.(bests)??true;winAt=now+1000;host.update();}}
// 使用基础路径而非较新的 roundRect，保持小游戏 Canvas 兼容。
function roundedRect(x:number,y:number,w:number,h:number,r:number){
 ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
 ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
 ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
const ease=(t:number)=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function ribbon(r:Ribbon,now:number){const rolling=rolls.has(r.id),elapsed=(now-(rolls.get(r.id)??0))/830;if(rolling&&elapsed>=1){rolls.delete(r.id);return;}let move=0,radius=6.5,length=r.length;const t=Math.max(0,Math.min(1,elapsed));if(rolling){const p=ease(Math.min(t/.76,1));move=p*r.length;length=Math.max(0,r.length-move);radius=6.5+Math.sqrt(p*r.length*.18);}
 const f=frame(r);ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);if(r.from==='end'){ctx.translate(r.length,r.width);ctx.rotate(Math.PI);}const dt=now-shake.time;if(r.id===shake.id&&dt<350)ctx.translate(Math.sin(dt*.075)*3*(1-dt/350),0);
 if(rolling&&t>.76){const p=(t-.76)/.24;ctx.translate(ease(p)*480, -Math.sin(p*Math.PI)*8);ctx.globalAlpha=1-p*p;}
 ctx.shadowColor='#38271970';ctx.shadowBlur=3+Math.min(r.z,4)*.6;ctx.shadowOffsetY=2.5+Math.min(r.z,4)*.65;ctx.shadowOffsetX=1.5;ctx.fillStyle=colors[r.color];if(length>.1)ctx.fillRect(move,0,length,r.width);ctx.shadowColor='transparent';
 if(length>.1){
  ctx.fillStyle='#714a3c66';ctx.fillRect(move,r.width,length,3.2);
  const texture=host.art?.images.felt;
  if(texture)ctx.drawImage(texture,r.color*128+2+move/r.length*124,2,length/r.length*124,124,move,0,length,r.width);
  const shade=ctx.createLinearGradient(0,0,0,r.width);shade.addColorStop(0,'#fff9e778');shade.addColorStop(.2,'#fff9de20');shade.addColorStop(.75,'#fff9de00');shade.addColorStop(1,'#49321b33');ctx.fillStyle=shade;ctx.fillRect(move,0,length,r.width);
  ctx.strokeStyle='#674b3977';ctx.lineWidth=.7;ctx.strokeRect(move,0,length,r.width);ctx.fillStyle='#fff6dcb0';ctx.fillRect(move,0,length,1.3);ctx.fillStyle='#5037183c';ctx.fillRect(move,r.width-1.5,length,1.5);

 }
 // 纸卷横截面随着收纸增厚；阴影、纸芯和两道弧线表达实体厚度。
 const cx=move+3;ctx.shadowColor='#382d234d';ctx.shadowBlur=4;ctx.shadowOffsetX=2;ctx.shadowOffsetY=3;const g=ctx.createLinearGradient(cx-radius,0,cx+radius,0);g.addColorStop(0,'#765640');g.addColorStop(.22,colors[r.color]);g.addColorStop(.6,colors[r.color]);g.addColorStop(.82,'#f6e8c4');g.addColorStop(1,colors[r.color]);ctx.fillStyle=g;ctx.beginPath();roundedRect(cx-radius,-1,radius*2,r.width+2,radius*.6);ctx.fill();ctx.shadowColor='transparent';ctx.fillStyle=colors[r.color];ctx.beginPath();ctx.ellipse(cx,r.width+1,radius,3.6,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#624b3f99';ctx.lineWidth=1;ctx.stroke();ctx.strokeStyle='#fff1cd99';ctx.beginPath();ctx.ellipse(cx,r.width+1,radius*.52,1.8,0,0,Math.PI*1.7);ctx.stroke();ctx.fillStyle='#725438';ctx.beginPath();ctx.ellipse(cx,r.width+1,Math.max(1.2,radius*.2),.9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff5d580';ctx.fillRect(cx+radius*.25,1,1.4,r.width-3);ctx.restore();
 const hi=highlights.get(r.id);if(hi!==undefined&&now-hi<650){const points=paperPolygon(r);ctx.save();ctx.globalAlpha=Math.sin((now-hi)/650*Math.PI);ctx.strokeStyle='#fff7cf';ctx.shadowColor='#73492c';ctx.shadowBlur=3;ctx.lineWidth=4;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();}}
function hand(now:number){if(index>1||now-lastInput<1300)return;const target=index===0?'b':'gate';const r=levels[index].ribbons.find(r=>r.id===target&&!removed.has(r.id))??available(levels[index],removed)[0];if(!r)return;const b=bounds(r),pulse=(Math.sin(now/380)+1)/2;ctx.save();ctx.translate(b.x+b.w/2+5,b.y+b.h/2+15+pulse*5);ctx.rotate(-.3);ctx.fillStyle='#fff8e8';ctx.strokeStyle='#8d7960';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-5,13);ctx.lineTo(-5,-12);ctx.quadraticCurveTo(0,-19,5,-12);ctx.lineTo(5,0);ctx.bezierCurveTo(18,-5,23,5,19,17);ctx.lineTo(14,27);ctx.lineTo(0,27);ctx.lineTo(-11,16);ctx.quadraticCurveTo(-15,8,-9,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
function draw(now:number,showPicker=false){
 ctx.clearRect(0,0,width,height);scene(ctx,width,height,host.art);
 ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(scale,scale);
 if(!won&&!showPicker){cats(ctx,host.art,now-catAt,scoring.state().combo);
 ctx.save();ctx.translate(stageLayout.boardX,stageLayout.boardY);ctx.scale(stageLayout.boardScale,stageLayout.boardScale);
 if(!host.art?.images.background)paper(ctx,0,0,360,620);
 if(pathHint&&now-pathHint.time<650){const points=pathPolygon(pathHint.r);ctx.save();ctx.globalAlpha=.5*(1-(now-pathHint.time)/650);ctx.strokeStyle='#65543c';ctx.lineWidth=2;ctx.setLineDash([5,6]);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();}
 for(const r of [...levels[index].ribbons].sort((a,b)=>a.z-b.z))if(!removed.has(r.id)||rolls.has(r.id))ribbon(r,now);
 hand(now);effects.draw(ctx,now,host.art);
 const ct=now-chain.time;if(ct>0&&ct<1150){ctx.save();ctx.globalAlpha=Math.min(1,ct/150,(1150-ct)/300);ctx.fillStyle='#655e45';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText(copy.chain(chain.count),180,76-Math.min(ct/100,5));ctx.restore();}
 ctx.restore();}
 if(now>winAt){winAt=Infinity;won=true;host.update();}
 if(won){if(host.art?.images.celebration)clayWin(ctx,host.art,scoring.state().score,scoring.state().maxCombo,totalScore(bests),delta,newRecord);else winArt(ctx,index+1,scoring.state().score,scoring.state().maxCombo,totalScore(bests),delta,newRecord);}
 if(showPicker)pickerArt(ctx,index+1,bests);ctx.restore();
}

function resize(w:number,h:number){width=w;height=h;scale=stageUnit(w,h);offsetX=(w-360*scale)/2;offsetY=(h-700*scale)/2;}
function input(x:number,y:number){
 if(won)return;
 const now=host.now();lastInput=now;
 const r=hitRibbon(levels[index].ribbons,removed,((x-offsetX)/scale-stageLayout.boardX)/stageLayout.boardScale,((y-offsetY)/scale-stageLayout.boardY)/stageLayout.boardScale);
 if(r)tap(r,now);
}
function state(){return {layout:stageLayout,art:{status:host.art?.status??'failed',loaded:Object.keys(host.art?.images??{}),failed:host.art?.failed??[]},...scoring.state(),total:totalScore(bests),bests,delta,newRecord,storageSaved,effects:effects.state(),level:index+1,won,removed:[...removed],feedback:{shaken:shake.id,highlighted:[...highlights.keys()],path:pathHint?.r.id},ribbons:levels[index].ribbons,available:available(levels[index],removed).map(r=>r.id),blockers:levels[index].ribbons.map(r=>({id:r.id,by:blockers(levels[index],r.id,removed).map(b=>b.id)}))};}
return {start:(n:number)=>{won=false;chainSoundAt=Infinity;start(n);},resize,input,state,draw:(now:number,showPicker=false)=>{if(now>=chainSoundAt){chainSoundAt=Infinity;host.sound.play('chain');}draw(now,showPicker);}};
}
