import type {ArtAssets,CanvasContext} from './types';
import type {Rect} from './layout';

/** 只沿原图物件轮廓裁剪，去掉素材卡片底色；不重画纪念品。 */
export function paperKeepsake(c:CanvasContext,art:ArtAssets,index:number,r:Rect){
 const image=art.images.keepsakes;if(!image||index<0||index>3)return false;
 const s=Math.min(r.w,r.h)/160;c.save();c.translate(r.x+(r.w-160*s)/2,r.y+(r.h-160*s)/2);c.scale(s,s);c.beginPath();
 if(index===0){
  c.moveTo(20,73);c.bezierCurveTo(16,57,37,54,45,52);c.bezierCurveTo(43,34,70,33,79,44);c.bezierCurveTo(91,28,115,39,113,56);c.bezierCurveTo(142,55,147,78,126,91);c.bezierCurveTo(125,119,108,126,81,120);c.bezierCurveTo(54,130,31,112,33,95);c.bezierCurveTo(22,89,19,83,20,73);
 }else if(index===1){
  c.moveTo(60,89);c.lineTo(94,89);c.bezierCurveTo(89,103,120,112,104,135);c.bezierCurveTo(96,148,63,147,54,135);c.bezierCurveTo(39,113,68,105,60,89);
  c.moveTo(76,91);c.lineTo(74,71);c.lineTo(84,62);c.lineTo(101,42);c.lineTo(104,44);c.lineTo(88,65);c.lineTo(78,76);c.lineTo(79,91);
  c.moveTo(80,77);c.lineTo(113,57);c.lineTo(114,60);c.lineTo(81,81);
  for(const [x,y,rx,ry,a] of [[104,36,12,16,.17],[128,51,20,9,-.15],[79,59,11,15,-.7],[68,75,16,8,.15],[98,73,15,8,.2]]){c.moveTo(x+rx,y);c.ellipse(x,y,rx,ry,a,0,Math.PI*2);}
 }else if(index===2){
  c.moveTo(103,32);c.bezierCurveTo(54,19,9,55,11,88);c.bezierCurveTo(10,112,37,135,74,138);c.bezierCurveTo(111,141,135,119,135,99);c.bezierCurveTo(115,112,91,103,78,89);c.bezierCurveTo(69,75,76,54,103,32);c.closePath();
  c.moveTo(93,74);c.lineTo(101,84);c.lineTo(118,88);c.lineTo(106,96);c.lineTo(106,108);c.lineTo(93,103);c.lineTo(80,110);c.lineTo(82,96);c.lineTo(72,88);c.lineTo(88,86);c.closePath();
 }else{
  c.moveTo(14,103);c.bezierCurveTo(25,63,51,35,77,40);c.bezierCurveTo(110,41,147,51,147,79);c.lineTo(135,102);c.lineTo(108,113);c.lineTo(104,125);c.lineTo(88,130);c.lineTo(26,126);c.lineTo(12,119);c.closePath();
 }
 c.clip();c.drawImage(image,index*160,0,160,160,0,0,160,160);c.restore();return true;
}

/** 仅两个低分辨率透明缓存；逐帧只合成，不创建纹理或采样像素。 */
export function createRoomLight(createSurface?: (w:number,h:number)=>{image:unknown;ctx:CanvasContext}){
 let cache:{height:number;sun:unknown;leaves:unknown}|undefined;
 function draw(c:CanvasContext,height:number,time:number,reduced=false){
  if(!createSurface)return;
  if(cache?.height!==height){
   const sun=createSurface(180,height/2),leaves=createSurface(180,height/2);
   const p=sun.ctx;p.scale(.5,.5);const beam=p.createLinearGradient(0,60,340,height*.72);beam.addColorStop(0,'#fff5ce00');beam.addColorStop(.3,'#fff5ceb0');beam.addColorStop(1,'#fff5ce00');p.fillStyle=beam;
   for(let i=0;i<3;i++){p.beginPath();p.moveTo(-90,50+i*72);p.lineTo(-30,24+i*72);p.lineTo(440,height*.55+i*125);p.lineTo(328,height*.62+i*125);p.closePath();p.fill();}
   const q=leaves.ctx;q.scale(.5,.5);q.fillStyle='#54633c';q.shadowColor='#54633c';q.shadowBlur=12;
   for(let i=0;i<17;i++){const x=i%2?320+(i%3)*15:22+(i%4)*16,y=90+i*23;q.beginPath();q.ellipse(x,y,11+i%4*3,22+i%3*7,(i%3-1)*.8,0,Math.PI*2);q.fill();}
   cache={height,sun:sun.image,leaves:leaves.image};
  }
  const t=reduced?0:time/1000,dx=Math.sin(t*.38)*8,dy=Math.sin(t*.23)*5;
  c.save();c.globalAlpha=.22+Math.sin(t*.3)*.035;c.drawImage(cache.sun,dx-10,dy,380,height);c.globalAlpha=.045+Math.sin(t*.44)*.009;c.drawImage(cache.leaves,-dx,-dy,360,height);c.restore();
 }
 return {draw};
}
