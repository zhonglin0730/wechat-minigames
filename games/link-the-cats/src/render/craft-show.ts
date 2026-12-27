import type {CatId} from '../core/types.ts';
import type {Art,Rect} from './types.ts';
import {cut,disc,star} from './paint.ts';
import {glint,halo} from './room-life.ts';
import {courtyardCat} from './courtyard.ts';
import {paintLevelProp} from './room-decor.ts';
import {dewDrop} from './craft.ts';
import {paw} from './match-feel.ts';

type C=CanvasRenderingContext2D;
type Point={x:number;y:number};
const tau=Math.PI*2;
const light=['','#ffcb64','#ff9399','#ff9c61','#7af5d2','#f8b773','#a4bcff'];
const unit=(t:number)=>Math.max(0,Math.min(1,t));
const ramp=(ms:number,a:number,b:number)=>unit((ms-a)/(b-a));
const ease=(t:number)=>t*t*(3-2*t);
const arc=(t:number)=>4*t*(1-t);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const pulse=(ms:number,a:number,b:number)=>arc(ramp(ms,a,b));
export const craftDuration=1940;

function stroke(c:C,color:string,w:number){
  c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke();
}
function petal(c:C,x:number,y:number,d:number,angle:number){
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(0,0);c.lineTo(-d*.44,-d*.6);c.lineTo(0,-d);c.lineTo(d*.44,-d*.6);c.closePath();
  c.fillStyle='#ffaf9b';c.fill();
  c.beginPath();c.moveTo(0,0);c.lineTo(d*.44,-d*.6);c.lineTo(0,-d);
  c.fillStyle='#e65156';c.fill();c.restore();
}

// The two released slots send a pulse into the bevel. All of this is below live cards.
export function craftTrail(c:C,k:number,ms:number,r:Rect,from:Point[],quiet:boolean){
  if(ms>=1560)return;
  c.save();
  cut(c,{x:r.x-12,y:r.y-12,w:r.w+24,h:r.h+24},9);c.clip();
  const color=light[k],end=1-ramp(ms,950,1560);
  c.globalAlpha*=end*(quiet?.34:1);
  const opacity=c.globalAlpha;
  const base=r.y+r.h+5;
  const left=r.x-5,right=r.x+r.w+5,top=r.y-5;
  for(let j=0;j<2;j++){
    const p=from[j],side=j?right:left;
    const t=ease(ramp(ms,0,415));
    const x=mix(p.x,side,t),y=mix(p.y,top,t);
    if(t<1){
      c.globalAlpha=opacity*(1-t);halo(c,p.x,p.y,36+45*t,color);
      c.beginPath();c.arc(p.x,p.y,6+40*t,0,tau);stroke(c,color,3*(1-t));
    }
    const down=ease(ramp(ms,390,1060)),across=ease(ramp(ms,1040,1420));
    const tx=mix(x,r.x+r.w*.5,across),ty=mix(y,base,down);
    c.globalAlpha=opacity;
    if(t>=1){
      c.beginPath();c.moveTo(side,top);
      if(k===3&&!quiet){
        // A single unbroken thread curls down each edge of the tray.
        const dir=j?-1:1;
        for(let i=0;i<6;i++){
          const a=top+i*(ty-top)/6,b=top+(i+1)*(ty-top)/6;
          c.bezierCurveTo(side+dir*32*down,a+3,side+dir*32*down,b-3,side,b);
        }
        c.lineTo(tx,ty);stroke(c,'#ac3927',4);stroke(c,'#ffb16d',2);
      }else{
        c.lineTo(side,ty);c.lineTo(tx,ty);
        stroke(c,color+'65',8);stroke(c,'#ffecbc',1.6);
      }
    }
    halo(c,tx,ty,24,color);glint(c,tx,ty,8);
  }
  if(quiet||k===3){c.restore();return;}
  // The chapter's material is visible only in the empty spaces and along the rim.
  for(let i=0;i<12;i++){
    const u=ramp(ms,160+(i%4)*93,1050+(i%5)*98);
    if(!u||u===1)continue;
    const dir=i%2?1:-1;
    const x=(dir===1?left:right)+dir*(4+Math.sin(u*Math.PI)*(12+i%4*12));
    const y=top+(base-top)*((Math.floor(i/2)+u)/6);
    c.globalAlpha=opacity*arc(u);
    if(k===2)petal(c,x,y,8+i%4*2,dir*u*4);
    else if(k===4){
      c.beginPath();c.moveTo(x,y);c.lineTo(x+2,y-11);stroke(c,'#90dfeb87',1.6);
      disc(c,x,y,2.8,'#c9fff7');
    }
    else if(k===5){
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-17,y-9,x+14,y-17,x,y-28);stroke(c,'#ffe9c597',2);
    }else if(k===6)star(c,x,y,5+i%3,true,true);
    else glint(c,x,y,5+i%3*3);
  }
  c.restore();
}

