import type { Rect } from '../core/slice.ts';
import type { StarGraphSpec } from '../core/types.ts';
import type { CraftUiBrush } from './ui-primitives.ts';

export function drawObservatorySky(c:CanvasRenderingContext2D,brush:CraftUiBrush,frame:Rect,graph:StarGraphSpec,progress:number){
  c.save();c.beginPath();c.rect(frame.x,frame.y,frame.w,frame.h);c.clip();
  const art=brush.getAssets().starhillDiorama;
  c.fillStyle='#293754';c.fillRect(frame.x,frame.y,frame.w,frame.h);
  if(art){
    const sw=art.width,sh=Math.min(art.height,sw*frame.h/frame.w);
    c.drawImage(art,0,0,sw,sh,frame.x,frame.y,frame.w,frame.h);
  }
  const size=Math.min(frame.w*.45,frame.h*.67);
  const points=graph.nodes.map(n=>({x:frame.x+frame.w*.045+n.x*size,y:frame.y+9+n.y*size}));
  c.strokeStyle='#e6ce90';c.lineWidth=1.6;
  graph.edges.forEach(([a,b],i)=>{
    const fraction=Math.min(1,Math.max(0,progress*graph.edges.length-i));
    const start=points[a],end=points[b];
    c.beginPath();c.moveTo(start.x,start.y);
    c.lineTo(start.x+(end.x-start.x)*fraction,start.y+(end.y-start.y)*fraction);c.stroke();
  });
  for(const p of points){
    const glow=c.createRadialGradient(p.x,p.y,1,p.x,p.y,8);
    glow.addColorStop(0,'#ffde92');glow.addColorStop(1,'rgba(255,219,138,0)');
    c.fillStyle=glow;c.fillRect(p.x-8,p.y-8,16,16);
    c.fillStyle='#fff2cd';c.beginPath();c.arc(p.x,p.y,2.5,0,Math.PI*2);c.fill();
  }
  brush.drawNpcHead(c,'npc_deer',frame.x+frame.w*.30,frame.y+frame.h*.80,frame.h*.45);
  c.restore();
}
