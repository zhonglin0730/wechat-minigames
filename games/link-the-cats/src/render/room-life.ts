import {goalSeal} from './reveal.ts';
import type {CatId} from '../core/types.ts';
import type {Rect} from './types.ts';

type Brush=CanvasRenderingContext2D;
const reactions=[
  '','盯着花瓣打了个喷嚏','追着线头跑','',
  '踩了踩软垫','趴在地毯上伸懒腰','扑向小毛球','靠好啦，歇一会儿',
  '闻了闻薄荷','伸爪接水珠','跟着吊兰晃了晃','在叶子底下躲猫猫',
  '听见杯垫轻响','凑近看热气打旋','好奇地闻了闻点心','在灯下打起了盹',
  '追着星光看','蹭了蹭月牙','趴下看流星','数起了小灯笼'
];
export const propVerbs=['拉开','闻一闻','窝进去','拨一拨','拨笔','摇一摇','转线轴','点亮','踩一踩','伸懒腰','追毛球','靠一靠','闻一闻','浇水','摇一摇','捉迷藏','轻敲','看热气','闻一闻','点亮','追星光','蹭一蹭','看流星','点亮'];
export const catLines=['扑向一小束光','仰头看着你','悄悄探出了脑袋','想和你击掌','翻了个身，露出小肚皮','嗖地追了过去','叼来一颗星星','扑进了你怀里'];
export function laterMessage(chapter:number,slot:number){return reactions[4*(chapter-2)+slot];}
const pi=Math.PI;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
export function motion(age:number,reduced:boolean){
  if(age<0||age>=2300)return 0;
  if(reduced)return 0;
  return Math.sin(clamp(age/510)*pi/2)**2*Math.cos(clamp((age-1240)/1060)*pi/2)**2;
}
// 对齐每只猫的眼睛与藤架叶片。坐得高的猫先往架子后面退半步，再探头。
export function trellisPose(cat:CatId,age:number,v:number){
  const peek=age>640&&age<1490?Math.sin((age-640)*pi/850)**2:0;
  const behind=[131,115,131,122,134,115,129,133][cat];
  const tall=cat===1||cat===4||cat===5||cat===6;
  const crouch=(1-peek)*v;
  return {
    x:behind+(tall?44:36)*peek,
    scale:1-(tall?.14:.02)*crouch,
    rise:1-.1*crouch+.05*peek*v
  };
}
export function petPose(cat:CatId,age:number,reduced:boolean){
  const strength=motion(age,reduced),beat=strength?age/2300*pi:0;
  const sway=strength*Math.sin(beat*4);
  return {
    x:strength*[12,0,6,-6,0,0,-9,0][cat]+sway*[10,1,0,3,0,3,7,2][cat],
    y:-strength*[6,2,0,8,0,21*Math.sin(beat*2)**2,2,7][cat],
    angle:strength*[.03,-.115,.03,.09,.04,0,-.04,0][cat]+sway*.025,
    size:1+strength*[0,.015,0,0,-.04,.02,.04,.08][cat]
  };
}
// A glint comes into view, the cat notices it, then leans in for a second look.
// The clock starts over after direct interaction. Sleeping cats stay asleep.
export function watchLight(cat:CatId,ms:number,still:boolean){
  if(still||ms<0)return;
  const age=ms%14100-2460-cat*135;
  if(age<=0||age>=2400)return;
  const t=age/2400;
  const look=motion(age-150,false);
  const dip=Math.sin(clamp((age-865)/620)*pi)**2;
  const weight=[.8,.9,1.15,1,.58,1.2,.96,.62][cat];
  return {t,lift:Math.sin(t*pi)**2,lean:weight*look*(1-.58*dip),dip:weight*dip};
}
export function mote(c:Brush,x:number,y:number,light:number){
  c.save();c.globalAlpha*=light;
  halo(c,x,y,17,'#ffc141');glint(c,x,y,4.4);
  glint(c,x-7,y+5,1.8);c.restore();
}
export function halo(c:Brush,x:number,y:number,r:number,color='#ffe7a0'){
  const fill=c.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,color+'c0');fill.addColorStop(1,color+'00');
  c.fillStyle=fill;c.fillRect(x-r,y-r,r*2,r*2);
}
function dot(c:Brush,x:number,y:number,r:number,color:string){
  c.beginPath();c.arc(x,y,r,0,2*pi);c.fillStyle=color;c.fill();
}
export function glint(c:Brush,x:number,y:number,r:number){
  // Same four-point cutout at every size. Only the inset changes with r.
  const d=.22*Math.SQRT1_2*r;
  c.beginPath();c.moveTo(x+r,y);c.lineTo(x+d,y+d);
  c.lineTo(x,y+r);c.lineTo(x-d,y+d);c.lineTo(x-r,y);
  c.lineTo(x-d,y-d);c.lineTo(x,y-r);c.lineTo(x+d,y-d);
  c.fillStyle='#fff2bd';c.fill();
}
export function petDetail(c:Brush,cat:CatId,age:number,x:number,y:number,reduced:boolean){
  if(age<0||age>2300)return;
  const t=reduced?.4:age/2300;
  c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,5*(1-t));
  if(cat===4){
    for(let i=0;i<3;i++)dot(c,9*i,-20*t-8*i,2+i,'#fff6da');
  }else if(cat===3){
    c.fillStyle='#ffe6bc';dot(c,0,0,12,'#ffe6bc');dot(c,0,2,5,'#e89583');
    for(let i=-1;i<=1;i++)dot(c,i*5,-6+Math.abs(i)*2,2,'#e89583');
  }else if(cat===0||cat===1||cat===5){
    const dx=20*Math.sin(t*2*pi);
    halo(c,dx,0,17);glint(c,dx,0,7);glint(c,dx-12,-11,4);
  }else{
    c.translate(0,-15*t);c.fillStyle='#ffb494';c.beginPath();c.moveTo(0,7);
    c.bezierCurveTo(-22,-6,-5,-15,0,-7);c.bezierCurveTo(5,-15,22,-6,0,7);c.fill();
  }
  c.restore();
}

