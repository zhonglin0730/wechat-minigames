import type {CanvasContext} from './types';

/** Spiral-wound body with visible overlapping strips. Local coordinates are centred at the mouth. */
export function drawPaperVaseShell(c:CanvasContext){
 const body=()=>{
  c.beginPath();c.moveTo(-10,-4);c.lineTo(10,-4);c.quadraticCurveTo(7,1,10,4);
  c.bezierCurveTo(15,9,23,14,19,23);c.quadraticCurveTo(17,29,0,29);
  c.quadraticCurveTo(-17,29,-19,23);c.bezierCurveTo(-23,14,-15,9,-10,4);
  c.quadraticCurveTo(-7,1,-10,-4);c.closePath();
 };
 c.save();body();c.clip();
 const shade=c.createLinearGradient(-21,0,20,15);
 shade.addColorStop(0,'#9a543d');shade.addColorStop(.42,'#d78960');shade.addColorStop(.75,'#db926c');shade.addColorStop(1,'#a95d43');
 c.fillStyle=shade;c.fillRect(-24,-8,48,40);
 for(const [y,color] of [[2,'#eeb991'],[12,'#de9d76'],[23,'#edb187']] as const){
  c.beginPath();c.moveTo(-24,y+5);c.bezierCurveTo(-9,y+8,9,y+1,24,y-6);
  c.strokeStyle='#794331';c.lineWidth=2.6;c.stroke();
  c.beginPath();c.moveTo(-24,y+4);c.bezierCurveTo(-9,y+7,9,y,24,y-7);
  c.strokeStyle=color;c.lineWidth=1.8;c.stroke();
 }
 c.restore();c.beginPath();c.ellipse(0,-4,10.7,3.5,0,0,Math.PI*2);
 c.fillStyle='#724735';c.fill();c.lineWidth=1.5;c.strokeStyle='#f0bf98';c.stroke();
 c.beginPath();c.ellipse(0,-4,8,2,0,0,Math.PI*2);c.strokeStyle='#b87756';c.lineWidth=.65;c.stroke();
}
