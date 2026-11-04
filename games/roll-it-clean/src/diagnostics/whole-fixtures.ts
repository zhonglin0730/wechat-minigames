import { levels } from '../core/levels';
import { defineWholeLevel,fixtureIdentity } from '../core/content';

// P1-05的两份合同原定义，仅供Web独立试玩分支；不进入微信包或主线目录。
export const twoStageFixture=defineWholeLevel(fixtureIdentity,'contract-example','合同样例',[
 {stageId:'opening',level:levels[0]}, {stageId:'closing',level:levels[2]},
]);
export const threeStageFixture=defineWholeLevel(fixtureIdentity,'contract-example','合同样例',[
 {stageId:'opening',level:levels[0]}, {stageId:'middle',level:levels[2]}, {stageId:'closing',level:levels[0]},
]);
export const wholeLevelFixtures=[twoStageFixture,threeStageFixture];
