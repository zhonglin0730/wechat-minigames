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

const keepsakeBase=[.75,.9,.86,.81];
/** 窗台承托花瓶，桌面承托软毯、靠枕和杯垫。猫咪独立绘制。 */
export function drawRoomKeepsakes(c:CanvasContext,art:ArtAssets,ids:readonly string[],cat:Rect,view:'play'|'home'|'display'){
 const floor=cat.y+cat.h;
 function contact(x:number,y:number,w:number,h:number){
  c.fillStyle='#81603f21';c.beginPath();c.ellipse(x+w*.13,y+1,w,h,0,0,Math.PI*2);c.fill();
  c.fillStyle='#71523928';c.beginPath();c.ellipse(x,y,w*.74,h*.49,0,0,Math.PI*2);c.fill();
 }
 if(view==='play')contact(cat.x+cat.w*.5,floor,cat.w*.29,4);
 if(!art.images.keepsakes)return;
 const enabled=(index:number)=>ids.includes(`decor_c1_${index+1}`);
 function object(index:number,x:number,ground:number,w:number,depth=1){
  if(!enabled(index))return;
  contact(x+w*.47,ground,w*(index===1?.16:.32),w*(index===1?.045:.068));
  c.save();c.translate(x,ground);c.scale(1,depth);
  paperKeepsake(c,art,index,{x:0,y:-w*keepsakeBase[index],w,h:w});c.restore();
 }
 if(enabled(1)){
  const ledgeY=245;
  // 从窗框内侧伸出的木托，沿着场景里原有窗台的走向收窄。
  c.fillStyle='#84664724';c.beginPath();c.moveTo(0,ledgeY+3);c.lineTo(57,ledgeY-3);c.lineTo(53,ledgeY+7);c.lineTo(0,ledgeY+11);c.closePath();c.fill();
  c.fillStyle='#ba9b68';c.beginPath();c.moveTo(0,ledgeY+1);c.lineTo(57,ledgeY-5);c.lineTo(57,ledgeY-1);c.lineTo(0,ledgeY+6);c.closePath();c.fill();
  c.fillStyle='#e5cda0';c.beginPath();c.moveTo(0,ledgeY-6);c.lineTo(49,ledgeY-10);c.lineTo(57,ledgeY-5);c.lineTo(0,ledgeY+1);c.closePath();c.fill();
  object(1,1,ledgeY-4,view==='play'?42:53);
 }
 if(view==='play'){
  object(3,5,floor+1,49,.78);
  object(2,103,floor-7,40,.94);
  object(0,107,floor+4,34,.66);
 }else if(view==='home'){
  object(3,18,floor+1,70,.72);
  object(2,280,floor-6,61);
  object(0,300,floor+3,43,.66);
 }else{
  object(3,23,floor+1,66,.78);
  object(2,276,floor-5,66);
  object(0,294,floor+5,44,.68);
 }
}

/** 仅两个低分辨率透明缓存；逐帧只合成，不创建纹理或采样像素。 */
export function createRoomLight(createSurface?: (w:number,h:number)=>{image:unknown;ctx:CanvasContext}){
 let cache:{height:number;sun:unknown;leaves:unknown}|undefined;
 function draw(c:CanvasContext,height:number,time:number,reduced=false){
  if(!createSurface)return;
  if(cache?.height!==height){
   const sun=createSurface(180,height/2),leaves=createSurface(180,height/2);
   const p=sun.ctx;
   p.scale(.5,.5);
   const windowY=height*.22;
   const beam=p.createLinearGradient(65,windowY,345,windowY+height*.30);
   beam.addColorStop(0,'#fff7d828');
   beam.addColorStop(.46,'#fff8dfe8');
   beam.addColorStop(1,'#fff7d856');
   p.fillStyle=beam;
   p.shadowColor='#fff7db85';
   p.shadowBlur=7;
   // 四块投在墙上的窗格，横竖窗棂由光斑间的留白形成。
   for(const row of [0,1])for(const col of [0,1]){
    const x=81+col*129-row*24,y=windowY+col*64+row*height*.133;
    const paneHeight=height*.115;
    p.beginPath();
    p.moveTo(x,y);
    p.lineTo(x+116,y+58);
    p.lineTo(x+95,y+58+paneHeight);
    p.lineTo(x-21,y+paneHeight);
    p.closePath();
    p.fill();
   }
   const q=leaves.ctx;
   q.scale(.5,.5);
   q.fillStyle='#786746';
   q.strokeStyle='#786746';
   q.shadowColor='#786746ad';
   q.shadowBlur=6;
   // 把枝影伸进窗光覆盖的墙面，留出中间的纸卷操作区。
   for(const [x,y,side] of [[63,height*.34,1],[319,height*.43,-1],[333,height*.62,-1]]){
    q.save();
    q.translate(x,y);
    q.scale(side,1);
    q.lineWidth=2;
    q.beginPath();
    q.moveTo(-47,43);
    q.quadraticCurveTo(-8,28,31,-32);
    q.stroke();
    for(const [leafX,leafY,rx,ry,angle] of [[-26,19,8,18,-.82],[-13,35,7,16,1.2],[-4,0,8,17,-.47],[12,15,8,18,1.03],[19,-21,7,16,-.22],[33,-17,7,14,1.06]]){
     q.beginPath();
     q.ellipse(leafX,leafY,rx,ry,angle,0,Math.PI*2);
     q.fill();
    }
    q.restore();
   }
   cache={height,sun:sun.image,leaves:leaves.image};
  }
  const t=reduced?0:time/1000;
  c.save();
  c.globalAlpha=.68;
  c.drawImage(cache.sun,Math.sin(t*.31)*4,0,360,height);
  c.globalAlpha=.17+Math.sin(t*.61)*.025;
  c.drawImage(cache.leaves,Math.sin(t*.87)*19,Math.sin(t*.71)*8,360,height);
  c.restore();
 }
 return {draw};
}
