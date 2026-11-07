import {ROLL_RADIUS} from './hit';
/** 固定玩法单位映射，不随关卡缩放或设备像素改变；区间外钳制。 */
export function rollDuration(length:number){return 180+180*Math.max(0,Math.min(1,(length-60)/240));}
export function rollPose(length:number,elapsed:number,stay=false){
 const t=Math.max(0,Math.min(1,elapsed/rollDuration(length))),p=1-Math.pow(1-Math.min(t/.76,1),3),exit=Math.max(0,(t-.76)/.24);
 const ease=exit<.5?4*exit*exit*exit:1-Math.pow(-2*exit+2,3)/2;
 return {t,move:p*length,radius:ROLL_RADIUS+Math.sqrt(p*length*.18),exitX:stay?0:ease*480,exitY:stay?0:-Math.sin(exit*Math.PI)*8,alpha:stay?1:1-exit*exit};
}
