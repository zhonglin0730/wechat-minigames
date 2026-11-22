import { cut, material } from './paint.ts';
import type { Art, MakeSurface } from './types.ts';

const mats = ['#293c47','#364442','#4b3a35','#34443c','#493c37','#293746'];
export const trayMargin = 17;
export const threadColor = '#ffe0a1';

export function makeGameTable(make: MakeSurface, art: Art, width: number, height: number, chapter: number) {
  const surface = make(width + trayMargin * 2, height + trayMargin * 2 + 6);
  paintPaperTray(surface.ctx,art,width+trayMargin*2,height+trayMargin*2,chapter);
  return surface;
}

export function paintPaperTray(c:CanvasRenderingContext2D,art:Art,width:number,height:number,chapter:number) {
  const rim = {x:1,y:1,w:width-2,h:height-2};
  c.save();
  cut(c,{...rim,y:5},11);
  c.fillStyle='#4b2c22';c.fill();
  cut(c,rim,11);
  const wood=c.createLinearGradient(rim.x,rim.y,rim.x+rim.w*.32,rim.y+rim.h);
  wood.addColorStop(0,'#e5b783');
  wood.addColorStop(.39,'#ba7e50');
  wood.addColorStop(1,'#83513c');
  c.fillStyle=wood;c.fill();
  c.clip();material(c,art,rim,1,.15);

  // Grain follows the rails and is baked with the tray surface.
  c.beginPath();
  for(const y of [3.5,height-4.5]){
    c.moveTo(10,y);
    c.bezierCurveTo(width*.3,y+1.4,width*.64,y-1.3,width-10,y+.5);
  }
  for(const x of [3.5,width-4.5]){
    c.moveTo(x,10);
    c.bezierCurveTo(x-1.1,height*.3,x+.9,height*.68,x,height-10);
  }
  c.strokeStyle='#5e331b85';c.lineWidth=.8;c.stroke();

  const bed={x:6,y:6,w:rim.w-10,h:rim.h-10};
  cut(c,bed,8);
  c.fillStyle=mats[chapter-1]??mats[0];c.fill();
  c.save();c.clip();material(c,art,bed,5,.15);
  const light=c.createLinearGradient(bed.x,bed.y,bed.x+bed.w,bed.y+bed.h);
  light.addColorStop(0,'#ffc27126');light.addColorStop(.48,'#ffe2a700');light.addColorStop(1,'#14203655');
  c.fillStyle=light;c.fillRect(bed.x,bed.y,bed.w,bed.h);c.restore();
  cut(c,bed,8);c.strokeStyle='#261911cc';c.lineWidth=1.6;c.stroke();

  c.beginPath();c.moveTo(2.5,height-12);c.lineTo(2.5,12);
  c.lineTo(12,2.5);c.lineTo(width-12,2.5);c.lineTo(width-2.5,12);
  c.strokeStyle='#ffdfa99c';c.lineWidth=1;c.stroke();
  c.restore();
}
