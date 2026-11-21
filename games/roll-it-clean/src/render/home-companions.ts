import type {CatId} from '../core/cat-collection';
import type {ArtImage,CanvasContext} from './types';

type Companion=Exclude<CatId,'orange'>;
const cells:Record<Companion,{
 index:number;x:number;y:number;scale:number;tilt:number;paw?:number;touchTop:number;
}>={
 calico:{index:0,x:-26,y:530,scale:1.07,tilt:-.06,paw:94,touchTop:518},
 black:{index:1,x:-54,y:598,scale:1.03,tilt:-.27,touchTop:648},
 tabby:{index:2,x:-31,y:534,scale:1.06,tilt:-.10,paw:78,touchTop:515},
 british:{index:3,x:-38,y:593,scale:1.05,tilt:-.24,paw:69,touchTop:650},
 siamese:{index:4,x:-37,y:523,scale:1.02,tilt:.008,paw:56,touchTop:501},
 american:{index:5,x:-55,y:539,scale:1.06,tilt:-.025,paw:86,touchTop:518},
 ragdoll:{index:6,x:-46,y:570,scale:1.08,tilt:-.13,paw:57,touchTop:610},
};
export const homeCompanionTouchTop=(id:Companion)=>cells[id].touchTop;
type HomePose={headX:number;headY:number;headTurn:number;pawX:number;pawY:number;pawTurn:number;ear:number;tongue:number;pressure:number};
function beat(age:number,start:number,peak:number,end:number){
 if(age<=start||age>=end)return 0;
 const q=age<peak?(age-start)/(peak-start):(end-age)/(end-peak);
 return q*q*(3-2*q);
}
export function homeCompanionGesture(id:CatId,age:number,reduced=false):HomePose{
 const pose={headX:0,headY:0,headTurn:0,pawX:0,pawY:0,pawTurn:0,ear:0,tongue:0,pressure:0};
 if(reduced||id==='orange'||age<0||age>=1150)return pose;
 switch(id){
  case 'calico':{
   const nod=beat(age,0,210,640),pat=beat(age,170,380,590);
   return {...pose,headX:nod*15,headY:nod*12,headTurn:nod*.033,pawX:pat*13,pawY:-pat*14,pawTurn:pat*.12,pressure:beat(age,461,535,720)*.82};
  }
  case 'black':{
   const hide=beat(age,0,190,660),peek=beat(age,525,735,1025);
   return {...pose,headX:-hide*19+peek*8,headY:hide*35,headTurn:-hide*.045,ear:beat(age,20,165,680)};
  }
  case 'tabby':{
   const first=beat(age,0,105,275),second=beat(age,235,345,565),pat=first+second;
   return {...pose,headY:-pat*11,headTurn:pat*.025,pawX:pat*18,pawY:-pat*16,pawTurn:pat*.16,
    pressure:beat(age,182,250,320)+beat(age,439,545,685)};
  }
  case 'british':{
   const settle=beat(age,0,395,1050),press=beat(age,235,500,910);
   return {...pose,headY:settle*22,headTurn:-settle*.027,pawX:press*4,pressure:press};
  }
  case 'siamese':{
   const reach=beat(age,0,210,735),pull=beat(age,130,305,560);
   // Give the brief tongue tip a readable hold while the neck keeps moving.
   const tongue=beat(Math.min(age,310)+(age>380?age-380:0),195,310,520);
   return {...pose,headX:-reach*11,headY:-reach*19,headTurn:-reach*.155,pawX:pull*3,pawY:-pull*3,pawTurn:pull*.08,tongue};
  }
  case 'american':{
   const nod=beat(age,0,195,620),tap=beat(age,155,320,530);
   return {...pose,headX:nod*9,headY:nod*19,headTurn:nod*.045,pawY:-tap*10,pressure:beat(age,434,513,650)*.48};
  }
  case 'ragdoll':{
   const melt=beat(age,0,355,1110);
   return {...pose,headX:Math.sin(age/135)*melt*13,headY:melt*27,headTurn:-melt*.038,pressure:melt*.62};
  }
 }
}
function paperEdgeY(x:number){return 879-.42*x;}
function drawPaperContact(ctx:CanvasContext,x:number,pressure:number){
 if(pressure<=0)return;
 const depth=pressure*7;
 ctx.save();ctx.translate(x,paperEdgeY(x)+1);ctx.rotate(-Math.atan(.42));
 ctx.globalAlpha=.64*pressure;
 // The crease follows the original edge and tapers away from the point of contact.
 ctx.strokeStyle='#ad8055';ctx.lineWidth=2.4;
 ctx.beginPath();ctx.moveTo(-45,1);ctx.quadraticCurveTo(0,depth,45,1);ctx.stroke();
 ctx.strokeStyle='#fff0d3';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.moveTo(-36,3);ctx.quadraticCurveTo(0,depth+2,36,3);ctx.stroke();
 ctx.restore();
}
function tongue(ctx:CanvasContext,amount:number){
 if(amount<=0)return;
 ctx.save();ctx.translate(302,135);ctx.rotate(-.23);ctx.scale(amount,amount);
 ctx.beginPath();ctx.moveTo(-9,0);ctx.quadraticCurveTo(0,-4,8,0);
 ctx.bezierCurveTo(9,10,5,19,-2,18);ctx.quadraticCurveTo(-10,16,-9,0);ctx.closePath();
 const fade=ctx.createLinearGradient(0,0,1,18);
 fade.addColorStop(0,'#af665b');fade.addColorStop(1,'#e9a89e');
 ctx.fillStyle=fade;ctx.fill();
 ctx.beginPath();ctx.moveTo(0,4);ctx.quadraticCurveTo(-1,8,-2,12);
 ctx.strokeStyle='#a85f57';ctx.lineWidth=1.4;ctx.stroke();
 ctx.restore();
}
function drawHead(ctx:CanvasContext,image:ArtImage,sx:number,sy:number,ear:number){
 if(ear>0){
  // Shorten the visible ear above its hinge while keeping the rest of the head still.
  ctx.save();ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(244,0);ctx.lineTo(244,74);
  ctx.lineTo(352,74);ctx.lineTo(352,303);ctx.lineTo(0,303);ctx.closePath();ctx.clip();
  ctx.drawImage(image,sx,sy,352,303,0,0,352,303);ctx.restore();
  const height=76-ear*23;
  ctx.drawImage(image,sx+244,sy,108,76,244,76-height,108,height);
 }else ctx.drawImage(image,sx,sy,352,303,0,0,352,303);
}
export function drawHomeCompanion(ctx:CanvasContext,image:ArtImage,id:Companion,pose:HomePose,layer:'head'|'paw'){
 const {index,x,y,scale,tilt,paw}=cells[id];
 const sx=index%4*352,sy=Math.floor(index/4)*384;
 ctx.save();
 if(layer==='head'){
  ctx.translate(x+pose.headX+176*scale,y+pose.headY+286*scale);ctx.rotate(tilt+pose.headTurn);
  ctx.scale(scale,scale);ctx.translate(-176,-286);
  // Carry the base of the long neck behind the slanted paper at the peak of the reach.
  if(id==='siamese')ctx.drawImage(image,sx,sy+285,352,10,-8,291,366,57);
  drawHead(ctx,image,sx,sy,pose.ear);
  tongue(ctx,pose.tongue);
 }else if(paw!==undefined){
  const x=paw+pose.pawX;
  drawPaperContact(ctx,id==='ragdoll'?91+pose.headX:x,pose.pressure);
  const pawPressure=id==='ragdoll'?0:pose.pressure;
  ctx.translate(x,paperEdgeY(x)+pose.pawY+pawPressure*4);ctx.rotate(pose.pawTurn-.09);
  ctx.scale(1+pawPressure*.046,1-pawPressure*.087);
  ctx.shadowColor='#593a2455';
  ctx.shadowBlur=5-pawPressure*2;ctx.shadowOffsetY=5+Math.min(5,-pose.pawY*.22);
  ctx.drawImage(image,sx+113,sy+304,126,79,-45,-29,90,57);
 }
 ctx.restore();
}
