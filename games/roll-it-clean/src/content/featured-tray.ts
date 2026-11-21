import {beforeHardeningTrayMainLevels} from './tray-main';
import type {FeaturedTrayQuestion} from '../core/daily';

/** 当日选中的题和历史挑战沿用已发布的七格盘，避免在途取卷记录随主线重排失效。 */
export function featuredTrayLevel(question:FeaturedTrayQuestion){
 return beforeHardeningTrayMainLevels[Number(question.questionId.slice(5))-1];
}
