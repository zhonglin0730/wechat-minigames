import type { WorldHostContext } from './screens-world.ts';
import { paintText,wrapChineseLines } from './ui-primitives.ts';

export function renderKiln(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,stokedAt:number|null,stoke:()=>void,close:()=>void){
  const box=host.drawModalSheet(c,w,h,Math.min(520,h-18),'刺猬的陶窑','kiln_close',close);
  const x=box.x+12,y=box.y+60,width=box.w-24,height=box.h-215;
  const art=host.townArt('mistsong'),scale=Math.max(width/340,height/292);
  const sx=207-width/scale/2,sy=552-height/scale/2;
  const fireX=x+(195-sx)*scale,fireY=y+(577-sy)*scale;
  const still=host.engine.state.settings.reducedMotion,night=host.engine.state.settings.mood==='night';
  const age=stokedAt===null?Infinity:Math.max(0,host.sceneClock-stokedAt);
  const heat=Number.isFinite(age)?(still?.8:.28+.72*Math.min(1,age/.18)*Math.exp(-age*.65)):0;
  c.save();c.beginPath();c.rect(x,y,width,height);c.clip();c.fillStyle='#997a60';c.fillRect(x,y,width,height);
  if(art)c.drawImage(art,sx,sy,width/scale,height/scale,x,y,width,height);
  const shade=night?.48:host.engine.getWeatherSnapshot().kind==='clear'?.02:.15;
  c.fillStyle='rgba(34,42,55,'+shade+')';c.fillRect(x,y,width,height);
  c.save();c.translate(fireX,fireY);c.scale(scale,scale);
  const glow=c.createRadialGradient(0,0,2,0,0,night?74:55);
  glow.addColorStop(0,'rgba(255,178,67,'+(.24+heat*.49)+')');glow.addColorStop(1,'rgba(244,145,49,0)');
  c.fillStyle=glow;c.fillRect(-75,-75,150,150);
  if(heat>0){
    // 直接从原窑口取燃着的松柴，保住木炭、灰与火舌的纹理。
    const flicker=still?0:Math.sin(host.sceneClock*4)*.65;
    c.save();c.globalAlpha=heat*.88;
    c.beginPath();c.moveTo(-18,13);c.quadraticCurveTo(-18,-19,1,-30);
    c.quadraticCurveTo(19,-31,20,10);c.closePath();c.clip();
    if(art)c.drawImage(art,177,551,36,40,-18,-26-heat*4+flicker,37,42+heat*4);
    c.globalCompositeOperation='lighter';
    const ember=c.createRadialGradient(-2,0,0,-2,0,18);
    ember.addColorStop(0,'rgba(255,139,40,.50)');ember.addColorStop(1,'rgba(255,118,23,0)');
    c.fillStyle=ember;c.fillRect(-21,-22,44,43);c.restore();
  }
  c.restore();c.restore();
  const action=()=>{stoke();return 'woodKnock' as const;};
  host.registerBtn({id:'kiln_fire',label:'给窑口添一枝松柴',rect:{x:fireX-28,y:fireY-28,w:56,h:56},run:action});
  const ty=y+height+23;
  paintText(c,stokedAt===null?'杯子还在窑里':'松枝噼啪响了一声',x+2,ty,19,'#384b39','left',700);
  const line=stokedAt===null?'刺猬正守着新泥杯。窑口留着一点火，旁边还有松柴。':'火光映上了杯沿。刺猬转了转手里的陶坯，又低头去看。';
  wrapChineseLines(c,line,width-4,16).forEach((s,i)=>paintText(c,s,x+2,ty+30+i*24,16,'#504435','left'));
  host.drawBtn(c,'kiln_stoke',stokedAt===null?'添一枝松柴':'再添一枝',{x,y:box.y+box.h-56,w:width,h:44},'accent_green','day',action,16);
}
