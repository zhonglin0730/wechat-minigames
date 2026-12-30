import {corners,cloth,weather,partnerSlot,type Yard} from '../core/yard.ts';
import type {CatId} from '../core/types.ts';
import {courtyardCat,butterfly} from './courtyard.ts';
import {paw} from './match-feel.ts';
import {contact} from './room-air.ts';
import {glint,halo} from './room-life.ts';
import {actionCat} from './cat-acting.ts';
import {paintLevelProp,paintSleepBasketBack,paintSleepBasketFront,sleepBasketBounds} from './room-decor.ts';
import {paperToy} from './wishes.ts';
import {blink} from './eyelids.ts';
import type {Cast,Control} from './types.ts';

type C=CanvasRenderingContext2D;
type Weather=ReturnType<typeof weather>;
const tau=2*Math.PI;
export function tracer(c:C,x:number,y:number,d:number,opacity:number){
  c.save();c.globalAlpha*=opacity;
  const glow=c.createLinearGradient(x,y,x+d,y-d*.46);
  glow.addColorStop(0,'#fff4c4');glow.addColorStop(1,'#ffdda000');
  c.fillStyle=glow;c.beginPath();c.moveTo(x,y-1.6);c.lineTo(x+d,y-d*.46);c.lineTo(x,y+1.6);c.fill();
  halo(c,x,y,12,'#ffd27a');glint(c,x,y,5);c.restore();
}
const ease=(p:number)=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,p)));

