import type {CatId} from '../core/types.ts';
import {blink,eyelids} from './eyelids.ts';

type Brush=CanvasRenderingContext2D;

// The top cut runs through clear paper; the lower cut follows each ear root.
// x0, x1, top, left base, right base, twitch angle in radians.
const ears=[
  [69,184,126,241,174,-.15],
  [99,177,25,115,64,-.15],
  [220,302,116,196,197,.14],
  [198,269,100,162,170,.16],
  [15,89,53,130,72,-.12],
  [96,181,35,149,80,-.22],
  [132,205,32,151,77,-.14],
  [222,286,57,109,116,.16],
] as const;

function beat(t:number){
  return t>0&&t<1?Math.sin(t*Math.PI)**2:0;
}

export function coverIdle(id:CatId,clock:number){
  const time=clock%(4700+139*id)-id*116;
  const flick=beat((time-700)/290)+.56*beat((time-1010)/215);
  const yawn=id?0:clock%14100-4340;
  const jaw=beat(yawn/1580);
  const tail=id?0:beat((time-360)/2550)*Math.sin((time-360)/457)*.107;
  return {tail,jaw,ear:ears[id][5]*(flick+.62*jaw),lid:Math.max(blink(id,clock),Math.min(1,4*jaw))};
}

// The jaw drops below the two cream cheeks. Teeth stay on the upper jaw.
function yawn(c:Brush,amount:number){
  c.save();c.translate(278,446);
  c.globalAlpha*=Math.min(1,amount*6);
  const w=13+14*amount,h=8+36*amount;
  const inside=c.createLinearGradient(0,0,0,h);
  inside.addColorStop(0,'#592220');inside.addColorStop(.55,'#7b3230');inside.addColorStop(1,'#e37b68');
  c.beginPath();c.moveTo(-w,8);
  c.quadraticCurveTo(-9,10,0,-2);c.quadraticCurveTo(9,10,w,8);
  c.bezierCurveTo(w*.82,h,w*.38,h,0,h);
  c.bezierCurveTo(-w*.38,h,-w*.82,h,-w,8);
  c.fillStyle=inside;c.fill();c.lineWidth=1.6;c.strokeStyle='#833d26';c.stroke();c.clip();
  const tongue=c.createLinearGradient(0,h*.64,0,h);
  tongue.addColorStop(0,'#ffb095');tongue.addColorStop(1,'#e17062');
  c.fillStyle=tongue;c.beginPath();c.ellipse(0,h,w*.74,h*.34,0,0,Math.PI*2);c.fill();
  c.fillStyle='#fff1ca';c.globalAlpha*=amount;
  for(const s of [-1,1]){
    c.beginPath();c.moveTo(11*s,4);c.quadraticCurveTo(16*s,7+19*amount,20*s,7);c.fill();
  }
  c.restore();
}

// The tail turns behind the body, the ear pivots under the forehead. The paws,
// tiles and click target never move. At rest this costs one ordinary draw.
export function livingCover(c:Brush,image:HTMLImageElement,id:CatId,x:number,y:number,size:number,ms:number,wake?:{lid:number;flick:number}){
  const idle=coverIdle(id,ms);
  const {tail,jaw}=idle,ear=wake?ears[id][5]*wake.flick:idle.ear,lid=wake?.lid??idle.lid;
  const cell=id?360:552,scale=size/cell;
  c.save();c.translate(x,y);c.scale(scale,scale);
  const paint=()=>c.drawImage(image,id%4*cell,Math.floor(id/4)*cell,cell,cell,0,0,cell,cell);
  const [a,b,top,left,right]=ears[id];
  function earCut(pad:number){
    c.moveTo(a,top);c.lineTo(b,top);c.lineTo(b,right+pad);c.lineTo(a,left+pad);c.closePath();
  }
  function tailCut(pad:number){
    c.moveTo(252,0);c.lineTo(552,0);c.lineTo(552,282+pad);
    c.lineTo(447,242+pad);c.quadraticCurveTo(448,103+pad,395,148+pad);
    c.lineTo(366,131+pad);c.lineTo(252,131+pad);c.closePath();
  }
  if(tail){
    c.save();c.translate(450,232);c.rotate(tail);c.translate(-450,-232);
    c.beginPath();tailCut(4);c.clip();paint();c.restore();
  }
  if(ear){
    // 点点的耳廓很长，耳根靠近眉心。其余耳朵的支点向外缘低处移一点。
    const px=ear<0?b:a,py=id===5?right:.35*(left+right)+.3*(ear<0?right:left);
    c.save();c.translate(px,py);c.rotate(ear);c.translate(-px,-py);
    c.beginPath();earCut(2);c.clip();paint();c.restore();
  }
  if(tail||ear){
    // Opposite winding subtracts the two moving parts on both Canvas adapters.
    c.beginPath();c.rect(0,cell,cell,-cell);
    if(ear)earCut(0);
    if(tail)tailCut(0);
    c.clip();
  }
  paint();
  c.shadowColor='transparent';
  eyelids(c,id,0,0,1,lid);
  if(jaw)yawn(c,jaw);
  c.restore();
}
