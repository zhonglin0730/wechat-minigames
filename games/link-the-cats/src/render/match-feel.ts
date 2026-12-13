import type {CatId} from '../core/types.ts';
import {catFace,cut,material,text,tile} from './paint.ts';
import {glint,halo} from './room-life.ts';
import type {Art,Rect,Surface} from './types.ts';

type Brush=CanvasRenderingContext2D;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const arc=(t:number)=>4*t*(1-t);
const paper=['#fff2bc','#e9a565','#ffdf87','#b6d9cc'];

type Point={x:number;y:number};

// 按实际线长走过每个转角，外圈和不同层的端点也走同一条金线。
export function threadPoint(points:Point[],distance:number){
  let left=Math.max(0,distance);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],span=Math.hypot(b.x-a.x,b.y-a.y);
    if(span&&(left<=span||i===points.length-1)){
      const u=Math.min(1,left/span);
      return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,next:i};
    }
    left-=span;
  }
  return {...points[points.length-1],next:points.length};
}

export function runner(c:Brush,points:Point[],t:number,combo:number,length:number){
  const distance=length*(1-(1-t)**1.4);
  const {x,y}=threadPoint(points,distance);
  if(combo>=6){
    const gap=Math.min(25,length*.32);
    for(let i=2;i>=0;i--){
      const along=distance-i*gap;
      if(along<0)continue;
      const p=threadPoint(points,along);
      c.save();c.globalAlpha*=1-i*.24;
      c.translate(p.x,p.y);c.rotate(i%2?.3:-.3);
      const radius=i?5:8;
      c.fillStyle='#893b20';c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
      paw(c,0,0,radius*.95);c.restore();
    }
    glint(c,x+6,y-6,5);
  }else{
    halo(c,x,y,17,'#ffb535');glint(c,x,y,9);
  }
}

export function paw(c:Brush,x:number,y:number,r:number,earned=true){
  c.save();c.translate(x,y);c.fillStyle=earned?'#ffdc8b':'#b5afa0';
  if(!earned)c.globalAlpha*=.62;
  for(const [dx,dy,size] of [[0,.29,.51],[-.65,-.23,.24],[-.23,-.61,.26],[.23,-.61,.26],[.65,-.23,.24]]){
    c.beginPath();c.arc(dx*r,dy*r,size*r,0,Math.PI*2);c.fill();
  }
  c.restore();
}

// The ink lands only at positions actually cleared. Keep newly exposed faces visible.
export function pawLift(c:Brush,x:number,y:number,r:number,t:number){
  if(t<0||t>=1)return;
  c.save();c.translate(x,y-r*t);c.rotate(-.24+.36*t);
  c.globalAlpha*=1-t*t;
  const size=r*(.6+.4*arc(t));
  c.beginPath();c.arc(0,0,size,0,2*Math.PI);c.fillStyle='#6a2b1dd6';c.fill();
  c.lineWidth=1.2;c.strokeStyle='#ffc76a';c.stroke();
  paw(c,0,0,size*.83);
  glint(c,size*.68,-size*.68,4*arc(t));
  c.restore();
}

export function burstRing(c:Brush,x:number,y:number,cell:number,t:number){
  if(t<0||t>=1)return;
  c.save();c.translate(x,y);c.globalAlpha=1-t*t;
  const radius=cell*(.24+1.13*(1-(1-t)**3));
  c.beginPath();c.arc(0,0,radius,0,2*Math.PI);
  c.strokeStyle='#c6672ba1';c.lineWidth=6*(1-t);c.stroke();
  c.strokeStyle='#fff2a9';c.lineWidth=2.8*(1-t);c.stroke();
  for(let i=0;i<12;i++){
    c.rotate(Math.PI/6);
    c.fillStyle=i%2?'#fff5c4':'#fabc5e';
    c.fillRect(-1.4,radius+3,2.8,(i%2?6:13)*arc(t));
  }
  c.restore();
}

