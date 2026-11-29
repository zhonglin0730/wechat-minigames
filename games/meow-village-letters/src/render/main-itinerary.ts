import { MAIN_QUEST_STAGES } from '../content/open-world.ts';
import type { Rect } from '../core/slice.ts';
import type { SliceAssetKey } from '../platform/assets.ts';
import type { WorldHostContext } from './screens-world.ts';
import { paintText, wrapChineseLines } from './ui-primitives.ts';
import { printSpecimen } from './fieldwork.ts';

const stamps: Array<[string, SliceAssetKey]> = [
  ['开锅','storyXiaojuSoup'], ['开摊','stallTrays'], ['探秘','mistsongDiorama'], ['帮忙','storyOtterVisit'],
  ['结伴','storyMomoPrints'], ['名菜','kitchenStove'], ['团聚','courtyardDiorama'], ['团圆宴','titleCoverDiorama'],
];

export function renderMainItinerary(host:WorldHostContext,c:CanvasRenderingContext2D,box:Rect):void {
  const state=host.engine.state, world=state.world;
  const assets=host.brush.getAssets();
  const index=Math.max(0,Math.min(host.questPage,MAIN_QUEST_STAGES.length-1));
  const stage=MAIN_QUEST_STAGES[index];
  const left=box.x+16, inner=box.w-32, top=box.y+114;
  const gap=6, width=(inner-gap*3)/4, height=76;
  MAIN_QUEST_STAGES.forEach((q,i)=>{
    const x=left+i%4*(width+gap), y=top+Math.floor(i/4)*(height+8);
    const selected=i===index, claimed=world.claimedMainQuests.includes(q.id);
    const [label,key]=stamps[i];
    c.fillStyle=selected?'#915036':'#c3b298'; c.fillRect(x,y,width,height);
    c.fillStyle=selected?'#fff1cc':'#faf3e3'; c.fillRect(x+2,y+2,width-4,height-4);
    const image=assets[key], pw=width-10, ph=height-29;
    if(q.id==='mq_7'){
      const size=Math.min(pw/4,ph/2);
      for(let cat=0;cat<8;cat++){
        host.brush.drawCatHead(c,cat,x+5+(cat%4+.5)*pw/4,y+5+(Math.floor(cat/4)+.5)*ph/2,size);
      }
    } else if(q.id==='mq_8'){
      printSpecimen(host,c,'golden_koi',{x:x+5,y:y+5,w:pw,h:ph});
    } else if(image){
      const scale=Math.max(pw/image.width,ph/image.height);
      const sw=pw/scale,sh=ph/scale;
      c.drawImage(image,(image.width-sw)/2,(image.height-sh)*.5,sw,sh,x+5,y+5,pw,ph);
    }
    paintText(c,label,x+width/2,y+height-12,14,'#40422f','center',selected?700:500);
    if(claimed){
      c.beginPath();c.arc(x+width-12,y+12,8,0,Math.PI*2);c.fillStyle='#306046';c.fill();
      paintText(c,'✓',x+width-12,y+12,12,'#fff6d8','center',700);
    }
    host.registerBtn({id:'mq_stamp_'+q.id,label:q.title,rect:{x,y,w:width,h:height},run:()=>{
      host.setQuestPage(i);return 'paperTap';
    }});
  });
  const titleY=top+height*2+41, footer=box.y+box.h-58;
  paintText(c,stage.title,left+3,titleY,18,'#244733','left',700);
  const lines=wrapChineseLines(c,stage.objectiveText,inner-8,16);
  lines.forEach((line,i)=>paintText(c,line,left+3,titleY+32+i*24,16,'#454637','left',400));
  const ready=host.engine.isMainQuestSatisfied(stage.id), claimed=world.claimedMainQuests.includes(stage.id);
  const progress=[
    ready?'已煮出热汤':'热汤还没出锅',
    '食摊已卖出 '+world.totalStallSoldCount+' 份',
    '新工具 '+Math.max(0,world.ownedTools.length-2)+' 件 · 已探秘 '+world.exploredSecrets.length+' 处',
    '已帮街坊办妥 '+world.completedSideQuests.length+' / 3 件',
    '院里已有 '+state.recruitedCatIds.length+' 只猫',
    '食谱已收录 '+world.discoveredRecipes.length+' 道菜',
    '已结缘 '+state.recruitedCatIds.length+' / 8 只猫',
    ready?'团圆锅已出锅':'团圆锅还没出锅',
  ];
  paintText(c,claimed?'已办妥':progress[index],left+3,footer-30,14,'#5e563e','left',600);
  const reward=stage.rewardCoins+' 喵币、'+stage.rewardPaper+' 彩纸';
  if(ready && !claimed){
    host.drawBtn(c,'mq_act_'+stage.id,'收下 '+reward,{x:left,y:footer,w:inner,h:44},'accent_green','day',()=>{
      const result=host.engine.claimMainQuest(stage.id);
      if(result.ok)host.save();
      else if(result.message)host.showToast(result.message);
      return result.ok?'stampChord':'paperTap';
    },15);
  } else {
    c.strokeStyle=claimed?'#477454':'#cbb897';c.setLineDash([4,3]);
    c.strokeRect(left+1,footer+1,inner-2,42);c.setLineDash([]);
    paintText(c,(claimed?'已收下 · ':'谢礼 · ')+reward,left+inner/2,footer+22,15,claimed?'#386447':'#715b42','center',600);
  }
}