function shutters(c:C,ms:number){
  const t=ease(ramp(ms,270,755));
  halo(c,0,0,24+t*39,'#ffbd41');
  c.save();c.globalAlpha*=t;
  c.beginPath();c.moveTo(-15,1);c.lineTo(-64,20);c.lineTo(-47,25);c.lineTo(9,17);
  c.fillStyle='#ffed9b59';c.fill();c.restore();
  c.fillStyle='#ffde85';c.fillRect(-16,-18,32,36);
  disc(c,0,3-10*t,9,'#fffac7');
  c.fillStyle='#ffc667';c.beginPath();c.moveTo(-16,18);c.lineTo(-16,13);
  c.quadraticCurveTo(-4,4,16,14);c.lineTo(16,18);c.fill();
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(16,0);
    const x=-16*Math.cos(t*2.42);
    c.beginPath();c.moveTo(0,-19);c.lineTo(x,-19-4*t);c.lineTo(x,19+4*t);c.lineTo(0,19);
    c.closePath();c.fillStyle='#954626';c.fill();stroke(c,'#ffd78c',2);
    for(let y=-12;y<=12;y+=6){
      c.beginPath();c.moveTo(x*.17,y);c.lineTo(x*.82,y*(1+.19*t));stroke(c,'#dd8558',2);
    }
    c.restore();
  }
  c.fillStyle='#f4c078';c.fillRect(-21,18,42,3);
  for(let i=0;i<6;i++)glint(c,Math.cos(i*2.4)*(15+17*t),-16+Math.sin(i*2.4)*13,4*t);
}

function flower(c:C,ms:number){
  const open=ramp(ms,370,950);
  c.save();c.rotate((1-open)*-.8);
  if(open<.4){
    const d=13*(1-open*2.5);
    c.fillStyle='#ff7064';c.fillRect(-d,-d,2*d,2*d);
    c.beginPath();c.moveTo(-d,-d);c.lineTo(d,-d);c.lineTo(0,0);c.lineTo(-d,d);
    c.fillStyle='#ffd4b5';c.fill();
  }
  for(let i=0;i<8;i++){
    const p=ease(ramp(ms,350+i*42,655+i*42));
    petal(c,0,0,7+p*18,tau*i/8);
  }
  for(let i=0;i<6;i++)petal(c,0,0,4+open*10,tau*(i+.5)/6);
  disc(c,0,0,5+open,'#b34827');disc(c,0,-1,3+open*2,'#ffdc76');
  c.restore();
  const u=ramp(ms,575,1640);
  for(let j=0;j<6;j++)petal(c,(17+u*25)*Math.cos(j*2),Math.sin(j*2)*20-13*arc(u)+12*u,8*arc(u),j+u*3);
}

