import type {LevelDefinition,LinkPath,RunState} from './types.ts';
import {tileCount} from './board.ts';

// Optional feats. Winning, stars, score and unlocks stay independent.
export function pawTask(level:LevelDefinition){
  const n=level.number;
  if(level.stages.length!==1||level.stages[0].goal?.theme==='rescue')return;
  if(n>=35&&level.stages[0].goal)return 'early';
  if(n>=75&&n%2)return (['edge','peel','combo'] as const)[(n-75)%6/2];
}
// Final star stack opens later than the earlier formations.
const earlyTarget=(level:LevelDefinition)=>level.number===132?20:24;
export function pawRetry(level:LevelDefinition,s:RunState){
  switch(pawTask(level)){
    case 'edge':return '外圈连线 '+(s.edges??0)+'/4';
    case 'combo':return '最高 '+(s.peakCombo??0)+'/6 连';
    case 'peel':return '一次揭开 5 张';
    case 'early':return '剩至少 '+earlyTarget(level)+' 张时集齐';
  }
}
export function pawHint(level:LevelDefinition,s:RunState,remaining?:number){
  if(s.paw)return '已收下金爪章';
  const task=pawTask(level);
  if(!task)return;
  const left=remaining??tileCount(s.board);
  switch(task){
    case 'early':{
      // The award is checked after removal. A reveal can expose several
      // targets at once, while a collection must remove every marked tile.
      const goal=level.stages[0].goal!,limit=earlyTarget(level);
      const pending=goal.kind==='reveal'?0:goal.tiles.reduce((n,_,i)=>n+Number(!((s.goalMask??0)&(1<<i))),0);
      return left>=limit+Math.max(2,pending)?'剩至少'+limit+'张时集齐，得金爪章':'';
    }
    // 最后一对没有挡路的牌，只会直连或拐一次，不能再贡献外圈连线。
    case 'edge':return left>2*(4-(s.edges??0))?'外圈连线 '+(s.edges??0)+' / 4':'';
    case 'peel':return left>=8?'一次揭开 5 张':'';
    case 'combo':return left>=2*(6-s.combo)?'连续配对 '+s.combo+' / 6':'';
  }
}
export function trackPaw(level:LevelDefinition,s:RunState,path?:LinkPath){
  if(s.paw)return;
  let earned=false;
  switch(pawTask(level)){
    case 'early':
      earned=s.goalMask===(1<<level.stages[0].goal!.tiles.length)-1&&tileCount(s.board)>=earlyTarget(level);
      break;
    case 'edge':
      if(path?.points.some(p=>p.row<0||p.row>=s.board.rows||p.col<0||p.col>=s.board.cols)){
        s.edges=(s.edges??0)+1;earned=s.edges>=4;
      }
      break;
    case 'peel':earned=(s.bestReveal??0)>=5;break;
    case 'combo':earned=s.combo>=6;break;
  }
  if(earned)s.paw=true;
}
