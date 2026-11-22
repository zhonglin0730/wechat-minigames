import { legacyBalancedCampaignLevels } from './level-history.ts';
import { openingDeals } from './opening-deals.ts';
import { applyOpeningDeal } from './opening-deal.ts';
import { singleBoardPilots } from './single-board-pilots.ts';

// The published 203-board catalog is frozen for save validation.
const pilotSeconds: Partial<Record<number, number>> = {4:132,8:190,12:230};
export const legacyPilotCampaignLevels = legacyBalancedCampaignLevels.map(level => {
  const pilot = singleBoardPilots[level.number];
  if (pilot) return {...level, timeLimitMs:pilotSeconds[level.number]! * 1000, stages:[pilot]};
  return {...level, stages:level.stages.map(stage => {
    const deal = openingDeals[stage.id];
    return deal ? applyOpeningDeal(stage,deal) : stage;
  })};
});
