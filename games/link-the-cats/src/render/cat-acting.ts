import {legalPairs} from '../core/board.ts';
import type {ActionResult,Board,CatId,RunState,StageDefinition} from '../core/types.ts';
import type {Rect} from './types.ts';
import {bellSeal,goalSeal} from './reveal.ts';
import {glint} from './room-life.ts';

type Brush=CanvasRenderingContext2D;

export const catActs=['每连击三次就扑向金线','等一会儿，会抬头帮你找猫','揭开猫牌时会悄悄探头','绕外圈连上时会伸爪击掌','连着两次没连通就翻个肚皮','连得快时会追着线跑','找到藏品时会叼来宝贝','过关时会扑进你怀里'];
const duration=[770,1580,1080,1040,1350,820,1450,1560];
const arc=(t:number)=>4*t*(1-t);
const missed=(result:ActionResult)=>result.kind==='blocked'||result.switchedAfterBlock===true;

export function reactionTrigger(cat:CatId,result:ActionResult,state:RunState,misses:number,gap:number){
  if(cat===4)return missed(result)&&misses>=2;
  if(result.kind!=='matched'&&result.kind!=='tool')return false;
  switch(cat){
    case 0:return result.kind==='matched'&&state.combo>0&&state.combo%3===0;
    case 2:return !!result.revealed?.length;
    case 3:return result.path?.points.some(p=>p.row<0||p.col<0||p.col>=state.board.cols||p.row>=state.board.rows)??false;
    case 5:return result.kind==='matched'&&state.combo>1&&gap<=1550;
    case 6:return !!(result.goalAdvanced||result.bellFound);
    case 7:return state.phase==='won';
    default:return false;
  }
}

function column(board:Board,i:number){
  return ((board.layout?.[i].x??i%board.cols)+.5)/board.cols;
}

// These cues are local to the renderer. They never select, reveal, persist or spend a hint.
export function companionCues(){
  let start=-Infinity,prev=-Infinity,idle=0,misses=0,aim=.5,cat:CatId|undefined;
  function reset(){cat=undefined;start=prev=-Infinity;idle=0;misses=0;}
  function signal(id:CatId,s:RunState,result:ActionResult){
    const now=s.elapsedMs;
    if(missed(result))misses++;
    if(result.kind==='matched'||result.kind==='tool'){
      misses=0;idle=now+9000;
      if(cat===1)cat=undefined;
    }
    const fire=reactionTrigger(id,result,s,misses,now-prev);
    if(result.kind==='matched')prev=now;
    if(!fire||now-start<duration[id]*.7)return;
    misses=0;cat=id;start=now;
    const target=(id===2?result.revealed?.[0]:undefined)??result.b??result.a;
    aim=target===undefined?.5:column(s.board,target);
    if(id===5&&result.a!==undefined)aim=aim<column(s.board,result.a)?0:1;
  }
  function look(s:RunState,id:CatId=1){
    if(!idle){idle=s.elapsedMs+9000;return;}
    if(s.elapsedMs<idle)return;
    idle=s.elapsedMs+14000;
    if(id!==1){cat=id;start=s.elapsedMs;aim=.6;return;}
    const b=s.board,bags=b.puzzle?.kind==='bag'?b.puzzle.groups:undefined;
    const pair=legalPairs(b).find(p=>!bags?.some(([i])=>i===p.a||i===p.b));
    if(pair){
      cat=1;start=s.elapsedMs;aim=(column(b,pair.a)+column(b,pair.b))/2;
    }
  }
  return {reset,signal,look,pose(id:CatId,s:RunState){
    return cat===id&&s.elapsedMs-start<duration[id]?{t:(s.elapsedMs-start)/duration[id],aim}:undefined;
  }};
}

// Draw the alternate illustration around the contact point, without stretching the sprite.
export function actionCat(c:Brush,art:import('./types.ts').Cast,id:CatId,r:Rect,t:number,still:boolean,aim=.65,stage?:StageDefinition){
  const atlas=art.actions;
  if(!atlas||t<0||t>=1)return false;
  const cell=atlas.width/4,a=still?.5:t,beat=still?0:arc(a),side=aim<.32?-1:1;
  let dx=0,dy=0,angle=0,scale=1;
  switch(id){
    case 0:dx=.16*beat;dy=-.26*beat;angle=-.09*beat;break;
    case 1:angle=(aim-.65)*.46*beat;break;
    case 2:dy=.18*(1-beat);angle=.1*beat;break;
    case 3:dy=-.04*beat;angle=-.12*beat;break;
    case 4:angle=beat*.33*Math.sin(a*7.5);dx=-.08*beat;break;
    case 5:dx=(a-.5)*beat*.83;dy=-.13*beat*Math.abs(Math.sin(a*6));break;
    case 6:dy=-.065*beat*Math.abs(Math.sin(3*Math.PI*a));scale=.89+.11*beat;break;
    case 7:scale=1+.125*beat;dy=-.06*beat;break;
  }
  if(still){dx=dy=angle=0;scale=1;}
  const s=r.w*scale;
  c.save();c.translate(r.x+r.w*(.5+side*dx),r.y+r.h+dy*r.h);c.scale(side,1);
  if(id===2){c.beginPath();c.rect(-s,-s*1.35,2*s,s*1.35-dy*r.h);c.clip();}
  c.rotate(angle);
  c.drawImage(atlas,id%4*cell,Math.floor(id/4)*cell,cell,cell,-s/2,-s,s,s);
  if(!id)art.scarf?.(c,-s/2,-s,s,'jump');
  if(!id)art.collar?.(c,-s/2,-s,s,'jump');
  if(id===6&&stage){
    c.save();c.translate(s*.24,-s*.455);c.scale(s/62,s/62);
    if(stage.bellCat!==undefined)bellSeal(c,-8,-8);
    else if(stage.goal&&stage.goal.kind!=='dismantle')goalSeal(c,-8,-8,stage.goal.kind,false,stage.goal.theme,0);
    c.restore();
  }
  if(id===0||id===3||id===5)glint(c,s*.45,-s*[.48,0,0,.8,0,.18][id],s*(.03+.04*beat));
  c.restore();return true;
}