export interface RoomMotion {slot:number; age:number; reduced:boolean; lights:boolean}
// A folded keepsake from level 50. The permanent coaster arrives one level later.
export const teaNoteBounds={x:15,y:190,w:86,h:62};
export function teaNote(c:Brush,m:RoomMotion){
  const age=m.slot===0?m.age:-1,t=motion(age,m.reduced);
  const lift=Math.sin(t*pi)*13;
  c.save();c.translate(58,237);
  c.fillStyle='#35211675';c.beginPath();c.ellipse(1,7,40,8,0,0,pi*2);c.fill();
  c.translate(4*t,-11-lift);c.scale(.94,.9);
  c.rotate(-.1+t*.17+t*Math.sin(age*.015)*.08);
  const paper=c.createLinearGradient(-32,-20,26,24);
  paper.addColorStop(0,'#fff5d2');paper.addColorStop(1,'#dcab68');
  c.fillStyle='#ac7141';c.fillRect(-34,-18,68,41);
  c.fillStyle=paper;c.fillRect(-34,-20,68,40);
  c.strokeStyle='#c99253';c.lineWidth=1.4;c.strokeRect(-31,-17,62,34);
  c.beginPath();c.moveTo(-34,-20);c.lineTo(0,6);c.lineTo(34,-20);c.closePath();
  c.fillStyle='#fff0c8';c.fill();c.stroke();
  c.fillStyle='#a54431';c.fillRect(-34,0,68,2);
  goalSeal(c,-7,-7,'collect',false);
  c.restore();
}
export function beforeProp(c:Brush,r:Rect,ch:number,i:number,m:RoomMotion){
  if(ch===2&&(i===0||i===3))return;
  const t=m.slot===i?motion(m.age,m.reduced):0;
  const hanging=ch===6&&(i===0||i===3)||ch===4&&i===2;
  const x=r.x+r.w/2,y=hanging?r.y:r.y+r.h;
  if(ch===5&&i===3&&m.lights)halo(c,x,r.y+28,107);
  if(!t||ch===6&&i===3)return;
  c.translate(x,y);
  if(ch===4&&i===1)c.translate(-7*t,-60*t);
  if(ch===4&&i===3)c.scale(1+.21*t,1+.21*t);
  c.rotate(t*(ch===4&&i===1?-.57:(hanging?.24:.085)*Math.sin(m.age*.01)));
  if(ch===3&&i!==2||ch===6&&i===1)c.scale(1+t*.05,1-.14*t);
  c.translate(-x,-y);
}
export function yarnX(ch:number,t:number){
  const start=ch===3?296:265;
  return start-(start-109)*t;
}
export function yarnBall(c:Brush,x:number,y:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle);
  const yarn=c.createRadialGradient(-5,-5,1,0,0,13);
  yarn.addColorStop(0,'#ffd490');yarn.addColorStop(.55,'#d46f3d');yarn.addColorStop(1,'#913828');
  c.fillStyle=yarn;c.beginPath();c.arc(0,0,12,0,pi*2);c.fill();
  c.strokeStyle='#ffc17e';c.lineWidth=1.1;
  for(let i=0;i<4;i++){c.beginPath();c.arc(-4+i*2,0,10,-1.3,1.3);c.stroke();}
  c.restore();
}
export function afterProps(c:Brush,ch:number,m:RoomMotion){
  const {slot,age,reduced}=m,t=motion(age,reduced),a=reduced?800:age;
  if(ch===6&&m.lights){
    for(const [i,x] of [250,272,301,323].entries()){
      const on=slot<0||reduced?1:clamp((a-100-i*165)/300);
      if(on)halo(c,x,[84,100,107,100][i],on*28);
    }
  }
  if(slot<0||age>2300||ch===2&&(slot===0||slot===3))return;
  c.save();c.globalAlpha*=reduced?.7:Math.min(1,(2300-age)/420);
  if(ch===3&&slot===2||ch===2&&slot===2){
    const start=yarnX(ch,0);
    const x=yarnX(ch,t),y=244-15*Math.abs(Math.sin(a/155))*t;
    c.strokeStyle='#dc8554';c.lineWidth=1.6;c.beginPath();c.moveTo(start,231);
    c.bezierCurveTo(start,268,x+38,221,x,y);c.stroke();
    yarnBall(c,x,y,x/12);
  }else if(ch===4&&slot===1){
    for(let i=0;i<7;i++){
      const f=(a/460+i/7)%1;
      if(t<.4)continue;
      const angle=-.57*t;
      const x=314.44-7*t-27*Math.cos(angle)+39*Math.sin(angle);
      const y=256-60*t-27*Math.sin(angle)-39*Math.cos(angle);
      dot(c,x-31*f,y+(238-y)*f*f,2.4-1.1*f,'#aee6f0');
    }
    if(t>.6)glint(c,232,238,6);
  }else if(ch===5&&slot===1){
    c.lineWidth=1.6;c.strokeStyle='#ffeecef0';
    for(let i=0;i<3;i++){
      const x=66+9*i,dy=9*Math.sin(a/260+i);
      c.beginPath();c.moveTo(x,198);c.bezierCurveTo(x-16,181,x+23,170,x+dy,145);c.stroke();
    }
  }else if(ch===6&&(slot===0||slot===2||slot===3)){
    const f=clamp(a/1700);
    const x=80+228*f,y=92+21*Math.sin(f*pi*1.5);
    const tail=c.createLinearGradient(x-48,y,x,y);
    tail.addColorStop(0,'#ffd58a00');tail.addColorStop(1,'#fff0b4');
    c.strokeStyle=tail;c.lineWidth=1.8;c.beginPath();c.moveTo(x-48,y-6);
    c.quadraticCurveTo(x-24,y+6,x,y);c.stroke();
    halo(c,x,y,16);glint(c,x,y,8);
    for(let i=1;i<4;i++)glint(c,x-13*i,y+5*Math.sin(i*4),3-i*.55);
  }else{
    const x=slot===3?126:slot===2?272:75;
    for(let i=0;i<4;i++)glint(c,x+25*Math.sin(i*4+a*.002),162-i*9,3+i%2*2);
  }
  c.restore();
}
