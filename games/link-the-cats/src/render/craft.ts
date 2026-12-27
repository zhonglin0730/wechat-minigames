import {isExposed,tileCount} from '../core/board.ts';
import {completed,CRAFT_SCORE,leftWindow,starMark} from '../core/craft.ts';
import type {RunState} from '../core/types.ts';
import {catFace,text} from './paint.ts';
import {halo,glint} from './room-life.ts';
import {charm} from './travel.ts';
import type {Art} from './types.ts';

type C=CanvasRenderingContext2D;
export const craftNames=['','推开双窗','折纸花','绕线球','接露水','回甘茶','连成星座'];
export const craftWins=['','两扇窗都亮啦','纸花折好啦','线球绕好啦','吊兰喝饱啦','回甘茶泡好啦','星座点亮啦'];

// Only describe what the highlighted pair actually does. The next tile may
// change when the player picks a different pair.
export function craftTip(k:number,marks:number,next:NonNullable<RunState['craft']>,names:readonly string[]){
  const gained=next.marks&~marks;
  if(k===1&&gained)return '连这对，左右两边都会翻开';
  if(k===2&&gained)return gained===1?'直连这对，折出第一瓣':gained===2?'转一个弯，折出第二瓣':'转两个弯，折好纸花';
  if(k===3&&gained)return gained===3?'跨层又绕外圈，一手绕好线球':gained===1?'连这对，跨层穿线':'沿外圈绕过去，收好线';
  if(k===4&&gained)return '连水滴猫，揭牌浇吊兰';
  if(k===4&&next.dew?.length)return '连这对，翻出带水滴的猫';
  if(k===5){
    if(gained)return '连回第一种猫，泡好回甘茶';
    if(next.tea?.length===2)return '换种猫，下一对连回'+names[next.tea[0]];
    if(next.tea?.length)return '先连一对'+names[next.tea[0]]+'，再换种猫';
  }
  if(k===6&&gained)return '连这对，点亮'+(gained===1?'横星':gained===2?'竖星':'斜星');
  return '先连虚线这对，腾出空位';
}

export function craftHint(k:number,s:RunState,names:readonly string[]){
  const m=s.craft?.marks??0;
  const {board}=s;
  if(!k||completed(k,m)||tileCount(board)<=10)return '';
  if(k===1||k===4){
    let sides=0;
    for(let i=0;i<board.cells.length&&sides!==3;i++){
      if(board.cells[i]!==null&&!isExposed(board,i))sides|=leftWindow(board,i)?1:2;
    }
    if(!sides)return '';
    if(k===1&&sides!==3)return (sides===1?'右':'左')+'边已揭完，接着清盘';
  }
  switch(k){
    case 1:return (m?'再试一次，':'')+'一手同时揭开左右两边的牌';
    case 2:return m===3?'最后一折，连一对转两弯的猫':m?'第二折，让连线转一个弯':'先直连，再转一弯，最后转两弯';
    case 3:return m===1?'再绕棋盘外边连一对':m?'再连一对不同层的猫':'跨层穿线，绕外圈收线，各一次';
    case 4:return s.craft?.dew?.length?'下一手连水滴猫，再揭一层':'先揭开盖牌，给新露出的猫添水滴';
    case 5:{
      const q=s.craft?.tea;
      return q?.length===2?'再连一对'+names[q[0]]+'，泡出回甘':q?.length?'换种猫，再连回'+names[q[0]]:'连三对，中间换种猫，最后连回第一种';
    }
    case 6:{
      // Buried pairs still count. A temporary blocker only postpones a star.
      const {cells,layout}=board;
      let spans=0;
      for(let a=0;a<cells.length&&spans!==7;a++){
        if(cells[a]===null)continue;
        for(let b=0;b<a;b++)if(cells[a]===cells[b])spans|=starMark(layout![a],layout![b]);
      }
      const left=spans&~m;
      if(!left)return '暂时连不出新星，接着清盘';
      return left===7?'横、竖、斜各连一次，跨度至少 3 格':
        (left&1)?'横星 · 左右隔至少 3 格，上下不到 3 格':(left&2)?'竖星 · 上下隔至少 3 格，左右不到 3 格':'斜星 · 横竖都相距至少 3 格';
    }
  }
  return '';
}

