import {ROLL_RADIUS} from './hit';
import type {Ribbon} from '../core/game';
import {localPoint,paperPolygon,polygonIntersection} from '../core/geometry';
/** 固定玩法单位映射，不随关卡缩放或设备像素改变；区间外钳制。 */
export function rollDuration(length:number){return 180+180*Math.max(0,Math.min(1,(length-60)/240));}
export function rollPose(length:number,elapsed:number,stay=false){
 const t=Math.max(0,Math.min(1,elapsed/rollDuration(length))),p=1-Math.pow(1-Math.min(t/.76,1),3),exit=Math.max(0,(t-.76)/.24);
 const ease=exit<.5?4*exit*exit*exit:1-Math.pow(-2*exit+2,3)/2;
 return {t,move:p*length,radius:ROLL_RADIUS+Math.sqrt(p*length*.18),exitX:stay?0:ease*480,exitY:stay?0:-Math.sin(exit*Math.PI)*8,alpha:stay?1:1-exit*exit};
}

/** 反算卷口经过相交纸面的时间。只延后下层纸的回弹，判定和下一次点按即时生效。 */
export function releaseDelay(upper:Ribbon,lower:Ribbon){
 const overlap=polygonIntersection(paperPolygon(upper),paperPolygon(lower));
 if(!overlap.length)return 0;
 const distance=overlap.reduce((sum,p)=>sum+localPoint(upper,p.x,p.y).x,0)/overlap.length;
 const progress=(upper.from==='start'?distance:upper.length-distance)/upper.length;
 return .76*rollDuration(upper.length)*(1-Math.cbrt(1-Math.max(0,Math.min(1,progress))));
}

export const releaseLiftMs=240;
/** 纸根贴桌，卷头一次上扬，一次小幅回落。 */
export function releaseLift(age:number){
 if(age<=0||age>=releaseLiftMs)return 0;
 return age<127?Math.sin(Math.PI*age/127):-0.21*Math.sin(Math.PI*(age-127)/(releaseLiftMs-127));
}
