import {trayMainLevels} from './tray-main';
import type {FeaturedTrayQuestion} from '../core/daily';

/** 精选沿用主线盘面，纸卷 ID 与主线一致，成绩与挑战记录由题日隔离。 */
export function featuredTrayLevel(question:FeaturedTrayQuestion){
 return trayMainLevels[Number(question.questionId.slice(5))-1];
}
