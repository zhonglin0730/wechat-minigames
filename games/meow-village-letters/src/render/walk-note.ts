import type { Rect } from '../core/slice.ts';
import { paintText, type CraftUiBrush } from './ui-primitives.ts';

// 共用院里和手边两种距离的压纸石，轮廓略扁，底部贴住纸。
export function drawPaperStone(c:CanvasRenderingContext2D,x:number,y:number,size:number):void {
  c.save();c.translate(x,y);c.scale(size/50,size/50);
  c.beginPath();c.moveTo(-23,6);c.bezierCurveTo(-30,-1,-18,-17,-6,-18);
  c.bezierCurveTo(6,-24,25,-13,26,-1);c.bezierCurveTo(28,12,-13,17,-23,6);c.closePath();
  const light=c.createLinearGradient(-10,-20,8,14);
  light.addColorStop(0,'#b4b1a0');light.addColorStop(.56,'#8a8a79');light.addColorStop(1,'#606459');
  c.shadowColor='rgba(55,40,25,.35)';c.shadowOffsetY=3;c.shadowBlur=3;c.fillStyle=light;c.fill();
  c.shadowColor='transparent';c.clip();
  c.strokeStyle='rgba(219,216,191,.55)';c.lineWidth=1.3;c.beginPath();
  c.moveTo(-24,1);c.quadraticCurveTo(-8,0,0,-11);c.quadraticCurveTo(6,-15,10,-19);c.stroke();
  c.restore();
}

export function drawWalkNote(c:CanvasRenderingContext2D,brush:CraftUiBrush,frame:Rect,town:string,lifted:boolean):Rect {
  const {x,y,w,h}=frame, art=brush.getAssets().feltDoorstep;
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  c.fillStyle='#ab8d6d';c.fillRect(x,y,w,h);
  if(art)c.drawImage(art,50,483,615,355,x,y,w,h);
  const pw=w*.77,ph=lifted?145:82, cx=x+w*.48,cy=y+h*.52;
  c.save();c.translate(cx,cy);c.rotate(-.045);
  c.fillStyle='rgba(76,55,34,.32)';c.fillRect(-pw/2+2,-ph/2+4,pw,ph);
  c.fillStyle='#f6e6bf';c.fillRect(-pw/2,-ph/2,pw,ph);
  const grain=brush.getMaterialPattern(c,4);
  if(grain){c.globalAlpha=.16;c.fillStyle=grain;c.fillRect(-pw/2,-ph/2,pw,ph);c.globalAlpha=1;}
  if(lifted){
    c.fillStyle='rgba(145,111,75,.14)';c.fillRect(-pw/2,0,pw,1);
    paintText(c,'我去'+town+'逛一逛。',-pw/2+12,-38,17,'#514232','left',600);
    paintText(c,'饭点前后就回来！',-pw/2+12,-12,17,'#514232','left');
    paintText(c,'——小橘',pw/2-16,39,16,'#68523c','right');
  }else{
    paintText(c,'我去'+town+'啦',-pw/2+12,-13,18,'#514232','left',700);
    paintText(c,'——小橘',pw/2-16,23,14,'#68523c','right');
  }
  c.restore();
  const sx=x+w*(lifted?.86:.77),sy=lifted?y+h*.86:cy-ph*.41;
  drawPaperStone(c,sx,sy,44);c.restore();
  return {x:sx-27,y:sy-24,w:54,h:48};
}
