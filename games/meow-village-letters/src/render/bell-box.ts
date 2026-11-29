import { paintText,wrapChineseLines,type CraftUiBrush } from './ui-primitives.ts';
import type { Rect } from '../core/slice.ts';
import { MOOD_VISUALS } from './ui-primitives.ts';
import type { TimeMood } from '../core/types.ts';

export function paintBellBox(c:CanvasRenderingContext2D,brush:CraftUiBrush,panel:Rect,act:number,shielded:boolean,mood:TimeMood,clock:number,still:boolean) {
  const left=panel.x+12, inner=panel.w-24, top=panel.y+64;
  const title=['盒盖上的半个麦穗','搭船去河湾','听见了院门铃','银豆把铃带回家了'][act-1];
  const story=act===1?'银豆把木盒往爪下拢了拢。盒盖上只剩半个麦穗印，里头的铜铃轻轻响了一声。':
    act===2?(shielded?'你撑开伞，银豆把木盒收进伞下。':'你翻过盒底，银豆认出了老驿车的记号。')+'河湾的便船快开了，帮它把寄修的旧盒装上船吧。':
    act===3?'银豆把铜铃从盒里捧出来。“听说它以前就挂在你家院门上。我能跟它一起回去吗？”':'银豆收好了木盒和铜铃，正等你一起出门。';
  const lines=wrapChineseLines(c,story,inner-8,16), buttonTop=panel.y+panel.h-(act===1?104:58);
  const titleY=buttonTop-20-lines.length*24-18;
  const photo={x:left,y:top,w:inner,h:titleY-top-24};
  const art=act===2?brush.getAssets().riverbendDiorama:brush.getAssets().wheatfieldDiorama;
  c.save();c.beginPath();c.rect(photo.x,photo.y,photo.w,photo.h);c.clip();
  if(art){
    const scale=Math.max(photo.w/art.width,photo.h/art.height);
    const sw=photo.w/scale,sh=photo.h/scale;
    c.drawImage(art,(art.width-sw)*.38,(art.height-sh)*.63,sw,sh,photo.x,photo.y,photo.w,photo.h);
  }
  const base=photo.y+photo.h*.89, catSize=Math.min(photo.w*.75,photo.h*.95);
  const timber=brush.getAssets().feltDoorstep;
  if(timber){
    const edge=base-catSize*.18;
    c.drawImage(timber,54,483,610,355,photo.x,edge,photo.w,photo.y+photo.h-edge);
  }
  brush.drawRelitCat(c,'yindou',0,photo.x+photo.w*.56,base,catSize,0,clock,still,MOOD_VISUALS[mood],{dx:.2,dy:-.9,hasLit:false});
  const unit=Math.min(catSize*.40,96);
  c.translate(photo.x+photo.w*.39,base-2);c.rotate(-.055);c.scale(unit/100,unit/100);
  brush.drawBadge(c,{x:-45,y:-32,w:91,h:36},{materialIdx:0,tint:'#916540',tintAlpha:.72,edgeHex:'#644b37',radius:4,shadow:true});
  if(timber)c.drawImage(timber,577,153,49,60,-43,-30,87,32);
  brush.drawBadge(c,{x:-47,y:act>=3?-62:-37,w:95,h:act>=3?30:16},{materialIdx:0,tint:'#aa825a',tintAlpha:.72,edgeHex:'#785639',radius:3,shadow:false});
  if(timber)c.drawImage(timber,577,148,49,44,-45,act>=3?-60:-35,91,act>=3?26:12);
  if(act>=3){
    c.fillStyle='#513c2a';c.fillRect(-42,-32,84,11);
  }
  c.strokeStyle='#69523e';c.lineWidth=2;c.beginPath();c.moveTo(-23,-14);c.lineTo(-8,-24);
  for(let i=0;i<3;i++){const x=-20+i*4,y=-17-i*2;c.moveTo(x-4,y-3);c.lineTo(x,y);c.lineTo(x+1,y+3);}c.stroke();
  if(act>=3){
    c.translate(12,-30);c.rotate(still?0:.07*Math.sin(clock*2));
    c.strokeStyle='#705535';c.beginPath();c.arc(0,-9,4,0,Math.PI*2);c.stroke();
    const metal=c.createLinearGradient(-13,0,13,0);metal.addColorStop(0,'#896437');metal.addColorStop(.36,'#ead09a');metal.addColorStop(1,'#9b784d');
    c.fillStyle=metal;c.beginPath();c.moveTo(-12,9);c.quadraticCurveTo(-8,4,-8,-3);c.quadraticCurveTo(0,-17,8,-3);c.quadraticCurveTo(8,4,12,9);c.closePath();c.fill();c.stroke();
    c.fillStyle='#7c5b36';c.beginPath();c.arc(0,11,3,0,Math.PI*2);c.fill();
  }
  c.restore();
  paintText(c,title,left+3,titleY,20,'#334b38','left',700);
  lines.forEach((line,i)=>paintText(c,line,left+3,titleY+30+i*24,16,'#463d31','left',500));
}
