import {comboTier,revealTier} from '../core/tempo.ts';
import type {CatId,RunState} from '../core/types.ts';
import type {Art,Rect} from './types.ts';
import {glint,halo} from './room-life.ts';
import {text} from './paint.ts';
import {snap} from './rush.ts';
import {threadColor} from './game-table.ts';
import {relayClock,closingRun,compactCombo,flare,freshCorner,fuse,finishSeal} from './relay-ink.ts';
import {confetti,gather,paperLift,pawLift,runner,scoreSlip,threadPoint} from './match-feel.ts';

type C=CanvasRenderingContext2D;
type Point={x:number;y:number};
const ink=[threadColor,'#ffbb38','#ff9342','#60dbd0','#ffc84d'];
const clamp=(n:number)=>Math.max(0,Math.min(1,n));

// Follow both ends of the actual path, including turns outside the board.
function link(c:C,art:Art,id:CatId,route:Point[],r:Rect&{cell:number},combo:number,t:number,still:boolean,busy:boolean){
  const tier=comboTier(combo),s=r.cell;
  let length=0;
  for(let i=1;i<route.length;i++)length+=Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y);
  const fly=still?0:clamp(t/.55),inset=length*.5*fly**1.65;
  const a=threadPoint(route,inset),b=threadPoint(route,length-inset);
  c.save();
  c.beginPath();c.rect(r.x-18,r.y-20,r.w+36,r.h+40);c.clip();
  if(busy)c.globalAlpha*=.32;
  if(fly<1){
    c.lineJoin=c.lineCap='round';c.beginPath();c.moveTo(a.x,a.y);
    for(let i=a.next;i<b.next;i++)c.lineTo(route[i].x,route[i].y);
    c.lineTo(b.x,b.y);
    c.strokeStyle='#4b201dcc';c.lineWidth=5+tier;c.stroke();
    c.strokeStyle=ink[tier];c.lineWidth=3.5+tier;c.stroke();
    c.strokeStyle='#fffce1';c.lineWidth=1.5+tier*.25;c.stroke();
    if(!still){
      if(tier>0)runner(c,route,fly*.5,combo,length);
      for(const [p,side] of [[a,-1],[b,1]] as const){
        if(tier>=2)halo(c,p.x,p.y,14+tier*3,ink[tier]);
        const edge=p.x<r.x||p.x>r.x+r.w||p.y<r.y||p.y>r.y+r.h;
        snap(c,art,id,p.x,p.y,Math.min(edge?22:s,s*(1-.6*fly)),fly*.7,side);
        glint(c,p.x,p.y-s*.22*(1-fly),3+tier);
      }
    }
  }else{
    const u=clamp((t-.55)/.45);
    const x=Math.max(r.x,Math.min(r.x+r.w,a.x)),y=Math.max(r.y,Math.min(r.y+r.h,a.y));
    halo(c,x,y,s*(.38+.12*tier),ink[tier]);
    pawLift(c,x,y,Math.min(14,s*.24),u);
    confetti(c,x,y,s*(.56+tier*.11),u,5+3*tier);
    if(tier>=3)for(let i=0;i<(tier===4?8:4);i++){
      const angle=i*Math.PI/(tier===4?4:2)+u*.32;
      glint(c,x+s*.6*Math.cos(angle),y+s*.6*Math.sin(angle),6*(1-u));
    }
  }
  c.restore();
}

function peel(c:C,x:number,y:number,s:number,age:number,count:number){
  if(age<0||age>=420)return;
  const tier=revealTier(count),u=age/420,k=Math.sin(Math.PI*u);
  c.save();c.globalAlpha*=k;
  c.strokeStyle=tier>=2?'#ffdf80':'#fff9d8';c.lineWidth=1+tier*.55;
  const pad=3-u*3;
  c.strokeRect(x+pad,y+pad,s-2*pad,s-2*pad);
  glint(c,x+s*.8,y+3,3+tier*2);
  if(tier>=2)confetti(c,x+s*.5,y+s*.3,s*.65,u,tier===3?6:3);
  c.restore();
}

function ready(c:C,spot:Rect,left:number,time:number){
  const u=(time%720)/720;
  c.save();c.translate(spot.x+spot.w*.78,spot.y+spot.h*.13);
  for(let i=0;i<left;i++){
    c.rotate(.48);c.fillStyle='#ffe197';
    c.fillRect(-1,-13-4*Math.sin(Math.PI*u),2.6,7);
  }
  c.restore();
}

function victory(c:C,width:number,y:number,level:number,state:RunState,age:number,reserved:boolean,wins=0){
  const x=(width-(reserved?104:0))/2;
  const parts=['第 '+level+' 关','最高 '+(state.peakCombo??state.combo)+' 连'];
  if(wins>=2)parts.push(wins+' 连胜');
  if(state.peakReveal&&(wins<2||!state.finalPairs||width>=430))parts.push('揭 '+state.peakReveal+' 张');
  if(state.finalPairs)parts.push('收招 '+state.finalPairs+' 对');
  c.save();
  c.font='650 14px "Microsoft YaHei","PingFang SC",sans-serif';
  const compact=reserved&&width<380;
  const labels=parts.map((v,i)=>(i?' · ':'')+(compact?v.replace(/ /g,''):v));
  const widths=labels.map(v=>c.measureText(v).width);
  const total=widths.reduce((a,b)=>a+b,0);
  c.translate(x,y);c.scale(Math.min(1,(2*x-16)/total),1);
  let left=-total/2;
  labels.forEach((v,i)=>{
    const u=i?clamp((age-i*125)/120):1;
    c.globalAlpha=u;
    text(c,v,left,4*(1-u),14,v.includes('连胜')?'#ffbd59':'#f6deb0','left',650);
    left+=widths[i];
  });
  c.restore();
}

function pounce(c:C,r:Rect,age:number){
  const u=clamp(age/360),land=Math.sin(Math.PI*clamp((age-360)/200));
  const x=r.x+r.w*.5,y=r.y+r.h;
  const size=.42+.58*u;
  c.translate(x-r.w*.42*(1-u)**2,y-r.h*.26*4*u*(1-u));
  c.rotate(-.18*(1-u));
  c.scale(size+.08*land,size-.12*land);
  c.translate(-x,-y);
}

export const paperFeel={relayClock,link,peel,ready,pounce,victory,gather,scoreSlip,paperLift,flare,freshCorner,fuse,closingRun,compactCombo,finishSeal};
