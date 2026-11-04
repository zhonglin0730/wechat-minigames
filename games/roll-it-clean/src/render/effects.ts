export const isMilestone=(combo:number)=>combo>0&&combo%5===0;
const FLOAT_MS=720,PARTICLE_MS=820,FADE_MS=220;
export function createEffects(){
 let floats:{combo:number;x:number;y:number;time:number}[]=[],bursts:{x:number;y:number;time:number}[]=[];
 let label:{combo:number;time:number;broken?:number}|undefined;
 function advance(now:number){floats=floats.filter(f=>now-f.time<FLOAT_MS);bursts=bursts.filter(f=>now-f.time<PARTICLE_MS);if(label?.broken!==undefined&&now-label.broken>=FADE_MS)label=undefined;}
 return {
 success(combo:number,x:number,y:number,time:number){floats.push({combo,x,y,time});if(combo>=2)label={combo,time};if(isMilestone(combo))bursts.push({x,y,time});},
 break(time:number){if(label)label.broken=time;},
 clear(){floats=[];bursts=[];label=undefined;},
 state(){return {floats:floats.map(f=>({...f})),bursts:bursts.map(f=>({...f})),label:label?{...label}:undefined};},
 advance,

 };
}