export function petal(c:C,x:number,y:number,r:number,color:string,a:number){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color;
  c.beginPath();c.ellipse(0,0,r,r*.51,0,0,tau);c.fill();
  c.beginPath();c.moveTo(-r*.7,0);c.lineTo(r*.55,0);c.strokeStyle='#fff8dfab';c.lineWidth=.75;c.stroke();c.restore();
}
export function air(c:C,sky:Weather,hour:number,w:number,h:number,t:number){
  const {mood,season}=sky;
  c.save();
  const wash=c.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,hour<6||hour>=19?'#24367c66':hour<11?'#fffac747':mood===1?'#49689047':'#fb934817');
  wash.addColorStop(.81,'#25183100');
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  if(season===3){
    const frost=c.createLinearGradient(0,0,0,h);
    frost.addColorStop(0,'#516fa481');frost.addColorStop(.56,'#92d2fe39');frost.addColorStop(1,'#17316900');
    c.fillStyle=frost;c.fillRect(0,0,w,h);
    for(let i=0;i<5;i++){
      c.globalAlpha=.65+.15*Math.cos(i+t/1200);
      paw(c,w*(.08+.065*i),h*(.67-i*.027+(i%2)*.037),w*.02,true);
    }
  }
  for(let i=0;i<(mood===1?34:14);i++){
    const u=(i*.731+t/(mood===1&&season!==3?1600:8400))%1;
    const x=w*((i*.367+(mood===2?.5:.15)*(1-u)+Math.sin(6*u+i)*.035)%1),y=h*u*.84;
    c.globalAlpha=.85*Math.sin(u*Math.PI);
    if(mood===1&&season!==3&&i>=10){
      c.strokeStyle='#e1f4ff99';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x-2,y+10+i%6);c.stroke();
    }else if(season===1){
      halo(c,x,h*.78-y*.8,9,'#ffec82');glint(c,x,h*.78-y*.8,2.4);
    }else if(season===3){
      c.fillStyle='#fffafa';c.beginPath();c.arc(x,y,1.5+i%3*.82,0,tau);c.fill();
    }else petal(c,x,y,3+i%3,season?'#ffac48':'#ffbcca',i+u*7);
  }
  c.restore();
}
export function ornament(c:C,art:Cast,slot:number,style:number,x:number,y:number,d:number,t:number){
  const id=corners[slot][5][style];
  if(id===24){paperToy(c,5,x,y,d*.77,t);return;}
  if(id===20||id===14||id===23||id===3){
    const knot=y-d*(id===3?.57:.37);
    if(id===23){
      c.strokeStyle='#efc487';c.lineWidth=1.1;
      for(const side of [-1,1]){
        const at=x+side*d*.466;
        c.beginPath();c.moveTo(at,knot-d*.65);c.lineTo(at,knot+d*.12);c.stroke();
      }
    }else{
      c.strokeStyle='#663823';c.lineWidth=2;c.beginPath();c.moveTo(x,knot-d*.65);c.lineTo(x,knot);c.stroke();
      c.strokeStyle='#ffdb96';c.lineWidth=.7;c.stroke();
    }
    c.save();c.translate(x,knot);c.rotate(Math.sin(t*tau*2)*.21*(1-t));
    paintLevelProp(c,art,Math.floor(id/4),id%4,0,y-knot,d);c.restore();
    return;
  }
  paintLevelProp(c,art,Math.floor(id/4),id%4,x,y,d);
}
// The same path is seen from across the garden and in the close-up. Avoid
// painting a long trail across faces when one end is high up on the eaves.
function between(c:C,slot:number,x:number,y:number,xx:number,yy:number,d:number,t:number){
  const u=ease((t-.06)/.79),wave=Math.sin(Math.PI*u),dx=xx-x,dy=yy-y;
  const sx=x+dx*u,sy=y+dy*u;
  c.save();
  c.globalAlpha*=Math.min(1,t*8,(1-t)*9);
  if(slot===0||slot===2){
    const fly=sy-d*(.045+.24*wave+.046*Math.sin(u*tau*2));
    for(let i=1;i<=3;i++)petal(c,sx-i*dx*.044,fly+i*4,3.5,'#ffc2a2',i+u*tau);
    butterfly(c,sx,fly,t*8);
  }else if(slot===1||slot===3){
    const floor=Math.max(y,yy)+d*.056;
    const tx=x+dx*ease((u-.14)/.72),ty=sy+(floor-sy)*Math.min(1,wave*1.2);
    c.strokeStyle='#ffb570';c.lineWidth=1.8;
    c.beginPath();c.moveTo(x,y);
    c.bezierCurveTo(x,floor,tx-dx*.23,floor+d*.04*Math.sin(u*tau*2),tx,ty);c.stroke();
    halo(c,tx,ty,11);paw(c,tx,ty,6,true);
  }else{
    halo(c,x,y,d*.18,'#ffc36b');halo(c,xx,yy,d*.16,'#ffc36b');
    for(let i=0;i<4;i++){
      const f=Math.max(0,u-i*.05),r=6-i;
      const a=x+dx*f,b=y+dy*f-d*.11*Math.sin(Math.PI*f);
      halo(c,a,b,2.3*r,'#ffe394');glint(c,a,b,r);
    }
  }
  c.restore();
}
export function placed(c:C,art:Cast,yard:Yard,x:number,w:number,h:number,floor:number,t:number,buttons:Control[],
                       from=-1,phase=1){
  const anchors=[
    [.12,h*.583,.17],[.5,floor+w*.059,.14],[.348,.366*h,.111],[.889,.57*h,.18],
    [.855,.205*h,.17],[.22,h*.554,.105]
  ];
  for(const [i,[u,y,k]] of anchors.entries()){
    const style=cloth(yard,i);
    if(style<0)continue;
    const cx=x+w*u,d=w*k;
    if(i===0||i===3||i===5)contact(c,cx,y+d*.318,d*.46,d*.07);
    if(i===4){
      if(style>0){c.fillStyle='#6a4125';c.fillRect(cx-d*.4,y+d*.32,d*.8,4);}
      halo(c,cx,y,d*.61);
    }
    ornament(c,art,i,style,cx,y,d,t);
    // Foreground props come after the cats, including the transparent corners of their touch boxes.
    buttons.push({id:'yard-spot:'+i,label:'去'+corners[i][0],x:cx-22,y:y-22,w:44,h:44});
  }
  if(from>=0&&phase<1){
    const start=anchors[from],end=anchors[partnerSlot(from)];
    between(c,from,x+w*start[0],start[1],x+w*end[0],end[1],w*.54,phase);
  }
}

function cat(c:C,art:Cast,id:CatId,x:number,y:number,d:number,flip:boolean,u:number,lid:number){
  c.save();c.translate(x,y);if(flip&&id!==4)c.scale(-1,1);
  const box={x:-d/2,y:-d*(id?.913:1),w:d,h:d};
  if(u<0||u>=1||!actionCat(c,art,id,box,u,false))courtyardCat(c,art,id,box,lid);
  c.restore();
}