function yarn(c:C,ms:number){
  const roll=ease(ramp(ms,130,565)),kick=ramp(ms,565,1030),returning=ramp(ms,1030,1440);
  const x=14-27*roll+29*kick-10*returning;
  const y=5-18*arc(kick)-6*arc(returning);
  c.beginPath();c.moveTo(31,16);c.bezierCurveTo(18,2,4,28,-9,15);
  c.quadraticCurveTo(-21,2,x,y);stroke(c,'#993736',4);stroke(c,'#ff916c',2);
  c.save();c.translate(x,y);c.rotate(x/12);
  disc(c,0,0,15,'#8b3931');disc(c,-1,-1,13.5,'#e95a3b');
  for(const a of [0,1.8,3.85]){
    c.rotate(a);for(const d of [-8,-4,0]){
      c.beginPath();c.moveTo(-10,d+1);c.quadraticCurveTo(0,d-7,10,d+2);stroke(c,'#ffc37f',1.7);
    }
  }
  c.restore();
  if(kick>0&&kick<.6)glint(c,-18,4,8*(1-kick));
}

function water(c:C,art:Art,ms:number){
  const hit=pulse(ms,725,1150);
  const sway=ramp(ms,730,1650);
  c.save();c.translate(5,-26);
  c.rotate(-.20*Math.sin(sway*tau)*(1-sway));
  glint(c,0,0,4);
  if(art.laterRoomProps)paintLevelProp(c,art,3,2,0,26,59);
  else{
    c.beginPath();c.moveTo(-10,32);c.lineTo(0,0);c.lineTo(10,32);stroke(c,'#e7b579',1.4);
    c.fillStyle='#d87b4b';c.fillRect(-10,32,20,12);
    for(let i=-1;i<=1;i++)disc(c,i*8,26+3*Math.abs(i),7,'#87bf6b');
  }
  c.restore();
  const fall=ramp(ms,40,400),flick=ramp(ms,400,745);
  if(flick<1){
    dewDrop(c,-24+27*flick,-30+32*fall-13*flick-22*arc(flick));
  }else{
    for(let i=0;i<6;i++){
      const a=(i-2.5)*.53;
      disc(c,3+Math.sin(a)*26*hit,-5-Math.cos(a)*18*hit,2.5*hit,'#abf8ff');
    }
    const sprout=ease(ramp(ms,740,1210));
    for(const side of [-1,1]){
      c.beginPath();c.ellipse(5+side*7*sprout,-5-6*sprout,9*sprout,3*sprout,side*.65,0,tau);
      c.fillStyle=side>0?'#98e981':'#d9ef88';c.fill();
    }
  }
}

function tea(c:C,art:Art,ms:number){
  if(art.laterRoomProps)paintLevelProp(c,art,4,1,0,1,56);
  else{
    c.beginPath();c.arc(15,5,7,0,tau);stroke(c,'#f7d994',3);
    c.beginPath();c.arc(0,0,17,0,Math.PI);c.fillStyle='#ffe4ad';c.fill();
    c.beginPath();c.ellipse(0,0,16,4,0,0,tau);c.fillStyle='#ab5427';c.fill();stroke(c,'#ffe4ad',2);
  }
  const q=ramp(ms,470,1420);
  c.save();c.translate(-8*q,-9-14*q);c.scale(.45+q*.55,.45+q*.55);
  c.globalAlpha*=Math.sin(q*Math.PI);
  c.beginPath();c.moveTo(0,7);c.bezierCurveTo(-24,-7,-6,-15,0,-6);
  c.bezierCurveTo(7,-16,23,-6,0,7);stroke(c,'#ffe5c5',2.2);c.restore();
  for(let j=0;j<3;j++){
    const t=(ms/970+j/3)%1;
    c.beginPath();c.moveTo(j*5-8,-7);
    c.bezierCurveTo(8,-11,-19,-19,-6+Math.sin(t*tau)*7,-12-t*20);
    stroke(c,'#fff5d66e',1.35);
  }
}

