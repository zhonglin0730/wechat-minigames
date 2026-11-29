import type { WorldHostContext } from './screens-world.ts';
import { paintText } from './ui-primitives.ts';

export function renderHillTelescope(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,looking:boolean,look:()=>void,play:()=>void,close:()=>void){
  const box=host.drawModalSheet(c,w,h,Math.min(h-18,516),'坡顶望远镜','scope_close',close);
  const x=box.x+12,y=box.y+60,width=box.w-24,height=box.h-221;
  const art=host.townArt('starhill'), weather=host.engine.getWeatherSnapshot().kind;
  const night=host.engine.state.settings.mood==='night', overcast=weather!=='clear';
  const cx=x+width*.5,cy=y+height*.5,r=Math.min(width,height)*.43;
  c.save();c.beginPath();c.rect(x,y,width,height);c.clip();
  const scale=Math.max(width/365,height/335),sw=width/scale,sh=height/scale;
  c.fillStyle='#394251';c.fillRect(x,y,width,height);
  if(art)c.drawImage(art,514-sw/2,193-sh/2,sw,sh,x,y,width,height);
  if(looking){
    c.fillStyle='rgba(25,28,30,.79)';c.fillRect(x,y,width,height);
    const rim=c.createLinearGradient(cx-r,cy-r,cx+r,cy+r);
    rim.addColorStop(0,'#6a5140');rim.addColorStop(.27,'#d2ad73');rim.addColorStop(.52,'#695442');rim.addColorStop(.78,'#b89a6e');rim.addColorStop(1,'#4a433a');
    c.fillStyle=rim;c.beginPath();c.arc(cx,cy,r+6,0,Math.PI*2);c.fill();
    c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.clip();
    c.fillStyle='#243654';c.fillRect(cx-r,cy-r,r*2,r*2);
    if(art){
      const source=night?170:205;
      c.drawImage(art,night?15:448-source/2,night?0:506-source/2,source,source,cx-r,cy-r,r*2,r*2);
    }
    if(night && !overcast){
      // 镜中看散星。进入认星游戏后，才按当前题目的图样连线。
      for(const [u,v,size] of [[-.60,-.21,1.2],[-.38,.18,2.1],[-.18,-.47,1.7],[.19,-.24,2.5],[.51,.13,1.4],[.06,.42,1.8],[.33,.57,1.1]]){
        const sx=cx+u*r,sy=cy+v*r, halo=c.createRadialGradient(sx,sy,0,sx,sy,size*3);
        halo.addColorStop(0,'#fff3c9');halo.addColorStop(.3,'#efe9ca');halo.addColorStop(1,'rgba(233,232,204,0)');
        c.fillStyle=halo;c.fillRect(sx-size*3,sy-size*3,size*6,size*6);
        c.fillStyle='#fff9dd';c.beginPath();c.arc(sx,sy,size*.49,0,Math.PI*2);c.fill();
      }
    }else if(overcast){
      c.fillStyle=night?'rgba(94,105,127,.32)':'rgba(166,176,182,.21)';c.fillRect(cx-r,cy-r,r*2,r*2);
    }
    const glass=c.createRadialGradient(cx,cy,r*.57,cx,cy,r);
    glass.addColorStop(0,'rgba(28,31,32,0)');glass.addColorStop(1,'rgba(24,29,31,.52)');
    c.fillStyle=glass;c.fillRect(cx-r,cy-r,r*2,r*2);
  }
  c.restore();
  const title=looking?(night?(overcast?'云层掩住了星光':'镜筒里有几颗远星'):'风车的布翼就在眼前'):'青铜穹顶下的黄铜镜筒';
  paintText(c,title,x+2,y+height+26,19,'#354b3c','left',700);
  const turn=()=>{look();return 'paperTap' as const;};
  const label=looking?'移开眼睛':'凑近镜筒';
  host.registerBtn({id:'scope_glass',label,rect:{x,y,w:width,h:height},run:turn});
  const bottom=box.y+box.h-57;
  host.drawBtn(c,'scope_look',label,{x,y:bottom-51,w:width,h:44},'ghost','day',turn,16);
  host.drawBtn(c,'scope_play','陪星枝认星图',{x,y:bottom,w:width,h:44},'accent_green','day',()=>{play();return 'lanternChime';},16);
}
