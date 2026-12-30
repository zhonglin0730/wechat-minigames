import {voyageLevel} from './voyage.ts';
import type { CatId, LevelDefinition, StageGoal } from '../core/types.ts';
import { sampleLevels, legacyBalancedCampaignLevels } from './level-history.ts';
import { singleBoardCampaignData } from './single-board-campaign-data.ts';
import { decodeSingleBoard } from './single-board-shapes.ts';
import { singleBoardPilots } from './single-board-pilots.ts';
import { playtestShapeRefinements } from './playtest-shape-refinements.ts';
import { campaignPacingAdjustments } from './campaign-pacing-adjustments.ts';
import { campaignVarietyAdjustments } from './campaign-variety-adjustments.ts';
import {addPuzzle} from './puzzles.ts';
import {tunePace} from './pace.ts';
import { journeyLevels } from './journey-levels.ts';
export { journeyLevels } from './journey-levels.ts';
export { sampleLevels, flatCampaignLevels, legacyPileCampaignLevels, legacyBellLevel, legacyRhythmLevel, legacyOffsetCampaignLevels, legacyBalancedCampaignLevels } from './level-history.ts';

function secondsPerPair(level:number){
  const at4=132/16,at8=190/24,at12=230/30;
  if(level<=8)return at4+(at8-at4)*(level-4)/4;
  if(level<=12)return at8+(at12-at8)*(level-8)/4;
  return at12-(level-12)*.025;
}

export const beforeShapeRefinementLevels:LevelDefinition[]=legacyBalancedCampaignLevels.map(level=>{
  const {number}=level;
  const stage=singleBoardPilots[number]??decodeSingleBoard(number,singleBoardCampaignData[number]);
  const timeLimitMs=level.tutorial?null:Math.round(secondsPerPair(number)*stage.witness.length*1000);
  return {...level,timeLimitMs,stages:[stage]};
});
export const beforeCampaignBalancingLevels=beforeShapeRefinementLevels.map(level=>{
  const refinement=playtestShapeRefinements[level.number];
  return refinement===undefined?level:{...level,stages:[decodeSingleBoard(level.number,refinement)]};
});
const goals:Partial<Record<number, StageGoal>>={
  11:{kind:'collect',theme:'nap',tiles:[27,34]},
  24:{kind:'reveal',theme:'lamp',tiles:[39,24,21]},
  35:{kind:'reveal',tiles:[11,22,25]},
  50:{kind:'collect',tiles:[38,11],previousTiles:[11,14]},
  67:{kind:'dismantle',tiles:[75,77,74,68,46,48],previousTiles:[59,63,75,77,79]},
};
export const beforePaceLevels=beforeCampaignBalancingLevels.map(level=>{
  if(level.number===30){
    const label='靠垫小憩';
    level={...level,label,stages:[{...level.stages[0],label}]};
  }
  const adjustment=campaignPacingAdjustments[level.number]??campaignVarietyAdjustments[level.number];
  const goal=goals[level.number];
  if(!goal&&adjustment===undefined)return level;
  const stage=adjustment===undefined?level.stages[0]:decodeSingleBoard(level.number,adjustment);
  return {...level,stages:[goal?{...stage,goal}:stage]};
});
export const campaignLevels=beforePaceLevels.map(tunePace).map(addPuzzle);
// Side boards share the verified geometry and solution of a mirrored deal.
// Their IDs never occupy a campaign slot or change the historical signature.
export const rescues:LevelDefinition[]=[
  [6,34,15,31],[18,42,36,32,22],[30,59,48,54,31,22],
  // Keep the dozing cat, yarn knot and double lock from chapters 4–6.
  // The first ribbon is on a locked card. The player must clear its mechanism.
  [39,29,42,31,59,33,52],[51,75,29,40,66,38,63,36],[70,86,44,63,37,72,58,61,33],
].map(([n,...tiles],i)=>{
  const base=campaignLevels[n-1],id='rescue-'+(i+1),stage=base.stages[0],b=stage.board;
  const board={...b,layout:b.layout!.map(p=>({...p,x:b.cols-1-p.x})),cells:b.cells.map(c=>c===null?null:(c+i+2)%8 as CatId)};
  return {...base,id,label:['窗下的纸箱','书桌下的声音','沙发后的来客','花丛里的瞌睡猫','茶室里的毛线','屋顶的双重锁'][i],
    stages:[{id,board,witness:stage.witness,goal:{kind:'collect',theme:'rescue',tiles}}]};
});
const levelsById = new Map([...sampleLevels, ...campaignLevels, ...journeyLevels,...rescues].map(level => [level.id, level]));
export function getLevel(id: string): LevelDefinition | undefined {
  return levelsById.get(id)??voyageLevel(id);
}

