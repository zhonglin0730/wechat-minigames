import type {Board,Puzzle} from '../core/types.ts';
import {glint,halo} from './room-life.ts';
import {isFastened} from '../core/board.ts';
import {cut,disc,material,text} from './paint.ts';
import type {Art} from './types.ts';

export const puzzleNames={yarn:'解毛线',bag:'躲猫猫',sleep:'叫醒小猫',relay:'两把钥匙'};
const labels={knot:'线团',end:'线头',bag:'纸袋',moon:'睡着了',note:'音符',first:'钥匙一',second:'钥匙二',lock:'小锁'};
type Mark=keyof typeof labels;
export interface Badge {kind:Mark;name:string;group:number;locked:boolean}

// Single source of display state. Match history and saved counters aren't needed.
export function describePuzzle(board:Board,p:Puzzle){
  const {groups,kind}=p,marks=new Map<number,Badge>();
  const mark=(slot:number,type:Mark,group:number,locked=false)=>{
    if(board.cells[slot]!==null)marks.set(slot,{kind:type,name:labels[type],group,locked});
  };
  let total=groups.length,left=0,unit='',help='',notice='';
  if(kind==='bag'){
    groups.forEach(([i],j)=>mark(i,'bag',j));
    left=marks.size;unit='纸袋';help='点纸袋看一眼，再连同款猫';notice='纸袋都找到了';
  }else if(kind==='relay'){
    const [[second,first],...locks]=groups;
    const waiting=isFastened(board,groups[0]);
    if(waiting)mark(first,'first',0);
    for(const g of locks)if(isFastened(board,g))mark(g[0],'lock',0,true);
    if(waiting||marks.size)mark(second,'second',0,waiting);
    left=waiting?2:marks.size?1:0;total=2;unit='钥匙';
    help=waiting?'先消钥匙 1，解开钥匙 2':'消掉钥匙 2，打开剩下的小锁';
    notice=left?'第二把钥匙解开了':'小锁全开了';
  }else{
    const yarn=kind==='yarn';
    groups.forEach((group,j)=>{
      if(!isFastened(board,group))return;
      left++;
      mark(group[0],yarn?'knot':'moon',j,true);
      for(const i of group.slice(1))mark(i,yarn?'end':'note',j);
    });
    unit=yarn?'线团':'唤醒';
    help=yarn?'消掉同色的两个线头，解开线团':'消掉身边任一音符，叫醒小猫';
    if(yarn&&left===1&&marks.size===2)help='再消一个线头，解开线团';
    notice=yarn?'线团解开了':'小猫醒啦';
  }
  return {marks,title:puzzleNames[kind],count:unit+' '+(total-left)+'/'+total,help:left?help:undefined,notice};
}

const cream='#fff1c5',gold='#ffd470';

export function hideInBag(c:CanvasRenderingContext2D,art:Art,x:number,y:number,s:number,covered:boolean){
  c.save();c.translate(x,y);c.scale(s/48,s/48);
  const r={x:2,y:2,w:44,h:44};
  cut(c,{...r,y:4},4);c.fillStyle='#7c4526';c.fill();
  cut(c,r,4);c.fillStyle='#e5a865';c.fill();c.strokeStyle='#93532d';c.lineWidth=1.7;c.stroke();c.clip();
  c.fillStyle='#bd703b';c.fillRect(2,2,44,10);c.fillRect(2,3,5,43);
  c.beginPath();c.moveTo(7,39);c.lineTo(46,39);c.lineTo(42,46);c.lineTo(2,46);c.closePath();
  c.fillStyle='#c87d46';c.fill();
  c.fillStyle='#fdd48c';c.fillRect(2,3,44,7);c.fillRect(7,12,1.5,26);c.fillRect(2,40,44,1);
  c.strokeStyle='#905027';c.lineWidth=1;c.setLineDash([2,2]);c.beginPath();c.moveTo(3,7);c.lineTo(45,7);c.stroke();
  c.fillStyle='#b05536';c.fillRect(19,2,11,12);c.fillStyle='#ef8a4e';c.fillRect(20,2,9,11);
  c.translate(25,26);c.rotate(-.2);
  for(const [a,b,d] of [[0,4,5],[-8,-1,2.3],[-3,-6,2.5],[3,-6,2.5],[8,-1,2.3],[-3,6,3.2],[3,6,3.2]])disc(c,a,b,d,'#894224');
  c.rotate(.2);c.translate(-25,-26);material(c,art,r,6,.22);
  if(covered){c.fillStyle='#49322470';c.fillRect(0,0,48,48);}
  c.restore();
}

