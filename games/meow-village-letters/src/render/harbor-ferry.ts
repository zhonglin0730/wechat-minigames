import type { SliceAssets } from '../platform/assets.ts';

// 绳头固定在原画栈桥的外侧木桩。船随浪起伏时，只有系在船上的一端移动。
export function drawHarborFerry(c:CanvasRenderingContext2D,boat:SliceAssets['visitorRowboat'],stage:{drawX:number;drawY:number;drawW:number;drawH:number},
  open:boolean,clock:number,still:boolean,dark:boolean){
  if(!open || !boat)return;
  const {drawX,drawY,drawW,drawH}=stage;
  const width=drawW*.19, height=width*boat.height/boat.width;
  const wave=still?0:Math.sin(clock*1.6);
  const cx=drawX+drawW*.252, cy=drawY+drawH*.673+wave*1.4;
  const bollardX=drawX+drawW*.322, bollardY=drawY+drawH*.603;
  c.save();
  c.strokeStyle=dark?'#776e52':'#957751';c.lineWidth=1.6;
  c.beginPath();c.moveTo(bollardX,bollardY);c.quadraticCurveTo(bollardX+3,cy,cx+width*.32,cy-3);c.stroke();
  c.translate(cx,cy);c.rotate(.04+wave*.019);
  c.save();c.translate(0,height*.31);c.scale(1,.22);
  c.fillStyle='rgba(28,44,38,.35)';c.beginPath();c.arc(0,0,width*.48,0,Math.PI*2);c.fill();c.restore();
  // 夜里船帮先落入和码头相同的阴影，随后叠上原有木纹。
  if(dark){
    c.fillStyle='#413c35';c.beginPath();c.moveTo(-width*.49,-height*.32);
    c.quadraticCurveTo(-width*.45,-height*.62,-width*.14,-height*.36);
    c.lineTo(width*.49,-height*.09);c.quadraticCurveTo(width*.48,height*.45,width*.36,height*.45);
    c.quadraticCurveTo(-width*.24,height*.62,-width*.49,-height*.32);c.fill();
  }
  c.save();c.globalAlpha=dark?.52:.89;
  c.drawImage(boat,-width/2,-height/2,width,height);c.restore();
  const poleX=-width*.20, poleY=-height*.92;
  c.strokeStyle='#715538';c.lineWidth=2;c.beginPath();c.moveTo(poleX,0);c.lineTo(poleX,poleY);c.stroke();
  c.fillStyle=dark?'#a2694d':'#ba6948';c.beginPath();c.moveTo(poleX+1,poleY);
  c.quadraticCurveTo(poleX+9,poleY+2,poleX+width*.26,poleY+1+wave);
  c.lineTo(poleX+width*.17,poleY+6);c.lineTo(poleX+1,poleY+9);c.closePath();c.fill();
  c.restore();
}
