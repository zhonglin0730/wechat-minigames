import type {Rect} from '../core/slice.ts';
import type {TimeMood} from '../core/types.ts';
import {MOOD_VISUALS,paintText,wrapChineseLines,type CraftUiBrush} from './ui-primitives.ts';

function reedMat(c:CanvasRenderingContext2D,x:number,y:number,radius:number,curl:number){
  c.save();c.translate(x,y);c.rotate(-.045);c.scale(radius/80,radius/205);
  c.fillStyle='rgba(69,55,34,.32)';c.beginPath();c.arc(2,8,79,0,Math.PI*2);c.fill();
  c.fillStyle='#bb995d';c.beginPath();c.arc(0,0,79,0,Math.PI*2);c.fill();
  for(let r=5;r<80;r+=5){
    c.lineWidth=4.8;c.strokeStyle=r%10?'#d6b477':'#bda16b';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    c.strokeStyle='rgba(112,88,53,.55)';c.lineWidth=1.1;c.setLineDash([2,3]);c.lineDashOffset=r*.6;c.stroke();c.setLineDash([]);
  }
  if(curl){
    const fold=c.createLinearGradient(-82,0,-48,0);fold.addColorStop(0,'#826946');fold.addColorStop(.48,'#dfc58e');fold.addColorStop(1,'#9d8150');
    c.fillStyle=fold;c.beginPath();c.moveTo(-63,-44);c.quadraticCurveTo(-90,-13-curl,-65,46);c.quadraticCurveTo(-56,13,-51,-31);c.closePath();c.fill();
    c.strokeStyle='#ba9c64';c.lineWidth=1.8;c.stroke();
  }
  c.restore();
}

export function paintHarborMat(c:CanvasRenderingContext2D,brush:CraftUiBrush,panel:Rect,act:number,shade:boolean,mood:TimeMood,clock:number,still:boolean):Rect{
  const story=act===1?'草垫被海风掀起一角。团团挪了挪爪子，想把这点暖和的地方留住。':
    act===2?(shade?'伞影落在鼻尖，团团安心歇了一会儿。':'你把卷边拍平。团团踩了两下，终于歇够了。')+'港口的渔灯亮了，陪它去找星枝认认方向吧。':
    act===3?'团团把草垫卷好。“你家檐下有这么宽吗？我带着垫子来就行。”':'团团在院门边给自己留好了一块午睡的地方。';
  const left=panel.x+12,inner=panel.w-24,top=panel.y+64,lines=wrapChineseLines(c,story,inner-8,16);
  const titleY=panel.y+panel.h-(act===1?104:58)-38-lines.length*24, height=titleY-top-23;
  const foot=top+height*.83,body=Math.min(inner*.70,height*.88),cx=left+inner*.52;
  const assets=brush.getAssets(),art=act===2?assets.starhillDiorama:assets.breezeportDiorama;
  c.save();c.beginPath();c.rect(left,top,inner,height);c.clip();
  if(art){
    const scale=Math.max(inner/art.width,height/art.height),sw=inner/scale,sh=height/scale;
    c.drawImage(art,(art.width-sw)*.52,(art.height-sh)*(act===2?.04:.48),sw,sh,left,top,inner,height);
  }
  const edge=foot-body*.18;
  if(assets.feltDoorstep)c.drawImage(assets.feltDoorstep,50,483,615,355,left,edge,inner,top+height-edge);
  const radius=Math.min(inner*.38,body*.64),matX=cx-inner*.045;
  if(act<3)reedMat(c,matX,foot,radius,act===1?(still?9:10+4*Math.sin(clock*2)):0);
  if(act===2 && shade){
    const px=cx-body*.26,py=foot-body*.84,s=body*.39;
    c.strokeStyle='#886542';c.lineWidth=3;c.beginPath();c.moveTo(px,py);c.lineTo(px-7,foot-4);c.stroke();
    c.beginPath();c.moveTo(px-s,py+8);c.quadraticCurveTo(px-s*.65,py-s*.56,px,py-s*.62);
    c.quadraticCurveTo(px+s*.7,py-s*.49,px+s,py+10);c.quadraticCurveTo(px,py-3,px-s,py+8);
    c.fillStyle=brush.getMaterialPattern(c,2)??'#477761';c.fill();c.stroke();
    c.lineWidth=1.2;c.strokeStyle='#a19a77';c.beginPath();
    c.moveTo(px,py-s*.62);c.quadraticCurveTo(px-s*.28,py-s*.31,px-s*.43,py+2);
    c.moveTo(px,py-s*.62);c.quadraticCurveTo(px+s*.25,py-s*.30,px+s*.45,py+3);c.stroke();
  }
  brush.drawRelitCat(c,'tuantuan',0,cx,foot,body,0,clock,still,MOOD_VISUALS[mood],{dx:.2,dy:-.82,hasLit:false});
  if(act>=3){
    c.save();c.translate(cx-body*.22,foot+4);c.rotate(-.12);
    const length=body*.48,thick=body*.11;
    const straw=c.createLinearGradient(0,-thick,0,thick);
    straw.addColorStop(0,'#93784b');straw.addColorStop(.36,'#dfc58b');straw.addColorStop(1,'#ad8956');
    c.fillStyle=straw;c.fillRect(-length/2,-thick,length,2*thick);
    c.strokeStyle='#b29362';c.lineWidth=1;
    for(let j=-3;j<=3;j++){c.beginPath();c.moveTo(-length/2,j*thick/4);c.lineTo(length/2,j*thick/4);c.stroke();}
    c.fillStyle='#626d54';c.fillRect(-length*.12,-thick,5,thick*2);
    c.translate(-length/2,0);c.scale(.55,1);c.fillStyle='#c2a675';c.beginPath();c.arc(0,0,thick,0,Math.PI*2);c.fill();
    c.strokeStyle='#8d7247';c.beginPath();
    for(let i=0;i<=40;i++){const a=i*.32,r=thick*i/42;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.stroke();
    c.restore();
  }
  c.restore();
  paintText(c,['被风卷起的垫角','歇好了，去认渔灯','草垫也带上','院檐下的午睡位'][act-1],left+3,titleY,20,'#344b38','left',700);
  lines.forEach((s,i)=>paintText(c,s,left+3,titleY+30+i*24,16,'#473d31','left',500));
  return {x:matX-radius-1,y:foot-23,w:Math.max(48,radius*.75),h:46};
}
