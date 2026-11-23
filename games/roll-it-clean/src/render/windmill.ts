import {ribbonColors} from './paper';
import type {CanvasContext} from './types';

/** Each folded vane shares a center pin. Only the rotor moves when tapped. */
export function drawWindmill(ctx:CanvasContext,x:number,y:number,size:number,colors:readonly number[],angle=0){
 ctx.save();ctx.translate(x,y);ctx.scale(size/100,size/100);
 ctx.strokeStyle='#9a7654';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(-3,59);ctx.stroke();
 ctx.strokeStyle='#d4ac78';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-1,3);ctx.lineTo(-4,59);ctx.stroke();
 ctx.rotate(angle);
 for(let i=0;i<3;i++){
  ctx.save();ctx.rotate(i*Math.PI*2/3);
  const color=colors[i];
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(1,-22,19,-41);ctx.lineTo(39,-15);ctx.quadraticCurveTo(22,-17,0,0);ctx.closePath();
  if(color===undefined){ctx.setLineDash([3,4]);ctx.strokeStyle='#a990687d';ctx.lineWidth=1;ctx.stroke();}
  else{
   ctx.fillStyle=ribbonColors[color];ctx.strokeStyle='#674c385c';ctx.lineWidth=.9;ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff1cc4d';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(19,-41);ctx.quadraticCurveTo(17,-28,26,-23);ctx.closePath();ctx.fill();
  }
  ctx.restore();
 }
 ctx.fillStyle='#f2d494';ctx.strokeStyle='#a57f50';ctx.lineWidth=1.3;
 ctx.beginPath();ctx.ellipse(0,0,4,4,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
}
