import type {CatId} from '../core/types.ts';
import {decorations,flowerGiftLevel,recruitMilestones} from '../core/growth.ts';
import {photoLevels} from '../core/collection.ts';
import {lightLevel} from '../core/memories.ts';
import {catNames,sceneNames} from '../copy.ts';
import {alternateLight} from './revisit.ts';
import {paintLevelProp} from './room-decor.ts';
import {destination} from '../content/voyage.ts';
import {catFace,star} from './paint.ts';
import type {Art} from './types.ts';

// 同一关有多个奖励时优先介绍新伙伴。开放寻访不保证抽中。
export function milestoneAt(n:number,owned:readonly CatId[]){
  if(n>140)return {at:n,voyage:true,label:destination(n)};
  if(n===flowerGiftLevel&&!owned.includes(1))return {at:n,cat:1 as const,label:catNames[1]+'到家'};
  const cat=(recruitMilestones.indexOf(n)+2) as CatId;
  if(cat>=2&&!owned.includes(cat))return {at:n,cat,label:'可寻访'+catNames[cat]};
  if(n<=72&&n%3===0)return {at:n,prop:n/3-1,label:decorations[n/3-1]};
  const room=photoLevels.indexOf(n);
  if(room>=0)return {at:n,photo:room,label:sceneNames[room]+'合影'};
  const light=alternateLight.findIndex((_,i)=>n===lightLevel(i));
  if(light>=0)return {at:n,light,label:alternateLight[light]};
}

export function nextMilestone(playing:number,cleared:number,owned:readonly CatId[]){
  if(playing>140)return {...milestoneAt(playing,owned)!,when:'远行篇'};
  if(playing!==cleared+1)return;
  for(let n=playing;n<=140;n++){
    const reward=milestoneAt(n,owned);
    if(reward)return {...reward,when:n===playing?'这关过后':'再过 '+(n-cleared)+' 关'};
  }
}

export function milestoneIcon(c:CanvasRenderingContext2D,art:Art,reward:NonNullable<ReturnType<typeof milestoneAt>>,x:number,y:number,d:number){
  if(reward.cat!==undefined){
    catFace(c,art,reward.cat,{x:x-d/2,y:y-d/2,w:d,h:d});return;
  }
  if(reward.prop!==undefined&&(reward.prop<4?art.roomProps:art.laterRoomProps)){
    paintLevelProp(c,art,Math.floor(reward.prop/4),reward.prop%4,x,y,d);return;
  }
  if(reward.photo!==undefined){
    c.save();c.translate(x,y);c.rotate(-.13);
    c.fillStyle='#fff0cf';c.fillRect(-d*.52,-d*.48,d*1.04,d);
    c.fillStyle='#865839';c.fillRect(-d*.45,-d*.41,d*.9,d*.76);
    for(const id of [0,1] as const)catFace(c,art,id,{x:(id-.99)*d*.46,y:-d*.27,w:d*.46,h:d*.46});
    c.restore();return;
  }
  star(c,x,y,d*.41,true,true);
}