// The toy and the cat have separate trajectories. Draw the basket rim after both cats.
export function littlePlay(c:C,art:Cast,w:number,base:number,d:number,id:CatId,mate:CatId|undefined,
  slot:number,style:number,age:number,still:boolean,found:boolean,bond?:number,variant=0,otherStyle=-1){
  const duet=mate!==undefined,pair=bond!==undefined;
  const t=still?1:Math.min(1,age/2600),wave=Math.sin(t*Math.PI);
  const jump=Math.sin(Math.PI*ease((t-.15)/.55)),lean=ease(t/.64);
  const cx=w/2,sleep=slot===3&&(!pair||bond===3);
  const size=d*(duet?.63:sleep?.78:.94);
  const bed=slot===3&&style===0&&art.roomProps;
  const close=sleep||pair&&bond>=2;
  const spread=duet?size*(.5-(close?.155:.078)*lean):0;
  const center=cx-(duet||sleep?0:d*.18);
  const feet=base-(bed?d*(duet?.38:.235):0);
  const x=center-spread-d*(1-lean)*(bed?-.054:.116);
  const y=feet-(sleep?d*.105:0)*jump;
  const rx=center+spread+d*(1-lean)*(bed?-.054:.11);
  const eye=still?0:blink(id,age);
  const lid=sleep&&(found||pair)?ease((t-.5)*2):eye;
  const px=cx+d*.372,py=base-d*.196;
  contact(c,cx,base-1,d*.61,d*.067);
  const other=partnerSlot(slot),ax=cx-d*.557,ay=base-d*(other===4||other===2?.73:.125);
  if(otherStyle>=0){
    if(other===2||other===4)halo(c,ax,ay,d*.22);
    else contact(c,ax,base-3,d*.139,d*.035);
    ornament(c,art,other,otherStyle,ax,ay,d*.323,t);
  }
  const basket=(front:boolean)=>{
    const b=sleepBasketBounds,scale=d*(duet?1.25:1.04)/b.w;
    c.save();c.translate(cx,base+d*.056);c.scale(scale,scale);c.translate(-b.x-b.w/2,-b.y-b.h);
    (front?paintSleepBasketFront:paintSleepBasketBack)(c,art.roomProps!);
    c.restore();
  };
  if(bed)basket(false);
  else if(sleep)ornament(c,art,slot,style,cx,base-d*.258,d*1.27,t);
  if(slot===2||slot===4){
    if(slot===4&&style>0){
      c.fillStyle='#553122';c.fillRect(px-d*.25,base-d*.46,d*.5,6);
      c.fillStyle='#e4ad62';c.fillRect(px-d*.25,base-d*.46,d*.5,1.5);
    }
    halo(c,px,base-d*.65,d*.38,'#ffcd66');
    ornament(c,art,slot,style,px,base-d*.64,d*.54,t);
  }
  const actor=(i:CatId,at:number,floor:number,flip:boolean)=>{
    const u=flip?Math.max(0,(t-.18)/.82):t,dir=flip?-1:1;
    const step=Math.sin(Math.PI*u)**2,late=Math.sin(Math.PI*ease((u-.48)*2));
    const dash=still||sleep?0:size;
    const offset=[.075*step,.046*Math.sin(u*tau),-.09*step+.15*late,.1*Math.sin(u*tau),0,.065*step,.09*step,0][i];
    const lift=[.06*step,.035*step,.025*late,.105*step,0,.082*Math.sin(u*tau)**2,.19*step,.012*step][i];
    const pose=still||sleep||i===4||i===7?-1:i===2?(u-.5)*2.1:i===6?(u-.1)*1.45:(u-.08)*1.62;
    const blinkAt=sleep||still?lid:i===7?Math.max(lid,step):i===2&&u<.5?.7:lid;
    cat(c,art,i,at+dir*offset*dash,floor-lift*dash,size,flip,pose,blinkAt);
  };
  if(otherStyle>=0&&slot!==1&&slot!==3){
    // The butterfly or starlight travels behind the cat as it crosses the face.
    const high=slot===2||slot===4;
    between(c,slot,px,base-d*(high?.64:slot===0?.25:.092),ax,ay,d,still?.84:t);
  }
  actor(id,x,y,false);
  if(duet)actor(mate,rx,feet,true);
  if(bed)basket(true);
  if(pair){
    const duo=Math.min(id,mate!)*10+Math.max(id,mate!);
    if(!sleep&&duet&&(bond??0)>0){
      if(duo===2){ornament(c,art,1,0,cx+(id===0?-1:1)*d*.29*wave,base-d*(.08+.15*wave),d*.21,t);return;}
      if(duo===1){butterfly(c,cx+d*.31*Math.sin(t*tau),base-d*(.7+.16*wave),still?0:age/430);return;}
      if(duo===67){tracer(c,cx+d*(t-.5),base-d*(.62+.19*wave),d*.26,1);return;}
      if(duo===34){paintLevelProp(c,art,2,0,cx,base-d*.074,d*.29);return;}
      if(duo===15){ornament(c,art,2,0,cx,base-d*.68,d*.3,t);return;}
    }
    if(!sleep){
      const f=1-Math.abs(1-t*2);
      if(bond===1)ornament(c,art,1,0,x+(rx-x)*f,base-d*(.055+f*(1-f)*.92),d*.17,t);
      else if(bond===2)butterfly(c,cx+Math.sin(t*6.28)*d*.29,base-d*(.53+.24*wave),still?0:age/430);
      else glint(c,cx,base-size*.85,3+4*wave);
    }
    return;
  }
  if(slot===0){
    const scale=found?1:.78;
    ornament(c,art,slot,style,px,py,d*.54*scale,t);
    if(found){
      if(variant===1)butterfly(c,px-d*.14,py-d*.34,still?0:age/430);
      if(variant===2)for(let j=0;j<3;j++)paw(c,cx+d*.11*j,base-3-j*3,4,true);
      const r=variant===0?7*ease(.28+t*1.6):0;
      for(let i=0;i<5;i++)petal(c,px+Math.cos(i*1.257)*r,py-d*.26+Math.sin(i*1.257)*r,r,'#ff9aa1',i*1.257);
      if(r)glint(c,px,py-d*.26,r);
    }
  }
  if(slot===1){
    const bx=px-d*.32*jump;
    if(found){
      c.strokeStyle='#f6aa65';c.lineWidth=2;c.beginPath();c.moveTo(x,base);
      for(let i=0;i<3;i++)c.bezierCurveTo(x+d*.45,base+d*.12,bx-d*.28,base-d*.1,bx,base-d*.034*i);
      c.stroke();
    }
    ornament(c,art,slot,style,bx,base-d*(.09+.16*jump),d*.31,t);
  }
  if(slot===5){
    const bx=px+d*(found?1-lean:lean-.5)*.25;
    c.fillStyle='#94bfc796';c.beginPath();c.ellipse(bx,base-4,d*.3,d*.05,0,0,tau);c.fill();
    ornament(c,art,5,style,bx,base-d*.077,d*.34,t);
    if(found&&!variant)petal(c,bx+6,base-d*.092,7,'#ffa4ad',-.43);
    if(found&&variant===1)for(let j=0;j<3;j++){c.strokeStyle='#ffeeb9';c.beginPath();c.arc(bx+14-j*6,base-d*.18-j*9,2+j,0,tau);c.stroke();}
  }
  if(found&&slot>0){
    if(slot===1&&variant===2)paperToy(c,3,px,base-d*.22,d*.18,t);
    if(slot===2&&variant===2)butterfly(c,px-d*.14,base-d*.56,still?0:age/430);
    if(slot===2&&variant===1)for(let i=1;i<=3;i++){c.strokeStyle='#ffe49f96';c.beginPath();c.arc(px,base-d*.68,i*8,-.6,.6);c.stroke();}
    if((slot===4||slot===5||slot===3)&&variant===2)tracer(c,cx+d*(t-.4)*.6,base-d*.78,d*.24,.87);
    if(slot===4&&variant===1)for(let i=0;i<6;i++)halo(c,cx+d*.36*Math.sin(i*5+t),base-d*(.45+.43*Math.cos(i*4+t)),8,'#ffe280');
  }
  if(otherStyle>=0&&(slot===1||slot===3))
    between(c,slot,slot===3?cx:px,base-d*.092,ax,ay,d,still?.75:t);
  if(otherStyle<0&&(found||t<1))for(let i=0;i<4;i++){
    const f=(t+i*.27)%1;
    glint(c,px+Math.sin(6*i+f)*d*.16,py-d*(.16+f*.54),2+2*Math.sin(Math.PI*f));
  }
}
