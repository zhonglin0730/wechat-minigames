import { NPC_RESIDENTS_CATALOG } from '../content/npcs.ts';
import { ITEMS_CATALOG } from '../content/open-world.ts';
import { drawNeighborCounter } from './neighbor-gift.ts';
import { foodCells } from './kitchen-stove.ts';
import { paintText } from './ui-primitives.ts';
import type { WorldHostContext } from './screens-world.ts';

export function renderNeighborKeepsake(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,tier:'lv2'|'lv3'){
  const npc=NPC_RESIDENTS_CATALOG[host.activeNpcId];
  const bond=host.engine.getNpcBond(npc.id), familiar=tier==='lv2';
  const taken=familiar?bond.claimedLv2:bond.claimedLv3;
  const gift=familiar?npc.lv2Item:npc.lv3Item;
  const paper=familiar?npc.lv2Paper:npc.lv3Paper, coins=familiar?npc.lv2Coins:npc.lv3Coins;
  const back=()=>host.setNpcModalTab('chat');
  const box=host.drawModalSheet(c,w,h,421,npc.name+'的回礼','close_npc_modal',back);
  const left=box.x+14, inner=box.w-28, top=box.y+58, imageH=Math.min(178,box.h*.42);
  const cx=drawNeighborCounter(host,c,left,top,inner,imageH), cy=top+imageH*.83;
  const assets=host.brush.getAssets();
  const progress=taken?(host.engine.state.settings.reducedMotion?1:Math.min(1,Math.max(0,(host.sceneClock-host.keepsakeOpenedAt)/.36))):0;
  const t=progress*progress*(3-2*progress);
  if(t<1){
    c.save();c.globalAlpha=1-t;
    if(assets.bentoParcels){
      const side=assets.bentoParcels.height;
      c.drawImage(assets.bentoParcels,2*side,0,side,side,cx-41,cy-44,82,68);
    }else if(assets.letterEnvelope)c.drawImage(assets.letterEnvelope,cx-30,cy-17,60,34);
    c.restore();
  }
  if(t>0){
    c.save();c.globalAlpha=t;
    if(assets.wrapCloth)c.drawImage(assets.wrapCloth,cx-45,cy-16,90,37);
    const cell=gift && foodCells[gift.itemId];
    if(cell!==undefined && assets.kitchenFood){
      const side=assets.kitchenFood.width/3,count=Math.min(3,gift!.qty);
      for(let i=0;i<count;i++){
        const x=cx+(i-(count-1)/2)*21*t;
        c.drawImage(assets.kitchenFood,(cell%3)*side,Math.floor(cell/3)*side,side,side,x-22,cy-31,44,44);
      }
    }else if(assets.letterEnvelope)c.drawImage(assets.letterEnvelope,cx-29,cy-22,58,35);
    c.restore();
  }
  let y=top+imageH+24;
  paintText(c,familiar?npc.lv2Title:npc.lv3Title,left,y,19,'#304c39','left',700);
  y+=30;
  const name=gift?ITEMS_CATALOG[gift.itemId].name+' ×'+gift.qty:'';
  const room=host.engine.getMaxBagSlots()-host.engine.getUsedBagSlots();
  const full=!taken && gift && room<gift.qty;
  paintText(c,taken?(name||'回礼已收好'):full?'袋里再腾出 '+(gift.qty-room)+' 格，我给你留着。':'给你留的，拆开看看。',left,y,16,'#473f32','left',550);
  if(taken){
    paintText(c,'喵币 '+coins+' · 彩纸 '+paper,left,y+24,15,'#66513b','left',500);
    if(!familiar)paintText(c,'知己相照，本镇卖货加价 12%。',left,y+46,14,'#515e43','left',500);
  }
  const open=()=>{
    if(familiar?bond.claimedLv2:bond.claimedLv3)return 'paperTap' as const;
    const result=host.engine.claimNpcMilestone(npc.id);
    if(!result.ok){if(result.message)host.showToast(result.message);return 'woodKnock' as const;}
    host.markKeepsakeOpened();host.save();return 'stampChord' as const;
  };
  if(!taken && !full)host.registerBtn({id:'npc_untie_gift',label:'解开桌上的回礼包袱',rect:{x:cx-42,y:cy-44,w:84,h:68},run:open});
  host.drawBtn(c,taken||full?'npc_keepsake_done':'npc_unwrap_gift',taken?'谢谢'+npc.name:full?'先放你这儿':'解开包袱',
    {x:left,y:box.y+box.h-58,w:inner,h:44},'accent_green','day',taken||full?()=>{back();return 'paperTap';}:open,16);
}
