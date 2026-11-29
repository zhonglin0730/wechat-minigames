import { CAT_BOND_INSTANCES } from '../content/catalog.ts';
import { LANTERN_CATALOG, MISTSONG_MEMORY_PUZZLES } from '../content/puzzles.ts';
import type { Rect } from '../core/slice.ts';
import type { TimeMood } from '../core/types.ts';
import { MOOD_VISUALS, paintText, wrapChineseLines, type CraftUiBrush } from './ui-primitives.ts';

export function paintVillagePress(c:CanvasRenderingContext2D, brush:CraftUiBrush, panel:Rect, act:number, sorted:boolean, mood:TimeMood, clock:number, still:boolean):Rect {
  const story = act===1 ? '松风一吹，窑工说的话飞到了灯铺掌柜那一页。点点只够按住一张。'
    : act===2 ? (sorted ? '你把两张纸夹在一起。' : '你学了一声“火候刚刚好”，点点赶紧记下。')+'灯铺掌柜招招爪：“把我这排灯也画进去吧！”'
    : act===3 ? '点点把半截铅笔递给你：“第零号有了。下一期，我们在你家院里写，好吗？”'
    : '第零号留在院里。点点出门时，又揣上了那半截铅笔。';
  const x=panel.x+12, w=panel.w-24, y=panel.y+64;
  const lines=wrapChineseLines(c,story,w-8,16);
  const titleY=panel.y+panel.h-(act===1?104:58)-38-lines.length*24;
  const h=titleY-y-23, assets=brush.getAssets();
  c.save();
  c.beginPath();c.rect(x,y,w,h);c.clip();
  const art=assets.mistsongDiorama;
  if(art){
    const sw=art.width*.68, sh=Math.min(art.height,sw*h/w);
    c.drawImage(art,act===2?art.width-sw:0,(art.height-sh)*.39,sw,sh,x,y,w,h);
  }
  const desk=y+h*.65;
  if(assets.feltDoorstep)c.drawImage(assets.feltDoorstep,50,483,615,355,x,desk,w,h*.35);
  brush.drawRelitCat(c,'diandian',0,x+w*.75,y+h*.88,Math.min(w*.57,h*.89),0,clock,still,MOOD_VISUALS[mood],{dx:.2,dy:-.8,hasLit:false});
  const pw=w*(act>=3?.60:.48), ph=Math.min(h*.61,pw*.82);
  const cx=x+w*(act>=3?.355:.34), cy=y+h-ph*.58-5;
  c.save();c.translate(cx,cy);c.rotate(-.045);
  function sheet(angle:number,offset:number,color:string){
    c.save();c.rotate(angle);c.translate(offset,0);
    c.fillStyle='rgba(54,37,21,.24)';c.fillRect(-pw/2+2,-ph/2+3,pw,ph);
    c.fillStyle=color;c.fillRect(-pw/2,-ph/2,pw,ph);
    const grain=brush.getMaterialPattern(c,4);
    if(grain){c.globalAlpha=.14;c.fillStyle=grain;c.fillRect(-pw/2,-ph/2,pw,ph);}
    c.restore();
  }
  sheet(act===1?-.18:-.035,act===1?-6:-2,'#d7be94');
  const flutter=act===1&&!still?.045*Math.sin(clock*3):0;
  c.rotate(flutter);sheet(0,0,'#fff1cf');
  const top=-ph/2;
  paintText(c,act>=3?'喵村小报':act===2?'灯铺来稿':'窑口手记',0,top+ph*.24,act>=3?21:17,'#433c32','center',700);
  c.fillStyle='#9a6750';c.fillRect(-pw*.40,top+ph*.43,pw*.80,1.5);
  if(act>=3){
    const order=MISTSONG_MEMORY_PUZZLES[CAT_BOND_INSTANCES.diandian.puzzleIndex].targetItemIds;
    const step=pw*.83/order.length;
    order.forEach((id,i)=>brush.drawLanternItem(c,LANTERN_CATALOG[id],-pw*.415+step*(i+.5),ph*.17,Math.min(ph*.40,step*.85),false));
    paintText(c,'第零号',pw*.26,top+ph*.90,11,'#845135','center',600);
  }else{
    c.strokeStyle='#81786b';c.lineWidth=1.4;c.beginPath();
    for(let i=0;i<3;i++){
      const row=top+ph*(.56+i*.13);
      c.moveTo(-pw*.38,row);c.quadraticCurveTo(-pw*.1,row-1,pw*(.22-i*.07),row+1);
    }
    c.stroke();
    if(act===1 || sorted){
      c.save();c.translate(-pw*.32,top+4);c.rotate(-.15);
      c.fillStyle='#86623d';c.fillRect(-4,-8,8,24);c.fillStyle='#c99b62';c.fillRect(-4,-8,6,22);
      c.fillStyle='#5a5f53';c.fillRect(-4,0,8,3);c.restore();
    }
  }
  // 短铅笔搭在纸边，笔尖朝向下一行。
  c.translate(pw*.38,ph*.34);c.rotate(-.72);
  c.fillStyle='#b9603b';c.fillRect(0,-3,pw*.22,6);c.fillStyle='#dfbd84';
  c.beginPath();c.moveTo(-7,0);c.lineTo(0,-3);c.lineTo(0,3);c.fill();
  c.fillStyle='#484038';c.fillRect(-7,-.8,2.5,1.6);c.restore();c.restore();
  paintText(c,['风把哪一页吹走了','灯铺也有一条新闻','第零号，出刊了','小院里的编辑部'][act-1],x+3,titleY,20,'#344b38','left',700);
  lines.forEach((line,i)=>paintText(c,line,x+3,titleY+30+24*i,16,'#473d31','left',500));
  return {x:cx-pw/2-4,y:cy-ph/2-4,w:pw+8,h:Math.max(44,ph+8)};
}
