import {paw} from './match-feel.ts';
import {glint,halo} from './room-life.ts';
import type {Rect} from './types.ts';

type Brush=CanvasRenderingContext2D;

// The four prints remember the largest opening, not a running sum.
export function sunMeter(c:Brush,x:number,y:number,best:number){
  c.save();
  c.translate(x-32,y);
  if(best>=4)halo(c,0,0,15);
  c.strokeStyle='#ffda83';c.lineWidth=1.6;
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,-6);c.lineTo(0,-8);c.stroke();
  }
  c.fillStyle='#ffcf62';c.beginPath();c.arc(0,0,4.4,0,Math.PI*2);c.fill();
  for(let i=0;i<4;i++)paw(c,18+i*15,0,5.5,i<best);
  c.restore();
}

// Draw beneath the live tiles so a shaft only shows through the gaps.
export function sunbeam(c:Brush,r:Rect,age:number,still:boolean){
  const t=still?1:Math.min(1,Math.max(0,age/1600));
  c.save();c.translate(r.x,r.y);
  c.beginPath();c.rect(0,0,r.w,r.h);c.clip();
  const light=c.createLinearGradient(0,0,r.w,r.h*.38);
  for(const start of [0,.26,.52,.78]){
    light.addColorStop(start,'#ffeaaa00');light.addColorStop(start+.045,'#fff3b9ed');
    light.addColorStop(start+.13,'#ffcd7ec9');light.addColorStop(start+.21,'#ffd68900');
  }
  c.fillStyle=light;
  c.globalAlpha=.23+.34*Math.sin(Math.PI*t);
  const start=r.w*(.42-.16*Math.min(t*3,1));
  for(const shift of [0,.31,.62]){
    const x=start+r.w*shift;
    c.beginPath();c.moveTo(x,0);c.lineTo(x+r.w*.26,0);
    c.lineTo(x-r.w*.15,r.h);c.lineTo(x-r.w*.46,r.h);c.closePath();c.fill();
  }
  c.globalAlpha=.48;
  halo(c,r.w*.2,r.h*.04,r.w*.65,'#ffcc73');
  c.globalAlpha=.85;
  for(let i=0;i<9;i++){
    const u=(i*.37+.13*t)%1,v=(.19+i*.63-.15*t)%1;
    glint(c,r.w*u,r.h*v,2+3*Math.sin(Math.PI*t));
  }
  c.restore();
}
