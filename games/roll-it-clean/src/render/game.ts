import { levels as defaultLevels } from '../core/levels';
import { mergeBest, totalScore } from '../core/records';
import { createScore } from '../core/score';
import { createEffects,drawPaperEffects } from './effects';
import { frame, paperPoint, paperPolygon, pathPolygon, polygonIntersection, type Point } from '../core/geometry';
import type { Level } from '../core/game';
import { available, blockers, clipPartner, clipPairs, ribbonObstruction, bounds, kraftCovers, overlaps, tryRemove, type ClipPair, type Ribbon } from '../core/game';
import { createHitMap, contains, rollEndPolygons, ROLL_RADIUS, ROLL_DEPTH_RATIO, PAPER_THICKNESS, TOUCH_TARGET_PX, type EndTarget } from './hit';
import { createMistakes } from '../core/mistakes';
import { fitBoard } from './layout';
import { ribbonColors,ribbonMaterial } from './paper';
import {paperEmboss,paperMark} from './storage-art';
import { releaseDelay, releaseLift, releaseLiftMs, rollDuration, rollPose } from './motion';
import { blockedCopy } from '../copy';
import { paperFont } from './typography';
import {kraftColor,kraftTone,kraftGrain,kraftMark,kraftPeel,peelMs} from './kraft';
import type { CanvasContext, GameHost } from './types';
import type { ChallengeSnapshot } from '../core/snapshot';
export type GameSnapshot=Pick<ChallengeSnapshot,'opportunities'|'totalErrors'|'continue'|'hint'|'score'|'combo'|'maxCombo'|'remaining'|'whole'>;
interface NightSkyEdge {fadeFrom:number;fadeTo:number;}
export interface BoardGuide {head?:string;path?:string;pressed?:string;ring?:string;kraft?:{id:string;opacity:number};pastTake?:readonly string[];}
export function createGame(ctx:CanvasContext,host:GameHost,levels:Level[]=defaultLevels){
let won=false,stageCleared=false,chainSoundAt=Infinity;
let mistakes=createMistakes(host.ruleLevel??host.staged?.ruleLevel??levels[0].id),continueHint:string|undefined,hintUsed=false,hintTarget:string|undefined;
let bests=host.records??{},delta=0,newRecord=false,storageSaved=true;
let scoring=createScore();const effects=createEffects();
const colors=ribbonColors;
const tones=colors.map(color=>{const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));const mix=(amount:number)=>'#'+rgb.map(v=>Math.round(amount<0?v*(1+amount):v+(255-v)*amount).toString(16).padStart(2,'0')).join('');return {shade:mix(-.25),light:mix(.17)};});
let index=0,removed=new Set<string>(),rolls=new Map<string,number>(),shake={id:'',time:-9999},highlights=new Map<string,number>(),unlockedAt=new Map<string,number>(),winAt=Infinity;
const blockedGuideMs=1600;
let pathHint:{r:Ribbon;time:number;exit:Point;contacts:{id:string;point:Point;distance:number}[]}|undefined;
let blockedFeedback:{reason:keyof typeof blockedCopy;time:number}|undefined;
let blockedTag: {r:Ribbon;reason:keyof typeof blockedCopy;time:number}|undefined;
let ordered:Ribbon[]=[],contacts=new Map<string,Ribbon[]>();
const covers=new Map<string,Ribbon[]>(),reveals=new Map<string,number>();
function covered(id:string,gone:ReadonlySet<string>){return covers.get(id)?.some(r=>!gone.has(r.id))??false;}
let pixelScale=1;
let hitCache:{removed:ReadonlySet<string>;size:number;map:ReturnType<typeof createHitMap>}|undefined;
const afterimages=new Map<string,EndTarget>();
function hitMap(){const size=TOUCH_TARGET_PX/(layout.boardScale*pixelScale);if(!hitCache||hitCache.removed!==removed||hitCache.size!==size)hitCache={removed,size,map:createHitMap(levels[index].ribbons,removed,size)};return hitCache.map;}
let width=360,height=620,layout=fitBoard(levels[0].ribbons,width,height,host.boardPadding);
let tutorial=false;
function setTutorial(value:boolean){tutorial=value;}
// 只重建盘面和瞬态；跨幕时沿用同一计分/误卷实例。
function setBoard(n:number,remaining?:string[]){painted=[];index=n;stageCleared=false;removed=new Set(remaining?levels[n].ribbons.filter(r=>!remaining.includes(r.id)).map(r=>r.id):[]);rolls.clear();afterimages.clear();hitCache=undefined;highlights.clear();unlockedAt.clear();pathHint=undefined;blockedFeedback=undefined;blockedTag=undefined;continueHint=undefined;effects.clear();won=false;winAt=Infinity;chainSoundAt=Infinity;shake.time=-9999;layout=fitBoard(levels[n].ribbons,width,height,host.boardPadding);ordered=[...levels[n].ribbons].sort((a,b)=>a.z-b.z);contacts=new Map(ordered.map(r=>[r.id,ordered.filter(b=>b.z<r.z&&overlaps(r,b))]));covers.clear();reveals.clear();for(const r of ordered)if(r.kraft)covers.set(r.id,kraftCovers(levels[n],r));}
function start(n:number,snapshot?:GameSnapshot){mistakes=createMistakes(host.ruleLevel??host.staged?.ruleLevel??levels[n].id,snapshot);hintUsed=snapshot?.hint.used??false;delta=0;newRecord=false;scoring=createScore(snapshot);setBoard(n,snapshot?.remaining);continueHint=snapshot?.continue.target;hintTarget=snapshot?.hint.target;if(snapshot?.whole){stageCleared=!snapshot.remaining.length;if(snapshot.whole.phase==='completed'){mistakes.complete();won=true;}}host.update();}
function advanceStage(){if(!host.staged||!stageCleared||index+1>=levels.length||mistakes.state().failed)return false;setBoard(index+1);mistakes.changed();hintTarget=undefined;host.update();return true;}
function rollsFinishAt(){return host.reducedMotion?host.now():Math.max(...ordered.filter(r=>rolls.has(r.id)).map(r=>rolls.get(r.id)!+rollDuration(r.length)));}
function tap(r:Ribbon,now:number){const result=tryRemove(levels[index],r.id,removed);const partner=clipPartner(levels[index],r.id);
 if(!result.ok){
  if(!mistakes.blocked(r.id,now,true))return false;
  const cause=ribbonObstruction(levels[index],r.id,removed);
  const reason=partner&&!cause.covered.length&&!cause.path.length?'clip':cause.covered.length?(cause.path.length?'both':'covered'):'exit';
  if(host.onMove?.(r.id,false,reason)===false)return false;
  scoring.break();effects.break(now);shake={id:r.id,time:now};
  const other=reason==='clip'?levels[index].ribbons.find(piece=>piece.id===partner):undefined;
  pathHint=exitWarning(other??r,other?ribbonObstruction(levels[index],other.id,removed).path:cause.path,now);
  blockedFeedback={reason,time:now};if(host.paperTap)blockedTag={r,reason,time:now};
  highlights.clear();for(const id of result.blockedBy)highlights.set(id,now);
  host.sound.play('blocked');host.update();return true;
 }
 if(host.canFit?.(r.id)===false){
  if(!partner)return false;
  shake={id:r.id,time:now};blockedFeedback={reason:'clipSpace',time:now};blockedTag={r,reason:'clipSpace',time:now};
  highlights.clear();pathHint=undefined;host.sound.play('blocked');host.update();return true;
 }
 if(host.onMove?.(r.id,true)===false)return false;
 blockedFeedback=undefined;mistakes.changed();continueHint=undefined;hintTarget=undefined;
 const taken=partner?[r.id,partner]:[r.id];for(const id of taken){scoring.success();highlights.delete(id);unlockedAt.delete(id);reveals.delete(id);if(!host.reducedMotion)rolls.set(id,now);}
 const combo=scoring.state().combo,b=bounds(r);effects.success(combo,b.x+b.w/2,b.y+b.h/2,now);removed=result.removed;
 if(!host.reducedMotion)for(const id of result.unlocked){
  const lower=ordered.find(strip=>strip.id===id)!;
  const delay=Math.max(...taken.map(key=>releaseDelay(ordered.find(strip=>strip.id===key)!,lower)));
  unlockedAt.set(id,now+delay);
 }
 let peeled=false;
 for(const [id,cover] of covers){
  if(removed.has(id)||!cover.some(p=>taken.includes(p.id))||covered(id,removed))continue;
  peeled=true;
  if(!host.reducedMotion)reveals.set(id,now);
  if(blockedTag?.r.id===id)blockedTag=undefined;
 }
 if(peeled)host.sound.play('peel');
 if(blockedTag&&taken.includes(blockedTag.r.id))blockedTag=undefined;
 if(pathHint&&(taken.includes(pathHint.r.id)||now-pathHint.time>=blockedGuideMs||pathHint.contacts.every(contact=>removed.has(contact.id)))){
  if(blockedTag?.reason==='exit'||blockedTag?.reason==='both')blockedTag=undefined;
  pathHint=undefined;
 }
 const note=host.rollRhythm?.note()??combo,beat=host.rollRhythm?.beat()??0;
 host.sound.play('roll',note);
 if(beat>=3){
  chainSoundAt=Infinity;
  if(beat%2===1)host.sound.play('chain',note);
 }else{
  if(combo%5===0)host.sound.play('milestone',combo);
  if(result.unlocked.length>=2)chainSoundAt=now+320;
 }
 host.update();if(removed.size===levels[index].ribbons.length){stageCleared=true;if(host.staged){if(index===levels.length-1){mistakes.complete();winAt=rollsFinishAt();}host.staged.onStageComplete(index);}else{mistakes.complete();const result=mergeBest(bests,index+1,scoring.state().score);bests=result.bests;delta=result.delta;newRecord=result.newRecord;if(delta)storageSaved=host.saveRecords?.(bests)??true;host.onComplete?.(bests);winAt=rollsFinishAt();}host.update();}return true;}
