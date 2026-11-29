import { LANTERN_CATALOG } from '../content/puzzles.ts';
import type { Rect } from '../core/slice.ts';
import type { CraftUiBrush } from './ui-primitives.ts';

// 镜头对准灯铺门口的狐狸，绳上的每一盏都取本局实际挂法。
export function drawLitEaves(c:CanvasRenderingContext2D,brush:CraftUiBrush,photo:Rect,slots:readonly (string|null)[],age:number) {
  c.save();
  c.beginPath();c.rect(photo.x,photo.y,photo.w,photo.h);c.clip();
  const art=brush.getAssets().mistsongDiorama;
  c.fillStyle='#4f5147';c.fillRect(photo.x,photo.y,photo.w,photo.h);
  if(art){
    const sw=art.width*.53, sh=sw*photo.h/photo.w;
    c.drawImage(art,art.width-sw,art.height*.37-sh*.52,sw,sh,photo.x,photo.y,photo.w,photo.h);
  }
  c.fillStyle='rgba(34,31,49,.27)';c.fillRect(photo.x,photo.y,photo.w,photo.h);
  const lip=photo.y+10, sag=16;
  c.strokeStyle='#5e462d';c.lineWidth=3;
  c.beginPath();c.moveTo(photo.x,lip);c.quadraticCurveTo(photo.x+photo.w/2,lip+2*sag,photo.x+photo.w,lip);c.stroke();
  const size=Math.min(66,photo.w/(slots.length+1)*.94);
  slots.forEach((id,i)=>{
    if(!id || !LANTERN_CATALOG[id])return;
    const f=(i+.5)/slots.length,x=photo.x+f*photo.w;
    const hook=lip+4*sag*f*(1-f), y=hook+size*.45;
    const light=Math.max(0,Math.min(1,(age-i*.16)/.24));
    brush.drawLanternItem(c,LANTERN_CATALOG[id],x,y,size,false);
    if(light>0){
      c.save();c.globalAlpha=light;
      const halo=c.createRadialGradient(x,y,1,x,y,size*.72);
      halo.addColorStop(0,'rgba(255,204,93,.58)');halo.addColorStop(1,'rgba(255,179,57,0)');
      c.fillStyle=halo;c.fillRect(x-size,y-size,size*2,size*2);
      brush.drawLanternItem(c,LANTERN_CATALOG[id],x,y,size,true);c.restore();
    }
  });
  c.restore();
}
