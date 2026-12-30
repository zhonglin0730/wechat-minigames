import {lastStop,stationIndex,stationSize,voyageStart} from './itinerary.ts';
import {handCount} from './tempo.ts';
import type {ActionResult,Board,CatId,LegalPair,RunState} from './types.ts';

// 5 opens the two catches, 10 follows the companion, 15 hands each open
// catch to the cat. The finale still uses the original four landmark moves.
export const waypointAt=(n:number)=>n>=voyageStart&&n<=lastStop&&n%5===0?(n%stationSize||stationSize)/5:0;
export const gateNames=['风车','吊桥','卷尺','折扇'];
export const gateAt=(n:number)=>stationIndex(n)%gateNames.length;
export const waypointMoves=['横距更长','竖距更长','同层','跨层','横竖都小于3格','横或竖至少3格','直线','转弯','带上层','两折','带边牌','都不贴边'];
// Near/far use the furthest separation on either axis. Prefer concrete
// geometry over the clock, so someone playing at their own pace can earn a pin.
const signatures=[
  [8,3], // 小橘，从盖牌追到另一层
  [11,10], // 花花，从中心向外开花
  [9,10], // 墨墨，拐过两个角再沿边行走
  [4,1], // 阿狸，近扑和纵跳
  [0,8], // 团团，横滚与爬高
  [6,4], // 点点，沿着直线向近处追
  [3,8], // 银豆，从高层俯冲
  [7,2], // 糯糯，转弯后同层成双
] as const;

export function waypointFits(b:Board,p:LegalPair,rule:number,side:number,closing:boolean){
  const a=b.layout![p.a],d=b.layout![p.b],x=Math.abs(a.x-d.x),y=Math.abs(a.y-d.y);
  // A catch is armed by two faces on its own bank. Pull the other end of
  // the thread by including at least one face from the opposite bank.
  const onSide=(v:typeof a)=>(v.x+.5<b.cols/2)===(side===0);
  if((onSide(a)&&onSide(d))===closing)return false;
  switch(rule){
    case 0:return x>y;
    case 1:return y>x;
    case 2:return a.z===d.z;
    case 3:return a.z!==d.z;
    case 4:return Math.max(x,y)<3;
    case 5:return Math.max(x,y)>=3;
    case 6:return p.path.turns===0;
    case 7:return p.path.turns>0;
    case 8:return a.z>0||d.z>0;
    case 9:return p.path.turns===2;
    case 10:case 11:{
      const rim=(v:typeof a)=>v.x===0||v.y===0||v.x===b.cols-1||v.y===b.rows-1;
      return (rim(a)||rim(d))===(rule===10);
    }
    default:return false;
  }
}
// The first hand chooses either side. A wrong follow-up can immediately
// start another attempt. The first finished catch stays shut across retries.
// 1/2 armed, 3/4 safely caught, 5/6 other side armed, 7 both caught.
const steps=[0,1,1,2,2,3,3,4];
export const waypointStep=(s:Pick<RunState,'waypoint'>)=>steps[s.waypoint??0];
export function validWaypoint(n:number,s:RunState){
  const w=s.waypoint,k=waypointAt(n);
  return w===undefined||k>0&&k<4&&Number.isInteger(w)&&w>0&&w<steps.length&&steps[w]<=handCount(s);
}
export function waypointDone(n:number,s:RunState){
  const k=waypointAt(n);
  return k===4?s.landmark===4:!!k&&s.waypoint===7;
}
export function waypointRules(n:number,cat:CatId,side:number){
  const k=waypointAt(n),gate=gateAt(n)*2,pair=signatures[cat];
  return [k===2?pair[side]:gate+side,k===1?gate+1-side:pair[1-side]];
}
export function waypointSides(w=0){
  return w===0?[0,1]:w===7?[]:[w<3?w-1:w%2];
}
export function nextWaypoint(n:number,s:RunState,p:LegalPair){
  const w=s.waypoint??0,step=steps[w],cat=s.companionAtStart??0;
  if(step===4)return w;
  if(step%2){
    const side=waypointSides(w)[0];
    if(waypointFits(s.board,p,waypointRules(n,cat,side)[1],side,true))return step===3?7:w+2;
  }
  const base=step>=2?w-(step===3?2:0):0;
  for(const i of waypointSides(base)){
    if(waypointFits(s.board,p,waypointRules(n,cat,i)[0],i,false))return base?base+2:1+i;
  }
  return base;
}
export function playWaypoint(n:number,s:RunState,p:ActionResult){
  const k=waypointAt(n);
  if(!k||k===4||p.kind!=='matched'||s.waypoint===7)return;
  const w=nextWaypoint(n,s,{a:p.a!,b:p.b!,path:p.path!});
  if(w)s.waypoint=w;
  else delete s.waypoint;
}
