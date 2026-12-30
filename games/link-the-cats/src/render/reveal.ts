import { cut, star } from './paint.ts';
import type { Board,StageGoal } from '../core/types.ts';
import type { Rect } from './types.ts';

export const revealDuration = 740;

// Half-cell offsets mean each quarter is either completely covered or open.
// Prefer the usual upper right. A completely buried seal stays hidden.
export function sealCorner(board:Board,index:number){
  const layout=board.layout!,p=layout[index];
  for(const [x,y] of [[1,0],[0,0],[1,1],[0,1]]){
    const cx=p.x+(x?0.25:-0.25),cy=p.y+(y?0.25:-0.25);
    if(!layout.some((q,i)=>q.z>p.z&&board.cells[i]!==null&&
      Math.abs(q.x-cx)<.5&&Math.abs(q.y-cy)<.5))return {x,y};
  }
}

export function paperEdge(ctx:CanvasRenderingContext2D, rect:Rect, opacity:number, covered=false) {
  ctx.save();
  ctx.globalAlpha=opacity;
  ctx.strokeStyle=covered?'#f3ce8b':'#ffebaf';
  ctx.lineWidth=covered?1.5:2.4;
  if(covered)ctx.setLineDash([3,2]);
  cut(ctx,{x:rect.x+2,y:rect.y+2,w:rect.w-4,h:rect.h-4},4);
  if(covered){
    ctx.strokeStyle='#73380e';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='#ffdc82';ctx.lineWidth=1.5;
  }
  ctx.stroke();ctx.restore();
}

export function tileFocus(ctx:CanvasRenderingContext2D,rect:Rect,target:boolean,matching:boolean) {
  ctx.save();
  cut(ctx,{x:rect.x+2,y:rect.y+2,w:rect.w-4,h:rect.h-4},4);
  ctx.fillStyle=!target?'#17182a50':matching?'#a2ffe822':'#ffd77a32';ctx.fill();
  if(target){
    ctx.strokeStyle=matching?'#064c4a':'#684517';ctx.lineWidth=4.4;ctx.stroke();
    ctx.strokeStyle=matching?'#7dffdb':'#ffce51';ctx.lineWidth=2.5;ctx.stroke();
  }
  ctx.restore();
}

// 卡边的小箭头表示上方挡牌，不与配对用的金框或猫咪的蓝色爪印混用。
export function coverArrow(ctx:CanvasRenderingContext2D,rect:Rect){
  ctx.save();
  const {x,y,w}=rect;
  cut(ctx,{x:x+2,y:y+1,w:w-4,h:w-4},5);
  ctx.strokeStyle='#813522';ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle='#ff995c';ctx.lineWidth=2;ctx.stroke();
  ctx.translate(x+w/2,y+w-7);
  cut(ctx,{x:-10,y:-9,w:20,h:15},4);
  ctx.fillStyle='#983a1d';ctx.fill();
  ctx.strokeStyle='#ffe1a7';ctx.lineWidth=1.3;ctx.stroke();
  ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=2.3;
  ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(0,-5);ctx.lineTo(4,0);
  ctx.moveTo(0,-5);ctx.lineTo(0,2);ctx.stroke();
  ctx.restore();
}

export function bellSeal(ctx:CanvasRenderingContext2D,x:number,y:number) {
  ctx.save();ctx.translate(x,y);
  cut(ctx,{x:0,y:0,w:15,h:15},3);
  ctx.fillStyle='#573c28';ctx.fill();
  ctx.strokeStyle='#ffebaf';ctx.lineWidth=1.35;ctx.stroke();
  ctx.fillStyle='#f9ce73';
  ctx.beginPath();ctx.moveTo(3,10);ctx.lineTo(4,7);
  ctx.quadraticCurveTo(4,3,7.5,3);ctx.quadraticCurveTo(11,3,11,7);
  ctx.lineTo(12,10);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.arc(7.5,11.5,1.05,0,2*Math.PI);ctx.fill();
  ctx.restore();
}

export function goalSeal(ctx:CanvasRenderingContext2D,x:number,y:number,kind:StageGoal['kind'],covered:boolean,theme?:StageGoal['theme'],part=0) {
  ctx.save();ctx.translate(x-2,y);ctx.scale(1.14,1.14);ctx.globalAlpha=covered ? .96 : 1;
  cut(ctx,{x:0,y:0,w:15,h:15},3);
  ctx.fillStyle=theme==='rescue'?'#b12f27':theme==='nap'?'#35355e':kind==='reveal'?'#794751':kind==='collect'?'#294f4e':'#3c435c';ctx.fill();
  ctx.strokeStyle='#ffebaf';ctx.lineWidth=1.35;ctx.stroke();
  ctx.fillStyle='#ffeab7';
  if(theme==='rescue'){
    ctx.beginPath();ctx.moveTo(2,3);ctx.lineTo(13,10);ctx.lineTo(13,3);ctx.lineTo(2,10);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#ffeab7';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(4,13);ctx.lineTo(7.5,6);ctx.lineTo(11,13);ctx.stroke();
  }else if(theme==='nap'){
    ctx.beginPath();ctx.arc(7.6,7.6,5.2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#35355e';ctx.beginPath();ctx.arc(10,5.8,4.4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff6d0';ctx.fillRect(9.3,4,1.5,4);ctx.fillRect(8,5.3,4,1.5);
  }else if(theme==='lamp'){
    if(part===0){
      ctx.beginPath();ctx.moveTo(5,4);ctx.lineTo(10,4);ctx.lineTo(12,10);ctx.lineTo(3,10);ctx.closePath();ctx.fill();
    }else if(part===1){ctx.fillRect(6.5,3,2,9);ctx.fillRect(5,3,5,1.5);}
    else {ctx.beginPath();ctx.ellipse(7.5,9,5,2,0,0,Math.PI*2);ctx.fill();ctx.fillRect(6.5,5,2,4);}
  }else if(kind==='reveal'){
    ctx.beginPath();ctx.arc(7.5,7.5,4.8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#794751';
    for(const a of [5.5,8.5])for(const b of [5.5,8.5])ctx.fillRect(a,b,1,1);
  }else if(kind==='collect'){
    cut(ctx,{x:4,y:3,w:7,h:9},1);ctx.fill();ctx.fillStyle='#294f4e';
    ctx.fillRect(5.5,6,4,1);ctx.fillRect(5.5,8.5,3,1);
  }else star(ctx,7.5,7.5,5,true);
  ctx.restore();
}
