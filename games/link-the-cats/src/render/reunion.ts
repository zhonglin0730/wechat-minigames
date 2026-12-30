import type {CatId} from '../core/types.ts';
import {glint,halo} from './room-life.ts';

type C=CanvasRenderingContext2D;
const beat=(t:number)=>t>0&&t<1?Math.sin(t*Math.PI)**2:0;
export const waking=['把额头蹭进你手心','仰起了脸，等你再摸一下','眯着眼，又往你身边挪了挪','歪头认出了你','伸了个长长的懒腰','竖起耳朵，扑来蹭你','慢慢眨了两下眼','把脸埋进你的手心'];
export const following=['一路跟你到了院子','回头等你一起走','悄悄挨到你脚边','歪着脑袋等你跟上','在你脚边伸了个懒腰','跑了两步又回来看你','朝你又眨了眨眼','挨着你坐了下来'];

// Infinity means asleep. Each motion settles back on the original painted foot line.
export function reunionPose(id:CatId,age:number,clock:number,still:boolean){
  const asleep=!Number.isFinite(age);
  const t=still?2400:age;
  const rest=asleep?1:Math.max(0,1-t/390)**2;
  const flick=still?0:asleep?.32*beat((clock%3300)/390):beat(t/210)+.5*beat((t-220)/180);
  const closed=asleep?1:Math.max(0,Math.min(1,(345-t)/155));
  let lid=closed*closed*(3-2*closed);
  let dx=0,dy=0,tilt=0,zoom=0;
  const pull=beat((t-145)/1300),purr=beat((t-770)/1400);
  switch(id){
    case 0:zoom=.082*pull;tilt=.073*purr;dy=.026*purr;break;
    case 1:tilt=-.12*pull;dy=-.042*pull;lid+=beat((t-910)/410);break;
    case 2:dx=.06*purr;lid+=.78*beat((t-540)/980);break;
    case 3:tilt=.147*pull-.067*purr;break;
    case 4:dy=.053*pull-.055*purr;zoom=.046*pull;break;
    case 5:dx=.046*pull;dy=-.065*beat((t-240)/660);tilt=.059*purr;break;
    case 6:lid+=beat((t-550)/500)+beat((t-1210)/650);tilt=-.053*purr;break;
    case 7:dy=.062*purr;tilt=-.08*purr;lid+=beat((t-885)/980);break;
  }
  const breath=still?0:Math.sin(clock/540)*.009;
  return {lid,flick,dx,dy:dy+(.052+breath)*rest,tilt:tilt-.027*rest,zoom,
    shine:asleep?0:still?.72:beat((t-310)/1770),rise:still?.5:t/2200};
}

export function applyPose(c:C,p:ReturnType<typeof reunionPose>,x:number,y:number,r:number){
  c.translate(x+r*p.dx,y);c.rotate(p.tilt);
  c.scale(1+p.zoom+p.dy*.32,1+p.zoom-p.dy);c.translate(-x,-y);
  if(!p.shine)return;
  c.save();c.globalAlpha*=p.shine;
  const a=x-r*.39,b=y-r*(.48+.22*p.rise);
  halo(c,a,b,r*.104,'#ffad54');glint(c,a,b,r*.039);
  glint(c,a+r*.056,b-r*.064,r*.017);
  c.restore();
}
