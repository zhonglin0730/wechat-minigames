import type {Rect} from '../core/slice.ts';
import type {TimeMood} from '../core/types.ts';
import {MOOD_VISUALS,paintText,wrapChineseLines,type CraftUiBrush} from './ui-primitives.ts';

function sketch(c:CanvasRenderingContext2D,brush:CraftUiBrush,act:number,stone:boolean,flutter:number){
  const folded=act>=3,w=folded?76:123,h=folded?48:65;
  c.save();c.rotate(folded?.09:-.10);
  c.fillStyle='rgba(61,40,26,.32)';c.fillRect(2,4,w,h);
  c.beginPath();c.moveTo(0,1);c.lineTo(w-12,0);c.lineTo(w,7+flutter);c.lineTo(w-1,h);c.lineTo(2,h-2);c.closePath();
  c.fillStyle=brush.getMaterialPattern(c,4)??'#e9d8b6';c.fill();
  c.strokeStyle='#af9777';c.lineWidth=1;c.stroke();
  c.save();c.clip();
  if(folded)c.translate(-20,-3);
  c.strokeStyle='#92816b';c.setLineDash([3,3]);c.lineWidth=.9;
  for(const x of [41,82]){c.beginPath();c.moveTo(x,2);c.lineTo(x-1,61);c.stroke();}
  c.setLineDash([]);c.strokeStyle='#66857a';c.lineWidth=2;
  c.beginPath();c.moveTo(1,44);c.bezierCurveTo(31,29,47,58,78,41);c.quadraticCurveTo(99,31,122,39);c.stroke();
  c.strokeStyle='#5b554b';c.lineWidth=1.7;c.lineJoin='round';
  c.beginPath();c.moveTo(14,27);c.lineTo(19,13);c.lineTo(24,28);c.closePath();c.moveTo(12,9);c.lineTo(27,21);c.moveTo(25,7);c.lineTo(13,21);c.stroke();
  c.beginPath();c.moveTo(23,29);c.bezierCurveTo(32,44,49,22,61,30);c.quadraticCurveTo(70,34,75,46);
  if(act>=2)c.bezierCurveTo(80,55,93,47,108,50);c.stroke();
  c.fillStyle='#a95e45';c.beginPath();c.arc(act>=2?108:75,act>=2?50:46,2.2,0,Math.PI*2);c.fill();
  c.restore();
  if(folded){
    c.fillStyle='#c8b497';c.beginPath();c.moveTo(w-12,0);c.lineTo(w,7);c.lineTo(w-14,10);c.fill();
    c.strokeStyle='#b19b7b';c.lineWidth=1;c.beginPath();c.moveTo(4,h-4);c.lineTo(w-4,h-2);c.stroke();
  }
  if(act===1){
    c.fillStyle='#d3bb98';c.beginPath();c.moveTo(w-12,0);c.lineTo(w,7+flutter);c.lineTo(w-13,12+flutter);c.closePath();c.fill();
  }
  if(stone && act===2){
    const g=c.createRadialGradient(w-12,9,1,w-10,12,10);g.addColorStop(0,'#a9aaa0');g.addColorStop(1,'#615d56');
    c.save();c.fillStyle=g;c.translate(w-12,10);c.rotate(-.3);c.scale(1,.6);
    c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.fill();c.restore();
  }
  if(!folded){
    c.translate(w*.86,h*.43);c.rotate(-.32);c.fillStyle='#4a443b';c.fillRect(-2,-21,4,37);
    c.fillStyle='#ab865e';c.beginPath();c.moveTo(-2,16);c.lineTo(2,16);c.lineTo(0,22);c.fill();
  }
  c.restore();
}

export function paintRouteSketch(c:CanvasRenderingContext2D,brush:CraftUiBrush,panel:Rect,act:number,stone:boolean,mood:TimeMood,time:number,still:boolean):Rect{
  const title=['岔口还差一笔','画卷要过河','折起来的近路','花花的袖珍地图'][act-1];
  const words=act===1?'风卷起了纸角。花花一爪按住刚画的岔路，另一爪还够着快滚走的炭枝。':
    act===2?(stone?'石子压平了纸角，花花终于补上最后一笔。':'花花接过你递的炭枝，把最后一段路接到了河边。')+'三筐画卷也要过河，它请你去渡口搭把手。':
    act===3?'花花把地图折好，推到你手边。“你家檐下能晾纸吗？我带你抄近路。”':'花花带上了折好的地图，等你一起走走。';
  const left=panel.x+12,inner=panel.w-24,top=panel.y+64,lines=wrapChineseLines(c,words,inner-8,16);
  const titleY=panel.y+panel.h-(act===1?104:58)-38-lines.length*24;
  const imageH=titleY-top-23, foot=top+imageH*.84, body=Math.min(inner*.64,imageH*.78);
  const assets=brush.getAssets(),art=act===2?assets.riverbendDiorama:assets.wheatfieldDiorama;
  c.save();c.beginPath();c.rect(left,top,inner,imageH);c.clip();
  if(art){
    const scale=Math.max(inner/art.width,imageH/art.height),sw=inner/scale,sh=imageH/scale;
    c.drawImage(art,(art.width-sw)*.40,(art.height-sh)*(act===2?.72:.26),sw,sh,left,top,inner,imageH);
  }
  const edge=foot-body*.19;
  if(assets.feltDoorstep)c.drawImage(assets.feltDoorstep,50,483,610,355,left,edge,inner,top+imageH-edge);
  brush.drawRelitCat(c,'huahua',0,left+inner*.58,foot,body,0,time,still,MOOD_VISUALS[mood],{dx:.3,dy:-.7,hasLit:false});
  const scale=Math.min(1.22,inner/288,imageH/250),x=left+inner*.16,y=Math.min(foot-10,top+imageH-66*scale);
  c.translate(x,y);c.scale(scale,scale);
  sketch(c,brush,act,stone,still?0:Math.sin(time*2.4)*2.5);c.restore();
  paintText(c,title,left+3,titleY,20,'#374d3a','left',700);
  lines.forEach((s,i)=>paintText(c,s,left+3,titleY+30+i*24,16,'#494033','left',500));
  return {x,y:y-8,w:123*scale,h:Math.max(44,65*scale)};
}
