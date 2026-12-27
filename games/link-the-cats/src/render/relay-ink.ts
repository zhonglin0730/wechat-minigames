import {comboTier,finishName} from '../core/tempo.ts';
import type {RunState} from '../core/types.ts';
import type {Art,Rect} from './types.ts';
import {catFace,cut,disc,text} from './paint.ts';
import {glint,halo} from './room-life.ts';
import {paw} from './match-feel.ts';

type Brush=CanvasRenderingContext2D;
const mint='#89ffe0';
const gold='#ffdf85';

// A short board has no wide rail. Keep the hand count independent of the
// current bonus, double-score countdown and chapter objective.
export function compactCombo(c:Brush,y:number,n:number,compact:boolean,tight:boolean,high:boolean){
  const x=compact?75:88,w=compact?32:38,h=tight?12:17;
  c.save();
  cut(c,{x:x-w/2,y:y-h/2,w,h},4);
  c.fillStyle=high?'#a63c20':'#443036';c.fill();
  c.strokeStyle=high?gold:'#a88159';c.lineWidth=1;c.stroke();
  text(c,n+'连',x,y,tight?11:12,high?'#fffce4':gold,'center',750);
  c.restore();
}

// The bottom left corner is clear of the puzzle seal, dew and aim marks.
export function freshCorner(c:Brush,x:number,y:number,s:number,right:boolean){
  c.save();
  c.translate(x+(right?s-3:3),y+s-4);
  c.scale((right?-s:s)/52,s/52);
  c.beginPath();c.moveTo(0,-17);c.lineTo(0,-5);c.lineTo(5,0);c.lineTo(17,0);c.closePath();
  c.fillStyle='#13766a';c.fill();c.strokeStyle='#fff2c2';c.lineWidth=1;c.stroke();
  c.beginPath();c.moveTo(0,-17);c.lineTo(17,0);
  c.strokeStyle=mint;c.lineWidth=2.5;c.stroke();
  glint(c,6,-6,4);
  c.restore();
}

// A pair of sparks burns down on the frame. No new widget over the playing area.
export function fuse(c:Brush,r:Rect,life:number,fresh:boolean,still:boolean){
  if(life<=0)return;
  const x=r.x+r.w/2,y=r.y-12,w=(r.w/2-2)*(still?1:life);
  c.save();
  c.fillStyle='#422622';c.fillRect(r.x+1,y-2,r.w-2,4);
  c.fillStyle=fresh?mint:gold;c.fillRect(x-w,y-1.5,w*2,3);
  if(!still){glint(c,x-w,y,4);glint(c,x+w,y,4);}
  c.restore();
}

// Keep the milestone alive when the next pair is tapped immediately.
export function flare(c:Brush,r:Rect,combo:number,age:number,railY:number){
  const tier=comboTier(combo),u=age/760;
  if(!tier||u<0||u>=1)return;
  const reach=1-(1-u)**3,light=1-u*u;
  const ink=combo===20?mint:gold;
  c.save();
  c.globalAlpha*=light;
  for(const side of [-1,1]){
    const x=r.x+r.w/2+(r.w/2+12)*side;
    const y=r.y+r.h*(1-reach);
    c.fillStyle=ink;
    c.fillRect(x-2,y,4,Math.min(r.y+r.h-y,42+tier*20));
    glint(c,x,y,6+tier);
    for(let i=0;i<tier+1;i++){
      const h=(reach+(i+1)*.099)%1;
      glint(c,x-side*(5+i%2*3),r.y+r.h*(1-h),3+i*.5);
    }
    if(!railY)continue;
    c.save();
    c.translate(r.x+r.w/2+side*104,railY);c.scale(side,1);
    const span=Math.min(44,r.w/2-91)*(.52+.48*reach);
    for(let i=0;i<3;i++){
      const dy=i*8-8,d=span*(1-i*.22);
      c.beginPath();c.moveTo(0,dy-3);c.lineTo(d,dy-7);c.lineTo(d-5,dy-1);c.lineTo(0,dy+2);
      c.fillStyle=i===1?'#ed8845':ink;c.fill();
    }
    glint(c,span,-12,7);
    if(tier>=2)paw(c,span*.58,-1,8+3*Math.sin(Math.PI*u));
    c.restore();
  }
  c.restore();
}

// Fill the three slots from left to right on the lower lip of the tray.
export function closingRun(c:Brush,art:Art,r:Rect,s:RunState,still:boolean){
  const n=s.tail?.length??0;
  c.save();c.translate(r.x+r.w/2,r.y+r.h+11);
  cut(c,{x:-54,y:-10,w:108,h:20},6);
  c.fillStyle='#302332';c.fill();c.strokeStyle=gold;c.lineWidth=1.2;c.stroke();
  text(c,'收尾',-33,0,12,'#ffedc5','center',700);
  for(let i=0;i<3;i++){
    const x=i*21-6;
    if(i>=n){paw(c,x,0,7,false);continue;}
    const u=still||i<n-1?1:Math.min(1,(s.elapsedMs-s.lastMatchAt!)/310);
    const pop=Math.sin(Math.PI*u);
    disc(c,x,-2*pop,9+pop,'#fff4d3');
    catFace(c,art,s.tail![i],{x:x-8-pop,y:-8-3*pop,w:16+2*pop,h:16+2*pop});
    if(pop>.01)glint(c,x+8,-6,6*pop);
  }
  c.restore();
}

// The three miniature cards are the actual cats the player just matched.
export function finishSeal(c:Brush,art:Art,s:RunState,x:number,y:number,age:number,still:boolean){
  const label=finishName(s);
  if(!label||!s.tail)return;
  const perfect=label==='一连到底';
  const u=still?1:Math.max(0,Math.min(1,(age-180)/430));
  c.save();c.translate(x,y);
  const scale=Math.min(1,(x-55)/104);
  c.scale(scale,scale);
  for(let i=0;i<3;i++){
    const v=Math.min(1,Math.max(0,u*1.5-i*.25));
    if(!v)continue;
    c.save();
    c.globalAlpha*=v;
    c.translate(-95+(i-1)*21*v,(i===1?-1:2)+7*(1-v));
    c.rotate((i-1)*.16*v);c.scale(.8+.2*v,.8+.2*v);
    cut(c,{x:-13,y:-13,w:26,h:26},4);
    c.fillStyle='#fff3d3';c.fill();c.strokeStyle='#c5873e';c.lineWidth=1.4;c.stroke();
    catFace(c,art,s.tail[i],{x:-11.5,y:-11.5,w:23,h:23});
    c.restore();
  }
  c.translate(98,2);
  c.globalAlpha*=u;
  const stamp=Math.sin(Math.PI*u);
  c.scale(1+.1*stamp,1+.1*stamp);
  cut(c,{x:-43,y:-11,w:86,h:22},5);
  c.fillStyle=perfect?'#9e3920':'#174b50';c.fill();
  c.lineWidth=1.3;c.strokeStyle=perfect?gold:'#8fd3c5';c.stroke();
  if(s.paw){halo(c,-30,0,14);paw(c,-30,0,9);}
  else glint(c,-30,0,7);
  text(c,label,8,0,14,'#fff3ce','center',750);
  if(stamp>.01)glint(c,34,-10,stamp*9);
  c.restore();
}
