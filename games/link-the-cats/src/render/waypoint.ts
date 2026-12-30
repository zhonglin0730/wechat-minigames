import {catNames} from '../copy.ts';
import {tileCount} from '../core/board.ts';
import {gateAt,gateNames,waypointAt,waypointDone,waypointFits,waypointMoves,waypointRules,waypointSides,waypointStep} from '../core/waypoint.ts';
import type {LegalPair,RunState} from '../core/types.ts';
import type {Rect} from './types.ts';
import {disc,star} from './paint.ts';
import {paw} from './match-feel.ts';
import {glint} from './room-life.ts';

type C=CanvasRenderingContext2D;
const gold='#ffd680',dark='#203140',jade='#81efcc';
const partners=['追爪','开花','绕路','跃步','翻滚','追光','落星','双影'];
export function waypointLabel(n:number,id=0){
  const k=waypointAt(n);
  return k===1?gateNames[gateAt(n)]:k===2?catNames[id]+partners[id]:k===3?catNames[id]+'开'+gateNames[gateAt(n)]:'';
}
export function waypointHint(n:number,s:RunState,moves?:LegalPair[]){
  const k=waypointAt(n);
  if(!k||k===4)return;
  const cat=s.companionAtStart??0,step=waypointStep(s);
  // Give the existing target and gold-paw reminder the opening and the
  // spaces between catches. Never replace a selected goal's own feedback.
  if(step===4||!s.matchCount&&s.selected===null)return;
  if(!step&&s.matchCount%4===0&&s.selected===null)return;
  if(tileCount(s.board)<(4-step)*2)return;
  const opened=step%2===1;
  const sides=waypointSides(s.waypoint);
  const label=waypointLabel(n,cat);
  const cues=[];
  for(const i of sides){
    const rule=waypointRules(n,cat,i)[step%2];
    if(moves&&!moves.some(p=>(s.selected===null||p.a===s.selected||p.b===s.selected)&&waypointFits(s.board,p,rule,i,opened)))continue;
    const side=i?'右':'左';
    cues.push((opened?'接一张'+(i?'左':'右')+'牌，':side+'半')+waypointMoves[rule]);
  }
  if(!cues.length){
    if(!opened)return;
    return s.selected!==null?'这张暂时扣不上，也能正常连':label+' · 先拆牌，再试金扣';
  }
  if(cues.length>1&&cues.join('').length>10)return label+' · 左右任选一边，先点一张';
  return label+' '+step+'/4 · '+cues.join('或');
}

export function waypointResult(n:number,s:RunState){
  const label=waypointLabel(n,s.companionAtStart);
  if(!label)return;
  const done=waypointDone(n,s);
  return label+' · '+(done?'两枚金扣已点亮':waypointStep(s)>=2?'还差一枚金扣，下次再试':'两对连着配，点亮金扣');
}

// Stay entirely outside the touchable tile faces. Each catch has one pin
// for the opening hand and a second pin that only latches on the follow-up.
export function waypointRim(c:C,n:number,s:RunState,r:Rect,age:number){
  const kind=waypointAt(n);
  if(!kind)return;
  const w=s.waypoint??0,step=kind===4?s.landmark??0:waypointStep(s);
  const pulse=age>=0&&age<480?Math.sin(Math.PI*age/480):0;
  c.save();c.lineCap='round';
  for(const side of [0,1]){
    const x=r.x+(side?r.w+10:-10),cy=r.y+.5*r.h;
    const first=kind===4?side===0:side===(w-1)%2;
    const count=step===4?2:!step?0:first?Math.min(2,step):Math.max(0,step-2);
    const lit=count===2,waiting=count===1;
    const tone=lit?gold:waiting?jade:'#b89262';
    c.strokeStyle=dark;c.lineWidth=8;c.beginPath();c.moveTo(x,cy-18);c.lineTo(x,cy+18);c.stroke();
    c.strokeStyle=tone;c.lineWidth=2;c.stroke();
    for(let i=0;i<2;i++){
      const y=cy+(i?17:-17);
      disc(c,x,y,5,dark);disc(c,x,y,3,i<count?tone:'#806e56');
    }
    const radius=7+(count?pulse:0);
    disc(c,x,cy,radius+1,'#794823');disc(c,x,cy,radius,tone);disc(c,x,cy,radius-1.5,dark);
    if(lit||kind===4)star(c,x,cy,4.5,lit,lit);
    else if(kind===2||kind===3&&waiting)paw(c,x,cy,4.5,true);
    else{
      c.save();c.translate(x,cy);
      c.rotate((side+Number(waiting))*Math.PI/2+Math.PI/4*pulse);
      c.fillStyle=tone;c.fillRect(-4,-1,8,2);
      if(gateAt(n)===0)c.fillRect(-1,-4,2,8);
      c.restore();
    }
  }
  if(kind!==4&&step<4){
    for(const y of [r.y-10,r.y+r.h+10]){
      const x=r.x+r.w/2,d=y<r.y?1:-1;
      c.beginPath();c.moveTo(x-5,y-4*d);c.lineTo(x+5,y-4*d);c.lineTo(x,y+4*d);
      c.fillStyle=gold;c.fill();c.lineWidth=1;c.strokeStyle=dark;c.stroke();
    }
  }
  c.restore();
}

// The existing souvenir remains the focal point. Its four hand-made
// sparks unfold on its sides; the heading and the controls stay clear.
export function waypointFinal(c:C,n:number,x:number,y:number,radius:number,age:number){
  if(waypointAt(n)!==4)return;
  c.save();
  for(let i=0;i<4;i++){
    const t=Math.max(0,Math.min(1,(age-110-i*75)/390)),sign=i%2?1:-1;
    if(!t)continue;
    const pop=Math.sin(t*Math.PI),side=x+sign*radius*(1.17+(.35+.24*(i>>1))*t);
    const rise=y+radius*(i<2?-.47:.18)-radius*pop*.25;
    c.globalAlpha=t;
    glint(c,side,rise,radius*(.14+.08*pop));
    disc(c,side+sign*radius*.16,rise+radius*.19,1.65,gold);
  }
  c.restore();
}
