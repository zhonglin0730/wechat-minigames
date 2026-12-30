import {coverWordmark} from './courtyard.ts';
import {cut, text} from './paint.ts';
import {halo} from './room-life.ts';
import type {Art} from './types.ts';

// The first frame cannot depend on the paper subpackage.
export function paintBoot(c:CanvasRenderingContext2D,w:number,h:number,art:Partial<Art>,failure:string,percent:number){
  const cx=w/2,cy=h*.49;
  const wash=c.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,'#0e1b2d');wash.addColorStop(.51,'#394558');wash.addColorStop(.72,'#482e29');wash.addColorStop(1,'#141f2e');
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  c.save();c.translate(cx,cy);c.scale(Math.min(w/360,h/620),Math.min(w/360,h/620));
  halo(c,0,12,175,'#a06640');
  for(const [x,y,d] of [[-114,-76,4],[122,-93,3],[-78,102,2],[102,104,4],[25,-55,3],[138,-3,1],[-133,37,2]]){
    c.fillStyle='#ffdc98';c.fillRect(x-d,y-.6,d*2,1.2);c.fillRect(x-.6,y-d,.95,d*2);
  }
  c.strokeStyle='#ffdc98';c.lineWidth=4;c.shadowColor='#ffa740';c.shadowBlur=9;
  c.beginPath();c.moveTo(-75,-24);c.lineTo(0,-24);c.lineTo(0,24);c.lineTo(75,24);c.stroke();
  c.shadowColor='transparent';
  for(const side of [-1,1]){
    c.save();c.translate(side*75,side*24);c.rotate(side*.12);
    for(const depth of [7,0]){
      cut(c,{x:-43,y:-43+depth,w:86,h:86},7);
      c.fillStyle=depth?'#be8959':'#ffedca';c.fill();
    }
    if(art.heads){
      c.drawImage(art.heads,0,0,art.heads.width/4,art.heads.height/2,-40,-40,80,80);
    }else{
      c.fillStyle='#df7c35';c.beginPath();c.moveTo(-28,-28);c.lineTo(-10,-16);
      c.lineTo(10,-16);c.lineTo(28,-28);c.lineTo(28,7);c.bezierCurveTo(28,34,-28,34,-28,7);c.fill();
      c.strokeStyle='#6b371d';c.lineWidth=2.6;c.lineCap='round';
      for(const eye of [-1,1]){
        c.beginPath();c.arc(eye*13,5,5,.12,Math.PI-.12);c.stroke();
        c.fillStyle='#fff0d2';c.beginPath();c.arc(eye*5,16,8,0,Math.PI*2);c.fill();
      }
      c.fillStyle='#97452c';c.beginPath();c.moveTo(-4,10);c.lineTo(4,10);c.lineTo(0,14);c.fill();
    }
    c.restore();
  }
  c.restore();
  coverWordmark(c,art,cx,h*.24,Math.min(w*.68,h*.41));
  text(c,failure?failure+'，点一下重试':'正在铺好猫牌…',cx,h*.74,15,'#ffe3af');
  if(!failure&&percent>0){
    c.fillStyle='#fff3cd33';c.fillRect(cx-72,h*.74+24,144,3);
    c.fillStyle='#ffdc98';c.fillRect(cx-72,h*.74+24,percent*1.44,3);
  }
}
