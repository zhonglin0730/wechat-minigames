import type {Cast,SceneImage} from './types.ts';
import {catFace,disc,text} from './paint.ts';
import {catNames} from '../copy.ts';
import {handCount} from '../core/tempo.ts';
import {eveningGoal,eveningProgress,eveningLimit,guestList,lampCorner,moonOrder,sides} from '../core/evenings.ts';
import type {RunState} from '../core/types.ts';

type C=CanvasRenderingContext2D;
const gold='#ffde88';
export const eveningWon=['四盏灯都亮了','枫叶收好啦','月下找到你了','八猫到齐啦'];
const shortWon=['三盏灯都亮了','拾到三片枫叶','月下双影','四位客人到啦'];
export const eveningWin=(k:number,s:RunState)=>(s.shortVisit?shortWon:eveningWon)[k];
export function eveningHint(k:number,s:RunState){
  const t=eveningProgress(k,s);
  const hands=handCount(s),left=eveningLimit(k,s)-hands;
  if(t===eveningGoal(k,s))return eveningWin(k,s)+(s.continued?' · 继续清盘':' · 清盘冲三星');
  if(k===0)return '连续拐弯点灯 · 这手带上'+sides[lampCorner(t,s)]+'区的牌';
  if(k===1)return s.leaves?'配对带枫叶的牌 · 别漏接':'揭开下层，连续接住'+(s.shortVisit?'三':'四')+'次枫叶';
  if(k===2){
    const id=moonOrder(s)[t];
    if(left<=0||!s.board.cells.includes(id))return '月影散了 · 仍可清盘过关';
    return (hands>t?'找月光里的'+catNames[id]:'看月亮里的猫耳朵，找同款')+' · 余 '+left+' 手';
  }
  if(left<=0)return (s.shortVisit?'来了 ':'已到家 ')+t+' 只 · 继续清盘';
  const missing=guestList(s).filter(id=>!((s.evening??0)&1<<id));
  return (missing.length<=3?'还差'+missing.map(id=>catNames[id]).join('、'):s.shortVisit?'亲手连齐上方四种猫':'亲手连齐八种猫')+' · 余 '+left+' 手';
}
export function eveningBackdrop(c:C,img:SceneImage,k:number,w:number,h:number,result:boolean){
  const sw=img.width/2,sh=img.height/2;
  const scale=Math.max(w/(sw-6),h/(sh-6)),cw=w/scale,ch=h/scale;
  const x=(sw-cw)*([.45,.54,.92,.5][k]),y=(sh-ch)*.4;
  c.drawImage(img,k%2*sw+x,Math.floor(k/2)*sh+y,cw,ch,0,0,w,h);
  const ink=c.createLinearGradient(0,0,0,h);
  ink.addColorStop(0,'#081323ed');ink.addColorStop(.12,'#15132499');
  ink.addColorStop(.3,'#24182928');ink.addColorStop(.5,result?'#27112430':'#27112455');
  ink.addColorStop(.78,result?'#131421d9':'#24192965');ink.addColorStop(.92,'#101927cd');ink.addColorStop(1,'#101827ef');
  c.fillStyle=ink;c.fillRect(0,0,w,h);
}
export function maple(c:C,x:number,y:number,r:number,lit=true){
  c.save();c.translate(x,y);c.scale(r/10,r/10);c.rotate(.48);
  c.beginPath();c.moveTo(-1,5);
  for(const [u,v] of [[-9,4],[-7,2],[-10,-3],[-5,-2],[-6,-7],[-2,-5],[0,-11],[3,-5],[6,-7],[5,-2],[10,-3],[7,2],[8,4],[1,5],[0,10],[-1,5]])c.lineTo(u,v);
  c.lineJoin='round';c.lineWidth=1.5;c.strokeStyle=lit?'#ffe4a1':'#c79765';c.stroke();
  c.fillStyle=lit?'#d94620':'#4f3330';c.fill();
  c.beginPath();c.moveTo(0,7);c.lineTo(0,-6);c.stroke();c.restore();
}
function lantern(c:C,x:number,y:number,lit:boolean){
  c.save();c.translate(x,y);
  if(lit){c.shadowColor='#ffac44';c.shadowBlur=8;}
  c.fillStyle=lit?'#ff7735':'#522a32';c.strokeStyle=lit?'#ffeb92':'#d49c63';c.lineWidth=1.3;
  c.beginPath();c.ellipse(0,0,8,7,0,0,Math.PI*2);c.fill();c.stroke();
  c.beginPath();c.ellipse(0,0,4,7,0,0,Math.PI*2);c.stroke();
  c.fillStyle=lit?'#fff1ad':'#d49c63';c.fillRect(-3,-8,6,2);c.fillRect(-3,6,6,2);c.fillRect(-1,8,2,3);c.restore();
}
export function eveningMeter(c:C,art:Cast,k:number,s:RunState,x:number,y:number,small:boolean,still:boolean,age:number){
  const t=eveningProgress(k,s),goal=eveningGoal(k,s);
  c.save();c.translate(x,y);
  if(small)c.scale(.78,.78);
  if(!still&&t&&age<480){
    const pop=1+.09*Math.sin(Math.min(1,age/480)*Math.PI);
    c.scale(pop,pop);
  }
  if(k===0)for(let i=0;i<goal;i++)lantern(c,(i-(goal-1)/2)*21,0,i<t);
  if(k===1)for(let i=0;i<goal;i++)maple(c,(i-(goal-1)/2)*22,0,10,i<t);
  if(k===2){
    const cats=moonOrder(s);
    if(t<goal){
      const id=cats[t];
      disc(c,-19,0,13,'#ffe8ac');
      c.save();c.beginPath();c.arc(-19,0,11,0,Math.PI*2);c.clip();
      catFace(c,art,id,{x:-39,y:-9,w:40,h:40});c.restore();
    }
    if(t===goal)cats.forEach((id,i)=>catFace(c,art,id,{x:(i-(goal-1)/2)*24-11,y:-11,w:22,h:22}));
    else text(c,t+'/'+goal,15,0,13,gold,'center',700);
  }
  if(k===3)for(const id of guestList(s)){
    const size=s.shortVisit?21:16;
    const x=(id-(goal-1)/2)*(size+2),lit=(s.evening??0)&1<<id;
    disc(c,x,0,size/2+.8,lit?gold:'#907e79');
    c.globalAlpha=lit?1:.74;
    catFace(c,art,id,{x:x-size/2,y:-size/2,w:size,h:size});c.globalAlpha=1;
    if(lit)disc(c,x,size/2,1.9,gold);
  }
  c.restore();
}
