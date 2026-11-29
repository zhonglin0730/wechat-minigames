import { ITEMS_CATALOG } from '../content/open-world.ts';
import { NPC_RESIDENTS_CATALOG } from '../content/npcs.ts';
import { toBeijingDayKey } from '../core/types.ts';
import { foodCells } from './kitchen-stove.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';
import type { WorldHostContext } from './screens-world.ts';

export interface ReceivedGift { item: string; at: number }

export function drawNeighborCounter(host: WorldHostContext, c: CanvasRenderingContext2D,
  left: number, top: number, inner: number, portraitH: number, reach = 0) {
  const npc = NPC_RESIDENTS_CATALOG[host.activeNpcId];
  const art = host.townArt(npc.townId);
  c.fillStyle='#cabc9d'; c.fillRect(left,top,inner,portraitH);
  if (art) {
    const scale=Math.max(inner/art.width,portraitH/art.height);
    const sw=inner/scale, sh=portraitH/scale;
    c.drawImage(art,(art.width-sw)/2,(art.height-sh)*.48,sw,sh,left,top,inner,portraitH);
  }
  const cx=left+inner*.52, cy=top+portraitH*.45;
  const ledge = top+portraitH*.76;
  host.brush.drawBadge(c,{x:left,y:ledge,w:inner,h:top+portraitH-ledge},{
    materialIdx:0,tint:'#a88158',tintAlpha:.67,edgeHex:'#846647',radius:3,shadow:false
  });
  host.brush.drawNpcHead(c,npc.id,cx,cy+Math.sin(Math.PI*reach)*5,portraitH*.86);
  return cx;
}

export function renderNeighborGift(host: WorldHostContext, c: CanvasRenderingContext2D, w: number, h: number, now: number) {
  const npc = NPC_RESIDENTS_CATALOG[host.activeNpcId];
  const bond = host.engine.getNpcBond(npc.id);
  const received = host.receivedGift;
  const state = host.engine.state;
  const inventory = state.world.inventory;
  const gifts = Object.keys(inventory).filter(id => inventory[id] > 0 && ITEMS_CATALOG[id] && ITEMS_CATALOG[id].category !== 'quest');
  const count = bond.giftedDayKey === toBeijingDayKey(now) ? bond.giftedCountToday : 0;
  const box = host.drawModalSheet(c,w,h,424,npc.name+' · '+npc.title,'close_npc_modal',()=>host.setNpcModalTab('chat'));
  const left = box.x+14, inner = box.w-28, top = box.y+58, portraitH = Math.min(192,box.h*.37);
  const t=received ? (state.settings.reducedMotion ? 1 : Math.min(1,Math.max(0,(host.sceneClock-received.at)/.48))) : 0;
  const reach=t*t*(3-2*t);
  const cx = drawNeighborCounter(host,c,left,top,inner,portraitH,reach);
  if(received){
    const x=cx-44+reach*50, y=top+portraitH-15-reach*portraitH*.16;
    const assets=host.brush.getAssets(), cell=foodCells[received.item];
    if(assets.kitchenFood && cell!==undefined){
      const side=assets.kitchenFood.width/3;
      c.drawImage(assets.kitchenFood,cell%3*side,Math.floor(cell/3)*side,side,side,x-23,y-23,46,46);
    }else if(assets.wrapCloth)c.drawImage(assets.wrapCloth,x-24,y-24,48,48);
  }
  const body=top+portraitH+22;
  const quote=received ? bond.lastReaction : count>=3 ? '今天的心意收到了，明天再来坐坐。' :
    gifts.length ? '从袋里挑一样，递给'+npc.name+'。' : '袋子空了，下回带些东西来吧。';
  wrapChineseLines(c,quote??'',inner-4,16).forEach((line,i)=>paintText(c,line,left+2,body+i*23,16,'#384837','left',600));
  const bottom=box.y+box.h-59;
  if(received || count>=3 || !gifts.length){
    host.drawBtn(c,'npc_gift_done','坐下聊聊',{x:left,y:bottom,w:inner,h:44},'accent_green','day',()=>{host.setNpcModalTab('chat');return 'paperTap';},16);
    return;
  }
  const pages=Math.ceil(gifts.length/4), page=Math.min(host.npcGiftPage,pages-1);
  const col=(inner-8)/2;
  gifts.slice(page*4,page*4+4).forEach((id,i)=>{
    const favorite=npc.favoriteItems.includes(id);
    host.drawBtn(c,'npc_gift_'+id,(favorite?'★ ':'')+ITEMS_CATALOG[id].name+' ×'+inventory[id],
      {x:left+i%2*(col+8),y:bottom-106+Math.floor(i/2)*50,w:col,h:44},favorite?'primary':'secondary','day',()=>{
        const res=host.engine.giftToNpc(npc.id,id);
        if(!res.ok){if(res.message)host.showToast(res.message);return 'woodKnock';}
        host.receiveGift(id);host.save();return 'stampChord';
      },13);
  });
  paintText(c,'今天已送 '+count+'/3',left+2,bottom+22,14,'#675844','left');
  if(pages>1)host.drawBtn(c,'npc_gift_next_page','翻袋子 '+(page+1)+'/'+pages,{x:left+inner-118,y:bottom,w:118,h:44},'ghost','day',()=>{
    host.setNpcGiftPage((page+1)%pages);return 'paperTap';
  },14);
}
