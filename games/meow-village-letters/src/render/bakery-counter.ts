import { ITEMS_CATALOG } from '../content/open-world.ts';
import { NPC_RESIDENTS_CATALOG } from '../content/npcs.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';
import { foodCells } from './kitchen-stove.ts';

export interface BakeryCounter {
  picking:boolean;
  page:number;
  gift?:{id:string; time:number};
}

export function renderBakeryCounter(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,
  art:HTMLImageElement,clock:number,inset:number,scene:BakeryCounter,details:()=>void):void {
  const state=host.engine.state, bond=host.engine.getNpcBond('npc_rabbit');
  const line=bond.lastReaction??'刚出炉的面包烫爪子。你坐一会儿，我给你留了一个。';
  const lines=wrapChineseLines(c,line,w-36,16);
  const panelH=(scene.picking?195:119)+lines.length*22;
  const panelY=Math.min(h-panelH,Math.round(w*1.34));
  const size=Math.max(w,panelY), x=(w-size)/2, y=(panelY-size)*.55;
  const age=scene.gift ? clock-scene.gift.time : 0;
  const t=scene.gift ? (state.settings.reducedMotion?1:Math.max(0,Math.min(1,age/.42))) : 0;
  const frame=art.width/2;
  function drawPose(index:number){
    c.drawImage(art,index*frame,0,frame,art.height,x,y,size,size);
  }
  drawPose(0);
  if(scene.gift){
    c.save();c.globalAlpha=t*t*(3-2*t);drawPose(1);c.restore();
    const px=x+size*(.58-.068*t),py=y+size*(.91-.19*t);
    const food=host.brush.getAssets().kitchenFood,cell=foodCells[scene.gift.id];
    if(food && cell!==undefined){
      const side=food.width/3,scale=size*.13;
      c.drawImage(food,cell%3*side,Math.floor(cell/3)*side,side,side,px-scale/2,py-scale/2,scale,scale);
    }else{
      // 小纸包盛下尚无独立原画的特产。
      c.save();c.translate(px,py);c.rotate(-.12);
      c.fillStyle='#dcc397';c.fillRect(-19,-12,38,24);
      c.fillStyle='#917958';c.fillRect(-1,-12,3,24);c.restore();
    }
  }
  host.drawBtn(c,'close_npc_modal','回镇上',{x:12,y:Math.max(8,inset),w:78,h:44},'ghost','day',()=>{host.closeToScenicTown('wheatfield');return 'paperTap';},14);
  c.fillStyle='#fbf0dc';c.fillRect(0,panelY,w,h-panelY);
  c.fillStyle='#ab8154';c.fillRect(0,panelY,w,2);
  paintText(c,'麦朵 · 兔子面包师',18,panelY+24,18,'#264734','left',700);
  lines.forEach((ln,i)=>paintText(c,ln,18,panelY+52+i*22,16,'#4d3e30','left',500));
  const bottom=h-56;
  if(scene.picking){
    const ids=Object.keys(state.world.inventory).filter(id=>state.world.inventory[id]>0 && ITEMS_CATALOG[id] && ITEMS_CATALOG[id].category!=='quest');
    const pages=Math.max(1,Math.ceil(ids.length/4));
    scene.page=Math.min(scene.page,pages-1);
    const colW=(w-30)/2;
    if(!ids.length)paintText(c,'袋里空了，下次再带点心来。',18,bottom-59,15,'#68543e','left');
    ids.slice(scene.page*4,scene.page*4+4).forEach((id,i)=>{
      const fav=NPC_RESIDENTS_CATALOG.npc_rabbit.favoriteItems.includes(id);
      host.drawBtn(c,'npc_gift_'+id,(fav?'★ ':'')+ITEMS_CATALOG[id].name+' ×'+state.world.inventory[id],
        {x:12+i%2*(colW+6),y:bottom-98+Math.floor(i/2)*49,w:colW,h:44},fav?'primary':'secondary','day',()=>{
          const res=host.engine.giftToNpc('npc_rabbit',id);
          if(res.ok){host.save();scene.gift={id,time:clock};scene.picking=false;}
          else if(res.message)host.showToast(res.message);
          return res.ok?'stampChord':'woodKnock';
        },13);
    });
    host.drawBtn(c,'bakery_close_bag','合上袋子',{x:12,y:bottom,w:100,h:44},'ghost','day',()=>{scene.picking=false;return 'paperTap';},14);
    if(pages>1)host.drawBtn(c,'bakery_next','再翻翻',{x:w-112,y:bottom,w:100,h:44},'ghost','day',()=>{scene.page=(scene.page+1)%pages;return 'paperTap';},14);
  }else{
    const bw=(w-36)/3;
    host.drawBtn(c,'npc_talk_btn','聊一会儿',{x:12,y:bottom,w:bw,h:44},'secondary','day',()=>{
      host.engine.talkToNpc('npc_rabbit');host.save();scene.gift=undefined;return 'paperTap';
    },14);
    host.drawBtn(c,'npc_tab_gift','递点心意',{x:18+bw,y:bottom,w:bw,h:44},'accent_green','day',()=>{
      scene.picking=true;scene.page=0;return 'paperTap';
    },14);
    host.drawBtn(c,'bakery_details','街坊手记',{x:24+2*bw,y:bottom,w:bw,h:44},'ghost','day',()=>{details();return 'paperTap';},14);
  }
}
