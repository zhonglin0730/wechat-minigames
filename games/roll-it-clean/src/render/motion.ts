/** 固定玩法单位映射，不随关卡缩放或设备像素改变；区间外钳制。 */
export function rollDuration(length:number){return 180+180*Math.max(0,Math.min(1,(length-60)/240));}
