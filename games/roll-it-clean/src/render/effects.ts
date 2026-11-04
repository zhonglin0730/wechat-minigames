import { copy } from '../copy';
import type { CanvasContext,ArtAssets } from './types';
import { plaque } from './clay';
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
 draw(ctx:CanvasContext,now:number,art?:ArtAssets){advance(now);
  for(const f of floats){const t=(now-f.time)/FLOAT_MS,x=Math.max(38,Math.min(322,f.x))+Math.sin(t*Math.PI)*14,y=Math.max(80,f.y)-52*t;ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*1.4);ctx.font=`bold ${isMilestone(f.combo)?32:26}px sans-serif`;ctx.textAlign='center';ctx.fillStyle='#f9eac7';ctx.shadowColor='#6f402a55';ctx.shadowBlur=3;ctx.shadowOffsetY=2;for(const [dx,dy] of [[-1.4,0],[1.4,0],[0,-1.4],[0,1.4]])ctx.fillText(copy.float(f.combo*100),x+dx,y+dy);ctx.shadowColor='transparent';ctx.fillStyle='#82432e';ctx.fillText(copy.float(f.combo*100),x,y);ctx.restore();}
  let remaining=24;for(const b of [...bursts].reverse()){const count=Math.min(18,remaining);remaining-=count;const t=(now-b.time)/PARTICLE_MS;ctx.save();ctx.globalAlpha=Math.max(0,1-t*2);ctx.strokeStyle='#af704c';ctx.lineWidth=2*(1-t);ctx.beginPath();ctx.ellipse(b.x,b.y,8+90*t,8+90*t,0,0,Math.PI*2);ctx.stroke();ctx.restore();for(let i=0;i<count;i++){const angle=i*2.39996,speed=85+(i%5)*16;ctx.save();ctx.globalAlpha=1-t;ctx.translate(b.x+Math.cos(angle)*speed*t,b.y+Math.sin(angle)*speed*t+70*t*t);ctx.rotate(angle+t*4);ctx.fillStyle=['#ce7356','#d8ac55','#f3e6c9','#8f9c72','#709b9a','#b78b9a'][i%6];ctx.fillRect(-2,-1,5+(i%3),3);ctx.restore();}}
  if(label){const age=now-label.time,bounce=age<320?Math.sin(age/320*Math.PI)*.16:0,big=isMilestone(label.combo)&&age<1250;
   ctx.save();ctx.globalAlpha=label.broken===undefined?1:Math.max(0,1-(now-label.broken)/FADE_MS);ctx.translate(180,big?210:23);ctx.rotate(-.025);ctx.scale(1+bounce,1+bounce);
   plaque(ctx,art,'combo',big?-133:-73,big?-79:-25,big?266:146,big?158:46);
   ctx.fillStyle='#78350e';ctx.font=`bold ${big?44:22}px sans-serif`;ctx.textAlign='center';ctx.fillText(copy.combo(label.combo),0,big?-1:4);
   if(big){plaque(ctx,art,'pill',-96,24,192,54);ctx.font='bold 32px sans-serif';ctx.fillText(copy.float(label.combo*100),0,62);}
   ctx.restore();}

 }
 };
}
