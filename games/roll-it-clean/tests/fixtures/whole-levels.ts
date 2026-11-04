import { levels } from '../../src/core/levels';
import { defineWholeLevel,fixtureIdentity } from '../../src/core/content';

// 合同fixture，复用旧盘面作为真实坐标；不是12样板的正式内容，禁止由平台入口导入。
// 同名、同整关ID，甚至同一Level对象重复使用，仍由有序幕身份区分成绩和纸带归属。
export const twoStageFixture=defineWholeLevel(fixtureIdentity,'contract-example','合同样例',[
 {stageId:'opening',level:levels[0]}, {stageId:'closing',level:levels[2]},
]);
export const threeStageFixture=defineWholeLevel(fixtureIdentity,'contract-example','合同样例',[
 {stageId:'opening',level:levels[0]}, {stageId:'middle',level:levels[2]}, {stageId:'closing',level:levels[0]},
]);
export const wholeLevelFixtures=[twoStageFixture,threeStageFixture];
