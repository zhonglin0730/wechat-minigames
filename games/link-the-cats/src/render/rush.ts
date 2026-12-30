import type {CatId,Rush} from '../core/types.ts';
import {RUSH_START_MS,EXTRA_POUNCE_MS} from '../core/game.ts';
import {relayBonus} from '../core/tempo.ts';
import type {Art} from './types.ts';
import {catFace,cut,text} from './paint.ts';
import {actionCat} from './cat-acting.ts';
import {glint,halo} from './room-life.ts';
import {paw} from './match-feel.ts';

type C=CanvasRenderingContext2D;
export const shortMoves=['飞爪','飞花','影斩','分身','震地','泡泡','彗星','星阵'];
type Tray={x:number;y:number;w:number;h:number;cell:number;tight?:boolean};
export const skills=['猫爪风暴','繁花绽放','暗夜潜行','幻影分身','无敌滚滚','泡泡大作战','流星雨','星光奇迹'];
type RailOptions={railY:number;still:boolean;closing:boolean;charge:number;finalPairs:boolean;running:boolean;grace:number;relay:number;bloom:number;encore:number;skill:number;skillLabel:string};
export function rushRail(c:C,art:Art,id:CatId,r:Tray,rush:Rush,elapsed:number,combo:number,
  {railY,still,closing,charge,finalPairs,running,grace,relay,bloom,encore,skill,skillLabel}:RailOptions){
  const shield=rush.guard==='ready';
  const left=rush.until-elapsed,hot=left>0&&!closing,x=r.x+r.w/2;
  const pulse=still?0:Math.sin(elapsed/130);
  c.save();
  if(hot||combo>=8){
    cut(c,{x:r.x-12,y:r.y-12,w:r.w+24,h:r.h+24},10);
    c.strokeStyle=hot?'#ffd067':'#ffe392';c.lineWidth=hot?3+pulse:1.5;c.stroke();
    for(const side of [-1,1]){
      const u=still?.5:(elapsed%1650)/1650;
      glint(c,x+side*(r.w/2+12),r.y+r.h*(side>0?u:1-u),hot?8:4);
    }
  }
  // A return strike lights each side of the wooden rim in succession.
  // Stay outside the clickable cards even on the shortest screens.
  if(encore>=0&&encore<650){
    for(const side of [-1,1]){
      const u=still?.45:(encore-(side>0?115:0))/535;
      if(u<=0||u>=1)continue;
      c.save();
      const cx=x+side*(r.w/2+12),cy=r.y+r.h*(side<0?1-u:u);
      const bright=Math.sin(Math.PI*u);
      c.globalAlpha*=bright;
      c.strokeStyle=side<0?'#fff7b8':'#92ffda';c.lineWidth=3;
      const len=Math.min(38,r.h*Math.min(u,1-u));
      c.beginPath();c.moveTo(cx,cy);c.lineTo(cx,cy-side*len);c.stroke();
      halo(c,cx,cy,23);glint(c,cx,cy,10);c.restore();
    }
  }
  if(railY){
    c.translate(x,railY);
    const extra=skill?28:0;
    const panel={x:-105-extra,y:-17,w:210+2*extra,h:35};
    cut(c,panel,9);
    const ink=c.createLinearGradient(0,-17,0,18);
    ink.addColorStop(0,hot?'#cf542a':shield?'#277e92':grace?'#35746e':'#525362');ink.addColorStop(1,hot?'#86263a':shield?'#143f62':grace?'#153d48':'#192538');
    c.fillStyle=ink;c.fill();c.lineWidth=1.6;c.strokeStyle=hot?'#ffe795':'#bc9765';c.stroke();
    if(shield){
      c.beginPath();c.moveTo(-85,12);c.quadraticCurveTo(-97,6,-96,-8);c.lineTo(-85,-12);c.lineTo(-74,-8);c.quadraticCurveTo(-73,6,-85,12);
      c.strokeStyle='#b9f4ff';c.stroke();paw(c,-85,-1,8);
      text(c,'护连爪',-35,0,14,'#fff3c8','center',750);
      text(c,combo?'守住 '+combo+' 连':'等你出手',47,0,13,'#b9f4ff','center',700);c.restore();return;
    }
    if(!running&&(hot||combo>=5)){
      const drew=actionCat(c,art,id,{x:-116-extra,y:-22,w:50,h:40},still?.5:(elapsed%1100)/1100,still);
      if(!drew)catFace(c,art,id,{x:-103-extra,y:-15,w:31,h:31});
    }else paw(c,-86-extra,0,10);
    const rest=finalPairs?'最后几对':rush.total?'已帮消 '+rush.total+' 对':'猫咪歇会儿';
    const waiting=rush.primed&&rush.steps<(rush.need??5);
    const label=grace?'补扑机会':hot?(encore<650?'再扑命中':waiting?(left<=2000?'即将出招':rush.rounds===2?'再扑就绪':'必杀就绪'):(skills[id]??'猫猫暴走')+' ×2'):
      closing?rest:skill||rush.charge?(rush.rounds?'再扑 ':'暴走 ')+rush.charge+'/'+charge:'攒满暴走';
    const rhythm=grace?'还差 1 对':hot?(Math.ceil(left/1000)+'秒'+(combo?' · '+combo+'连':'')):
      combo?combo+' 连击':closing?'交给你啦':skill&&!rush.rounds&&skill>2?'三连蓄力':'揭牌加速';
    const high=bloom>=0&&bloom<760&&!grace;
    const cx=58+extra,cy=closing||skill?0:-4;
    if(high){
      cut(c,{x:cx-37,y:cy-11,w:74,h:22},6);
      c.fillStyle=combo>=20&&combo<30?'#14766d':'#a63c20';c.fill();
      c.lineWidth=1.2;c.strokeStyle='#ffe492';c.stroke();
    }
    if(skill){
      text(c,label,-59,-4,13,'#ffdf97','center',750);
      text(c,skillLabel,17,-4,12,'#98ffe0','center',750);
    }else if(relay&&!hot&&!finalPairs)text(c,(relay===1?'接力':'接力'+relay)+'  +'+relayBonus(relay),-29,cy,13,'#98ffe0','center',750);
    else text(c,label,-29,cy,13,'#fff3c8','center',750);
    if(high&&!hot){
      const scale=still||bloom>=340?1:1+.12*Math.sin(Math.PI*bloom/340);
      c.save();c.translate(cx,cy);c.scale(scale,scale);
      text(c,rhythm,0,0,17,'#fffce4','center',750);
      c.restore();
    }else text(c,rhythm,cx,cy,13,high?'#fffce4':'#ffdc90','center',700);
  }else c.translate(x,r.y-(r.tight?11:17));
  const width=railY?156:r.w*.7;
  if(grace){
    c.fillStyle='#102c38';c.fillRect(-width/2,7,width,4);
    c.fillStyle='#9ef8cf';c.fillRect(-width/2,7,width*grace/EXTRA_POUNCE_MS,4);
    c.restore();return;
  }
  if(!closing){
    if(skill){
      const w=railY?64:width/2-6;
      meter(c,railY?-59:-w/2-6,w,charge,rush.charge,'#ffbb48');
      meter(c,railY?17:w/2+6,w,skill,(rush.skill??0)+((rush.petals??0)%2)*.5,'#83ffda');
    }else if(hot)meter(c,0,width,10,left*10/RUSH_START_MS,'#fff4aa');
    else meter(c,0,width,charge,rush.charge,'#ffbb48');
  }
  c.restore();
}

