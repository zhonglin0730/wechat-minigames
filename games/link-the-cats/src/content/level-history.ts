import type { LevelDefinition } from '../core/types.ts';
import { generatedLevels } from './generated.ts';
import { campaignAdditions } from './campaign-generated.ts';
import { layerCampaignLevel } from './layered.ts';
import { unfoldStage } from './offset-catalog.ts';
import { makeBellStage } from './bell-stage.ts';
import { makeRhythmStages } from './level-8-stages.ts';
import { balancedDeals } from './balanced-deals.ts';
import { recolorStage } from './balanced-stage.ts';
export const sampleLevels: LevelDefinition[] = generatedLevels;
export const flatCampaignLevels: LevelDefinition[] = [
  ...sampleLevels.filter(level => level.id === String(level.number)), ...campaignAdditions,
].sort((a, b) => a.number - b.number);
export const legacyPileCampaignLevels = flatCampaignLevels.map(layerCampaignLevel);
const beforeBellCampaign = flatCampaignLevels.map(level => ({
  ...level, stages: level.stages.map(unfoldStage),
}));
export const legacyBellLevel: LevelDefinition = beforeBellCampaign.find(level => level.id === '12')!;
export const legacyRhythmLevel: LevelDefinition = beforeBellCampaign.find(level => level.id === '8')!;
export const legacyOffsetCampaignLevels = beforeBellCampaign.map(level => {
  if (level === legacyBellLevel) {
    return { ...level, stages: [level.stages[0], makeBellStage(level.stages[1].id)] };
  }
  if (level === legacyRhythmLevel) {
    return { ...level, stages: makeRhythmStages(level.stages) };
  }
  return level;
});
const stageTemplates = new Map(legacyOffsetCampaignLevels.flatMap(level => level.stages.map(stage => [stage.id,stage] as const)));
const chapterOneSeconds=[180,205,225,250,275,276,278,280,287];
export const legacyBalancedCampaignLevels = legacyOffsetCampaignLevels.map((level,index) => {
  const deal=balancedDeals[index];
  if(!deal?.length)return level;
  return {
    ...level,
    timeLimitMs:1000*(chapterOneSeconds[index-3]??Math.min(360,Math.round(287+(level.number-12)*2.4))),
    stages: deal.map((entry,page) => {
      const [source,colors]=entry.split(':');
      return recolorStage(stageTemplates.get(source)!,colors,
        level.stages[page]?.id??level.id+'-'+(page+1),level.stages[page]?.label);
    }),
  };
});