export function dewDrop(c:C,x:number,y:number,full=true){
  c.save();c.translate(x,y);
  c.beginPath();c.moveTo(0,-8);c.bezierCurveTo(-1,-5,-6,0,-6,2);c.arc(0,2,6,Math.PI,0,true);
  c.bezierCurveTo(6,0,1,-5,0,-8);
  c.fillStyle=full?'#238baa':'#243a4b';c.fill();
  c.strokeStyle=full?'#c3fdff':'#8c9eb3';c.lineWidth=1.5;c.stroke();
  if(full){
    c.beginPath();c.arc(-1,1,2.6,Math.PI*.65,Math.PI*1.12);c.strokeStyle='#fff';c.stroke();
  }
  c.restore();
}

const gold='#ffe19b',muted='#96aabd';
export function craftMeter(c:C,art:Art,k:number,s:RunState,x:number,y:number,age:number,tight=false){
  const m=s.craft?.marks??0,done=completed(k,m);
  const t=age<700?Math.sin(age/700*Math.PI):0;
  c.save();c.translate(x,y);
  if(t)halo(c,0,0,24*t+9);
  if(done){
    charm(c,art,k-1,-22,0,tight?16:22+3*t,true);
    text(c,'+'+CRAFT_SCORE,11,0,14,gold,'center',750);
    glint(c,36,-3,4+4*t);
    c.restore();return;
  }
  if(tight&&k!==3)c.scale(.8,.8);
  if(k===1){
    for(const i of [0,1]){
      const lit=m>i,x=i?4:-22;
      if(lit)halo(c,x+9,0,17);
      c.fillStyle=lit?'#ffc564':'#36475b';c.strokeStyle=lit?gold:muted;c.lineWidth=1.4;
      c.fillRect(x,-8,18,16);c.strokeRect(x,-8,18,16);
      c.beginPath();c.moveTo(x+9,-8);c.lineTo(x+9,8);c.moveTo(x,-1);c.lineTo(x+18,-1);c.stroke();
    }
  }else if(k===2||k===6){
    c.lineWidth=2;c.lineCap='round';c.lineJoin='round';
    for(let i=0;i<3;i++){
      const lit=m&(1<<i),x=(i-1)*24;
      c.save();c.translate(x,0);
      if(lit)halo(c,0,0,14);
      c.strokeStyle=lit?gold:muted;
      c.beginPath();
      if(k===2){
        c.moveTo(-7,i?-5:0);
        if(i===2){c.lineTo(0,-5);c.lineTo(0,5);}
        if(i===1)c.lineTo(-7,5);
        c.lineTo(7,i?5:0);c.stroke();
      }else{
        c.rotate(i===1?Math.PI/2:i===2?-Math.PI/4:0);
        c.moveTo(-6,0);c.lineTo(6,0);c.stroke();
        for(const j of [-6,6]){
          if(lit)glint(c,j,0,5);
          else{c.fillStyle=muted;c.beginPath();c.arc(j,0,2.6,0,Math.PI*2);c.fill();}
        }
      }
      c.restore();
    }
  }else if(k===3){
    for(let i=0;i<2;i++){
      const lit=m&(1<<i),x=i*40-20;
      if(lit){c.beginPath();c.ellipse(x,0,18,10,0,0,Math.PI*2);c.fillStyle='#864034';c.fill();c.strokeStyle=gold;c.stroke();}
      text(c,i?'绕外':'跨层',x,0,12,lit?gold:muted,'center',700);
    }
  }else if(k===4){
    for(let i=0;i<2;i++)dewDrop(c,i*22-11,0,m>i);
  }else{
    const q=s.craft?.tea??[];
    for(let i=0;i<3;i++){
      const x=24*(i-1),id=i===2?q[0]:q[i];
      c.fillStyle=i<q.length?'#ffecb9':'#293e50';c.beginPath();c.arc(x,0,10,0,Math.PI*2);c.fill();
      if(id!==undefined){
        c.save();if(i===2)c.globalAlpha=.58;
        catFace(c,art,id,{x:x-9,y:-9,w:18,h:18});c.restore();
      }else{
        c.fillStyle=i===1?'#8cd9c4':'#efb682';
        c.beginPath();c.moveTo(x-8,-3);c.quadraticCurveTo(x,13,x+8,-3);c.fill();
        c.beginPath();c.ellipse(x,-3,8,2.6,0,0,2*Math.PI);c.fill();
        c.fillStyle='#723c2a';c.beginPath();c.ellipse(x,-3,6,1.5,0,0,2*Math.PI);c.fill();
        c.fillStyle=gold;c.fillRect(x-3,5,6,1.5);
      }
    }
  }
  c.restore();
}

export function craftToast(k:number,withScore=false){
  return craftWins[k]+(withScore?'  +'+CRAFT_SCORE:'');
}
