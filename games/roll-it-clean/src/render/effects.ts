import type {CanvasContext} from './types';
import {paperFont} from './typography';
import {paperPalette,ribbonColors} from './paper';
import {copy} from '../copy';
export const isMilestone=(combo:number)=>combo>0&&combo%5===0;
const FLOAT_MS=720,PARTICLE_MS=820,FADE_MS=220;
export function createEffects(){
 let floats:{combo:number;x:number;y:number;time:number}[]=[],bursts:{x:number;y:number;time:number}[]=[];
 let label:{combo:number;time:number;broken?:number}|undefined;
 function advance(now:number){floats=floats.filter(f=>now-f.time<FLOAT_MS);bursts=bursts.filter(f=>now-f.time<PARTICLE_MS);if(label?.broken!==undefined&&now-label.broken>=FADE_MS)label=undefined;}
 return {
 success(combo:number,x:number,y:number,time:number){floats=[...floats.slice(-2),{combo,x,y,time}];if(combo>=2)label={combo,time};if(isMilestone(combo))bursts=[...bursts.slice(-1),{x,y,time}];},
 break(time:number){if(label)label.broken=time;},
 clear(){floats=[];bursts=[];label=undefined;},
 state(){return {floats:floats.map(f=>({...f})),bursts:bursts.map(f=>({...f})),label:label?{...label}:undefined};},
 advance,

 };
}
/** 只画短促的纸片和最新墨字；状态最多 3 组、16 片彩纸，不改变命中或关卡时间。 */
export function drawPaperEffects(c:CanvasContext,state:ReturnType<ReturnType<typeof createEffects>['state']>,now:number,reduced=false){
 if(!reduced)for(const b of state.bursts){const t=(now-b.time)/PARTICLE_MS;if(t<0||t>=1)continue;
  for(let i=0;i<8;i++){const angle=i*Math.PI/4+.25,distance=20+70*(1-(1-t)*(1-t));
   c.save();c.globalAlpha=(1-t)*.9;c.translate(b.x+Math.cos(angle)*distance,b.y+Math.sin(angle)*distance+t*t*24);c.rotate(angle+t*(i%2?3:-3));
   c.fillStyle=ribbonColors[i%6];c.fillRect(-4,-2,8,4);c.fillStyle='#ffffff70';c.fillRect(-4,-2,4,1);c.restore();
  }
 }
 for(const f of state.floats.slice(-1)){const t=(now-f.time)/FLOAT_MS;if(t<0||t>=1)continue;
  const scale=reduced?1:.85+.25*Math.sin(Math.min(1,t*3)*Math.PI)+.15*Math.min(1,t*3);
  c.save();c.globalAlpha=Math.min(1,(1-t)*3);c.translate(Math.max(44,Math.min(316,f.x)),Math.max(38,f.y)-(reduced?0:34*t));c.scale(scale,scale);
  c.textAlign='center';c.font=paperFont(isMilestone(f.combo)?30:24,600);
  const score=copy.float(f.combo*100);c.fillStyle='#fff9ea';
  for(const [x,y] of [[-1.5,0],[1.5,0],[0,-1.5],[0,1.5]])c.fillText(score,x,y);
  c.fillStyle=paperPalette.red;c.fillText(score,0,0);
  if(isMilestone(f.combo)){c.font=paperFont(14);c.fillStyle='#fff9ea';c.fillText(copy.combo(f.combo),1,19);c.fillStyle=paperPalette.teal;c.fillText(copy.combo(f.combo),0,18);}c.restore();
 }
}
