/** 固定玩法单位映射，不随关卡缩放或设备像素改变；区间外钳制。 */
export function rollDuration(length:number){return 180+180*Math.max(0,Math.min(1,(length-60)/240));}
export function rollPose(length:number,elapsed:number){
 const t=Math.max(0,Math.min(1,elapsed/rollDuration(length))),p=1-Math.pow(1-Math.min(t/.76,1),3),exit=Math.max(0,(t-.76)/.24);
 const ease=exit<.5?4*exit*exit*exit:1-Math.pow(-2*exit+2,3)/2;
 return {t,move:p*length,radius:10+Math.sqrt(p*length*.18),exitX:ease*480,exitY:-Math.sin(exit*Math.PI)*8,alpha:1-exit*exit};
}
