import { levels as defaultLevels } from '../core/levels';
import { mergeBest, totalScore } from '../core/records';
import { createScore } from '../core/score';
import { createEffects } from './effects';
import { frame, paperPoint, paperPolygon, pathPolygon } from '../core/geometry';
import type { Level } from '../core/game';
import { available, blockers, obstruction, bounds, overlaps, tryRemove, type Ribbon } from '../core/game';
import { createHitMap, contains, rollEndPolygons, ROLL_RADIUS, PAPER_THICKNESS, TOUCH_TARGET_PX, type EndTarget } from './hit';
import { BLOCKED_MERGE_MS, createMistakes } from '../core/mistakes';
import { fitBoard } from './layout';
import { rollDuration, rollPose } from './motion';
import type {blockedCopy} from '../copy';
import type { CanvasContext, GameHost } from './types';
import type { ChallengeSnapshot } from '../core/snapshot';
export function createGame(ctx:CanvasContext,host:GameHost,levels:Level[]=defaultLevels){
let won=false,stageCleared=false,chainSoundAt=Infinity;
let mistakes=createMistakes(host.staged?.ruleLevel??levels[0].id),continueHint:string|undefined,hintUsed=false,hintTarget:string|undefined;
let bests=host.records??{},delta=0,newRecord=false,storageSaved=true;
let scoring=createScore();const effects=createEffects();
const colors=['#ee927f','#edc34f','#a9be78','#72bfc1','#bc98ce','#859fce'];
let index=0,removed=new Set<string>(),rolls=new Map<string,number>(),shake={id:'',time:-9999},highlights=new Map<string,number>(),winAt=Infinity;
let pathHint: {r:Ribbon;time:number}|undefined,blockedFeedback:{reason:keyof typeof blockedCopy;time:number}|undefined;
let ordered:Ribbon[]=[],contacts=new Map<string,Ribbon[]>();
let pixelScale=1;
let hitCache:{removed:ReadonlySet<string>;size:number;map:ReturnType<typeof createHitMap>}|undefined;
const afterimages=new Map<string,EndTarget>();
function hitMap(){const size=TOUCH_TARGET_PX/(layout.boardScale*pixelScale);if(!hitCache||hitCache.removed!==removed||hitCache.size!==size)hitCache={removed,size,map:createHitMap(levels[index].ribbons,removed,size)};return hitCache.map;}
let width=360,height=620,layout=fitBoard(levels[0].ribbons,width,height);
let tutorial=false;
function setTutorial(value:boolean){tutorial=value;}
// 只重建盘面和瞬态；跨幕时沿用同一计分/误卷实例。
function setBoard(n:number,remaining?:string[]){index=n;stageCleared=false;removed=new Set(remaining?levels[n].ribbons.filter(r=>!remaining.includes(r.id)).map(r=>r.id):[]);rolls.clear();afterimages.clear();hitCache=undefined;highlights.clear();pathHint=undefined;blockedFeedback=undefined;continueHint=undefined;effects.clear();won=false;winAt=Infinity;chainSoundAt=Infinity;shake.time=-9999;layout=fitBoard(levels[n].ribbons,width,height);ordered=[...levels[n].ribbons].sort((a,b)=>a.z-b.z);contacts=new Map(ordered.map(r=>[r.id,ordered.filter(b=>b.z<r.z&&overlaps(r,b))]));}
function start(n:number,snapshot?:ChallengeSnapshot){mistakes=createMistakes(host.staged?.ruleLevel??levels[n].id,snapshot);hintUsed=snapshot?.hint.used??false;delta=0;newRecord=false;scoring=createScore(snapshot);setBoard(n,snapshot?.remaining);continueHint=snapshot?.continue.target;hintTarget=snapshot?.hint.target;if(snapshot?.whole){stageCleared=!snapshot.remaining.length;if(snapshot.whole.phase==='completed'){mistakes.complete();won=true;}}host.update();}
function advanceStage(){if(!host.staged||!stageCleared||index+1>=levels.length||mistakes.state().failed)return false;setBoard(index+1);mistakes.changed();hintTarget=undefined;host.update();return true;}
function rollsFinishAt(){return Math.max(...ordered.filter(r=>rolls.has(r.id)).map(r=>rolls.get(r.id)!+rollDuration(r.length)));}
function tap(r:Ribbon,now:number){const result=tryRemove(levels[index],r.id,removed);if(!result.ok){if(!mistakes.blocked(r.id,now,true))return false;scoring.break();effects.break(now);host.update();shake={id:r.id,time:now};const cause=obstruction(levels[index],r.id,removed);pathHint=cause.path.length?{r,time:now}:undefined;blockedFeedback={reason:cause.covered.length?(cause.path.length?'both':'covered'):'exit',time:now};for(const id of result.blockedBy)highlights.set(id,now);host.sound.play('blocked');return true;}blockedFeedback=undefined;mistakes.changed();continueHint=undefined;hintTarget=undefined;scoring.success();const combo=scoring.state().combo,b=bounds(r);effects.success(combo,b.x+b.w/2,b.y+b.h/2,now);removed=result.removed;rolls.set(r.id,now);host.sound.play('roll',combo);if(combo%5===0)host.sound.play('milestone',combo);if(result.unlocked.length>=2){chainSoundAt=now+320;}host.update();if(removed.size===levels[index].ribbons.length){stageCleared=true;if(host.staged){if(index===levels.length-1){mistakes.complete();winAt=rollsFinishAt();}host.staged.onStageComplete(index);}else{mistakes.complete();const result=mergeBest(bests,index+1,scoring.state().score);bests=result.bests;delta=result.delta;newRecord=result.newRecord;if(delta)storageSaved=host.saveRecords?.(bests)??true;host.onComplete?.(bests);winAt=rollsFinishAt();}host.update();}return true;}
// 使用基础路径而非较新的 roundRect，保持小游戏 Canvas 兼容。
function roundedRect(x:number,y:number,w:number,h:number,r:number){
 ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
 ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
 ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function ribbon(r:Ribbon,now:number){const pose=rolls.has(r.id)?rollPose(r.length,now-rolls.get(r.id)!):undefined;if(pose&&pose.t>=1){rolls.delete(r.id);afterimages.delete(r.id);return;}const move=pose?.move??0,radius=pose?.radius??ROLL_RADIUS,length=r.length-move;
 const f=frame(r);ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);if(r.from==='end'){ctx.translate(r.length,r.width);ctx.rotate(Math.PI);}const dt=now-shake.time;if(r.id===shake.id&&dt<350)ctx.translate(Math.sin(dt*.075)*3*(1-dt/350),0);
 if(pose&&pose.t>.76){ctx.translate(pose.exitX,pose.exitY);ctx.globalAlpha=pose.alpha;}
 ctx.shadowColor='transparent';ctx.fillStyle='#38271950';if(length>.1)ctx.fillRect(move+1.5,2.5+Math.min(r.z,4)*.65,length,r.width);ctx.fillStyle=colors[r.color];if(length>.1)ctx.fillRect(move,0,length,r.width);
 if(length>.1){
  ctx.fillStyle='#714a3c66';ctx.fillRect(move,r.width,length,PAPER_THICKNESS);
  const texture=host.art?.images.felt;
  if(texture)ctx.drawImage(texture,r.color*128+2+move/r.length*124,2,length/r.length*124,124,move,0,length,r.width);
  const shade=ctx.createLinearGradient(0,0,0,r.width);shade.addColorStop(0,'#fff9e778');shade.addColorStop(.2,'#fff9de20');shade.addColorStop(.75,'#fff9de00');shade.addColorStop(1,'#49321b33');ctx.fillStyle=shade;ctx.fillRect(move,0,length,r.width);
  ctx.strokeStyle='#674b3977';ctx.lineWidth=.7;ctx.strokeRect(move,0,length,r.width);ctx.fillStyle='#fff6dcb0';ctx.fillRect(move,0,length,1.3);ctx.fillStyle='#5037183c';ctx.fillRect(move,r.width-1.5,length,1.5);

 }
 // 纸卷横截面随着收纸增厚；阴影、纸芯和两道弧线表达实体厚度。
 const cx=move+3;ctx.shadowColor='#382d234d';ctx.shadowBlur=0;ctx.shadowOffsetX=2;ctx.shadowOffsetY=3;const g=ctx.createLinearGradient(cx-radius,0,cx+radius,0);g.addColorStop(0,'#765640');g.addColorStop(.22,colors[r.color]);g.addColorStop(.6,colors[r.color]);g.addColorStop(.82,'#f6e8c4');g.addColorStop(1,colors[r.color]);ctx.fillStyle=g;ctx.beginPath();roundedRect(cx-radius,-1,radius*2,r.width+4,radius*.6);ctx.fill();ctx.shadowColor='transparent';ctx.fillStyle=colors[r.color];ctx.beginPath();ctx.ellipse(cx,r.width+1,radius,5,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#624b3f99';ctx.lineWidth=1;ctx.stroke();ctx.strokeStyle='#fff1cd99';ctx.beginPath();ctx.ellipse(cx,r.width+1,radius*.58,3,0,0,Math.PI*1.7);ctx.stroke();ctx.fillStyle='#725438';ctx.beginPath();ctx.ellipse(cx,r.width+1,Math.max(1.2,radius*.2),.9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff5d580';ctx.fillRect(cx+radius*.25,1,1.4,r.width-3);ctx.restore();
 const hi=r.id===continueHint||r.id===hintTarget?now-BLOCKED_MERGE_MS/2:highlights.get(r.id);if(hi!==undefined&&now-hi<BLOCKED_MERGE_MS){const points=paperPolygon(r);ctx.save();ctx.globalAlpha=Math.sin((now-hi)/BLOCKED_MERGE_MS*Math.PI);ctx.strokeStyle='#fff7cf';ctx.shadowColor='#73492c';ctx.shadowBlur=3;ctx.lineWidth=4;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();}}
function hand(now:number){if(!tutorial)return;const r=available(levels[index],removed)[0];if(!r)return;const p=paperPoint(r,r.from==='start'?3:r.length-3,r.width/2),pulse=(Math.sin(now/380)+1)/2;ctx.save();ctx.translate(p.x+5,p.y+15+pulse*5);ctx.rotate(-.3);ctx.fillStyle='#fff8e8';ctx.strokeStyle='#8d7960';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-5,13);ctx.lineTo(-5,-12);ctx.quadraticCurveTo(0,-19,5,-12);ctx.lineTo(5,0);ctx.bezierCurveTo(18,-5,23,5,19,17);ctx.lineTo(14,27);ctx.lineTo(0,27);ctx.lineTo(-11,16);ctx.quadraticCurveTo(-15,8,-9,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
function paperPath(r:Ribbon){paperPolygon(r).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();}
function contactShadow(r:Ribbon){
 const lower=contacts.get(r.id)!.filter(b=>!removed.has(b.id));if(!lower.length)return;
 // 阴影只落在实际相交的下层纸面，不能把出口阻挡或邻近空白画成压叠。
 ctx.save();ctx.beginPath();for(const b of lower)paperPath(b);ctx.clip();ctx.beginPath();paperPath(r);
 ctx.strokeStyle='#49312418';ctx.lineWidth=12;ctx.stroke();ctx.strokeStyle='#49312430';ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle='#39291f80';ctx.lineWidth=3;ctx.stroke();ctx.restore();
}
function draw(now:number){
 ctx.save();ctx.translate(layout.boardX,layout.boardY);ctx.scale(layout.boardScale,layout.boardScale);
 if(pathHint&&now-pathHint.time<BLOCKED_MERGE_MS){const points=pathPolygon(pathHint.r);ctx.save();ctx.globalAlpha=.5*(1-(now-pathHint.time)/BLOCKED_MERGE_MS);ctx.strokeStyle='#65543c';ctx.lineWidth=2;ctx.setLineDash([5,6]);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();}
 // removed立即退出在场层；收卷残影单独放底层，下一条当帧露出且可操作。
 for(const r of ordered)if(rolls.has(r.id))ribbon(r,now);
 for(const r of ordered)if(!removed.has(r.id)){contactShadow(r);ribbon(r,now);}
 hand(now);ctx.restore();effects.advance(now);
 if(now>winAt){winAt=Infinity;won=true;host.update();}
}
function resize(w:number,h:number,unit=1){pixelScale=unit;width=w;height=h;layout=fitBoard(levels[index].ribbons,w,h);}
function targetAt(x:number,y:number){
 if(won||mistakes.state().failed||removed.size===levels[index].ribbons.length)return;
 const now=host.now();
 const px=(x-layout.boardX)/layout.boardScale,py=(y-layout.boardY)/layout.boardScale;
 const hit=hitMap().pick(px,py);if(!hit)return;
 for(const [id,target] of afterimages){const elapsed=now-rolls.get(id)!;if(elapsed>=rollDuration(target.ribbon.length))continue;
  // 原卷端实体仍在动画期：同位置重击有旧目标归属，合法/受阻下层一律取消。
  // 新卷端实际像素可优先于旧目标的空白扩展，避免邻端被残影扩展区锁住。
  if((hit.kind==='end'?target.exposed:target.touch).some(p=>contains(p,px,py)))return;
  // 残影先画、在场条后画；可见的新卷端优先。扩展不能吸走点在运动残影上的输入。
  if(hit.kind==='expanded'){
   const r=target.ribbon,pose=rollPose(r.length,elapsed),polys=rollEndPolygons(r,pose.move,pose.radius,pose.exitX,pose.exitY);
   const body=[{x:pose.move,y:0},{x:r.length,y:0},{x:r.length,y:r.width+PAPER_THICKNESS},{x:pose.move,y:r.width+PAPER_THICKNESS}].map(p=>paperPoint(r,r.from==='start'?p.x+pose.exitX:r.length-p.x-pose.exitX,r.from==='start'?p.y+pose.exitY:r.width-p.y-pose.exitY));
   if([...polys,body].some(p=>contains(p,px,py)))return;
  }
 }
 return hit.ribbon;
}
function input(x:number,y:number){const target=targetAt(x,y);if(!target)return false;const end=hitMap().targets.find(t=>t.ribbon===target)!;const result=tap(target,host.now());if(result&&removed.has(target.id))afterimages.set(target.id,end);return result;}

// 诊断几何仅在切关或移除后重算；绘帧、HUD 与平台状态复用同一结果。
let geometryCache:{index:number;removed:ReadonlySet<string>;available:string[];blockers:{id:string;by:string[]}[]}|undefined;
function state(){
 if(!geometryCache||geometryCache.index!==index||geometryCache.removed!==removed)geometryCache={index,removed,available:available(levels[index],removed).map(r=>r.id),blockers:levels[index].ribbons.map(r=>({id:r.id,by:blockers(levels[index],r.id,removed).map(b=>b.id)}))};
 return {stageIndex:index,stageCleared,rolling:[...rolls.keys()],mistakes:mistakes.state(),continueHint,hint:{used:hintUsed,target:hintTarget},layout,art:{status:host.art?.status??'failed',loaded:Object.keys(host.art?.images??{}),failed:host.art?.failed??[]},...scoring.state(),total:totalScore(bests),bests,delta,newRecord,storageSaved,effects:effects.state(),level:index+1,won,removed:[...removed],feedback:{shaken:shake.id,highlighted:[...highlights.keys()],path:pathHint?.r.id,blocked:blockedFeedback},ribbons:levels[index].ribbons,available:geometryCache.available,blockers:geometryCache.blockers};
}

return {setTutorial,advanceStage,useHint(){if(hintUsed||mistakes.state().failed||mistakes.state().completed)return false;const r=available(levels[index],removed)[0];if(!r)return false;hintUsed=true;hintTarget=r.id;host.update();return true;},continueRun(){if(!mistakes.continue())return false;continueHint=available(levels[index],removed)[0]?.id;host.update();return true;},start:(n:number,snapshot?:ChallengeSnapshot)=>{won=false;chainSoundAt=Infinity;start(n,snapshot);},resize,input,targetAt,state,draw:(now:number)=>{if(now>=chainSoundAt){chainSoundAt=Infinity;host.sound.play('chain');}draw(now);}};
}
