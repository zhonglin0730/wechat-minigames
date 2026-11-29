import { NPC_RESIDENTS_CATALOG } from '../content/npcs.ts';
import { toBeijingDayKey } from '../core/types.ts';
import type { SoundCue } from '../core/slice.ts';
import { drawNeighborCounter } from './neighbor-gift.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';
import type { WorldHostContext } from './screens-world.ts';

export function renderNeighborChat(host:WorldHostContext,c:CanvasRenderingContext2D,w:number,h:number,now:number) {
  const npc=NPC_RESIDENTS_CATALOG[host.activeNpcId], state=host.engine.state;
  const bond=host.engine.getNpcBond(npc.id), today=toBeijingDayKey(now);
  const promise=host.previousRoamPromise();
  const extras:{id:string;label:string;run:()=>SoundCue}[]=[];
  if((bond.affinity>=25 && !bond.claimedLv2)||(bond.affinity>=60 && !bond.claimedLv3)){
    extras.push({id:'npc_claim_milestone',label:'看看回礼',run:()=>{
      host.setNpcModalTab(bond.claimedLv2?'lv3':'lv2');return 'paperTap';
    }});
  }
  if(state.world.visitingCourtyardNpcId===npc.id && state.world.courtyardVisitorGiftClaimedDayKey!==today){
    extras.push({id:'npc_visitor_gift_btn',label:'收伴手礼',run:()=>{
      const res=host.engine.claimCourtyardVisitorGift();host.save();
      if(res.message)host.showToast(res.message);
      return res.ok?'stampChord':'woodKnock';
    }});
  }else if(npc.minigameTheme){
    const theme=npc.minigameTheme;
    extras.push({id:'npc_play_game_btn',label:{riverbend_boat:'一起装船',mistsong_lantern:'一起挂灯',starhill_star:'一起观星'}[theme],run:()=>{
      host.openMinigameFromNpc(theme);return 'woodKnock';
    }});
  }
  if(promise)extras.push({id:'npc_roam_memory',label:'聊上次赴约',run:()=>{host.revisitRoamPromise(promise);return 'paperTap';}});
  extras.push({id:'npc_open_directory_btn',label:'翻街坊名录',run:()=>{host.openNpcDirectory();return 'paperTap';}});

  const extraRows=Math.ceil(extras.length/2);
  const speech=bond.lastReaction??npc.moodGreetings[state.settings.mood];
  const box=host.drawModalSheet(c,w,h,464+(extraRows-1)*50,npc.name+' · '+npc.title,'close_npc_modal',()=>host.closeToCourtyard());
  const left=box.x+14, inner=box.w-28, top=box.y+58, bottom=box.y+box.h-14;
  const words=wrapChineseLines(c,speech,inner-4,16);
  const firstButton=bottom-44-(extraRows*50);
  const photoH=Math.min(196,firstButton-top-words.length*23-29);
  drawNeighborCounter(host,c,left,top,inner,photoH);
  words.forEach((line,i)=>paintText(c,line,left+2,top+photoH+20+i*23,16,'#354435','left',550));

  const bw=(inner-12)/3;
  host.drawBtn(c,'npc_talk_btn',bond.talkedDayKey===today?'再聊一句':'打声招呼',{x:left,y:firstButton,w:bw,h:44},'accent_green','day',()=>{
    host.engine.talkToNpc(npc.id);host.save();return 'paperTap';
  },14);
  host.drawBtn(c,'npc_tab_gift','递点心意',{x:left+bw+6,y:firstButton,w:bw,h:44},'secondary','day',()=>{
    host.setNpcGiftPage(0);host.setNpcModalTab('gift');return 'paperTap';
  },14);
  host.drawBtn(c,'npc_tab_quest','问问委托',{x:left+2*(bw+6),y:firstButton,w:bw,h:44},'secondary','day',()=>{
    host.setNpcModalTab('quest');return 'paperTap';
  },14);
  extras.forEach((action,i)=>{
    const width=(extras.length%2 && i===extras.length-1)?inner:(inner-6)/2;
    host.drawBtn(c,action.id,action.label,{x:left+(i%2)*(width+6),y:firstButton+50*(1+Math.floor(i/2)),w:width,h:44},'ghost','day',action.run,14);
  });
}
