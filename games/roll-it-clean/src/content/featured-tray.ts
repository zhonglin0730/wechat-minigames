import {beforeHardeningTrayMainLevels} from './tray-main';
import {replayStorage,storageStep} from '../core/storage-game';
import {windmillDeal,WINDMILL_TRAY_LIST_VERSION,type FeaturedTrayQuestion,type FeaturedTrayRun} from '../core/daily';

const dailyLevels=beforeHardeningTrayMainLevels.map(level=>({...level,liftAfterRoll:true as const}));
const rotatedLevels=new Map<NonNullable<ReturnType<typeof windmillDeal>>,typeof dailyLevels[number]>();

/** 当日选中的题和历史挑战沿用已发布的七格盘，避免在途取卷记录随主线重排失效。 */
export function featuredTrayLevel(question:FeaturedTrayQuestion){
 const base=dailyLevels[Number(question.questionId.slice(5))-1],deal=windmillDeal(question);
 if(!deal)return base;
 let level=rotatedLevels.get(deal);
 if(!level){
  level={...base,ribbons:base.ribbons.map((r,i)=>({...r,color:Number(deal.colors[i])}))};
  rotatedLevels.set(deal,level);
 }
 return level;
}

export function liftBoundary(question:FeaturedTrayQuestion,tray:FeaturedTrayRun){
 const rotated=question.listVersion===WINDMILL_TRAY_LIST_VERSION;
 const split=tray.liftFromEvent??(rotated?0:tray.events.length);
 if(!Number.isInteger(split)||split<0||split>tray.events.length||rotated&&split!==0)throw Error('invalid-featured-rule-boundary');
 return split;
}
export function replayFeaturedTray(question:FeaturedTrayQuestion,tray:FeaturedTrayRun){
 const level=featuredTrayLevel(question),split=liftBoundary(question,tray);
 if(split===0)return replayStorage(level,tray.events);
 const original=beforeHardeningTrayMainLevels[Number(question.questionId.slice(5))-1];
 let board=replayStorage(original,tray.events.slice(0,split));
 if(board.shuffledLevel)board={...board,shuffledLevel:{...board.shuffledLevel,liftAfterRoll:true}};
 return tray.events.slice(split).reduce((state,event)=>storageStep(level,state,event),board);
}