function meter(c:C,center:number,width:number,slots:number,count:number,ink:string){
  const step=width/slots,w=step-(step<6?1:2);
  for(let i=0;i<slots;i++){
    const x=center-width/2+i*step;
    c.fillStyle='#231c29';c.fillRect(x,7,w,4);
    if(i<count){c.fillStyle=ink;c.fillRect(x,7,w*Math.min(1,count-i),4);}
  }
}

// A short paper snap confined to the disappearing card. Never owns a hit area.
export function snap(c:C,art:Art,id:CatId,x:number,y:number,s:number,t:number,side:number){
  if(t>=1)return;
  c.save();c.translate(x+side*s*.14*t,y-s*.17*Math.sin(t*Math.PI));
  c.rotate(side*.36*t);c.globalAlpha*=1-t*t;
  const k=s*.91*(1-t*t);
  const w=k*(1+.12*Math.sin(t*6)),h=k*(1-.22*Math.sin(t*6));
  cut(c,{x:-w/2,y:-h/2,w,h},Math.min(5,k*.15));
  c.fillStyle='#fff1cb';c.fill();c.strokeStyle='#fbb752';c.lineWidth=2;c.stroke();
  catFace(c,art,id,{x:-k/2,y:-k/2,w:k,h:k});
  c.restore();
}
export function pawStrike(c:C,x:number,y:number,size:number,t:number){
  if(t>=1)return;
  c.save();c.globalAlpha*=1-t*t;
  c.translate(x,y-size*.28*t);c.rotate(-.25);
  halo(c,0,0,size*.72,'#ffbf32');
  c.fillStyle='#9d3920';c.beginPath();c.arc(0,0,size*.31,0,Math.PI*2);c.fill();
  paw(c,0,0,size*(.29+.08*Math.sin(t*5)));c.restore();
}
