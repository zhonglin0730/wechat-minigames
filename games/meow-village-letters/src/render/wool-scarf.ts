import type { Rect } from '../core/slice.ts';
import type { TimeMood } from '../core/types.ts';
import { MOOD_VISUALS,paintText,wrapChineseLines,type CraftUiBrush } from './ui-primitives.ts';

function drawScarf(c:CanvasRenderingContext2D,brush:CraftUiBrush,length:number,wave:number) {
  c.save();c.lineCap='round';c.lineJoin='round';
  const bend=(x:number)=>Math.sin(Math.PI*x/length)*9+wave*x/length;
  const yarn=(offset:number)=>{
    c.beginPath();c.moveTo(0,bend(0)+offset);
    for(let x=3;x<length;x+=3)c.lineTo(x,bend(x)+offset);
    c.lineTo(length,bend(length)+offset);c.stroke();
  };
  c.strokeStyle='rgba(84,64,38,.5)';c.lineWidth=24;yarn(2);
  c.strokeStyle='#edc36b';c.lineWidth=23;yarn(0);
  const fibers=brush.getMaterialPattern(c,1);
  if(fibers){c.strokeStyle=fibers;c.globalAlpha=.56;yarn(0);c.globalAlpha=1;}
  for(let x=1;x<length-1;x+=3.5){
    const y=bend(x);
    for(let row=-7;row<=7;row+=7){
      c.strokeStyle='rgba(139,98,45,.36)';c.lineWidth=1.5;c.beginPath();
      c.moveTo(x-1.7,y+row-2);c.quadraticCurveTo(x,y+row+5,x+1.8,y+row-1);c.stroke();
      c.strokeStyle='rgba(255,236,173,.62)';c.lineWidth=1.1;c.beginPath();c.moveTo(x,y+row+1);c.lineTo(x+1.5,y+row-2);c.stroke();
    }
  }
  c.lineWidth=2;
  for(let i=-9;i<=9;i+=3){
    c.strokeStyle=i%2?'#e7bd71':'#f2d59a';c.beginPath();c.moveTo(length+3,bend(length)+i);
    c.quadraticCurveTo(length+11,bend(length)+i+2,length+14,bend(length)+i+6);c.stroke();
  }
  c.restore();
}

export function paintScarf(c:CanvasRenderingContext2D,brush:CraftUiBrush,panel:Rect,act:number,wrapped:boolean,mood:TimeMood,clock:number,still:boolean){
  const left=panel.x+12,inner=panel.w-24,top=panel.y+64;
  const text=act===1?'邮筒旁蹲着一只白猫。风把半条围巾吹开，糯糯伸爪勾住了线头。':
    act===2?(wrapped?'你替糯糯把围巾掖好，它从毛线里探出脸。':'你指给糯糯看坡上的灯，它顺着灯光望过去。')+'星枝在观星台等你们，一起认认回家的方向。':
    act===3?'糯糯把织好的围巾往你这边推了推。“这回够咱俩披了。回去的时候，能一起走吗？”':'糯糯留了半边围巾，等你一道出门。';
  const lines=wrapChineseLines(c,text,inner-6,16);
  const titleY=panel.y+panel.h-(act===1?104:58)-38-lines.length*24;
  const imageH=titleY-top-23,foot=top+imageH*.91,body=Math.min(inner*.72,imageH*.86);
  const cx=left+inner*(act>=3?.42:.54),assets=brush.getAssets();
  c.save();c.beginPath();c.rect(left,top,inner,imageH);c.clip();
  if(assets.starhillDiorama){
    const art=assets.starhillDiorama,scale=Math.max(inner/art.width,imageH/art.height);
    const sw=inner/scale,sh=imageH/scale;
    c.drawImage(art,(art.width-sw)*.65,(art.height-sh)*(act===2?0:.85),sw,sh,left,top,inner,imageH);
  }
  const ledge=foot-body*.16;
  if(assets.feltDoorstep)c.drawImage(assets.feltDoorstep,55,483,610,355,left,ledge,inner,top+imageH-ledge);
  brush.drawRelitCat(c,'nuonuo',0,cx,foot,body,0,clock,still,MOOD_VISUALS[mood],{dx:-.4,dy:-.7,hasLit:true});
  c.translate(cx-body*.13,foot-body*(act===2&&wrapped?.28:.11));
  c.scale(body/175,body/175);c.rotate(act===2&&wrapped?.24:-.08);
  drawScarf(c,brush,act>=3?111:51,still?0:Math.sin(clock*2)*1.9);
  c.restore();
  paintText(c,['邮筒边的线头','一盏灯，三幅星图','留给你的半条围巾','一起出门'][act-1],left+3,titleY,20,'#394d39','left',700);
  lines.forEach((s,i)=>paintText(c,s,left+3,titleY+30+i*24,16,'#493f32','left',500));
}