// 使用基础路径而非较新的 roundRect，保持小游戏 Canvas 兼容。
function roundedRect(ctx:CanvasContext,x:number,y:number,w:number,h:number,r:number){
 ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
 ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
 ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
function ribbon(ctx:CanvasContext,r:Ribbon,now:number,pressed=false,night?:NightSkyEdge){
 const pose=rolls.has(r.id)?rollPose(r.length,now-rolls.get(r.id)!,host.paperTap):undefined;
 if(pose&&pose.t>=1){rolls.delete(r.id);afterimages.delete(r.id);return;}
 const move=pose?.move??0,length=r.length-move;
 const lift=pressed||pose?0:releaseLift(now-(unlockedAt.get(r.id)??-Infinity));
 const press=pressed&&!host.reducedMotion?1:0;
 const radius=pose?.radius??ROLL_RADIUS*(1-.12*press+.085*lift);
 const f=frame(r);ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);if(r.from==='end'){ctx.translate(r.length,r.width);ctx.rotate(Math.PI);}const dt=now-shake.time;if(!host.reducedMotion&&dt<350&&(r.id===shake.id||clipPartner(levels[index],r.id)===shake.id))ctx.translate(Math.sin(dt*.075)*3*(1-dt/350),0);
 if(pose&&pose.t>.76){ctx.translate(pose.exitX,pose.exitY);ctx.globalAlpha=pose.alpha;}
 if(lift){
  // 以纸尾为轴，窄纸和长纸的卷口都只偏移几像素。命中轮廓保持原位。
  ctx.translate(r.length,0);ctx.rotate(lift*3.4/r.length);ctx.translate(-r.length,0);
 }
 const cx=move+3+1.35*press-.85*lift;
 const peel=r.kraft?Math.max(0,now-(reveals.get(r.id)??-Infinity))/peelMs:Infinity;
 const seam=peel<1?-radius+(r.length+radius)*peel:r.length;
 const concealed=!!r.kraft&&(peel<1?seam<=cx+radius:covered(r.id,removed));
 const pale=!concealed&&r.color===4;
 const dark=!concealed&&(r.color===2||r.color===3);
 let edge:unknown=pale?'#92785cce':'#fff0cb80';
 if(dark&&night){
  const direction=r.from==='start'?1:-1,sin=f.sin*direction,cos=f.cos*direction;
  const origin=r.from==='start'?f.y:f.y+r.length*f.sin+r.width*f.cos;
  const drift=pose&&pose.t>.76?pose.exitX*sin+pose.exitY*cos:0;
  const y=origin+drift;
  const margin=Math.max(radius,5);
  const top=y+Math.min(move*sin,r.length*sin)+Math.min(0,r.width*cos)-margin;
  const bottom=y+Math.max(move*sin,r.length*sin)+Math.max(0,r.width*cos)+margin;
  if(top>=night.fadeTo)edge=undefined;
  else if(bottom>night.fadeFrom){
   const a=night.fadeFrom-y,b=night.fadeTo-y,fade=ctx.createLinearGradient(a*sin,a*cos,b*sin,b*cos);
   fade.addColorStop(0,'#fff0cb80');fade.addColorStop(1,'#fff0cb00');edge=fade;
  }
 }
 const color=concealed?kraftColor:colors[r.color],tone=concealed?kraftTone:tones[r.color];
 const material=(rect:{x:number;y:number;w:number;h:number})=>concealed?kraftGrain(ctx,host.art,rect):ribbonMaterial(ctx,host.art,r.color,rect);
 ctx.shadowColor='#332b2340';ctx.shadowBlur=(pressed?4:7)*layout.boardScale*pixelScale;ctx.shadowOffsetX=3;ctx.shadowOffsetY=pressed?2:5;
 ctx.fillStyle=color;if(length>.1)ctx.fillRect(move,0,length,r.width);ctx.shadowColor='transparent';ctx.shadowBlur=0;
 if(length>.1){
  ctx.fillStyle=tone.shade;ctx.fillRect(move,r.width,length,PAPER_THICKNESS);
  material({x:move,y:0,w:length,h:r.width});
  const shade=ctx.createLinearGradient(0,0,0,r.width);shade.addColorStop(0,'#fff9e714');shade.addColorStop(.2,'#fff9de00');shade.addColorStop(.75,'#fff9de00');shade.addColorStop(1,'#49321b12');ctx.fillStyle=shade;ctx.fillRect(move,0,length,r.width);
  if(!(dark&&night)||edge){
   ctx.fillStyle=dark&&night?edge:'#fff6dc80';ctx.fillRect(move,0,length,.75);
   ctx.fillStyle=tone.shade;ctx.fillRect(r.length-.8,0,Math.min(.8,length),r.width);
   ctx.fillStyle='#fff0cc44';ctx.fillRect(move,r.width-1,length,.5);
  }
  if((pale||dark)&&edge&&length>2){ctx.strokeStyle=edge;ctx.lineWidth=pale?1.15:1.35;ctx.strokeRect(move+.65,.65,length-1.3,r.width-1.3);}
  // 封套脱离卷口后只补还盖着的纸尾，避免在裁剪层里重复绘制整卷和阴影。
  if(peel<1&&!concealed){
   const w=r.length-seam;
   ctx.fillStyle=kraftColor;ctx.fillRect(seam,0,w,r.width);
   ctx.fillStyle=kraftTone.shade;ctx.fillRect(seam,r.width,w,PAPER_THICKNESS);
   kraftGrain(ctx,host.art,{x:seam,y:0,w,h:r.width},seam);
   ctx.fillStyle=shade;ctx.fillRect(seam,0,w,r.width);
   ctx.fillStyle='#fff6dc80';ctx.fillRect(seam,0,w,.75);
   ctx.fillStyle=kraftTone.shade;ctx.fillRect(r.length-Math.min(.8,w),0,Math.min(.8,w),r.width);
   ctx.fillStyle='#fff0cc44';ctx.fillRect(seam,r.width-1,w,.5);
  }
  // 卷根从贴桌的纸面弯到卷口，弧面阴影沿收卷进度走。
  const join=Math.min(length,3+radius*2.7);
  if(join>radius+4){
   const curl=ctx.createLinearGradient(move,0,move+join,0);curl.addColorStop(0,'#39291e00');curl.addColorStop(.49,'#3a241b66');curl.addColorStop(.77,'#fcf0c52c');curl.addColorStop(1,'#fff3d700');
   ctx.beginPath();ctx.moveTo(move,0);ctx.quadraticCurveTo(move+join*.6,2,move+join,0);ctx.lineTo(move+join,r.width);
   ctx.quadraticCurveTo(move+join*.6,r.width-2,move,r.width);ctx.closePath();ctx.fillStyle=curl;ctx.fill();
  }
 }
 // 纸卷横截面随着收纸增厚；阴影、纸芯和两道弧线表达实体厚度。
 ctx.shadowColor='#302b2266';ctx.shadowBlur=(6-3*press+3*lift)*layout.boardScale*pixelScale;
 ctx.shadowOffsetX=3-press;ctx.shadowOffsetY=5-3*press+3*lift;
 ctx.fillStyle=color;ctx.beginPath();roundedRect(ctx,cx-radius,-1,radius*2,r.width+4,radius*.6);ctx.fill();ctx.shadowColor='transparent';ctx.shadowBlur=0;
 ctx.save();ctx.beginPath();roundedRect(ctx,cx-radius,-1,radius*2,r.width+4,radius*.6);ctx.clip();material({x:cx-radius,y:-1,w:radius*2,h:r.width+4});
 const g=ctx.createLinearGradient(cx-radius,0,cx+radius,0);g.addColorStop(0,'#14291e75');g.addColorStop(.27,'#ffffff00');g.addColorStop(.52,'#fff7da28');g.addColorStop(.78,'#ffffff00');g.addColorStop(1,'#14291e60');ctx.fillStyle=g;ctx.fillRect(cx-radius,-1,radius*2,r.width+4);ctx.restore();
 if(concealed)kraftMark(ctx,cx,r.width*.45,r.width);else paperMark(ctx,r.color,cx,r.width*.45,Math.min(6,r.width*.19));
 if(pale||dark&&edge){ctx.strokeStyle=pale?'#806749':edge;ctx.lineWidth=1.1;ctx.beginPath();roundedRect(ctx,cx-radius+.5,-.5,radius*2-1,r.width+3,radius*.6);ctx.stroke();}
 // 薄纸松卷：大面积中空卷口与一层纸缘，去掉旧卷轴的实心纸芯和螺旋端盖。
 const depth=radius*ROLL_DEPTH_RATIO*(1-.16*press+.06*lift);
 ctx.fillStyle=tone.light;ctx.beginPath();ctx.ellipse(cx,r.width+1,radius,depth,0,0,Math.PI*2);ctx.fill();
 if(pale){ctx.strokeStyle='#806749';ctx.lineWidth=.9;ctx.stroke();}
 const inside=ctx.createLinearGradient(cx-radius*.45,r.width-depth,cx+radius*.5,r.width+depth);
 inside.addColorStop(0,concealed?'#49301d':'#281f1c');inside.addColorStop(.42,pale?'#786047':'#271e1bd8');inside.addColorStop(1,tone.shade);
 ctx.fillStyle=inside;ctx.beginPath();ctx.ellipse(cx,r.width+1,radius-1.2,Math.max(1,depth-1.15),0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#fff4d796';ctx.lineWidth=.65;ctx.beginPath();ctx.ellipse(cx+.4,r.width+1,radius-2.2,Math.max(1,depth-2.1),0,.2,Math.PI*1.51);ctx.stroke();
 if(host.paperTap&&!pose&&!concealed&&(peel>=1||seam>28)){ctx.beginPath();ctx.moveTo(23,r.width/2-4);ctx.lineTo(28,r.width/2);ctx.lineTo(23,r.width/2+4);paperEmboss(ctx,r.color,1.35);}
 if(peel<1)kraftPeel(ctx,host.art,{x:-radius,y:0,w:r.length+radius,h:r.width},peel);
 ctx.restore();
 const hinted=r.id===continueHint||r.id===hintTarget,marked=highlights.get(r.id);
 const opacity=hinted?1:marked===undefined?0:warningOpacity(now-marked);
 if(opacity>0){
  const points=paperPolygon(r);ctx.save();
  ctx.globalAlpha=opacity;
  ctx.strokeStyle='#fff7cf';
  ctx.shadowColor='#73492c';
  ctx.shadowBlur=3;
  ctx.lineWidth=4;
  ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();
 }}
function headPoint(r:Ribbon){return paperPoint(r,r.from==='start'?3:r.length-3,r.width/2);}
function warningOpacity(age:number){return Math.max(0,Math.min(1,(blockedGuideMs-age)/360));}
function exitWarning(r:Ribbon,blockers:Ribbon[],time:number){
 if(!blockers.length)return;
 const exit=paperPoint(r,r.from==='start'?r.length:0,r.width/2),path=pathPolygon(r);
 const contacts=blockers.flatMap(b=>{
  const patch=polygonIntersection(paperPolygon(b),path);
  if(!patch.length)return [];
  const point=patch.reduce((p,q)=>({x:p.x+q.x/patch.length,y:p.y+q.y/patch.length}),{x:0,y:0});
  return [{id:b.id,point,distance:Math.hypot(point.x-exit.x,point.y-exit.y)}];
 }).sort((a,b)=>a.distance-b.distance);
 return contacts.length?{r,time,exit,contacts}:undefined;
}
function activeExitWarning(now:number){
 if(!pathHint)return;
 const alpha=warningOpacity(now-pathHint.time),contact=pathHint.contacts.find(item=>!removed.has(item.id));
 if(alpha&&contact)return {exit:pathHint.exit,point:contact.point,alpha};
}
function drawExitWarning(now:number){
 const warning=activeExitWarning(now);if(!warning)return;
 const {exit,point,alpha}=warning,unit=1/layout.boardScale;
 const angle=Math.atan2(point.y-exit.y,point.x-exit.x),arrow=10*unit;
 ctx.save();ctx.globalAlpha=alpha;
 ctx.beginPath();ctx.moveTo(exit.x,exit.y);ctx.lineTo(point.x,point.y);
 ctx.setLineDash([5*unit,4*unit]);ctx.strokeStyle='#fff3d2';ctx.lineWidth=4.5*unit;ctx.stroke();
 ctx.strokeStyle='#73311f';ctx.lineWidth=2.5*unit;ctx.stroke();ctx.setLineDash([]);
 ctx.beginPath();ctx.ellipse(exit.x,exit.y,3.5*unit,3.5*unit,0,0,Math.PI*2);
 ctx.fillStyle='#73311f';ctx.fill();ctx.strokeStyle='#fff3d2';ctx.lineWidth=1.5*unit;ctx.stroke();
 ctx.beginPath();ctx.moveTo(point.x,point.y);
 for(const side of [-.56,.56])ctx.lineTo(point.x-Math.cos(angle+side)*arrow,point.y-Math.sin(angle+side)*arrow);
 ctx.closePath();ctx.lineWidth=2.5*unit;ctx.stroke();ctx.fill();
 ctx.restore();
}
// The two eyelets sit on the paper surfaces; the bent wire bridges them beside the roll heads.
type ClaspAnchor = Point & { ribbon: Ribbon };
const claspPositions=new WeakMap<ClipPair,readonly [ClaspAnchor,ClaspAnchor]>();
function drawClip(now:number,pair:ClipPair){
 if(removed.has(pair[0]))return;
 let pos=claspPositions.get(pair);
 if(!pos){
  const eye=(r:Ribbon)=>({...paperPoint(r,r.from==='start'?17:r.length-17,r.width*.52),ribbon:r});
  pos=[eye(ordered.find(r=>r.id===pair[0])!),eye(ordered.find(r=>r.id===pair[1])!)];
  claspPositions.set(pair,pos);
 }
 const [a,b]=pos,dx=b.x-a.x,dy=b.y-a.y,span=Math.hypot(dx,dy);
 const dt=now-shake.time,jolt=!host.reducedMotion&&dt>=0&&dt<350&&pair.includes(shake.id)?Math.sin(dt*.075)*3*(1-dt/350):0;
 const locked=stateGeometry().blockers.some(entry=>entry.id===pair[0]&&entry.by.length);
 ctx.save();ctx.translate((a.x+b.x)/2+jolt,(a.y+b.y)/2);ctx.rotate(span>1?Math.atan2(dy,dx):-.65);
 const half=Math.max(13,span/2+5),h=4.8;
 ctx.beginPath();ctx.moveTo(-half+6,-h);ctx.lineTo(half-5,-h);ctx.bezierCurveTo(half+3,-h,half+3,h,half-5,h);
 ctx.lineTo(-half+4,h);ctx.bezierCurveTo(-half-3,h,-half-3,-1,-half+4,-1);ctx.lineTo(half-7,-1);
 ctx.lineWidth=4.2;ctx.strokeStyle='#56452d';ctx.stroke();
 ctx.lineWidth=2.1;ctx.strokeStyle=locked?'#cab998':'#ffdb88';ctx.stroke();
 // 第 81 关的长夹跨过多条深色纸。夹脚的铜圈露出所夹纸面的本色与压印。
 if(levels[index].id===81 && a.ribbon.color!==b.ribbon.color){
  for(const [anchor,x] of [[a,-span/2],[b,span/2]] as const){
   if(covered(anchor.ribbon.id,removed))continue;
   const radius=anchor.ribbon.width*.48;
   ctx.beginPath();ctx.ellipse(x,0,radius,radius,0,0,Math.PI*2);
   ctx.fillStyle=colors[anchor.ribbon.color];ctx.fill();
   ctx.lineWidth=3;ctx.strokeStyle='#624e34';ctx.stroke();
   ctx.lineWidth=1.45;ctx.strokeStyle='#d8ba84';ctx.stroke();
   ctx.save();ctx.translate(x,0);ctx.rotate(-Math.atan2(dy,dx));
   paperMark(ctx,anchor.ribbon.color,0,0,radius*.66);
   ctx.restore();
  }
 }
 ctx.restore();
}
function guideRings(now:number,guide?:BoardGuide){
 const id=guide?.ring??guide?.head,kraft=guide?.kraft;
 if(!id||!guide?.ring&&!kraft)return;
 const ribbon=ordered.find(r=>r.id===id&&!removed.has(id));if(!ribbon)return;
 const a=headPoint(ribbon),radius=ribbon.width*.63;
 const pulse=host.reducedMotion?.45:(1+Math.sin(now/260))/2;
 ctx.save();ctx.globalAlpha=kraft?.opacity??1;
 ctx.strokeStyle='#98551f';ctx.lineWidth=1.6;ctx.setLineDash([3,3]);
 if(kraft){
  const hidden=ordered.find(r=>r.id===kraft.id&&!removed.has(r.id));
  if(hidden&&covered(hidden.id,removed)){
   const b=headPoint(hidden),dx=b.x-a.x,dy=b.y-a.y;
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(a.x+dx*.58,a.y+dy*.18,b.x,b.y);ctx.stroke();
   ctx.beginPath();ctx.ellipse(b.x,b.y,hidden.width*.48+pulse*2,hidden.width*.64+pulse*2,0,0,Math.PI*2);ctx.stroke();
  }
 }
 const size=radius+pulse*3,margin=size+2;
 const x=Math.max(margin-layout.boardX/layout.boardScale,Math.min(a.x,(width-layout.boardX)/layout.boardScale-margin));
 const y=Math.max(margin-layout.boardY/layout.boardScale,Math.min(a.y,(height-layout.boardY)/layout.boardScale-margin));
 ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(x,y,size,size,0,0,Math.PI*2);
 ctx.globalAlpha*=.58+pulse*.42;ctx.stroke();ctx.restore();
}
function hand(now:number,guide?:string){if(!tutorial&&!guide)return;const r=guide?ordered.find(r=>r.id===guide):available(levels[index],removed)[0];if(!r)return;const p=headPoint(r),pulse=host.reducedMotion?0:(Math.sin(now/380)+1)/2;ctx.save();ctx.translate(p.x+5,p.y+15+pulse*5);ctx.rotate(-.3);ctx.fillStyle='#fff8e8';ctx.strokeStyle='#8d7960';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-5,13);ctx.lineTo(-5,-12);ctx.quadraticCurveTo(0,-19,5,-12);ctx.lineTo(5,0);ctx.bezierCurveTo(18,-5,23,5,19,17);ctx.lineTo(14,27);ctx.lineTo(0,27);ctx.lineTo(-11,16);ctx.quadraticCurveTo(-15,8,-9,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
function paperPath(ctx:CanvasContext,r:Ribbon){paperPolygon(r).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();}
function contactShadow(ctx:CanvasContext,r:Ribbon){
 const lower=contacts.get(r.id)!.filter(b=>!removed.has(b.id));if(!lower.length)return;
 // 阴影只落在实际相交的下层纸面，不能把出口阻挡或邻近空白画成压叠。
 ctx.save();ctx.beginPath();for(const b of lower)paperPath(ctx,b);ctx.clip();
 ctx.translate(.7,1.25);ctx.beginPath();paperPath(ctx,r);
 ctx.strokeStyle='#49312420';ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle='#49312442';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#39291f80';ctx.lineWidth=2;ctx.stroke();ctx.restore();
}
function visibleBlockedTag(now:number){return blockedTag&&now-blockedTag.time<blockedGuideMs?blockedTag:undefined;}
function drawBlockedTag(now:number){
 const tag=visibleBlockedTag(now);if(!tag)return;
 const {r,reason}=tag;
 const route=reason==='exit'||reason==='both'?activeExitWarning(now):undefined;
 const anchor=route?.exit??headPoint(r);
 const x=layout.boardX+anchor.x*layout.boardScale,y=layout.boardY+anchor.y*layout.boardScale;
 const label=blockedCopy[reason],font=12,w=label.length*font+20,h=24;
 const left=Math.max(7,Math.min(width-w-7,x-w/2));
 const gap=reason==='clip'?29:18;
 const below=y<h+gap+6||!!route&&route.point.y<route.exit.y-7&&y+gap+h<height-6;
 const top=below?y+gap:y-h-gap,edge=below?top:top+h;
 const leaderX=Math.max(left+8,Math.min(left+w-8,x));
 ctx.save();
 ctx.strokeStyle='#5a2617';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(leaderX,edge);ctx.stroke();
 if(!route){ctx.fillStyle='#5a2617';ctx.beginPath();ctx.ellipse(x,y,3,3,0,0,Math.PI*2);ctx.fill();}
 ctx.beginPath();roundedRect(ctx,left,top,w,h,6);ctx.fillStyle='#73311f';ctx.shadowColor='#2a160f44';ctx.shadowBlur=5;ctx.shadowOffsetY=2;ctx.fill();
 ctx.shadowColor='transparent';ctx.strokeStyle='#f7e5cc66';ctx.lineWidth=.8;ctx.stroke();
 ctx.fillStyle='#fff6e8';ctx.font=paperFont(font);ctx.textAlign='center';ctx.fillText(label,left+w/2,top+16);
 ctx.restore();
}
// 只缓存连续的静止底层。最上面几条常被点到，留在实时层，卷动的残影仍画在底层之下。
let base:ReturnType<NonNullable<GameHost['createPaperLayer']>>;
let painted:{r:Ribbon;sealed:boolean}[]=[],fiber=host.art?.images.materials,kraft=host.art?.images.kraftPaper,sky:NightSkyEdge|undefined;
function drawBase(list:Ribbon[],now:number,pressed:string|undefined,night?:NightSkyEdge){
 if(!host.createPaperLayer||ctx.globalAlpha!==1||list.length<20)return 0;
 let count=list.length-5;
 for(let i=0;i<count;i++){
  const id=list[i].id;
  const shaking=now-shake.time<350&&(id===shake.id||clipPartner(levels[index],id)===shake.id);
  if(shaking||id===pressed||id===hintTarget||id===continueHint||now-(highlights.get(id)??-Infinity)<blockedGuideMs||
     now-(reveals.get(id)??-Infinity)<peelMs||now-(unlockedAt.get(id)??-Infinity)<releaseLiftMs){count=i;break;}
 }
 if(count<10)return 0;
 base??=host.createPaperLayer();
 if(!base)return 0;
 // 即使纸条没变，上层被抽走后封套也可能消失。已缓存的前缀只要仍相同就能继续用。
 if(!painted.length||painted.length>count||painted.length<count-8||
    fiber!==host.art?.images.materials||kraft!==host.art?.images.kraftPaper||
    sky?.fadeFrom!==night?.fadeFrom||sky?.fadeTo!==night?.fadeTo||
    painted.some(({r,sealed},i)=>list[i]!==r||r.kraft&&sealed!==covered(r.id,removed))){
  const c=base.ctx;
  c.save();c.clearRect(base.x,base.y,base.w,base.h);c.translate(layout.boardX,layout.boardY);c.scale(layout.boardScale,layout.boardScale);
  painted=list.slice(0,count).map(r=>({r,sealed:covered(r.id,removed)}));
  fiber=host.art?.images.materials;kraft=host.art?.images.kraftPaper;sky=night;
  for(const {r} of painted){contactShadow(c,r);ribbon(c,r,now,false,night);}
  c.restore();
 }
 const {boardX,boardY,boardScale:s}=layout;
 ctx.drawImage(base.image,(base.x-boardX)/s,(base.y-boardY)/s,base.w/s,base.h/s);
 return painted.length;
}
function draw(now:number,showBlockedTag:boolean,guide?:BoardGuide,showEffects=true,nightSky?:NightSkyEdge){
 const night=nightSky&&{fadeFrom:(nightSky.fadeFrom-layout.boardY)/layout.boardScale,fadeTo:(nightSky.fadeTo-layout.boardY)/layout.boardScale};
 ctx.save();ctx.translate(layout.boardX,layout.boardY);ctx.scale(layout.boardScale,layout.boardScale);
 const path=guide?.path&&ordered.find(r=>r.id===guide.path);
 if(path){const points=pathPolygon(path);ctx.save();ctx.globalAlpha=.58;ctx.strokeStyle='#a86c2c';ctx.lineWidth=2;ctx.setLineDash([5,6]);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();}
 // removed立即退出在场层；收卷残影单独放底层，下一条当帧露出且可操作。
 for(const r of ordered)if(rolls.has(r.id))ribbon(ctx,r,now,false,night);
 const list=ordered.filter(r=>!removed.has(r.id));
 for(let i=drawBase(list,now,guide?.pressed,night);i<list.length;i++){const r=list[i];contactShadow(ctx,r);ribbon(ctx,r,now,guide?.pressed===r.id,night);}
 for(const pair of clipPairs(levels[index]))drawClip(now,pair);
 // 只在停表回看时沿旧纸边缝一圈虚线，和可操作盘面的提示区分开。
 if(guide?.pastTake){
  ctx.save();
  for(const r of ordered)if(guide.pastTake.includes(r.id)){
   ctx.beginPath();paperPolygon(r).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
   ctx.strokeStyle='#71371f';ctx.lineWidth=4;ctx.stroke();
   ctx.setLineDash([7,5]);ctx.strokeStyle='#fff4ce';ctx.lineWidth=2.5;ctx.stroke();ctx.setLineDash([]);
  }
  ctx.restore();
 }
 if(showBlockedTag)drawExitWarning(now);
 if(showEffects){effects.advance(now);drawPaperEffects(ctx,effects.state(),now,host.reducedMotion);}
 if(showBlockedTag){guideRings(now,guide);if(!guide?.ring&&!guide?.kraft)hand(now,blockedTag&&now-blockedTag.time<900?undefined:guide?.head);}
 ctx.restore();
 if(showBlockedTag)drawBlockedTag(now);
 if(now>winAt){winAt=Infinity;won=true;host.update();}
}
function resize(w:number,h:number,unit=1){painted=[];base=undefined;pixelScale=unit;width=w;height=h;layout=fitBoard(levels[index].ribbons,w,h,host.boardPadding);}
function targetAt(x:number,y:number){
 if(host.canInput?.()===false||won||mistakes.state().failed||removed.size===levels[index].ribbons.length)return;
 const now=host.now();
 const px=(x-layout.boardX)/layout.boardScale,py=(y-layout.boardY)/layout.boardScale;
 const hit=hitMap().pick(px,py,host.paperTap);if(!hit)return;
 for(const [id,target] of afterimages){const elapsed=now-rolls.get(id)!;if(elapsed>=rollDuration(target.ribbon.length))continue;
  // 原卷端实体仍在动画期：同位置重击有旧目标归属，合法/受阻下层一律取消。
  // 新卷端实际像素可优先于旧目标的空白扩展，避免邻端被残影扩展区锁住。
  if(hit.kind!=='body'&&(hit.kind==='end'?target.exposed:target.touch).some(p=>contains(p,px,py)))return;
  // 残影先画、在场条后画；可见的新卷端优先。扩展不能吸走点在运动残影上的输入。
  if(hit.kind==='expanded'){
   const r=target.ribbon,pose=rollPose(r.length,elapsed,host.paperTap),polys=rollEndPolygons(r,pose.move,pose.radius,pose.exitX,pose.exitY);
   const body=[{x:pose.move,y:0},{x:r.length,y:0},{x:r.length,y:r.width+PAPER_THICKNESS},{x:pose.move,y:r.width+PAPER_THICKNESS}].map(p=>paperPoint(r,r.from==='start'?p.x+pose.exitX:r.length-p.x-pose.exitX,r.from==='start'?p.y+pose.exitY:r.width-p.y-pose.exitY));
   if([...polys,body].some(p=>contains(p,px,py)))return;
  }
 }
 return hit.ribbon;
}
function input(x:number,y:number){
 const target=targetAt(x,y);if(!target)return false;
 const ends=hitMap().targets,partner=clipPartner(levels[index],target.id),result=tap(target,host.now());
 if(result&&removed.has(target.id)&&!host.reducedMotion)
  for(const end of ends)if(end.ribbon===target||end.ribbon.id===partner)afterimages.set(end.ribbon.id,end);
 return result;
}

// 诊断几何仅在切关或移除后重算；绘帧、HUD 与平台状态复用同一结果。
let geometryCache:{index:number;removed:ReadonlySet<string>;available:string[];blockers:{id:string;by:string[]}[]}|undefined;
function stateGeometry(){
 if(!geometryCache||geometryCache.index!==index||geometryCache.removed!==removed)geometryCache={index,removed,available:available(levels[index],removed).map(r=>r.id),blockers:levels[index].ribbons.map(r=>({id:r.id,by:blockers(levels[index],r.id,removed).map(b=>b.id)}))};
 return geometryCache;
}
function state(){
 const geometry=stateGeometry();
 return {stageIndex:index,stageCleared,rolling:[...rolls.keys()],mistakes:mistakes.state(),continueHint,hint:{used:hintUsed,target:hintTarget},layout,art:{status:host.art?.status??'failed',loaded:Object.keys(host.art?.images??{}),failed:host.art?.failed??[]},...scoring.state(),total:totalScore(bests),bests,delta,newRecord,storageSaved,effects:effects.state(),level:index+1,won,removed:[...removed],feedback:{shaken:shake.id,highlighted:[...highlights.keys()],path:pathHint?.r.id,blocked:blockedFeedback},ribbons:levels[index].ribbons,available:geometry.available,blockers:geometry.blockers};
}

return {usesBoard:(n:number,level:Level)=>levels[n]===level,setTutorial,advanceStage,highlightHint(id:string|undefined){hintTarget=id;},useHint(){if(hintUsed||mistakes.state().failed||mistakes.state().completed)return false;const id=host.chooseHint?host.chooseHint():available(levels[index],removed)[0]?.id;if(!id)return false;hintUsed=true;hintTarget=id;host.update();return true;},continueRun(){if(!mistakes.continue())return false;continueHint=available(levels[index],removed)[0]?.id;host.update();return true;},start:(n:number,snapshot?:GameSnapshot)=>{won=false;chainSoundAt=Infinity;start(n,snapshot);},resize,input,targetAt,state,visibleBlockedTag,draw:(now:number,showBlockedTag=true,guide?:BoardGuide,showEffects=true,nightSky?:NightSkyEdge)=>{if(now>=chainSoundAt){chainSoundAt=Infinity;host.sound.play('chain');}draw(now,showBlockedTag,guide,showEffects,nightSky);}};
}