// The fibres fly off the ends of the line. No ghost faces remain over playable cards.
export function paperLift(c:Brush,x:number,y:number,t:number,side:number,combo:number){
  c.save();c.translate(x,y-10*arc(t));
  c.globalAlpha*=1-t*t;
  const bright=combo>=3;
  if(bright)halo(c,0,0,16,'#ffd165');
  for(let i=-1;i<=1;i++){
    c.save();c.translate((i*12+side*5)*t,Math.abs(i)*6*t);
    c.rotate(side*(i*.82+t*1.6));
    c.fillStyle=i===0?'#fff8d4':'#ecc47f';
    c.fillRect(-1,-4,2,7);
    c.restore();
  }
  if(bright)glint(c,0,0,7);
  c.restore();
}

export function confetti(c:Brush,x:number,y:number,r:number,t:number,count:number){
  if(t<0||t>=1)return;
  c.save();c.globalAlpha*=1-t*t;
  for(let i=0;i<count;i++){
    const angle=i*2.4,d=r*(.18+.9*t)*(1-(i%4)*.1);
    const dx=x+Math.cos(angle)*d,dy=y+Math.sin(angle)*d*.64-r*.46*arc(t)+r*.17*t;
    if(i%4===0){glint(c,dx,dy,3+3*arc(t));continue;}
    c.save();c.translate(dx,dy);c.rotate(angle+t*4);
    c.fillStyle=paper[i%paper.length];c.fillRect(-3,-1,6,2.4);
    c.fillStyle='#fff4cf';c.fillRect(-3,-1,2,2.4);c.restore();
  }
  c.restore();
}

export function ribbon(c:Brush,art:Art,id:CatId,x:number,y:number,n:number,left:number,reduced:boolean,bounce:number){
  const big=n>=6;
  c.save();c.translate(x,y);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    c.beginPath();c.moveTo(39,-9);c.lineTo(78,-7);c.lineTo(69,4);c.lineTo(77,17);c.lineTo(37,13);c.closePath();
    c.fillStyle=big?'#903f29':'#714535';c.fill();
    c.strokeStyle='#d59b5a';c.lineWidth=1;c.stroke();
    c.fillStyle='#4a261d';c.beginPath();c.moveTo(38,15);c.lineTo(52,10);c.lineTo(52,-4);c.closePath();c.fill();
    if(n>=10)paw(c,61,3,6);else glint(c,63,3,3.2);
    c.restore();
  }
  const face={x:-52,y:-15,w:104,h:30};
  const cloth=c.createLinearGradient(0,-15,0,15);
  cloth.addColorStop(0,n>=10?'#a43728':big?'#bc5533':'#825334');
  cloth.addColorStop(1,n>=10?'#601f2c':big?'#883127':'#513425');
  c.save();cut(c,face,5);c.fillStyle=cloth;c.fill();
  c.strokeStyle='#ffd188';c.lineWidth=1.6;c.stroke();c.clip();material(c,art,face,6,.24);c.restore();
  c.fillStyle='#ffde8f';c.fillRect(-44,13,88*(reduced?1:left),2);
  c.save();c.translate(-31,-1-bounce);
  c.fillStyle='#fff1cf';c.beginPath();c.arc(0,1,12,0,Math.PI*2);c.fill();
  catFace(c,art,id,{x:-13,y:-13,w:26,h:26});c.restore();
  text(c,n+' 连击',14,-1,16,'#fff6d6','center',750);
  c.restore();
}

// A brass-edged paper tab in the spare header space. The fine line tracks the five-second window.
export function streak(c:Brush,x:number,y:number,n:number,left:number,reduced:boolean){
  const w=n<10?62:70;
  c.save();c.translate(x,y);
  cut(c,{x:-w/2,y:-10,w,h:19},6);
  c.fillStyle=n>=6?'#784328':'#42382d';c.fill();
  c.strokeStyle='#e8b666';c.lineWidth=1;c.stroke();
  c.fillStyle='#ffe6a1';c.fillRect(6-w/2,8,(w-12)*(reduced?1:left),2);
  text(c,n+' 连击',0,-1,12,'#fff2c5','center',700);
  if(n>=6)for(const side of [-1,1])glint(c,side*(w/2+3),-2,4);
  c.restore();
}

