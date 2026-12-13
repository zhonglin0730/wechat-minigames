import type { LevelDefinition } from '../core/types.ts';
import { decodeOpeningDeal } from './opening-deal.ts';
import {addPuzzle} from './puzzles.ts';
import {tunePace} from './pace.ts';
import {decodeJourneyShape} from './journey-shape.ts';
import { journeyData } from './journey-data.ts';

export const JOURNEY_COUNT=68;
const titles=['双塔之间','沿窗绕行','折角小径','错落纸桥','窗边回廊','层层展开'];
export const beforePaceJourney:LevelDefinition[]=journeyData.map(([shape,deal,seconds,goal],index)=>{
  const layout=decodeJourneyShape(shape);
  const {cells,witness}=decodeOpeningDeal(layout.length,deal);
  const id='journey-'+(index+1),label=goal?{reveal:'找纽扣',collect:'收茶笺',dismantle:'拆星垛'}[goal.kind]:titles[index%titles.length];
  return {id,number:73+index,chapter:Math.min(6,Math.floor(index/12)+1),label,timeLimitMs:Math.round(seconds*1000),
    stages:[{id:id+'-1',label,board:{cols:6,rows:8,layout,cells},witness,...(goal?{goal}:{} )}]};
});
export const journeyLevels=beforePaceJourney.map(tunePace).map(addPuzzle);
