import {tutorialSamples} from './tutorial-samples';
import {regularSamples} from './regular-samples';
import {midgameSamples} from './midgame-samples';
import {challengeSamples} from './challenge-samples';
import {calmSamples} from './calm-samples';
// 只登记已制作样板；教学索引保持0/1，追加不能改变既有快照的目录身份。
export const playableSamples=[...tutorialSamples,...regularSamples,...midgameSamples,...challengeSamples,...calmSamples];