export function revealLift(age:number){
  return age>0&&age<240?3*arc(age/240):0;
}

export function hop(age:number,height:number){
  if(age<0||age>460)return 0;
  return height*(age<310?arc(age/310):.24*arc((age-310)/150));
}

// 将最后连上的一对猫牌夹进记分条。道具清盘和旧存档没有末对时，保留两颗星。
export function scoreSlip(c:Brush,art:Art,cat:CatId|undefined,x:number,y:number,age:number,still:boolean){
  c.save();c.translate(x,y);
  const band=c.createLinearGradient(-135,0,135,0);
  band.addColorStop(0,'#29142600');band.addColorStop(.28,'#2d1d24ec');
  band.addColorStop(.72,'#2d1d24ec');band.addColorStop(1,'#29142600');
  c.fillStyle=band;c.fillRect(-135,-18,270,36);
  c.fillStyle='#ecc68283';
  for(const side of [-1,1]){
    c.fillRect(-94,side*18,188,1);
    c.save();c.translate(112*side,0);c.rotate(.15*side);
    if(cat!==undefined){
      const t=still?1:clamp((age-340)/260);
      c.globalAlpha=t;c.translate(0,-10*arc(t));
      tile(c,art,cat,{x:-15,y:-15,w:30,h:30});
      if(t<1)glint(c,side*12,-12,7*arc(t));
    }else glint(c,0,0,6);
    c.restore();
  }
  c.restore();
}

// Paint only behind the result cat. Controls, rewards and navigation are live from the first frame.
export function gather(c:Brush,art:Art,tray:Surface|undefined,cat:CatId|undefined,r:Rect,age:number,roomReward:boolean){
  if(age<0||age>=820)return;
  const t=clamp(age/380),x=r.x+r.w/2,y=r.y+r.h*.62;
  c.save();
  if(tray&&t<1){
    c.save();
    c.globalAlpha=.65*(1-t);
    const size=r.w*(1.36-t);
    c.drawImage(tray.image,x-size/2,y-size*.33,size,size*.66);
    c.restore();
  }
  if(cat!==undefined&&t<1){
    const left=r.w*((roomReward?.54:.59)*(1-t*t)+.13*t*t);
    const right=r.w*((roomReward?.79:.59)*(1-t*t)+.13*t*t);
    const rise=r.w*arc(t),turn=y-.18*rise;
    c.save();c.globalAlpha=1-t*t;
    c.beginPath();c.moveTo(x-left,turn);c.lineTo(x,turn);
    c.lineTo(x,y-(roomReward?.41:.18)*rise);c.lineTo(x+right,y-(roomReward?.41:.18)*rise);
    c.strokeStyle='#b46121';c.lineWidth=4;c.stroke();
    c.strokeStyle='#fff1b9';c.lineWidth=2;c.stroke();
    c.restore();
    for(const side of [-1,1]){
      const size=r.w*.19;
      c.save();c.translate(x+(side>0?right:-left),y-(roomReward&&side>0?.41:.18)*rise);
      c.rotate(side*(.32-.7*t));c.globalAlpha=1-t*t;
      tile(c,art,cat,{x:-size/2,y:-size/2,w:size,h:size});c.restore();
    }
  }
  const bloom=Math.sin(Math.PI*age/820);
  c.globalAlpha=.6*bloom;
  halo(c,x,y-r.w*.1,r.w*.8,'#ffbd6d');
  c.globalAlpha=1;
  confetti(c,x,y-r.w*.12,r.w*.87,age/820,24);
  if(age>=300){
    const impact=(age-300)/520;
    burstRing(c,x,y,r.w*.48,impact);
    confetti(c,x,y,r.w*1.22,impact,44);
  }
  for(let i=0;i<9;i++){
    const a=i*Math.PI/8,dx=x+Math.cos(a)*r.w*.61,dy=y-Math.sin(a)*r.w*.58;
    glint(c,dx,dy,(i%2?4:7)*bloom);
  }
  c.restore();
}
