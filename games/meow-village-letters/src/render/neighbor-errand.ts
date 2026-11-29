import { NPC_RESIDENTS_CATALOG } from '../content/npcs.ts';
import { ITEMS_CATALOG, SIDE_QUESTS_CATALOG } from '../content/open-world.ts';
import { drawNeighborCounter } from './neighbor-gift.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';
import type { WorldHostContext } from './screens-world.ts';

export function renderNeighborErrand(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number) {
  const npc=NPC_RESIDENTS_CATALOG[host.activeNpcId], ids=npc.linkedSideQuestIds;
  const index=Math.min(host.npcQuestPage,ids.length-1);
  const quest=SIDE_QUESTS_CATALOG.find(q=>q.id===ids[index])!;
  const done=host.engine.state.world.completedSideQuests.includes(quest.id);
  const ready=quest.requires.every(r=>host.engine.getItemQty(r.itemId)>=r.qty);
  const box=host.drawModalSheet(c,w,h,454,npc.name+'的托付','close_npc_modal',()=>host.closeToCourtyard());
  const left=box.x+14, inner=box.w-28, top=box.y+58;
  const speech=wrapChineseLines(c,done?quest.completeReply:quest.prompt,inner-4,16);
  const goods=quest.requires.map(r=>ITEMS_CATALOG[r.itemId].name+'　'+(done?'已交 '+r.qty:host.engine.getItemQty(r.itemId)+' / '+r.qty));
  const rewards=(done?'已收':'谢礼')+'　喵币 '+quest.rewardCoins+' · 彩纸 '+quest.rewardPaper+' · 船票 1 张';
  const rewardLines=wrapChineseLines(c,rewards,inner-4,14);
  const special=quest.rewardSpecialLabel?wrapChineseLines(c,quest.rewardSpecialLabel,inner-4,14):[];
  const bottom=box.y+box.h-58;
  const photoH=Math.min(152,bottom-top-78-speech.length*22-goods.length*20-(rewardLines.length+special.length)*19);
  drawNeighborCounter(host,c,left,top,inner,photoH);
  if(quest.id==='sq_wf_rubbing' && (ready || done)){
    c.save();
    c.translate(left+inner*(done?.52:.31),top+photoH*.85);
    c.rotate(done?-.07:.10);
    host.brush.drawBadge(c,{x:-31,y:-14,w:62,h:28},{
      materialIdx:6,tint:'#ded2b8',tintAlpha:.82,edgeHex:'#8c7860',radius:2,shadow:true
    });
    paintText(c,'磨 坊',-6,0,13,'#554e43','center',650);
    c.fillStyle='#a94c3d';c.fillRect(16,3,7,7);
    c.restore();
  }
  let y=top+photoH+23;
  paintText(c,quest.title,left+2,y,17,'#304c39','left',700);
  y+=28;
  for(const line of speech){paintText(c,line,left+2,y,16,'#473f32','left',500);y+=22;}
  y+=5;
  for(const line of goods){paintText(c,line,left+2,y,15,'#34543f','left',650);y+=20;}
  for(const line of [...rewardLines,...special]){paintText(c,line,left+2,y,14,'#735a40','left',500);y+=19;}
  const buttonWidth=ids.length>1?(inner-8)/2:inner;
  if(done){
    host.drawBtn(c,'npc_tab_chat','坐下聊聊',{x:left,y:bottom,w:buttonWidth,h:44},'accent_green','day',()=>{host.setNpcModalTab('chat');return 'paperTap';},15);
  }else if(ready){
    host.drawBtn(c,'npc_sq_'+quest.id,'交给'+npc.name,{x:left,y:bottom,w:buttonWidth,h:44},'primary','day',()=>{
      const result=host.engine.deliverSideQuest(quest.id);
      if(result.ok)host.save();else if(result.message)host.showToast(result.message);
      return result.ok?'stampChord':'woodKnock';
    },15);
  }else{
    host.drawBtn(c,'npc_sq_'+quest.id,'我去找找',{x:left,y:bottom,w:buttonWidth,h:44},'accent_green','day',()=>{
      host.closeToScenicTown(npc.townId);return 'paperTap';
    },15);
  }
  if(!done)host.drawBtn(c,'npc_tab_chat','聊聊',{x:left,y:top+4,w:54,h:44},'ghost','day',()=>{host.setNpcModalTab('chat');return 'paperTap';},14);
  if(ids.length>1)host.drawBtn(c,'npc_quest_next','另一张 '+(index+1)+'/'+ids.length,{x:left+buttonWidth+8,y:bottom,w:buttonWidth,h:44},'secondary','day',()=>{
    host.setNpcQuestPage((index+1)%ids.length);return 'paperTap';
  },14);
}
