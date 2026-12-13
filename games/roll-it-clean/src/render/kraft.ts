import type {ArtAssets,CanvasContext} from './types';
import type {Rect} from './layout';
import {paperFont} from './typography';

export const kraftColor='#ad8052';
export const kraftTone={shade:'#745335',light:'#dfba82'};
export const peelMs=280;
const peelCell=96;
// 前四格的纸边贴合揭开线，后两格保留画稿本身向右脱离的位移。
const peelAnchors=[11,12,18,31,31,31];

export function kraftGrain(c:CanvasContext,art:ArtAssets|undefined,r:Rect,offset=0){
 const texture=art?.images.kraftPaper;
 if(texture){
  // 纹路锚在纸身，揭开时首块只取剩下的纹理，后面的纹理保持原位。
  for(let origin=-(offset%96);origin<r.w;origin+=96){
   const x=Math.max(0,origin),w=Math.min(r.w,origin+96)-x;
   c.drawImage(texture,texture.width*(x-origin)/96,0,texture.width*w/96,texture.height*Math.min(1,r.h/96),r.x+x,r.y,w,r.h);
  }
 }else{
  const light=c.createLinearGradient(r.x,r.y,r.x,r.y+r.h);
  light.addColorStop(0,'#c49a68');light.addColorStop(1,kraftColor);
  c.fillStyle=light;c.fillRect(r.x,r.y,r.w,r.h);
 }
}

export function kraftMark(c:CanvasContext,x:number,y:number,width:number){
 c.save();
 c.font=paperFont(Math.max(10,width*.53),600);
 c.textAlign='center';c.fillStyle='#422d1e';
 c.fillText('?',x,y+width*.17);
 c.restore();
}

export function kraftPeel(c:CanvasContext,art:ArtAssets|undefined,r:Rect,t:number){
 const sheet=art?.images.kraftPeel;
 const edge=r.x+r.w*t;
 if(sheet){
  const frame=Math.min(peelAnchors.length-1,Math.floor(t*peelAnchors.length));
  const scale=r.h/70,size=peelCell*scale;
  c.drawImage(sheet,frame*peelCell,0,peelCell,peelCell,edge-peelAnchors[frame]*scale,r.y-16*scale,size,size);
  return;
 }
 const fold=Math.min(r.h*.75,r.w*.18)*(1-t);
 c.save();
 c.beginPath();c.moveTo(edge,r.y);c.lineTo(edge+fold,r.y+fold*.7);c.lineTo(edge,r.y+r.h);c.closePath();
 c.fillStyle=kraftTone.light;c.fill();c.restore();
}