export function badge(c:CanvasRenderingContext2D,b:Badge,x:number,y:number,s:number,focus:boolean){
  c.save();c.translate(x,y);c.scale(s/48,s/48);c.lineCap='round';c.lineJoin='round';
  const {kind:k,locked,group}=b;
  const yarn=k==='knot'||k==='end',sleep=k==='note'||k==='moon';
  const ink=yarn?(group?'#0e7169':'#b8382e'):sleep?'#314888':locked?'#483343':'#904816';
  if(locked||focus){
    cut(c,{x:2,y:2,w:44,h:43},4);c.strokeStyle=ink;c.lineWidth=3;c.stroke();
    c.strokeStyle=focus?gold:cream;c.lineWidth=focus?2.3:1;c.stroke();
  }
  if(k==='knot'){
    for(const [color,d] of [[ink,4],[cream,1]] as const){
      c.strokeStyle=color;c.lineWidth=d;c.beginPath();c.moveTo(3,34);c.lineTo(38,37);c.lineTo(39,3);c.stroke();
    }
  }
  c.translate(35,34);
  if(s<=46)c.scale(1.08,1.08);
  if(k==='first'||k==='second'||k==='lock')c.scale(1.12,1.12);
  disc(c,0,1,10.4,'#643323');disc(c,0,0,10.4,cream);disc(c,0,0,9.2,ink);
  c.strokeStyle=cream;c.lineWidth=1.6;
  if(yarn){
    if(k==='end'){
      if(group)c.rotate(-1.57);
      c.beginPath();c.moveTo(-6,4);c.bezierCurveTo(7,1,3,-8,-2,-5);
      c.bezierCurveTo(-8,-1,3,4,6,1);c.stroke();
    }else{
      for(let a=-3;a<=3;a+=3){
        c.beginPath();c.moveTo(-5,a-1);c.quadraticCurveTo(0,a+3,5,a-1);c.stroke();
      }
      c.rotate(-.9);c.beginPath();c.moveTo(-5,-3);c.quadraticCurveTo(0,-1,5,-3);c.stroke();
    }
  }else if(k==='moon'){
    disc(c,-1,0,6,gold);disc(c,2,-2,5,ink);text(c,'z',3,-2,9,cream,'center',800);
  }else if(k==='note'){
    disc(c,-2,3,3,cream);c.beginPath();c.moveTo(0,3);c.lineTo(0,-6);c.lineTo(5,-3);c.stroke();
  }else if(k==='lock'){
    c.beginPath();c.arc(0,-2,3.5,Math.PI,2*Math.PI);c.lineTo(3.5,0);c.stroke();
    c.fillStyle=gold;c.fillRect(-5,-1,10,7);disc(c,0,2,1.3,ink);
  }else{
    c.save();c.translate(-3.5,0);c.rotate(.36);
    disc(c,0,-3,2.25,ink);c.stroke();c.beginPath();c.moveTo(0,-.5);c.lineTo(0,5);c.lineTo(2.1,5);
    c.moveTo(0,2.5);c.lineTo(1.4,2.5);c.stroke();c.restore();
    text(c,k==='first'?'1':'2',3.2,.9,13,gold,'center',800);
  }
  c.restore();
}

// Stay on the rim of the released tile. Its face is playable from the first frame.
export function releaseBadge(c:CanvasRenderingContext2D,kind:Puzzle['kind'],x:number,y:number,s:number,t:number){
  if(t<0||t>=1)return;
  const a=4*t*(1-t);
  c.save();c.translate(x+s*.78,y+s*.75);c.scale(s/48,s/48);c.globalAlpha*=1-t*t;
  halo(c,0,0,15+6*a,'#ffcc58');
  if(kind==='yarn'){
    c.strokeStyle=cream;c.lineWidth=2;c.lineCap='round';c.beginPath();
    c.moveTo(-33*(1-t),-2);c.quadraticCurveTo(-16,10*a,1,0);c.quadraticCurveTo(9*a,-13,2,-33*(1-t));c.stroke();
  }else if(kind==='sleep'){
    text(c,'Z',-2+t*5,-22*t,12-3*t,cream,'center',800);
    glint(c,-6-7*t,-9*t,4*a);
  }else{
    c.rotate(-.75*a);c.strokeStyle=gold;c.lineWidth=2;c.beginPath();
    c.arc(1+3*a,-2-5*a,4,Math.PI,2*Math.PI);c.stroke();c.fillStyle=gold;c.fillRect(-5,-2,11,8);
  }
  glint(c,1,0,4+5*a);c.restore();
}