function constellation(c:C,ms:number){
  const sweep=ramp(ms,50,540),lift=ramp(ms,540,940);
  const x=23-48*sweep+29*lift,y=-18+23*sweep-18*lift-10*arc(lift);
  const sky=[[-19,13],[6,13],[6,-13],[-16,-21],[23,4]];
  for(let i=0;i<sky.length;i++){
    const [a,b]=sky[i],p=ramp(ms,800+100*i,960+100*i);
    if(!p)continue;
    const [u,v]=sky[(i+sky.length-1)%sky.length];
    if(i){c.beginPath();c.moveTo(u,v);c.lineTo(mix(u,a,p),mix(v,b,p));stroke(c,'#c6daff',2);}
    glint(c,a,b,p*6);
  }
  halo(c,x,y,20,'#fff399');star(c,x,y,11,true,true);
}

export function craftProp(c:C,art:Art,k:number,ms:number,x:number,y:number,scale:number){
  const show=ease(ramp(ms,0,275))*(1-ease(ramp(ms,1510,1870)));
  if(!show)return;
  c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha*=show;
  halo(c,0,0,48,light[k]);
  c.fillStyle='#2d161565';c.beginPath();c.ellipse(0,19,25,4,0,0,tau);c.fill();
  if(k===1)shutters(c,ms);
  if(k===2)flower(c,ms);
  if(k===3)yarn(c,ms);
  if(k===4)water(c,art,ms);
  if(k===5)tea(c,art,ms);
  if(k===6)constellation(c,ms);
  c.restore();
}

// Move the actual companion from its button, letting each object react at contact.
// The animation lives outside the board and has no control or input state.
export function craftDuet(c:C,art:Art,k:number,id:CatId,ms:number,home:Rect,trayBottom:number,footer:number){
  const come=ease(ramp(ms,0,380)),go=ease(ramp(ms,1430,craftDuration)),stay=come*(1-go);
  const gap=footer-trayBottom,atHome=gap<24;
  const scale=atHome?.44:Math.max(.49,Math.min(1.18,(gap-11)/60));
  const hx=home.x+home.w/2,hy=home.y+home.h;
  // A shallow tray leaves no landing space. Bring the prop to the cat's button instead.
  const x=atHome?home.x+home.w-7:40+60*scale;
  const y=atHome?footer+22:Math.max(trayBottom+22,footer-gap*.46);
  const attack=k===2?pulse(ms,160,690):k===3?pulse(ms,270,860):k===4?pulse(ms,160,650):k===6?pulse(ms,230,840):0;
  const smell=k===5?pulse(ms,200,1320):0;
  const bask=k===1?pulse(ms,305,1570):0;
  const bounce=k===3?pulse(ms,950,1410):0;
  const up=k===6?pulse(ms,550,1290):0;
  const size=mix(home.w,58*scale+14,stay);
  const cx=mix(hx,x-49*scale-9,stay)+scale*((k===3?20:14)*attack+10*smell+5*bask-4*bounce+7*up);
  const base=mix(hy,y+32*scale,stay)-scale*((k===3?2:9)*attack+9*arc(come)+5*arc(go)+6*bounce+10*up);
  const tilt=(k===1?-.21*bask:k===2?.26*attack:k===3?-.13*attack+.15*bounce:k===4?-.21*attack:k===5?.20*smell:-.3*up);
  c.save();
  // Never let a leaping pose overlap a live face on short screens.
  c.beginPath();c.rect(0,trayBottom-14,200,gap+78);c.clip();
  if(stay>.5&&!atHome)paw(c,hx,hy-19,10,true);
  craftProp(c,art,k,ms,x,y,scale);
  c.translate(cx,base);c.rotate(tilt);
  const atlas=art.actions;
  if(atlas&&(attack>.12||bounce>.2||up>.05)){
    const cell=atlas.width/4;
    c.drawImage(atlas,id%4*cell,Math.floor(id/4)*cell,cell,cell,-size/2,-size,size,size);
  }else courtyardCat(c,art,id,{x:-size/2,y:-size,w:size,h:size},Math.max(bask,smell));
  c.restore();
}
