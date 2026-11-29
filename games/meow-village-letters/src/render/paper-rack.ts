import type { Rect } from '../core/slice.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';

export function renderPaperRack(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,lifted:boolean,since:number,turn:()=>void,close:()=>void){
  const box=host.drawModalSheet(c,w,h,Math.min(520,h-18),'木制晒纸架','rack_close',close);
  const x=box.x+12,y=box.y+59,pw=box.w-24,ph=box.h-215;
  const art=host.townArt('bambooshade');
  // 前排右侧这张纸就在镇景原画里。裁景和手指热区使用同一组原画坐标。
  const scale=Math.max(pw/277,ph/265), sx=553-pw/scale/2, sy=393-ph/scale/2;
  const px=(u:number)=>x+(u-sx)*scale, py=(v:number)=>y+(v-sy)*scale;
  const t=host.engine.state.settings.reducedMotion?1:Math.min(1,Math.max(0,(host.sceneClock-since)/.26));
  const curl=lifted?t*(2-t):(1-t)*(1-t);
  c.save();c.beginPath();c.rect(x,y,pw,ph);c.clip();
  c.fillStyle='#a09064';c.fillRect(x,y,pw,ph);
  if(art)c.drawImage(art,sx,sy,pw/scale,ph/scale,x,y,pw,ph);
  if(curl>0 && art){
    c.save();c.translate(px(0),py(0));c.scale(scale,scale);
    // 纸角向上翻卷，露出架后的竹篾和纸背。取相邻的架面与同张纸的纤维。
    c.beginPath();c.moveTo(550,474);c.lineTo(591,489);c.lineTo(596,445);c.closePath();c.clip();
    c.globalAlpha=curl;c.drawImage(art,441,438,47,52,549,439,48,52);c.restore();
    const tipX=591-21*curl,tipY=489-53*curl;
    c.save();c.translate(px(0),py(0));c.scale(scale,scale);
    c.beginPath();c.moveTo(550,474);c.quadraticCurveTo(tipX-3,tipY+8,tipX,tipY);
    c.quadraticCurveTo(583,tipY+6,596,445);c.closePath();c.clip();
    c.drawImage(art,486,388,41,54,549,432,51,60);
    const fold=c.createLinearGradient(568,447,582,468);fold.addColorStop(0,'rgba(255,242,197,.48)');fold.addColorStop(1,'rgba(105,77,45,.32)');
    c.fillStyle=fold;c.fillRect(548,431,53,61);c.restore();
  }
  const mood=host.engine.state.settings.mood;
  const sky=host.engine.getWeatherSnapshot().kind;
  if(mood==='night' || mood==='dawn' || sky!=='clear'){
    c.fillStyle=mood==='night'?'rgba(30,40,58,.42)':mood==='dawn'?'rgba(95,86,103,.16)':'rgba(78,89,91,.16)';
    c.fillRect(x,y,pw,ph);
  }
  c.restore();
  const label=lifted?'轻轻放回去':'捻起纸角';
  const action=()=>{turn();return 'paperTap' as const;};
  const hit:Rect={x:px(538),y:py(397),w:Math.max(44,63*scale),h:Math.max(44,94*scale)};
  host.registerBtn({id:'rack_touch_sheet',label,rect:hit,run:action});
  const titleY=y+ph+22;
  paintText(c,lifted?'纸背留下了竹纹':'竹竿上晾着新纸',x+2,titleY,20,'#364b39','left',700);
  const text=lifted?'手指松一点，纸角就顺着折痕垂下来。':'最前面那张搭在竹竿上，纸边还带着细细的竹丝。';
  wrapChineseLines(c,text,pw-4,16).forEach((line,i)=>paintText(c,line,x+2,titleY+31+i*24,16,'#514433','left'));
  host.drawBtn(c,'rack_turn',label,{x,y:box.y+box.h-56,w:pw,h:44},'accent_green','day',action,16);
}
