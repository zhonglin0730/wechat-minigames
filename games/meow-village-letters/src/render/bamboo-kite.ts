import type {Rect} from '../core/slice.ts';
import type {TimeMood} from '../core/types.ts';
import {MOOD_VISUALS,paintText,wrapChineseLines,type CraftUiBrush} from './ui-primitives.ts';

export function paintKite(c:CanvasRenderingContext2D,brush:CraftUiBrush,panel:Rect,act:number,untied:boolean,mood:TimeMood,clock:number,still:boolean):Rect {
  const line=act===1?'红绸尾巴绕上了竹梢。阿狸赶紧松开线：“轻一点，这张纸是昨天才糊好的。”':
    act===2?(untied?'你把红绸从枝上绕下来。':'你指了指弯下去的竹梢。阿狸顺着风，把纸鸢摘了下来。')+'回去要经过灯铺，顺路帮灯影挂好檐下的灯吧。':
    act===3?'纸鸢又飞起来了。阿狸把线轴递过来：“听说你家院门口风好，咱们去试试？”':'阿狸把竹哨拴好了，等你一起去放风筝。';
  const left=panel.x+12,inner=panel.w-24,top=panel.y+64;
  const lines=wrapChineseLines(c,line,inner-8,16), titleY=panel.y+panel.h-(act===1?104:58)-38-lines.length*24;
  const height=titleY-top-23,ground=top+height*.90,body=Math.min(inner*.64,height*.80);
  const assets=brush.getAssets(),art=act===2?assets.mistsongDiorama:assets.bambooshadeDiorama;
  const cx=left+inner*.36, kx=left+inner*(act>=3?.64:.72), ky=top+height*(act>=3?.25:.39);
  const size=Math.min(inner*.22,height*.25,78), flutter=still?0:Math.sin(clock*2.3);
  c.save();c.beginPath();c.rect(left,top,inner,height);c.clip();
  if(art){
    const scale=Math.max(inner/art.width,height/art.height),sw=inner/scale,sh=height/scale;
    c.drawImage(art,(art.width-sw)*.47,(art.height-sh)*.41,sw,sh,left,top,inner,height);
  }
  const edge=ground-body*.14;
  if(assets.feltDoorstep)c.drawImage(assets.feltDoorstep,51,483,609,355,left,edge,inner,top+height-edge);
  brush.drawRelitCat(c,'ali',0,cx,ground,body,0,clock,still,MOOD_VISUALS[mood],{dx:-.35,dy:-.8,hasLit:false});
  c.strokeStyle='#e4cd9f';c.lineWidth=1.5;c.beginPath();c.moveTo(cx+body*.15,ground-body*.17);
  c.quadraticCurveTo(kx-11,ground-body*.23,kx,ky);c.stroke();
  c.save();c.translate(cx+body*.15,ground-body*.17);c.rotate(-.24);
  c.fillStyle='#8b633f';c.fillRect(-19,-2,38,4);
  c.fillStyle='#b48d62';c.fillRect(-11,-7,22,14);
  c.strokeStyle='#eddebd';c.lineWidth=1.8;
  for(let x=-9;x<10;x+=3){c.beginPath();c.moveTo(x,-6);c.lineTo(x+2,6);c.stroke();}
  c.fillStyle='#785436';c.fillRect(-13,-10,4,20);c.fillRect(9,-10,4,20);
  c.restore();
  c.save();c.translate(kx,ky);c.rotate((act>=3?-.21:.12)+flutter*.018);c.scale(size/60,size/60);
  // 菱形竹架分两片糊纸，留出深色竹骨和纸上的纤维。
  c.beginPath();c.moveTo(0,-49);c.lineTo(47,-7);c.lineTo(0,54);c.lineTo(-47,-7);c.closePath();
  c.fillStyle=brush.getMaterialPattern(c,1)??'#d8af60';c.fill();c.strokeStyle='#6d543b';c.lineWidth=2;c.stroke();
  c.beginPath();c.moveTo(0,-48);c.lineTo(46,-7);c.lineTo(0,53);c.closePath();c.fillStyle=brush.getMaterialPattern(c,2)??'#406a57';c.fill();
  c.strokeStyle='#c79c66';c.beginPath();c.moveTo(0,-48);c.lineTo(0,53);c.moveTo(-46,-7);c.quadraticCurveTo(0,-18,46,-7);c.stroke();
  c.strokeStyle='#ad513e';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(0,52);
  if(act===1){c.bezierCurveTo(20,65,44,45,42,62);c.bezierCurveTo(40,74,26,67,38,60);c.lineTo(56,56);}
  else c.bezierCurveTo(-11+flutter*4,62,-19,75,-35+flutter*6,76);
  c.stroke();
  if(act===1){
    c.strokeStyle='#54653f';c.lineWidth=3;c.beginPath();c.moveTo(98,45);c.lineTo(36,63);c.stroke();
    c.fillStyle='#79855b';c.beginPath();c.moveTo(61,55);c.quadraticCurveTo(62,42,74,38);c.quadraticCurveTo(73,50,61,55);c.fill();
  }
  c.restore();c.restore();
  paintText(c,['缠上竹梢的红绸','灯铺檐下借个光','轮到你牵线了','院门口试风'][act-1],left+3,titleY,20,'#344c36','left',700);
  lines.forEach((s,i)=>paintText(c,s,left+3,titleY+30+i*24,16,'#443e32','left',500));
  return {x:Math.min(left+inner-52,kx+size*.35-18),y:Math.min(top+height-50,ky+size*.9-20),w:52,h:50};
}
